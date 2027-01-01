// Atelier 360 v2 — boot, the screen loop, the HUD (top bar, chips on the video, status line) and the mouse on the view
import * as i18n from './i18n.js'; // first: dialogs and canvas text are translated from the start
import { S, on, emit, fmt } from './state.js';
import { $, css } from './util.js';
import { VERSION, BUILD } from './version.js';
import { vid, frame, seek, playing, load } from './video.js';
import * as view from './view.js';
import { trkLoad, TRKN } from './track.js';
import { follow, nudge, modeChanged, holdSpring } from './stick.js';
import { recTick, recFrames } from './rec.js';
import * as controls from './controls.js';
import * as notes from './notes.js';
import * as undo from './undo.js';
import * as timeline from './timeline.js';
import * as inst from './instruments.js';
import * as screens from './screens.js';
import * as settings from './settings.js';
import * as wizard from './wizard.js';
import * as store from './store.js';
import * as journal from './log.js';
import * as vbtn from './vbtn.js';
import * as tags from './tags.js';
import * as clips from './clips.js';
import * as guide from './guide.js';
import * as side from './side.js';

i18n.apply(); // v2.42: English / French (v2.46: the browser's language by default, EN | FR in Réglages)
for (const b of document.querySelectorAll('#langB .btn')) { b.classList.toggle('on', b.dataset.l === i18n.LANG); b.onclick = () => b.dataset.l !== i18n.LANG && i18n.setLang(b.dataset.l); }
const tourFirst = guide.init();

for (const e of document.querySelectorAll('.ver')) { e.textContent = VERSION; e.title = 'build ' + BUILD; }
journal.setFrameFn(() => S.D ? frame() : -1); journal.setSink(o => store.sendLog(o));
screens.init();
view.init($('fv'), $('fvo'));
// the video stays rendered (tiny, invisible), as in v1: a display:none video gets no frame callbacks, and the texture then
// no longer matches its stabilising rotation (the preview shakes)
vid.style.cssText = 'position:fixed;left:0;bottom:0;width:64px;height:36px;opacity:.01;pointer-events:none;z-index:-1';
document.body.append(vid);
notes.init(); view.setMarksSource(notes.marksAt); timeline.init(); settings.init(); wizard.init(); vbtn.init(); tags.init(); clips.init(); side.onFold('clips', clips.sideOpen); side.init();

