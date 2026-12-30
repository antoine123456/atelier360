// Rec: the edited view is recorded frame by frame (G), the ⚫ Viseur at the centre. Stop → the take plays in a loop and
// « Garder ? » is asked (12 court / ⏎ garder · 12 maintenu 2 s / ⌫ annuler · Rec : continuer depuis la fin).
// RELECTURE (12): the view follows the recorded track, polished exactly as the render (polish below = camera_solve.polish),
// the same maths as scripts/camera_solve.py.
import { S, emit, fmt } from './state.js';
import { wrap, clamp, sph, unsph, slerp, ease } from './util.js';
import { frame, seek, play, playing, jump, seeking } from './video.js';
import { fvSet, viewToAim, shownFrame } from './view.js';
import { trkTarget } from './track.js';

export const GCH = 300, G_SM = 0; // 28/12: the replay plays exactly what was recorded (was σ 0.2 s); = camera_solve.py SMOOTH
export const recFrames = () => Object.keys(S.G).map(Number).filter(f => S.G[f]);
export const dirtyG = () => { S.GS = null; emit('changed'); };
export function gs(f) { // smoothed recorded view (runs split at holes > 15 frames)
  if (!S.GS) {
    const G = S.G, GS = S.GS = [], fs = recFrames().sort((a, b) => a - b), sg = Math.max(1, G_SM * S.fps || 1), R = Math.ceil(3 * sg);
    const W = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * sg * sg)));
    for (let i = 0; i < fs.length;) {
      let j = i; while (j + 1 < fs.length && fs[j + 1] - fs[j] <= 15) j++;
      const a = fs[i], b = fs[j], n = b - a + 1, A = [];
      for (let k = i; k <= j; k++) { const r = [...G[fs[k]]]; if (A.length) { const pr = A[A.length - 1][1]; r[0] = pr[0] + wrap(r[0] - pr[0]); } A.push([fs[k], r]); }
      const X = []; for (let k = 0, f = a; f <= b; f++) { while (A[k + 1] && A[k + 1][0] <= f) k++; const [f0, r0] = A[k], nx = A[k + 1]; X.push(!nx || f === f0 ? r0 : r0.map((v, c) => v + (nx[1][c] - v) * (f - f0) / (nx[0] - f0))); }
      if (!(G_SM > 0)) { despike(X); if (POLISH) polish(X); for (let t = 0; t < n; t++) GS[a + t] = X[t]; i = j + 1; continue; } // the recorded rows (holes ≤ 15 frames filled), polished as the render
      for (let t = 0; t < n; t++) { const o = [0, 0, 0, 0, 0]; let w = 0; for (let d = -R; d <= R; d++) { const r = X[clamp(t + d, 0, n - 1)]; for (let c = 0; c < 5; c++) o[c] += W[d + R] * r[c]; w += W[d + R]; }
        GS[a + t] = o.map((v, c) => c === 0 ? wrap(v / w) : v / w); }
      i = j + 1;
    }
  }
  return S.GS[f] || null;
}
// recording glitches (camera_solve.despike, same rule): 1–3 frames where the view jumps away (> 25°) from a path that otherwise
// goes on smoothly (< 12° / frame from the frame before to the frame after) and is > 15° off that line → the line. A jump that stays is kept.
const U = r => sph(r[0], r[1]), ang = (a, b) => { const x = U(a), y = U(b); return Math.acos(clamp(x[0] * y[0] + x[1] * y[1] + x[2] * y[2], -1, 1)) * 180 / Math.PI; };
export function despike(X) {
  for (let i = 1; i < X.length - 1; i++) {
    if (ang(X[i - 1], X[i]) <= 25) continue;
    for (let k = 1; k <= 3; k++) {
      const j = i + k; if (j >= X.length || ang(X[i - 1], X[j]) / (k + 1) > 12) continue;
      const d = X[j].map((v, c) => c === 0 ? wrap(v - X[i - 1][0]) : v - X[i - 1][c]);
      const line = []; for (let m = i; m < j; m++) line.push(X[i - 1].map((v, c) => v + (m - i + 1) / (j - i + 1) * d[c]));
      if (line.every((l, q) => ang(X[i + q], l) > 15)) { line.forEach((l, q) => { X[i + q] = [wrap(l[0]), ...l.slice(1)]; }); i = j - 1; break; }
    }
  }
  return X;
}
// the render's polish (camera_solve.polish, 28/12, the user's rule for every render): changes of view (> 45° in one frame, or a
// projection switch) stay instant; between them direction / roll Savitzky-Golay 0.5 s order 2 (edges: fit on the first / last
// window), zoom gaussian 0.3 s on log fov (ends point-reflected). The replay shows what the render will be.
export let POLISH = true; export const setPolish = on => { POLISH = on; dirtyG(); };
export function viewCuts(X, cut = 45, dstep = .3) { const c = []; for (let i = 1; i < X.length; i++) if (ang(X[i - 1], X[i]) > cut || Math.abs(X[i][4] - X[i - 1][4]) > dstep) c.push(i); return c; }
function savgol2(y, w) { // order 2, window w (odd); scipy mode 'interp': the edges use the polynomial of the first / last window
  const n = y.length, h = w >> 1, o = y.slice();
  const fitAt = (a, x) => { // least squares a0 + a1 t + a2 t² on y[a..a+w-1], t centred, evaluated at x (index)
    let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, T0 = 0, T1 = 0, T2 = 0; const c = a + h;
    for (let k = a; k < a + w; k++) { const t = k - c, t2 = t * t; S0++; S1 += t; S2 += t2; S3 += t2 * t; S4 += t2 * t2; T0 += y[k]; T1 += t * y[k]; T2 += t2 * y[k]; }
    const M = [[S0, S1, S2], [S1, S2, S3], [S2, S3, S4]], B = [T0, T1, T2];
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M), r = [0, 1, 2].map(j => det(M.map((row, i) => row.map((v, q) => q === j ? B[i] : v))) / D), t = x - c;
    return r[0] + r[1] * t + r[2] * t * t;
  };
  for (let i = 0; i < n; i++) o[i] = fitAt(Math.max(0, Math.min(n - w, i - h)), i);
  return o;
}
function gauss(x, s) { // scipy gaussian_filter1d(mode nearest, truncate 4) on x point-reflected by 3 s at both ends
  const n = x.length, k = Math.min(Math.floor(3 * s), n - 1); if (k <= 1) return x;
  const P = [...x.slice(1, k + 1).reverse().map(v => 2 * x[0] - v), ...x, ...x.slice(n - k - 1, n - 1).reverse().map(v => 2 * x[n - 1] - v)];
  const R = Math.floor(4 * s + .5), W = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), Ws = W.reduce((a, b) => a + b);
  const o = []; for (let i = k; i < k + n; i++) { let v = 0; for (let d = -R; d <= R; d++) v += W[d + R] * P[clamp(i + d, 0, P.length - 1)]; o.push(v / Ws); }
  return o;
}
// the heading's left-right bounce (28/12, = camera_solve.steady_heading): a dead band of ±6 % of the field (2–10°), run forwards
// and backwards and averaged (no lag in a pan, a bounce inside the band is gone, a turn settles at once), then a 0.1 s gaussian
function steadyHeading(h, fov) {
  const n = h.length; if (n < 8) return h;
  const B = fov.map(f => clamp(.06 * f, 2, 10));
  const run = (x, bb) => { const o = []; let c = x[0]; for (let i = 0; i < x.length; i++) { const d = x[i] - c; if (Math.abs(d) > bb[i]) c = x[i] - Math.sign(d) * bb[i]; o.push(c); } return o; };
  const f = run(h, B), r = run([...h].reverse(), [...B].reverse()).reverse();
  return gauss(f.map((v, i) => .5 * (v + r[i])), .1 * S.fps);
}
// v2.22 (= camera_solve.polish): a projection switch without a jump of direction (≤ 45°) is no longer a cut: direction smoothed
// across it, zoom eased, d morphed over 0.4 s (smoothstep centred on the switch) — the « saccade » of 008_s02 at 3.2 s
export function polish(X, dirS = .5, zoomS = .3) {
  let cuts = viewCuts(X); const w = Math.round(dirS * S.fps) | 1, sz = zoomS * S.fps;
  // 1–2 stray frames at the very start / end (a row left from another take) → the neighbour (= camera_solve.polish)
  if (cuts.length && cuts[0] <= 2) { for (let t = 0; t < cuts[0]; t++) X[t] = [...X[cuts[0]]]; cuts = cuts.slice(1); }
  if (cuts.length && X.length - cuts.at(-1) <= 2) { const c = cuts.at(-1); for (let t = c; t < X.length; t++) X[t] = [...X[c - 1]]; cuts = cuts.slice(0, -1); }
  const C = X.map(r => [...r]), sw = cuts.filter(c => ang(C[c - 1], C[c]) <= 45); cuts = cuts.filter(c => ang(C[c - 1], C[c]) > 45);
  for (const [a, b] of [0, ...cuts].map((c, i) => [c, i < cuts.length ? cuts[i] : X.length])) {
    const P = X.slice(a, b).map(r => [...r]); for (let t = 1; t < P.length; t++) P[t][0] = P[t - 1][0] + wrap(P[t][0] - P[t - 1][0]);
    if (b - a > w) for (const c of [0, 1, 2]) { const y = savgol2(P.map(r => r[c]), w); P.forEach((r, t) => { r[c] = y[t]; }); }
    { const hh = steadyHeading(P.map(r => r[0]), X.slice(a, b).map(r => r[3])); P.forEach((r, t) => { r[0] = hh[t]; }); }
    const z = gauss(P.map(r => Math.log(Math.max(1, r[3]))), sz); P.forEach((r, t) => { r[3] = Math.exp(z[t]); r[0] = wrap(r[0]); r[1] = clamp(r[1], -90, 90); });
    for (let t = 0; t < P.length; t++) X[a + t] = P[t];
  }
  const h = Math.round(.4 * S.fps / 2);
  for (const c of sw) {
    const a = Math.max(0, ...cuts.filter(x => x <= c)), b = Math.min(X.length, ...cuts.filter(x => x > c));
    const i0 = Math.max(a, c - h), i1 = Math.min(b, c + h), d0 = C[c - 1][4], d1 = C[c][4];
    for (let i = i0; i < i1; i++) X[i][4] = d0 + (d1 - d0) * ease((i - i0 + .5) / (i1 - i0));
  }
  return X;
}
// keys from v1 files (no key UI in v2): they still steer the replay and the render
const keyAim = k => k.aim ? { hdg: +k.aim.hdg, pitch: +k.aim.pitch } : { hdg: +k.hdg, pitch: +k.pitch };
function manualAt(f) {
  const K = S.keys; if (!K.length) return null;
  let a = null, b = null;
  for (const k of K) { if (k.frame <= f) a = k; else { b = k; break; } }
  a = a || b; b = b || a;
  const t = a === b ? 0 : ease((f - a.frame) / (b.frame - a.frame)), L = (x, y) => x + (y - x) * t;
  const A = keyAim(a), B = keyAim(b), T = unsph(slerp(sph(A.hdg, A.pitch), sph(B.hdg, B.pitch), t));
  const oh = L(wrap(a.hdg - A.hdg), wrap(b.hdg - B.hdg)), op = L(a.pitch - A.pitch, b.pitch - B.pitch);
  return { hdg: wrap(T.hdg + oh), pitch: clamp(T.pitch + op, -90, 90), roll: L(+a.roll || 0, +b.roll || 0), fov: L(+a.fov, +b.fov), d: L(+a.d, +b.d) };
}
function manualWeight(f) { let m = 0; for (const k of S.keys) { const s = Math.abs(f - k.frame) / S.fps; m = Math.max(m, s <= .3 ? 1 : s >= 1.5 ? 0 : 1 - ease((s - .3) / 1.2)); } return m; }
export function solveAt(f) {
  const man = manualAt(f), g = gs(f);
  if (!g) return man;
  const gv = { hdg: g[0], pitch: g[1], roll: g[2], fov: g[3], d: g[4] };
  if (!man || !(G_SM > 0)) return gv; // 28/12: where it is recorded, the recording plays as it is (= camera_solve exact)
  const m = manualWeight(f), L = (x, y) => x + (y - x) * m;
  return { hdg: wrap(gv.hdg + wrap(man.hdg - gv.hdg) * m), pitch: L(gv.pitch, man.pitch), roll: L(gv.roll, man.roll), fov: L(gv.fov, man.fov), d: L(gv.d, man.d) };
}
export const hasTrack = () => S.keys.length > 0 || recFrames().length > 0;

