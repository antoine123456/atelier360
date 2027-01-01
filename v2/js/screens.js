// two screens: ?ecran=vue is the video window (the view alone, full screen), this window keeps the tools.
// The video window is an extension of the editor: it opens no file and asks the editor for what it has open (data, rotations,
// targets, the video's URL); then the editor sends its state, and the video window sends back the HOTAS (with the focus) and the keys.
import { S, emit, on } from './state.js';
import { $ } from './util.js';
import { vid, frame } from './video.js';
import { aimNow, cible, fvSet, redraw, shownFrame } from './view.js';
import { solveAt, dirtyG } from './rec.js';
import { setFwdPad } from './controls.js';

export const VIEW = new URLSearchParams(location.search).get('ecran') === 'vue';
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('atelier360v2-vue') : null;
let seen = 0, hello = 0, lastMsg = '', got = false;
// v2.19: several editor windows may be open (an old tab on another segment): each has an id, the video window follows ONE
// (the one that last had the focus, claimed on focus), ignores the others; before, two editors on two segments answered
// its hello in turn and it reloaded every 5 s (black screen, « img 0 »)
const EID = Math.random().toString(36).slice(2, 8);
let bound = null; try { bound = sessionStorage.getItem('atelier360v2:eid'); } catch {}
let boundSeen = 0, closed = false;
const bind = id => { boundSeen = performance.now(); bound = id; try { sessionStorage.setItem('atelier360v2:eid', id); } catch {} };
const padCopy = p => ({ id: p.id, connected: true, mapping: p.mapping, axes: [...p.axes], buttons: [...p.buttons].map(b => ({ pressed: b.pressed, value: b.value })) });
export function init() {
  S.viewer = VIEW;
  if (VIEW) { document.body.classList.add('viewer'); document.title = 'Atelier 360 · vue';
    addEventListener('pointerdown', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); });
    addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') return; e.preventDefault(); if (!closed) bc?.postMessage({ k: 'key', eid: bound, key: e.key, code: e.code, shift: e.shiftKey }); });
    addEventListener('keyup', e => { if (!closed) bc?.postMessage({ k: 'keyup', eid: bound, key: e.key, code: e.code }); });
    addEventListener('blur', () => { if (!closed) for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) bc?.postMessage({ k: 'keyup', eid: bound, key, code: key }); }); }
  if (!bc) return;
  if (VIEW) { const iv = setInterval(() => { if (got) clearInterval(iv); else tick(performance.now()); }, 400); // before the editor answers, the loop is not running
    setInterval(sendPad, 16); }
  else { const claim = () => bc.postMessage({ k: 'claim', eid: EID, clip: S.CLIP }); addEventListener('focus', claim); on('loaded', () => setTimeout(claim, 50)); }
  bc.onmessage = ({ data: m }) => {
    if (VIEW) {
      if (closed) return;
      if (m.k === 'claim') { if (m.eid !== bound) { const wasGot = got; bind(m.eid); if (wasGot && m.clip !== S.CLIP) location.reload(); } return; }
      if (bound && m.eid !== bound) return; // another editor window
      boundSeen = performance.now(); if (m.k === 'here') return;
      if (m.k === 'close') { closeSelf(); return; }
      if (m.k === 'init') { if (!bound) bind(m.eid); boot(m); } else if (m.k === 'state') apply(m); else if (m.k === 'track' && m.clip === S.CLIP) { S.G = m.G; S.keys = m.keys || []; S.GS = null; } return; }
    if (m.eid && m.eid !== EID) return; // the video window follows another editor
    if (m.k === 'hello') { seen = performance.now(); bc.postMessage({ k: 'here', eid: EID }); if (!m.has || m.has !== S.CLIP) sendInit(); }
    else if (m.k === 'pad') setFwdPad(m.p);
    else if (m.k === 'keyup') document.dispatchEvent(new KeyboardEvent('keyup', { key: m.key, code: m.code, bubbles: true }));
    else if (m.k === 'key') document.dispatchEvent(new KeyboardEvent('keydown', { key: m.key, code: m.code, shiftKey: m.shift, bubbles: true, cancelable: true }));
  };
}
export function tick(now) {
  if (!bc) return;
  if (VIEW) {
    if (closed) return;
    if (bound && now - boundSeen > 3000) { bound = null; try { sessionStorage.removeItem('atelier360v2:eid'); } catch {} } // that editor is gone
    if (now - hello > (got ? 1000 : 400)) { hello = now; bc.postMessage({ k: 'hello', eid: bound, has: got ? S.CLIP : null });
      if (!got) { const t = $('toast'); t.hidden = false; t.style.opacity = '1'; t.textContent = bc ? 'En attente de l’éditeur : ouvrez un segment dans la fenêtre des outils' : 'Ce navigateur ne relie pas les fenêtres'; } }
    if (got && S.replay && follows()) redraw();
    return; // the pad goes on its own timer (sendPad), not on the frames: a busy or throttled frame loop dropped presses

  }
  const dual = now - seen < 3000;
  if (dual !== S.dual) { S.dual = dual; document.body.classList.toggle('dual', dual); emit('layout'); }
  if (!dual) return;
  const a = aimNow(), d = cible(), r = v => Math.round(v * 100) / 100;
  const m = { k: 'state', eid: EID, clip: S.CLIP, replay: !!S.replay, t: Math.round(vid.currentTime * 1000) / 1000, play: !vid.paused, at: vid.paused ? 0 : Date.now(), rate: vid.playbackRate, fvs: { ...S.fvs },
    aim: a && { hdg: r(a.hdg), pitch: r(a.pitch) }, dia: d && { hdg: r(d.hdg), pitch: r(d.pitch) }, ski: S.skiLines, trk: S.trk,
    chips: CHIPS.map(id => { const e = $(id); return [e.textContent, e.hidden, e.style.opacity, e.className]; }) };
  const s = JSON.stringify(m); if (s !== lastMsg) { lastMsg = s; bc.postMessage(m); }
}
// v2.46: the chips mirrored in the video window (the former top bar included); textContent of a chip with an icon = its text span
const CHIPS = ['chTc', 'chMode', 'chTrkT', 'chSens', 'chThr', 'chView', 'chRecV', 'toast', 'chAimT', 'chProj', 'chLibreT'];
function follows() { // the video window in RELECTURE: the view of the recording on its own image
  const v = S.G.length ? solveAt(shownFrame()) : null; if (v) fvSet(v); return !!v;
}
// v2.20: back to one screen from the editor (button « 1 écran »): the video window closes itself, or goes quiet if Chrome refuses
function closeSelf() {
  closed = true; try { vid.pause(); } catch {}
  window.close();
  setTimeout(() => { const t = $('toast'); t.hidden = false; t.style.opacity = '1'; t.textContent = 'Un seul écran : l’éditeur a repris la vidéo, fermez cette fenêtre (Cmd+W)'; }, 300);
}
export function closeView() { // the tools window: back to one screen
  if (!bc) return; bc.postMessage({ k: 'close', eid: EID }); seen = -1e9;
  S.dual = false; document.body.classList.remove('dual'); emit('layout');
}
function sendPad() { // the video window has the focus: Chrome gives the pad to it only, so it forwards it to the editor
  if (closed || !document.hasFocus()) return;
  let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping !== 'standard'); } catch {}
  if (p) bc.postMessage({ k: 'pad', eid: bound, p: padCopy(p) });
}
function sendInit() { // the tools window: what the video window needs to show the same view
  if (!S.D || !S.mediaURL) return;
  bc.postMessage({ k: 'init', eid: EID, clip: S.CLIP, D: S.D, Q: S.Q, TG: S.TG, url: S.mediaURL }); lastMsg = ''; sendTrack(true);
}
// the recorded track goes to the video window too: in RELECTURE it computes the view for the image IT shows (its own frame
// callbacks), instead of the editor's view for the editor's frame — the two videos are never on exactly the same image
function sendTrack(force) { if (bc && !VIEW && (force || S.dual)) bc.postMessage({ k: 'track', eid: EID, clip: S.CLIP, G: S.G, keys: S.keys }); }
let trackT = 0; on('changed', () => { clearTimeout(trackT); trackT = setTimeout(sendTrack, 150); });
function boot(m) { // the video window: same data as the editor, no file to open
  if (got && m.clip === S.CLIP) return;
  if (got) { location.reload(); return; } // the editor opened another segment
  got = true; S.D = m.D; S.fps = m.D.meta.fps; S.N = m.D.meta.frames; S.Q = m.Q; S.CLIP = m.clip; S.mediaURL = m.url;
  $('toast').hidden = true; emit('loaded', m.TG);
}
function apply(m) {
  if (!S.D) return;
  if (m.clip !== S.CLIP) return; // a new init follows
  S.replay = m.replay; if (!(m.replay && follows())) fvSet(m.fvs); S.remoteAim = m.aim; S.remoteDia = m.dia; S.skiLines = m.ski; S.trk = m.trk;
  CHIPS.forEach((id, i) => { const e = $(id), [t, h, o, c] = m.chips[i]; e.textContent = t; e.hidden = h; e.style.opacity = o; if (c != null) e.className = c; });
  if (!m.play && vid.playbackRate !== m.rate) vid.playbackRate = m.rate;
  if (m.play) { // follow the editor's clock by the rate (no seek, so no jump), a seek only when far off
    if (vid.paused) vid.play().catch(() => {});
    const e = m.t + (m.at ? Date.now() - m.at : 0) / 1000 * m.rate - vid.currentTime;
    if (Math.abs(e) > .5) vid.currentTime = m.t; else { const r = m.rate * (1 + Math.max(-.1, Math.min(.1, e * .8))); if (Math.abs(vid.playbackRate - r) > .002) vid.playbackRate = r; } }
  else { if (!vid.paused) vid.pause(); if (Math.abs(vid.currentTime - m.t) > .004) vid.currentTime = m.t; }
  redraw();
}
export async function openView() { // on the other screen when the browser can tell where it is
  let feat = 'popup,width=1280,height=760';
  try { if ('getScreenDetails' in window) { const sd = await getScreenDetails(), o = sd.screens.find(x => x !== sd.currentScreen); if (o) feat = `popup,left=${o.availLeft},top=${o.availTop},width=${o.availWidth},height=${o.availHeight}`; } } catch {}
  const w = open(location.pathname + '?ecran=vue', 'atelier360v2vue', feat);
  if (!w) emit('chip', 'Fenêtre bloquée : autorisez les pop-up pour ce site');
}
