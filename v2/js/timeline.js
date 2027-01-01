// timeline: time ruler, movement (G-forces), the recording (green stripe: click = select a run), the comment lines
// (v2.36: one per S.lanes, « + » adds one; drag a comment to move it, double click = new comment on that line;
// v2.40: click-drag on an empty part of a line = a comment over that passage)
import { S, emit, fmt, val } from './state.js';
import { $, css, fit, esc } from './util.js';
import { frame, seek } from './video.js';
import { runAt, runDelete, runPlay, leaveReplay, runEdit, runRestore } from './rec.js';
import { edit, setNote, laneOf, shown, addLane, renameLane, delLane, draft, formRange, setFormRange, select, deselect, snap, REC } from './notes.js';
import * as undo from './undo.js';
import { on } from './state.js';
import { PRE, PROJN } from './view.js';
import { TRK, trkHas } from './track.js';
import { t as tr } from './i18n.js';
import * as tags from './tags.js';

const c = $('tlc');
const BASE = [[0, 18], [18, 48], [48, 66]]; // ruler, movement, recording, then one row of 18 per comment line, like the recording (units, same grid as the labels)
let ROWS = BASE, U = 96, W = 1, H = 1, drag = null, mov = null;
const laneRow = i => 3 + i;
// v2.44: the Time and Motion rows can be hidden (▴ on the Recording label; localStorage atelier360v2:tlHide)
let hideTM = false; try { hideTM = localStorage.getItem('atelier360v2:tlHide') === '1'; } catch {}
export function layout() { // the rows and the labels for the current comment lines; the timeline grows by one row per line
  const r0 = hideTM ? 18 : 48, top = r0 + 18; ROWS = hideTM ? [[0, 0], [0, 0], [0, 18]] : BASE;
  ROWS = [...ROWS, ...S.lanes.map((l, i) => [top + 18 * i, top + 18 + 18 * i])]; U = top + 18 * S.lanes.length;
  $('tl').style.height = Math.round(20 + U * 110 / 96) + 'px';
  const L = $('tlLabs'); L.style.gridTemplateRows = ROWS.map(r => (r[1] - r[0]) + 'fr').join(' ');
  L.innerHTML = `<span class="lab${hideTM ? ' gone' : ''}">Temps</span><span class="lab${hideTM ? ' gone' : ''}">Mouvement</span><span class="lab recLab">Enregistrement<button class="tmT" type="button" title="${hideTM ? 'Montrer les lignes Temps et Mouvement' : 'Cacher les lignes Temps et Mouvement'}">${hideTM ? '▾' : '▴'}</button></span>` + S.lanes.map((l, i) =>
    `<span class="lane${(S.lane || S.lanes[0].id) === l.id ? ' cur' : ''}" data-lane="${esc(l.id)}" title="Clic : ligne courante (N y annote) · double clic : renommer"><span class="lab ln">${esc(l.name)}</span>`
    + (S.lanes.length > 1 ? `<button class="lx" type="button" data-x="${esc(l.id)}" title="Supprimer cette ligne">✕</button>` : '')
    + (i === S.lanes.length - 1 ? `<button class="la" type="button" title="Ajouter une ligne de commentaires">＋</button>` : '') + '</span>').join('');
}
function laneEdit(id) {
  const sp = $('tlLabs').querySelector(`[data-lane="${CSS.escape(id)}"] .ln`); if (!sp) return;
  const l = S.lanes.find(l => l.id === id), inp = document.createElement('input'); inp.value = l.name; inp.className = 'lnIn'; sp.replaceWith(inp); inp.focus(); inp.select();
  let done = false; const end = ok => { if (done) return; done = true; if (ok) renameLane(id, inp.value); else layout(); };
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); }; inp.onblur = () => end(true);
}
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
  const sc = h / U, Y = r => ROWS[r].map(v => v * sc);
  // ruler: a tick every second
  let [a, b] = Y(0); x.fillStyle = css('--line');
  if (!hideTM) for (let s = 0; s * S.fps < S.N; s++) x.fillRect(fx(s * S.fps), a + 2, 1, b - a - 4);
  x.fillStyle = css('--mute'); x.font = '10px "JetBrains Mono",monospace'; x.textBaseline = 'middle';
  if (!hideTM) { x.textAlign = 'left'; x.fillText('0 s', 3, (a + b) / 2); x.textAlign = 'right'; x.fillText((S.N / S.fps).toFixed(1).replace('.', ',') + ' s', w - 3, (a + b) / 2);
  // movement
  [a, b] = Y(1); const M = movement(); x.strokeStyle = css('--view'); x.lineWidth = 1.5; x.beginPath();
  for (let px = 0; px <= w; px += 2) { const f = xf(px); const y = b - 4 - M[f] * (b - a - 8); px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); }
  // recording: green where something is recorded, red for the take being recorded
  [a, b] = Y(2); const yb = (a + b) / 2 - 5; x.fillStyle = css('--soft'); x.fillRect(0, yb, w, 10);
  const run = (f0, f1, cl) => { x.fillStyle = cl; x.fillRect(fx(f0) - W / S.N / 2, yb, Math.max(2, (f1 - f0 + 1) * W / S.N), 10); };
  const green = css('--up'), red = css('--trv');
  for (let f = 0; f < S.N;) { if (!S.G[f]) { f++; continue; } let g = f; while (g + 1 < S.N && S.G[g + 1]) g++; run(f, g, green); f = g + 1; }
  if (S.rec && S.recTake) run(S.recTake.a, S.recTake.b, red);
  for (const k of S.keys) { x.fillStyle = css('--ink'); x.fillRect(fx(k.frame) - 1, yb - 2, 2, 14); } // v1 keys: thin marks
  // v2.43: selection outlines tight on the rectangle (no gap); red = a recorded run, ink = a comment, blue = the comment being written
  const box = (f0, f1, y, cl) => { const x0 = fx(f0) - W / S.N / 2, ww = Math.max(3, (f1 - f0 + 1) * W / S.N); x.strokeStyle = cl; x.setLineDash([4, 3]); x.lineWidth = 1.5; x.strokeRect(x0 - .75, y - .75, ww + 1.5, 11.5); x.setLineDash([]); };
  if (S.sel) box(S.sel.a, S.sel.b, yb, css('--trv'));
  // comment lines (v2.42): the same 10 px strip as the recording; a passage = a solid rectangle like a recorded run
  // (colour of its first tag), one image = a 3 px mark; the text inside the rectangle or after the mark.
  // v2.44: the comment whose form is open is drawn where the form says (live, blue outline); lane 'rec' = on the Recording row, inside the run
  const fr = formRange(), V = S.notes.map(n => fr && n.id === fr.id ? { ...n, frame: fr.a, frame2: fr.b, lane: fr.lane } : n);
  if (fr?.isNew) V.push({ id: fr.id, frame: fr.a, frame2: fr.b, lane: fr.lane, text: '', draft: true });
  const rowOf = lane => { if (lane === REC) return yb; const i = S.lanes.findIndex(l => l.id === lane); if (i < 0) return null; [a, b] = Y(laneRow(i)); return (a + b) / 2 - 5; };
  S.lanes.forEach((l, i) => { [a, b] = Y(laneRow(i)); const ys = (a + b) / 2 - 5, cur = (S.lane || S.lanes[0].id) === l.id;
    x.fillStyle = css('--soft'); x.fillRect(0, ys, w, 10);
    if (cur && S.lanes.length > 1) { x.strokeStyle = css('--line'); x.lineWidth = 1; x.strokeRect(.5, ys - .5, w - 1, 11); } });
  for (const lane of [REC, ...S.lanes.map(l => l.id)]) {
    const ys = rowOf(lane), L = V.filter(n => laneOf(n) === lane).sort((p, q) => p.frame - q.frame), onRec = lane === REC;
    L.forEach((n, j) => {
      const cl = n.draft ? css('--view') : tags.noteColor(n) || (onRec ? '#ffffff' : css('--mute'));
      const x0 = fx(n.frame) - W / S.N / 2, x1 = n.frame2 != null ? fx(n.frame2) + W / S.N / 2 : x0 + 3;
      x.globalAlpha = n.draft ? .45 : shown(n) ? 1 : .18; x.fillStyle = cl;
      if (onRec) { x.fillRect(x0, ys, Math.max(3, x1 - x0), 2); x.fillRect(x0, ys + 8, Math.max(3, x1 - x0), 2); } // on the green: a band of its colour above and below
      else x.fillRect(x0, ys, Math.max(3, x1 - x0), 10);
      const nx = j + 1 < L.length ? fx(L[j + 1].frame) - 4 : w - 2, inside = n.frame2 != null && x1 - x0 > 24;
      const tx = inside ? x0 + 4 : x1 + 4, room = (inside ? Math.min(x1, nx) : nx) - tx - 2;
      if (room > 14 && n.text) { x.font = '10px Inter,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = inside || onRec ? '#fff' : css('--ink');
        let t = n.text; if (x.measureText(t).width > room) { while (t.length > 1 && x.measureText(t + '…').width > room) t = t.slice(0, -1); t += '…'; }
        x.fillText(t, tx, ys + 5.5); }
      x.globalAlpha = 1;
      if (fr?.id === n.id) { box(n.frame, n.frame2 ?? n.frame, ys, css('--view'));
        if (n.draft && n.frame2 != null) { x.fillStyle = css('--ink'); x.font = '10px Inter,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`${n.frame2 - n.frame + 1} img`, x1 + 4, ys + 5); } }
      else if (S.noteSel === n.id) box(n.frame, n.frame2 ?? n.frame, ys, css('--ink'));
    });
  }
  // raccord: the cut between the two clips, across every row, with their names on the ruler
  if (S.join) { const xc = fx(S.join.na) - W / S.N / 2; x.fillStyle = css('--acc'); x.globalAlpha = .9; x.fillRect(xc - 1, 0, 2, h); x.globalAlpha = 1;
    [a, b] = Y(0); x.font = '600 10px Inter,sans-serif'; x.textBaseline = 'middle';
    x.textAlign = 'right'; x.fillText(S.join.a + ' ◀', xc - 5, (a + b) / 2); x.textAlign = 'left'; x.fillText('▶ ' + S.join.b, xc + 5, (a + b) / 2); }
  // a passage being drawn (click-drag on a comment line)
  if (drag?.make && drag.f1 !== drag.f0) { const i = S.lanes.findIndex(l => l.id === drag.make); [a, b] = Y(laneRow(i)); const x0 = fx(Math.min(drag.f0, drag.f1)), x1 = fx(Math.max(drag.f0, drag.f1));
    const ys = (a + b) / 2 - 5; x.fillStyle = css('--view'); x.globalAlpha = .45; x.fillRect(x0, ys, x1 - x0, 10); x.globalAlpha = 1;
    x.fillStyle = css('--ink'); x.font = '10px Inter,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`${Math.abs(drag.f1 - drag.f0) + 1} img`, x1 + 4, (a + b) / 2); }
  // playhead
  x.fillStyle = css('--acc'); x.fillRect(fx(frame()) - 1, 0, 2, h);
}
function noteAt(px, f, lane) {
  let best = null, bd = 8;
  for (const n of S.notes) {
    if (laneOf(n) !== lane) continue;
    if (n.frame2 != null && f >= n.frame && f <= n.frame2) return n;
    const d = Math.abs(fx(n.frame) - px); if (d < bd) { bd = d; best = n; }
  }
  return best;
}
// v2.42: the left / right edge of a passage comment (within 5 px): dragging it resizes the passage
function edgeAt(px, lane) {
  let best = null, bd = 6;
  for (const n of S.notes) {
    if (laneOf(n) !== lane || n.frame2 == null) continue;
    const x0 = fx(n.frame) - W / S.N / 2, x1 = fx(n.frame2) + W / S.N / 2;
    for (const [e, x] of [['a', x0], ['b', x1]]) { const d = Math.abs(px - x); if (d < bd) { bd = d; best = { n, e }; } }
  }
  return best;
}
function selShow() {
  const s = S.sel; $('selBar').hidden = $('selEd').hidden = !s; // v2.46: in the Recordings menu, under the run, its settings open with it
  if (s) { deselect(); $('selTxt').textContent = `Passage enregistré img ${s.a} → ${s.b} (${fmt(s.a)} → ${fmt(s.b)})`;
    const g = S.G[s.a]; if (g && document.activeElement !== $('seFov')) $('seFov').value = Math.round(g[3]);
    $('seProj').value = ''; $('seTrk').innerHTML = `<option value="">${esc(tr('suivi…'))}</option>` + TRK.filter(([m]) => trkHas(m)).map(([m, n]) => `<option value="${m}">🎯 ${esc(tr(n))}</option>`).join(''); }
  emit('changed');
}
export function init() {
  c.addEventListener('pointerdown', e => {
    if (!S.D) return;
    const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = (e.clientY - r.top) / r.height * U, f = xf(px);
    try { c.setPointerCapture(e.pointerId); } catch {}
    // v2.44: the rectangle of the comment being written / edited: drag it (middle) or its edges, before or after typing the text
    const fr = formRange();
    if (fr) { const onRow = fr.lane === REC ? py >= ROWS[2][0] - 4 && py < ROWS[2][1] + 4 : laneAtY(py) === S.lanes.findIndex(l => l.id === fr.lane);
      const x0 = fx(fr.a) - W / S.N / 2, x1 = fr.b != null ? fx(fr.b) + W / S.N / 2 : x0 + 3;
      if (onRow && px >= x0 - 6 && px <= x1 + 6) { const edge = fr.b != null && Math.abs(px - x0) < 6 ? 'a' : fr.b != null && Math.abs(px - x1) < 6 ? 'b' : null;
        drag = { form: true, edge, f0: f, orig: fr }; return; } }
    if (py >= ROWS[2][0] - 4 && py < ROWS[2][1] + 4) { // the green stripe: select the run under the click
      const run = runAt(f); S.sel = run; selShow(); seek(run ? Math.max(run.a, Math.min(run.b, f)) : f);
      if (!run) emit('chip', 'Rien d’enregistré ici'); drag = { scrub: !run }; return;
    }
    const li = laneAtY(py);
    if (li >= 0) { const id = S.lanes[li].id; if (S.lane !== id) { S.lane = id; layout(); draw(); }
      const ed = edgeAt(px, id); if (ed) { drag = { note: ed.n, edge: ed.e, f0: f, orig: { ...ed.n }, moved: false, before: snap() }; return; }
      const n = noteAt(px, f, id); if (n) { drag = { note: n, f0: f, orig: { ...n }, moved: false, before: snap() }; return; } }
    deselect(); drag = { scrub: true, ...(li >= 0 ? { make: S.lanes[li].id, f0: f, f1: f } : {}) }; leaveReplay(); seek(f);
  });
  c.addEventListener('pointermove', e => {
    if (!drag) { // hover: a resize cursor on the edges of a passage comment
      if (!S.D) return; const r = c.getBoundingClientRect(), li = laneAtY((e.clientY - r.top) / r.height * U);
      c.style.cursor = li >= 0 && edgeAt(e.clientX - r.left, S.lanes[li].id) ? 'ew-resize' : ''; return; }
    const r = c.getBoundingClientRect(), f = xf(e.clientX - r.left);
    if (drag.form) { const o = drag.orig, d = f - drag.f0, cl = v => Math.max(0, Math.min(S.N - 1, v));
      if (drag.edge === 'a') setFormRange(Math.min(cl(o.a + d), o.b - 1), o.b);
      else if (drag.edge === 'b') setFormRange(o.a, Math.max(cl(o.b + d), o.a + 1));
      else { const len = (o.b ?? o.a) - o.a, a0 = Math.max(0, Math.min(S.N - 1 - len, o.a + d)), li = laneAtY((e.clientY - r.top) / r.height * U);
        setFormRange(a0, o.b != null ? a0 + len : null, li >= 0 ? S.lanes[li].id : null); }
      const q = formRange(); if (q) seek(drag.edge === 'b' ? q.b : q.a); draw(); return; }
    if (drag.edge) { const n = drag.note, o = drag.orig, g = Math.max(0, Math.min(S.N - 1, f));
      if (drag.edge === 'a') n.frame = Math.min(g, o.frame2 - 1); else n.frame2 = Math.max(g, o.frame + 1);
      if (n.frame !== o.frame || n.frame2 !== o.frame2) drag.moved = true; seek(drag.edge === 'a' ? n.frame : n.frame2); draw(); return; }
    if (drag.note) { const d = f - drag.f0; if (d) drag.moved = true; const o = drag.orig, n = drag.note; n.frame = Math.max(0, Math.min(S.N - 1, o.frame + d)); if (o.frame2 != null) n.frame2 = Math.max(0, Math.min(S.N - 1, o.frame2 + d));
      const li = laneAtY((e.clientY - r.top) / r.height * U); if (li >= 0 && S.lanes[li].id !== n.lane) { n.lane = S.lanes[li].id; drag.moved = true; S.lane = n.lane; layout(); } // v2.43: onto another line
      draw(); return; }
    if (drag.make) { drag.f1 = f; draw(); }
    if (drag.scrub && f !== frame()) seek(f);
  });
  const up = () => { const d = drag; drag = null; if (d?.form) { draw(); return; } if (d?.note) { if (d.moved) { setNote(d.note, d.before); select(d.note.id, true); } else select(d.note.id); } // v2.43: a click selects (double click edits)
    if (d?.make && Math.abs(d.f1 - d.f0) >= 2) { const a = Math.min(d.f0, d.f1), b = Math.max(d.f0, d.f1); seek(a); edit(null, d.make, [a, b]); }
    if (d?.make) draw(); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('dblclick', e => { const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = (e.clientY - r.top) / r.height * U, li = laneAtY(py);
    if (py >= ROWS[2][0] - 4 && py < ROWS[2][1] + 4) { const n = noteAt(px, xf(px), REC); if (n) { seek(n.frame); edit(n); } return; } // v2.44: a comment on a run
    if (li < 0) return;
    const n = noteAt(px, xf(px), S.lanes[li].id); if (n) { seek(n.frame); edit(n); } else { seek(xf(px)); edit(null, S.lanes[li].id); } }); // a comment: edit it, else a new one
  const L = $('tlLabs');
  L.addEventListener('click', e => {
    if (e.target.closest('.tmT')) { hideTM = !hideTM; try { localStorage.setItem('atelier360v2:tlHide', hideTM ? '1' : '0'); } catch {} layout(); draw(); return; }
    if (e.target.closest('.la')) { const id = addLane(); layout(); draw(); laneEdit(id); return; }
    const xb = e.target.closest('.lx'); if (xb) { delLane(xb.dataset.x); layout(); draw(); return; }
    const ln = e.target.closest('[data-lane]'); if (ln) { S.lane = ln.dataset.lane; layout(); draw(); }
  });
  L.addEventListener('dblclick', e => { const ln = e.target.closest('[data-lane]'); if (ln && !e.target.closest('button')) laneEdit(ln.dataset.lane); });
  $('selClose').onclick = () => { S.sel = null; selShow(); };
  on('selRun', selShow);
  // v2.43: comment the selected run; change its field / projection / tracking as a whole (each alone), with Undo
  $('selNote').onclick = () => { const s = S.sel; if (!s) return; seek(s.a); const ex = S.notes.find(n => n.lane === REC && n.frame <= s.b && (n.frame2 ?? n.frame) >= s.a); ex ? edit(ex) : edit(null, REC, [s.a, s.b]); }; // v2.44: on the run itself
  // v2.46: applied at once (no « Appliquer »); the chip says how many frames changed and by how much (0 = the target is not known there)
  const apply = (what, v, label) => { const s = S.sel; if (!s) return; const r = runEdit(s.a, s.b, what, v);
    undo.push('modification du passage', () => runRestore(r.old), `run:${s.a}:${what}`);
    const mv = what === 'trk' ? Object.keys(r.old).reduce((m, f) => m + Math.hypot(((S.G[f][0] - r.old[f][0] + 540) % 360) - 180, S.G[f][1] - r.old[f][1]), 0) / Math.max(1, r.k) : null;
    emit('chip', r.k ? tr('Passage img {} → {} : {} ({} images) — ⌘Z / Ctrl+Z : annuler', s.a, s.b, label, r.k) + (mv != null ? tr(' · vue déplacée de {}° en moyenne', Math.round(mv)) : '')
      : tr('Passage img {} → {} : {} — aucune image changée (la cible n’est pas connue sur ce passage)', s.a, s.b, label)); };
  let fovT = 0; $('seFov').addEventListener('input', () => { clearTimeout(fovT); fovT = setTimeout(() => { const v = Math.max(20, Math.min(330, +$('seFov').value || 80)); apply('fov', v, tr('champ {}°', v)); }, 300); });
  $('seProj').onchange = () => { const n = $('seProj').value; if (n) apply('proj', PRE[n].d, tr(PROJN[n])); };
  $('seTrk').onchange = () => { const m = $('seTrk').value; if (m) apply('trk', m, tr('suivi {}', tr(TRK.find(t => t[0] === m)[1]))); };
  $('selPlay').onclick = () => { const s = S.sel; if (!s) return; runPlay(s); };
  $('selDel').onclick = () => { const s = S.sel; if (!s) return; if (!confirm(`Supprimer le passage enregistré img ${s.a} → ${s.b} (${s.b - s.a + 1} images) ?`)) return; const old = {}; for (let f = s.a; f <= s.b; f++) if (S.G[f]) old[f] = S.G[f].slice();
    runDelete(s.a, s.b); undo.push('suppression du passage', () => runRestore(old)); S.sel = null; selShow(); };
}
export const resetCache = () => { mov = null; };
const laneAtY = py => { for (let i = 0; i < S.lanes.length; i++) { const [a, b] = ROWS[laneRow(i)]; if (py >= a && py < b) return i; } return -1; };