function fill(a, b) { // frames skipped while recording (slow display): straight line between the two
  const ra = S.G[a], rb = S.G[b]; if (!ra || !rb || b - a < 2 || b - a > 15) return;
  for (let f = a + 1; f < b; f++) { const t = (f - a) / (b - a); S.G[f] = ra.map((v, i) => i === 0 ? wrap(v + wrap(rb[0] - v) * t) : v + (rb[i] - v) * t); }
}
export function recTick(now) { // called every screen frame
  if (S.rec) {
    const f = shownFrame(); // the frame on screen while playing: the take matches the image the view was aimed on
    if (S.recWait && (f === S.recWait.f || now - S.recWait.t > 2000)) S.recWait = null;
    if (!seeking() && !S.recWait) {
      const v = S.fvs; S.G[f] = [v.hdg, v.pitch, v.roll, v.fov, v.d];
      if (f !== S.recF) { if (S.recF >= 0 && f > S.recF) fill(S.recF, f); S.recF = f; }
      S.recTake = S.recTake ? { a: Math.min(S.recTake.a, f), b: Math.max(S.recTake.b, f) } : { a: f, b: f };
      S.GS = null;
    }
  }
  const RR = S.replayRun; // RELECTURE: at the end of the passage, pause there → LIBRE
  if (RR && S.replay && !S.recLoop && playing() && !seeking() && frame() >= RR.b) { play(false); leaveReplay('Fin de l’enregistrement : vue libre (12 : relire, bougez + 11 : enregistrer)'); }
  const L = S.recLoop;
  if (L && playing() && !seeking()) { // the take in a loop; going elsewhere (timeline, arrows) ends it
    const f = frame(), busy = now - L.t < 800;
    if (!busy && (f > L.b + 10 || f < L.a - 10)) { S.recLoop = null; emit('mode'); }
    else if (!busy && (f >= L.b || f < L.a)) { jump(L.a); L.t = now; }
  }
}
export function recToggle(on = !S.rec) {
  const cont = on && (S.recAsk || S.recLoop) && S.recTake ? S.recTake.b : null; // Rec again right after a take: continue it from its end
  if (on && S.recAsk) recAnswer(true, true);
  S.recLoop = null; S.replay = false;
  S.recWait = cont != null ? { f: cont, t: performance.now() } : null;
  if (cont != null) { if (playing()) play(false); seek(cont); const g = S.G[cont]; if (g) fvSet({ hdg: g[0], pitch: g[1], roll: g[2], fov: g[3], d: g[4] }); }
  S.rec = on; S.recF = -1;
  if (on) { S.recSnap = S.G.slice(); S.recTake = null; emit('chip', cont != null ? `REC : suite de la prise depuis ${fmt(cont)}` : 'REC : le Viseur reste au centre ; lecture : gaz, pavé 0 ou Espace'); }
  else {
    S.recAsk = true;
    if (S.recTake && S.recTake.b > S.recTake.a) { // the take plays in a loop, the view on the recorded track
      S.recLoop = { a: S.recTake.a, b: S.recTake.b, t: performance.now() }; S.replay = true; S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0];
      seek(S.recLoop.a); play(true);
    } else if (playing()) play(false);
  }
  dirtyG(); emit('mode');
}
export function recAnswer(keep, quiet) { // after Rec: keep the take, or give the track back as it was → LIBRE, paused
  if (!S.recAsk) return; S.recAsk = false;
  if (!keep && S.recSnap) { S.G = S.recSnap; S.recTake = null; }
  if (S.recLoop) { S.recLoop = null; S.replay = false; S.replayRun = null; if (playing()) play(false); if (keep && S.recTake) seek(S.recTake.b); } // kept: on its last frame (Rec continues from there)
  S.recSnap = null; dirtyG(); emit('save'); emit('mode');
  if (!quiet) emit('chip', keep ? 'Prise gardée' : 'Prise annulée');
}
// ---------- RELECTURE (12 outside a take): the passage under the playhead (else the next one, else the last) from its start ----------
export function runPlay(run) {
  const R = runs(); if (!R.length) { emit('chip', 'Rien d’enregistré à relire'); return; }
  const f = frame(), r = run || runHere() || R.find(x => x.a > f) || R.at(-1), k = R.findIndex(x => x.a === r.a);
  S.replay = true; S.replayRun = { a: r.a, b: r.b }; S.recLoop = null; S.trk = null; S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0]; S.proj = null; S.projN = null;
  seek(r.a); play(true);
  emit('chip', `▶ Relecture de l’enregistrement ${k + 1} / ${R.length} (${fmt(r.a)} → ${fmt(r.b)}) · bougez pour réenregistrer par-dessus`); emit('mode');
}
export function leaveReplay(why) { // RELECTURE → LIBRE (the view stays where the recording was)
  if (!S.replay || S.recLoop) return; S.replay = false; S.replayRun = null; if (why) emit('chip', why); emit('mode');
}
export function punchIn() { // RELECTURE + a move: Rec starts here, from the recorded view, over the old frames (Garder ? at the end)
  if (!S.replay || S.recLoop || S.rec) return false;
  const f = frame(); S.replay = false; S.replayRun = null; recToggle(true);
  emit('chip', `● REC par-dessus depuis ${fmt(f)} · 11 : arrêter · 12 : arrêter et garder`); return true;
}
export function replayToggle() { // SE: replay the recording; again = pause / resume (also in the take's loop), the view stays on it
  if (S.rec) recToggle(false);
  if (S.replay) { play(); emit('chip', playing() ? '▶ Relecture de l’enregistrement' : '⏸ Relecture en pause (la vue reste sur l’enregistrement)'); return; }
  const fr = [...S.keys.map(k => k.frame), ...recFrames()];
  if (!fr.length) { emit('chip', 'Rien d’enregistré à relire'); return; }
  const a = Math.min(...fr), b = Math.max(...fr), f = frame();
  S.replay = true; S.trk = null; S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0]; S.proj = null; S.projN = null;
  seek(f >= a && f < b - 5 ? f : a); play(true); emit('chip', '▶ Relecture de l’enregistrement'); emit('mode');
}
export function runs() { // the recorded passages [{a, b}], in order (a hole > 15 frames splits them)
  const fs = recFrames().sort((x, y) => x - y), R = [];
  for (const f of fs) { const r = R.at(-1); if (r && f - r.b <= 15) r.b = f; else R.push({ a: f, b: f }); }
  return R;
}
let nav = null; // where the last ST / 8 went: the next press goes on from there (even while it plays)
export function runNav(dir) { // ST (dir −1): start of this passage, again = start of the previous one…, then the start of the sequence
  // 8 (dir +1): end of this passage, again = end of the next one…, then the end of the sequence. Playing: it goes on playing from there (not from the very end); paused: it stays paused on that frame.
  if (S.replay && !S.recLoop) leaveReplay(); // ST / 8 in RELECTURE: back to LIBRE, then go
  const R = runs(), now = performance.now(), f = frame(), end = S.N - 1;
  const recent = nav && nav.dir === dir && now - nav.t < 4000 && f >= nav.f && f <= nav.f + Math.round((now - nav.t) / 1000 * S.fps * 4) + 5;
  const T = dir < 0 ? [0, ...R.map(r => r.a)] : [...R.map(r => r.b), end];
  let t, i;
  if (dir < 0) { const ref = recent ? nav.f : f - 2; i = T.findLastIndex(x => x < ref); t = i < 0 ? 0 : T[i]; }
  else { const ref = recent ? nav.f : f + 2; i = T.findIndex(x => x > ref); t = i < 0 ? end : T[i]; }
  t = Math.max(0, Math.min(end, t)); nav = { f: t, t: now, dir };
  const k = R.findIndex(r => (dir < 0 ? r.a : r.b) === t);
  const was = playing(); seek(t); if (was && t < end) play(true); // paused → stays paused (28/12)
  emit('chip', k >= 0 ? `${dir < 0 ? '⏮ Début' : '⏭ Fin'} de l’enregistrement ${k + 1} / ${R.length} · ${fmt(R[k].a)} → ${fmt(R[k].b)}`
    : dir < 0 ? '⏮ Début de la séquence' : '⏭ Fin de la séquence');
}
export const recStart = () => runNav(-1);
export const runHere = (f = frame()) => S.G[f] ? runAt(f) : null; // the passage under the playhead (for 12 held)
export function runAt(f) { // the recorded run (no hole > 15 frames) around frame f
  if (!S.G[f]) { let best = null; for (let d = 1; d <= 3; d++) { if (S.G[f - d]) { best = f - d; break; } if (S.G[f + d]) { best = f + d; break; } } if (best == null) return null; f = best; }
  let a = f, b = f;
  for (let g = 0, i = a - 1; i >= 0 && g <= 15; i--) { if (S.G[i]) { a = i; g = 0; } else g++; }
  for (let g = 0, i = b + 1; i < S.N && g <= 15; i++) { if (S.G[i]) { b = i; g = 0; } else g++; }
  return { a, b };
}
export function runDelete(a, b) { for (let f = a; f <= b; f++) delete S.G[f]; S.G = S.G.slice(); dirtyG(); emit('save'); emit('chip', `Passage ${fmt(a)} → ${fmt(b)} supprimé`); }
// v2.43: change one thing over a whole recorded run, every frame a..b, without touching the rest: fov → G[f][3],
// projection → G[f][4] (d), tracking → G[f][0..1] (the 🎯 target's direction; where it has none, the recorded one stays).
// Returns the rows as they were (for Undo).
export function runEdit(a, b, what, v) {
  const old = {}; let k = 0;
  for (let f = a; f <= b; f++) { const g = S.G[f]; if (!g) continue; old[f] = g.slice(); const n = g.slice();
    if (what === 'fov') n[3] = v; else if (what === 'proj') n[4] = v;
    else if (what === 'trk') { const t = trkTarget(f, v); if (!t) continue; n[0] = t.hdg; n[1] = t.pitch; }
    S.G[f] = n; k++; }
  S.G = S.G.slice(); dirtyG(); emit('save'); return { old, k };
}
export function runRestore(old) { for (const f in old) S.G[f] = old[f]; S.G = S.G.slice(); dirtyG(); emit('save'); }
export const viseurCentre = () => viewToAim(0, 0);