// ---------- HUD ----------
let toastT = 0, chipT = 0;
on('chip', t => { const e = $('toast'); e.textContent = t; e.hidden = false; e.style.opacity = '1'; clearTimeout(chipT); chipT = setTimeout(() => { e.style.opacity = '0'; setTimeout(() => { if (e.style.opacity === '0') e.hidden = true; }, 350); }, 1800); });
on('toast', t => emit('chip', t));
let statusMsg = '', statusT = 0;
on('status', t => { statusMsg = t; statusT = performance.now(); });
const projLbl = () => `${view.PROJN[view.projName()]} ${Math.round(S.fvs.fov)}°`;
function hud(now) {
  if (S.viewer) return;
  const f = frame(), set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  set('chTc', (S.join ? (f < S.join.na ? `${S.join.a} img ${S.join.fa + f} · ` : `${S.join.b} img ${f - S.join.na} · `) : '') + `img ${f + 1} / ${S.N} · reste ${S.N - 1 - f} · ${fmt(f)}` + (S.recLoop ? ` · boucle ${S.recLoop.a} → ${S.recLoop.b}` : ''));
  const eng = (id, on, c) => { const e = $(id); e.classList.toggle('eng', !!on); if (c) e.classList.toggle(c, !!on); };
  set('chTrkT', S.trk ? `Suivi : ${TRKN[S.trk]}` : 'Suivi : libre'); $('chTrk').classList.toggle('off', !S.trk); eng('chTrk', S.trk, 'g');
  set('chSens', controls.sensTxt()); eng('chSens', S.hat === 'sens');
  // v2.46: the throttle chip only while the throttle (or a play speed other than 1) does something
  const thr = S.thr ? `gaz ${S.thr > 0 ? '▶' : '◀'} ×${Math.abs(S.thr).toFixed(1).replace('.', ',')}` : playing() && vid.playbackRate !== 1 ? `vitesse ×${vid.playbackRate.toFixed(1).replace('.', ',')}` : '';
  set('chThr', thr); $('chThr').hidden = !thr;
  const md = S.rec ? '● REC' : S.recLoop ? '↻ Relecture de la prise (en boucle)' : S.replay ? (playing() ? '▶ RELECTURE · bougez pour réenregistrer' : '⏸ Relecture en pause') : playing() ? '▶ Lecture simple' : '⏸ Pause';
  set('chMode', md); const cm = $('chMode'); cm.classList.toggle('replay', S.replay && !S.rec); cm.classList.toggle('recm', S.rec);
  const vtxt = S.replay ? '' : S.aimLink ? (S.aimLink === 'same' ? 'Viseur → Cible' : 'Viseur ↔ opposé') : '';
  set('chView', vtxt); $('chView').hidden = !vtxt; eng('chView', vtxt, 'g');
  // v2.46: the former top bar, as clickable chips (coloured while engaged)
  set('chAimT', S.rec ? 'Viseur : au centre (REC)' : S.aimLink === 'same' && S.trk ? 'Viseur : sur la Cible' : S.aimLink === 'opp' && S.trk ? 'Viseur : opposé à la Cible' : (S.devOn || S.replay || recFrames().length || S.trk) ? 'Viseur : au centre' : 'Viseur : Plan v1');
  eng('chAim', S.aimLink && S.trk);
  set('chProj', projLbl()); eng('chProj', view.projName() !== 'flat');
  set('chLibreT', S.libre ? 'Vue libre' : 'Vue ressort'); $('chLibreIc').classList.toggle('ressort', !S.libre); eng('chLibre', !S.libre, 'o');
  const R = $('rec'), RV = $('chRecV');
  let rh = '', rv = '';
  if (S.rec) { const n = S.recTake ? S.recTake.b - S.recTake.a + 1 : 0; rh = `REC <span class="mono">${fmt(n)}</span> <span class="k">12</span> arrêter et garder <span class="k">12 · 2 s</span> annuler` + (S.holdP ? ` <span class="hold"><i style="width:${Math.round(S.holdP * 100)}%"></i></span>` : ''); rv = `● REC ${fmt(n)}`; }
  else if (S.recAsk) { const n = S.recTake ? S.recTake.b - S.recTake.a + 1 : 0;
    rh = `Garder la prise (${(n / S.fps).toFixed(1).replace('.', ',')} s) ? <span class="k">12</span> garder <span class="k">12 · 2 s</span> annuler <span class="k">11</span> continuer` + (S.holdP ? ` <span class="hold"><i style="width:${Math.round(S.holdP * 100)}%"></i></span>` : '');
    rv = 'Garder la prise ? 12 court · 12 2 s = annuler · Rec continuer'; }
  else if (S.holdRun && S.holdP) { rh = `Supprimer le passage ${fmt(S.holdRun.a)} → ${fmt(S.holdRun.b)} ? lâcher = non <span class="hold"><i style="width:${Math.round(S.holdP * 100)}%"></i></span>`; rv = `Supprimer ce passage ? ${Math.round(S.holdP * 100)} %`; }
  if (R.innerHTML !== rh) R.innerHTML = rh; R.hidden = !rh; R.classList.toggle('live', S.rec);
  set('chRecV', rv); RV.hidden = !(rv && (S.dual || S.holdRun));
  // status line (and the two-screen state line)
  // v2.46: only what the view does not show already (the manettes, the arrows' function, messages)
  const hotas = S.devOn ? (controls.live.pad?.virtual ? 'Boutons HOTAS à l’écran' : 'HOTAS connecté') : controls.live.pad ? 'HOTAS en pause (focus)' : 'HOTAS non détecté';
  const parts = [hotas, controls.HAT[S.hat][0]];
  set('statusT', parts.join(' · ') + (statusMsg && now - statusT < 8000 ? ' · ' + statusMsg : ''));
  if (S.dual) { const st = [`img ${f} · ${fmt(f)}`, S.rec ? '● REC' : S.recAsk ? 'Garder la prise ?' : S.recLoop ? `Boucle de la prise ${S.recLoop.a} → ${S.recLoop.b}` : S.replay ? 'Relecture' : playing() ? 'Lecture' : 'Pause', controls.HAT[S.hat][0], S.trk ? `Suivi : ${TRKN[S.trk]}` : 'Suivi : libre', S.libre ? 'Vue libre' : 'Vue ressort', $('chThr').textContent];
    const h = '<span class="lab">État</span>' + st.map(s => `<span>${s}</span>`).join(''); if ($('state').innerHTML !== h) $('state').innerHTML = h; }
}
// ---------- mouse on the view: drag turns it, wheel zooms, double click = projection ----------
{ const c = $('fv'); let dr = null;
  // v2.43: with ↗ / ◯ on in the comment form, a drag on the view draws on the 360 (a direction on the sphere for each end)
  const cap = e => { try { c.setPointerCapture(e.pointerId); } catch {} }; // v2.44: refused while the mouse drives the view (pointer lock)
  const aimAt = e => { const r = c.getBoundingClientRect(), x = 2 * (e.clientX - r.left) / r.width - 1, y = (r.height / 2 - (e.clientY - r.top)) * 2 / r.width; return view.viewToAim(x, y); };
  let mk = false;
  // v2.44: with the comment form open, a click on one of its drawings selects it (⌫ deletes it); dragging moves it (its line / centre)
  // or reshapes it (an end of the arrow, the edge of the circle)
  const markHit = e => { const M = notes.marksEdit(); if (!M?.length) return null; const r = c.getBoundingClientRect(), q = [e.clientX - r.left, e.clientY - r.top];
    const dd = p => p ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 1e9; let best = null, bd = 12;
    M.forEach((m, i) => { const A = view.dirToPx(m.a, r), B = view.dirToPx(m.b, r);
      if (m.type === 'arrow') { for (const [part, p] of [['a', A], ['b', B]]) if (dd(p) < bd) { bd = dd(p); best = { i, part }; }
        for (let t = .05; t < .96; t += .05) { const d = dd(view.dirToPx(view.dirMid(m.a, m.b, t), r)); if (d < Math.min(bd, 9)) { bd = d; best = { i, part: 'move' }; } } }
      else { if (dd(A) < bd) { bd = dd(A); best = { i, part: 'move' }; }
        const at = aimAt(e), rad = notes.angle(m.a, m.b), px = rad / Math.max(1, S.fvs.fov) * r.width; // the edge: the same angle from the centre
        const off = Math.abs(notes.angle(m.a, [at.hdg, at.pitch]) - rad) / Math.max(1, S.fvs.fov) * r.width; if (off < Math.min(bd, 9) && px > 6) { bd = off; best = { i, part: 'b' }; } } });
    return best; };
  let mkEd = false;
  c.addEventListener('pointerdown', e => { if (notes.markTool()) { mk = notes.markStart(aimAt(e)); if (mk) { cap(e); return; } }
    if (notes.formOpen() && document.pointerLockElement !== c) { const h = markHit(e); if (h) { notes.markPick(h.i, h.part, aimAt(e)); document.activeElement?.blur?.(); mkEd = true; cap(e); return; } notes.markUnsel(); }
    dr = [e.clientX, e.clientY]; holdSpring(true); cap(e); c.style.cursor = 'grabbing'; });
  c.addEventListener('pointermove', e => { if (mk) { notes.markMove(aimAt(e)); return; } if (mkEd) { notes.markDragTo(aimAt(e)); return; } if (!dr) return; const k = S.fvs.fov / c.getBoundingClientRect().width; nudge(-(e.clientX - dr[0]) * k, (e.clientY - dr[1]) * k); dr = [e.clientX, e.clientY]; });
  const up = () => { if (mk) { mk = false; notes.markEnd(); } if (mkEd) { mkEd = false; notes.markDrop(); } if (dr) holdSpring(false); dr = null; c.style.cursor = ''; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  // v2.42: two-finger scroll and pinch zoom (a trackpad pinch = wheel + ctrlKey, small deltas: ×4); page zoom blocked;
  // also while the mouse drives the view (pointer lock), wherever the event lands
  // v2.44: while the mouse drives the view, a double tap switches the wheel / two-finger scroll between zoom and perspective
  // (the projection's morph: normal 0 → fisheye → planet / tunnel 1)
  let wPersp = false;
  const wz = e => { e.preventDefault(); const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    if (wPersp && document.pointerLockElement === c) { const d = Math.max(0, Math.min(1, S.fvs.d - e.deltaY * u * .0015)), v = { ...S.fvs, d, fov: Math.min(S.fvs.fov, view.fovMax(d)) };
      S.proj = { ...(S.proj || { pitch: null }), d, fov: v.fov }; S.projN = view.projName(v); view.fvSet(v); return; }
    nudge(0, 0, Math.max(-.3, Math.min(.3, e.deltaY * u * (e.ctrlKey ? .006 : .0015)))); };
  c.addEventListener('wheel', wz, { passive: false });
  document.addEventListener('wheel', e => { if (document.pointerLockElement === c && e.target !== c) wz(e); }, { passive: false });
  // v2.27: double click in the ⚫ Viseur = the mouse / trackpad drives the view (pointer lock: move = turn / look, wheel = zoom), Échap to quit;
  // elsewhere a double click still changes the projection
  c.addEventListener('dblclick', e => {
    if (document.pointerLockElement === c) { wPersp = !wPersp; emit('chip', wPersp ? 'Molette : perspective (double tap : zoom)' : 'Molette : zoom (double tap : perspective)'); return; }
    const r = c.getBoundingClientRect(), a = view.aimToView(view.aimNow()) || [0, 0], x = r.left + r.width / 2 * (1 + a[0]), y = r.top + r.height / 2 - a[1] * r.width / 2;
    if (Math.hypot(e.clientX - x, e.clientY - y) < Math.max(45, r.width * .05)) { dr = null; c.requestPointerLock?.(); } else view.projCycle(1);
  });
  c.addEventListener('mousemove', e => { if (document.pointerLockElement !== c) return; const k = S.fvs.fov / c.getBoundingClientRect().width * .6 * S.sens.xy;
    nudge(e.movementX * k, -e.movementY * k); });
  document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === c; document.body.classList.toggle('mouseLook', on);
    if (!on) wPersp = false; journal.log('mouseLook', { on }); emit('chip', on ? 'Souris / trackpad → la vue · molette : zoom · Échap pour quitter' : 'Souris libérée'); }); }
