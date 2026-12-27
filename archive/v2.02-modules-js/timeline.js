// timeline: time ruler, movement (G-forces), the recording (green stripe: click = select a run), annotations (drag to move)
import { S, emit, fmt, val } from './state.js';
import { $, css, fit } from './util.js';
import { frame, seek } from './video.js';
import { runAt, runDelete, replayToggle } from './rec.js';
import { KCOL, edit, setNote } from './notes.js';

const c = $('tlc');
const ROWS = [[0, 18], [18, 48], [48, 66], [66, 96]]; // ruler, movement, recording, annotations (CSS px, same grid as the labels)
let W = 1, H = 1, drag = null, mov = null;
const fx = f => (f + .5) / S.N * W, xf = x => Math.max(0, Math.min(S.N - 1, Math.floor(x / W * S.N)));
const col = k => k.startsWith('--') ? css(k) : k;
function movement() { // |G| horizontal, smoothed a little, normalised
  if (mov) return mov; const a = [];
  for (let f = 0; f < S.N; f++) a[f] = Math.hypot(val(f, 'g_side'), val(f, 'g_fwd'));
  const m = Math.max(.2, ...a); return mov = a.map(v => v / m);
}
export function draw() {
  if (!S.D || S.viewer) return;
  const [x, w, h] = fit(c); W = w; H = h; x.clearRect(0, 0, w, h);
  const sc = h / 96, Y = r => ROWS[r].map(v => v * sc);
  // ruler: a tick every second
  let [a, b] = Y(0); x.fillStyle = css('--line');
  for (let s = 0; s * S.fps < S.N; s++) x.fillRect(fx(s * S.fps), a + 2, 1, b - a - 4);
  x.fillStyle = css('--mute'); x.font = '10px "JetBrains Mono",monospace'; x.textBaseline = 'middle';
  x.textAlign = 'left'; x.fillText('0 s', 3, (a + b) / 2); x.textAlign = 'right'; x.fillText((S.N / S.fps).toFixed(1).replace('.', ',') + ' s', w - 3, (a + b) / 2);
  // movement
  [a, b] = Y(1); const M = movement(); x.strokeStyle = css('--view'); x.lineWidth = 1.5; x.beginPath();
  for (let px = 0; px <= w; px += 2) { const f = xf(px); const y = b - 4 - M[f] * (b - a - 8); px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke();
  // recording: green where something is recorded, red for the take being recorded
  [a, b] = Y(2); const yb = (a + b) / 2 - 5; x.fillStyle = css('--soft'); x.fillRect(0, yb, w, 10);
  const run = (f0, f1, cl) => { x.fillStyle = cl; x.fillRect(fx(f0) - W / S.N / 2, yb, Math.max(2, (f1 - f0 + 1) * W / S.N), 10); };
  const green = css('--up'), red = css('--trv');
  for (let f = 0; f < S.N;) { if (!S.G[f]) { f++; continue; } let g = f; while (g + 1 < S.N && S.G[g + 1]) g++; run(f, g, green); f = g + 1; }
  if (S.rec && S.recTake) run(S.recTake.a, S.recTake.b, red);
  for (const k of S.keys) { x.fillStyle = css('--ink'); x.fillRect(fx(k.frame) - 1, yb - 2, 2, 14); } // v1 keys: thin marks
  if (S.sel) { x.strokeStyle = css('--trv'); x.setLineDash([4, 3]); x.lineWidth = 1.5; x.strokeRect(fx(S.sel.a) - 2, yb - 3, fx(S.sel.b) - fx(S.sel.a) + 4, 16); x.setLineDash([]); }
  // annotations
  [a, b] = Y(3); const ya = a + 4, ha = b - a - 8;
  for (const n of S.notes) {
    const k = KCOL[n.kind] ? n.kind : 'text', cl = col(KCOL[k]);
    if (k === 'cut') { const x0 = fx(n.frame), x1 = fx(n.frame2 ?? n.frame); x.globalAlpha = .2; x.fillStyle = cl; x.fillRect(x0, ya, x1 - x0, ha); x.globalAlpha = 1; x.strokeStyle = cl; x.lineWidth = 1; x.strokeRect(x0 + .5, ya + .5, x1 - x0, ha); x.fillStyle = css('--ink'); x.font = '10px Inter,sans-serif'; x.textAlign = 'left'; if (x1 - x0 > 34) x.fillText('Coupe', x0 + 4, ya + ha / 2); }
    else if (k === 'transition') { x.fillStyle = cl; x.beginPath(); x.arc(fx(n.frame), ya + ha / 2, ha / 2, 0, 7); x.fill(); }
    else { x.fillStyle = cl; x.fillRect(fx(n.frame) - 1.5, ya, 3, ha); }
  }
  // playhead
  x.fillStyle = css('--acc'); x.fillRect(fx(frame()) - 1, 0, 2, h);
}
function noteAt(px, f) {
  let best = null, bd = 8;
  for (const n of S.notes) {
    if (n.kind === 'cut' && f >= n.frame && f <= (n.frame2 ?? n.frame)) return n;
    const d = Math.abs(fx(n.frame) - px); if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function selShow() {
  const s = S.sel; $('selBar').hidden = !s;
  if (s) $('selTxt').textContent = `Passage enregistré img ${s.a} → ${s.b} (${fmt(s.a)} → ${fmt(s.b)})`;
  emit('changed');
}
export function init() {
  c.addEventListener('pointerdown', e => {
    if (!S.D) return;
    const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = (e.clientY - r.top) / r.height * 96, f = xf(px);
    try { c.setPointerCapture(e.pointerId); } catch {}
    if (py >= ROWS[2][0] - 4 && py < ROWS[2][1] + 4) { // the green stripe: select the run under the click
      const run = runAt(f); S.sel = run; selShow(); seek(run ? Math.max(run.a, Math.min(run.b, f)) : f);
      if (!run) emit('chip', 'Rien d’enregistré ici'); drag = { scrub: !run }; return;
    }
    if (py >= ROWS[3][0]) { const n = noteAt(px, f); if (n) { drag = { note: n, f0: f, orig: { ...n }, moved: false }; return; } }
    drag = { scrub: true }; seek(f);
  });
  c.addEventListener('pointermove', e => {
    if (!drag) return; const r = c.getBoundingClientRect(), f = xf(e.clientX - r.left);
    if (drag.note) { const d = f - drag.f0; if (d) drag.moved = true; const o = drag.orig, n = drag.note; n.frame = Math.max(0, Math.min(S.N - 1, o.frame + d)); if (o.frame2 != null) n.frame2 = Math.max(0, Math.min(S.N - 1, o.frame2 + d)); draw(); return; }
    if (drag.scrub && f !== frame()) seek(f);
  });
  const up = () => { const d = drag; drag = null; if (d?.note) { if (d.moved) setNote(d.note); else { seek(d.note.frame); edit(d.note); } } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('dblclick', e => { const r = c.getBoundingClientRect(); if ((e.clientY - r.top) / r.height * 96 >= ROWS[3][0]) { seek(xf(e.clientX - r.left)); edit(null); } });
  $('selClose').onclick = () => { S.sel = null; selShow(); };
  $('selPlay').onclick = () => { const s = S.sel; if (!s) return; S.replay = false; seek(s.a); replayToggle(); };
  $('selDel').onclick = () => { const s = S.sel; if (!s) return; if (!confirm(`Supprimer le passage enregistré img ${s.a} → ${s.b} (${s.b - s.a + 1} images) ?`)) return; runDelete(s.a, s.b); S.sel = null; selShow(); };
}
export const resetCache = () => { mov = null; };