// ---------- buttons, keys ----------
// v2.46: the chips on the view do what the HOTAS button does
$('chAim').onclick = () => controls.act(S.aimLink ? 'aimFree' : 'aimLink', { by: 'puce' });
$('chProj').onclick = () => controls.act('projCycle', { by: 'puce' });
$('chLibre').onclick = () => controls.act('libre', { by: 'puce' });
$('chTrk').onclick = () => controls.act('trk', { by: 'puce' });
$('chTrk').oncontextmenu = e => { e.preventDefault(); controls.act('trkFree', { by: 'puce' }); };
$('chView').onclick = () => controls.act('aimFree', { by: 'puce' });
$('chMode').onclick = () => controls.act('play', { by: 'puce' });
{ let back = 'frame'; $('chSens').onclick = () => { if (S.hat === 'sens') controls.setHat(back); else { back = S.hat; controls.setHat('sens'); } }; }
for (const b of document.querySelectorAll('#tools .tbtn, #stage .cb')) b.addEventListener('mousedown', e => e.preventDefault()); // no focus ring stealing the keys
$('dualB').onclick = () => S.dual ? screens.closeView() : screens.openView();
on('layout', () => { const b = $('dualB'); b.classList.toggle('on', S.dual); b.title = S.dual ? 'Revenir à un seul écran (ferme la fenêtre vidéo)' : 'Ouvrir la vidéo dans une fenêtre à part (autre écran)'; });
document.addEventListener('keydown', e => {
  if (!$('tagsBox').hidden || !$('clipsBox').hidden) { if (e.key === 'Escape') { tags.close(); clips.close(); } return; } // the focus may be outside the box
  if (!$('settings').hidden) return;
  // v2.44: ⌘Z / Ctrl+Z = undo the last change of the comments, lines, drawings or a recorded run (not inside a text field: its own undo)
  if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea')) { e.preventDefault(); undo.undo(); return; }
  if (notes.markSelected() >= 0 && !e.target.matches('input,select,textarea')) {
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); notes.markDel(); return; }
    if (e.key === 'Escape') { e.preventDefault(); notes.markUnsel(); return; } }
  const ui = controls.uiKey(e); // v2.38: the editor's keys, changeable in Réglages → Clavier
  if (ui) { e.preventDefault(); if (ui === 'tags') tags.open(); else if (ui === 'clips') clips.open(); else if (ui === 'note') notes.edit(null); else if (ui === 'inst') side.toggle('inst'); return; }
  if (e.key === 'Delete' && S.sel && !e.target.matches('input,select,textarea')) { $('selDel').click(); return; }
  // v2.43: a selected comment: ⌫ / Suppr deletes it, ← → move it a frame (⇧ 1 s), ↑ ↓ to the line above / below, ⏎ edits, Échap deselects
  if (S.noteSel && !S.recAsk && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.matches('input,select,textarea')) {
    const k = e.key, n = notes.selNote();
    if (n && (k === 'Backspace' || k === 'Delete')) { e.preventDefault(); notes.delSelected(); return; }
    if (n && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); notes.moveSelected((k === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? Math.round(S.fps) : 1), 0); return; }
    if (n && (k === 'ArrowUp' || k === 'ArrowDown')) { e.preventDefault(); notes.moveSelected(0, k === 'ArrowDown' ? 1 : -1); timeline.layout(); return; }
    if (n && k === 'Enter') { e.preventDefault(); notes.edit(n); return; }
    if (k === 'Escape') { e.preventDefault(); notes.deselect(); return; }
  }
  if (S.D && !S.viewer) controls.key(e);
});
document.addEventListener('keyup', e => { if (S.D && !S.viewer) controls.keyUp(e); });
addEventListener('blur', () => controls.keysOff());
// ---------- events ----------
let sig = '';
on('mode', () => { const s = `${S.trk}|${S.aimLink}|${S.replay}|${S.libre}`; if (s !== sig) { sig = s; modeChanged(); } view.redraw(); });
on('save', () => store.save()); on('changed', () => { tlDirty = true; }); on('frame', () => { tlDirty = true; }); on('view', () => { instDirty = true; });
on('mapping', () => settings.figures());
on('marks', () => view.redraw());
on('notes', () => { notes.render(); tlDirty = true; }); on('tags', () => { tags.render(); notes.render(); tlDirty = true; });
on('lanes', () => { timeline.layout(); tlDirty = true; view.redraw(); });
on('layout', () => { view.redraw(); tlDirty = true; });
on('loaded', tg => {
  trkLoad(tg); timeline.resetCache(); store.markClean();
  if (!S.viewer) S.mediaURL = new URL(store.mediaURL('orig.mp4'), location.href).href; // the video window loads the same file
  load(S.mediaURL);
  view.fvSet({ hdg: S.D.f[0][S.D.meta.fields.indexOf('view_hdg')], pitch: S.D.f[0][S.D.meta.fields.indexOf('view_pitch')], roll: 0, fov: 80, d: 0 });
  document.title = `Atelier 360 · ${S.CLIP}`; $('clip').textContent = S.CLIP; $('loader').hidden = true;
  timeline.layout(); if (!S.viewer) { tags.load(); clips.load(); }
  notes.render(); settings.figures(); tlDirty = true;
  journal.start({ viewer: S.viewer, frames: S.N, fps: S.fps, mapping: controls.mapping(), sens: S.sens, hat: S.hat, server: store.serverOn() });
  wake();
  emit('status', `${S.CLIP} ouvert · ${S.notes.length} annotation(s), ${(recFrames().length / S.fps).toFixed(1).replace('.', ',')} s enregistrées` + (S.keys.length ? `, ${S.keys.length} clé(s) v1 gardées` : ''));
  requestAnimationFrame(loop);
});
vid.addEventListener('seeked', () => { view.redraw(); tlDirty = true; instDirty = true; });
vid.addEventListener('loadeddata', () => { view.redraw(); tlDirty = true; });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { tlDirty = true; instDirty = true; view.redraw(); });
on('theme', () => { tlDirty = true; instDirty = true; view.redraw(); });
new ResizeObserver(() => { view.redraw(); tlDirty = true; instDirty = true; }).observe(document.body);
// ---------- the loop ----------
let tlDirty = true, instDirty = true, lastF = -1, instT = 0;
function loop(now) { requestAnimationFrame(loop); step(now); }
// the editor hidden (its screen blanked by the video window in full screen, another Space, minimised): no animation frames
// any more, and Chrome throttles its timers; a worker's timer is not throttled, so it keeps the editor (HOTAS, Rec, sync) going
let lastStep = 0;
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 16)'], { type: 'text/javascript' })));
  w.onmessage = () => { const now = performance.now(); if (S.D && document.hidden && now - lastStep > 12) step(now); }; } catch {}
function step(now) {
  if (now - lastStep < 2) return; lastStep = now;
  try {
    if (!S.viewer) { controls.poll(now); recTick(now); follow(view.shownFrame()); }
    screens.tick(now); settings.tick(now);
    const f = frame(); if (f !== lastF) { lastF = f; tlDirty = true; instDirty = true; view.redraw(); notes.render(); }
    if (!S.dual || S.viewer) view.drawNow();
    if (tlDirty) { tlDirty = false; timeline.draw(); }
    if (instDirty && now - instT > 60) { instDirty = false; instT = now; inst.draw(f); }
    hud(now); watch(now);
  } catch (e) { journal.log('error', { msg: e.message, stack: String(e.stack).split('\n').slice(0, 4).join(' | ') }); if (!loop.err) { loop.err = 1; console.error(e); emit('chip', 'Erreur : ' + e.message); } }
}
// ---------- open ----------
// v2.41: « Aperçu » on the launch page = a 10 s demo segment shipped with the page (v2/demo/), nothing saved
$('demoB').onclick = () => { location.href = location.pathname + '?src=demo/&nosave&demo'; };
// v2.43: the wheel steps a focused number field (⇧ ×10, as in Final Cut) and the choice of any drop-down menu under the pointer
document.addEventListener('wheel', e => {
  const t = e.target, dy = e.deltaY || e.deltaX; if (!dy || e.ctrlKey) return;
  const step = (el, d) => { e.preventDefault(); const now = performance.now(); if (now - (el._wT || 0) < 40) return; el._wT = now; d(); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  if (t.matches?.('input[type=number]') && document.activeElement === t && !t.disabled) step(t, () => { const k = (e.shiftKey ? 10 : 1) * (dy < 0 ? 1 : -1), s = +t.step || 1, lo = t.min !== '' ? +t.min : -Infinity, hi = t.max !== '' ? +t.max : Infinity; t.value = Math.max(lo, Math.min(hi, (+t.value || 0) + k * s)); });
  else if (t.matches?.('select') && !t.disabled) step(t, () => { const n = t.options.length, i = Math.max(0, Math.min(n - 1, t.selectedIndex + (dy > 0 ? 1 : -1))); if (t.id === 'nfLane' && t.options[i]?.value === '__new') return; t.selectedIndex = i; });
}, { passive: false, capture: true });
let toured = false; on('loaded', () => { if (tourFirst && !toured && !S.viewer) { toured = true; setTimeout(() => guide.open(0), 600); } });
on('loaded', () => { if (new URLSearchParams(location.search).has('demo')) emit('chip', 'Aperçu : segment de démonstration, rien n’est enregistré'); });
$('files').onchange = async e => { try { await store.openFiles(e.target.files); } catch (err) { $('lmsg').textContent = err.message || String(err); } };
if (!S.viewer) store.open().then(ok => { if (!ok) $('loader').hidden = false; }); // the video window gets everything from the editor (screens.js)
addEventListener('pagehide', () => { if (!S.viewer) store.flush(); journal.flush(true); });
// ---------- the journal: a state line every second, the « moves alone » watchdog, flushes ----------
let stT = 0, stSig = '', wf = null;
function watch(now) {
  if (S.viewer) return;
  if (now - stT > 1000) { stT = now; const st = journal.state(), sg = JSON.stringify(st); if (sg !== stSig) { stSig = sg; journal.log('st', { ...st, playing: playing(), rate: vid.playbackRate, ax: controls.live.ax }); } }
  // the frame changes while the video is paused, with no input (button, key, axis, mouse) for 1.5 s and the throttle idle
  const f = frame();
  if (!wf || f === wf.f || playing() || S.thr || now - controls.live.input < 1500 || now - mouseT < 1500) wf = { f, n: 0, t: now };
  else if (++wf.n >= 3 && !wf.done) { wf.done = true; journal.anomaly('image avance toute seule', { from: wf.f, to: f, dt: Math.round(now - wf.t) }); emit('status', '⚠ l’image a bougé sans commande : noté dans le journal'); }
  else wf.f = f;
  journal.flush();
}
// ---------- no sleep while the editor is open (screen wake lock, taken again when the page comes back) ----------
let wl = null;
async function wake() {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || wl) return;
  try { wl = await navigator.wakeLock.request('screen'); journal.log('wakeLock', { on: true }); wl.addEventListener('release', () => { wl = null; journal.log('wakeLock', { on: false }); }); }
  catch (e) { journal.log('wakeLock', { on: false, err: e.message }); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
addEventListener('pointerdown', () => wake(), { capture: true }); // some browsers want a gesture first
let mouseT = 0; addEventListener('pointermove', () => { mouseT = performance.now(); }, { capture: true }); addEventListener('wheel', () => { mouseT = performance.now(); }, { capture: true, passive: true });
addEventListener('pointerdown', () => { mouseT = performance.now(); }, { capture: true });
$('bugB').onclick = e => e.shiftKey ? journal.download() : journal.mark('bouton 🐞');
// v2.27: GitHub Pages lets the browser keep each file 10 min, so a reload can mix a new page with old modules
// (the v2.26 arrows still stepping the image). The real latest version is read uncached; when it differs, every file is
// fetched again into the cache, then the page reloads once.
const MODS = ['main', 'controls', 'instruments', 'log', 'notes', 'rec', 'screens', 'settings', 'state', 'stick', 'store', 'tags', 'clips', 'timeline', 'track', 'util', 'vbtn', 'version', 'video', 'view', 'wizard', 'i18n', 'guide', 'undo', 'side'];
async function fresh(auto) {
  try {
    const t = await (await fetch(new URL('./version.js', import.meta.url), { cache: 'no-store' })).text(), v = (t.match(/VERSION = '([^']+)'/) || [])[1];
    if (!v || v === VERSION) return;
    await Promise.all([...MODS.map(m => `./${m}.js`), '../style.css', '../index.html', '../hotas-binding.json'].map(f => fetch(new URL(f, import.meta.url), { cache: 'reload' }).catch(() => {})));
    let done = null; try { done = sessionStorage.getItem('atelier360v2:fresh'); } catch {}
    if (auto && done !== v && !S.rec) { try { sessionStorage.setItem('atelier360v2:fresh', v); } catch {} journal.log('fresh', { from: VERSION, to: v }); location.reload(); }
    else emit('chip', `Nouvelle version ${v} prête : rechargez la page (Cmd+R)`);
  } catch {}
}
fresh(true); setInterval(() => fresh(false), 5 * 60e3);
window.__a360 = { S, seek, frame, controls, store, view, wizard, journal, notes, undo }; // for the test harness and the console
