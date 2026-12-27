// two screens: ?ecran=vue is the video window (the view alone, full screen), this window keeps the tools.
// The tools window sends its state; the video window sends back the HOTAS (when it has the focus) and the keys.
import { S, emit } from './state.js';
import { $ } from './util.js';
import { vid, frame } from './video.js';
import { aimNow, cible, fvSet, redraw } from './view.js';
import { setFwdPad } from './controls.js';

export const VIEW = new URLSearchParams(location.search).get('ecran') === 'vue';
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('atelier360v2-vue') : null;
let seen = 0, hello = 0, lastMsg = '';
const padCopy = p => ({ id: p.id, connected: true, mapping: p.mapping, axes: [...p.axes], buttons: [...p.buttons].map(b => ({ pressed: b.pressed, value: b.value })) });
export function init() {
  S.viewer = VIEW;
  if (VIEW) { document.body.classList.add('viewer'); document.title = 'Atelier 360 · vue';
    addEventListener('pointerdown', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); });
    addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') return; e.preventDefault(); bc?.postMessage({ k: 'key', key: e.key, code: e.code, shift: e.shiftKey }); }); }
  if (!bc) return;
  bc.onmessage = ({ data: m }) => {
    if (VIEW) { if (m.k === 'state') apply(m); return; }
    if (m.k === 'hello') seen = performance.now();
    else if (m.k === 'pad') setFwdPad(m.p);
    else if (m.k === 'key') document.dispatchEvent(new KeyboardEvent('keydown', { key: m.key, code: m.code, shiftKey: m.shift, bubbles: true, cancelable: true }));
  };
}
export function tick(now) {
  if (!bc) return;
  if (VIEW) {
    if (now - hello > 1000) { hello = now; bc.postMessage({ k: 'hello' }); }
    if (document.hasFocus()) { let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping !== 'standard'); } catch {} if (p) bc.postMessage({ k: 'pad', p: padCopy(p) }); }
    return;
  }
  const dual = now - seen < 3000;
  if (dual !== S.dual) { S.dual = dual; document.body.classList.toggle('dual', dual); emit('layout'); }
  if (!dual) return;
  const a = aimNow(), d = cible(), r = v => Math.round(v * 100) / 100;
  const m = { k: 'state', clip: S.CLIP, t: Math.round(vid.currentTime * 1000) / 1000, play: !vid.paused, rate: vid.playbackRate, fvs: { ...S.fvs },
    aim: a && { hdg: r(a.hdg), pitch: r(a.pitch) }, dia: d && { hdg: r(d.hdg), pitch: r(d.pitch) }, ski: S.skiLines, trk: S.trk,
    chips: ['chTc', 'chTrkT', 'chHat', 'chThr', 'chView', 'chRecV', 'toast'].map(id => { const e = $(id); return [e.textContent, e.hidden, e.style.opacity]; }) };
  const s = JSON.stringify(m); if (s !== lastMsg) { lastMsg = s; bc.postMessage(m); }
}
function apply(m) {
  if (!S.D) return;
  if (m.clip !== S.CLIP) { $('toast').hidden = false; $('toast').textContent = 'Changement de clip…'; setTimeout(() => location.reload(), 800); return; }
  fvSet(m.fvs); S.remoteAim = m.aim; S.remoteDia = m.dia; S.skiLines = m.ski; S.trk = m.trk;
  ['chTc', 'chTrkT', 'chHat', 'chThr', 'chView', 'chRecV', 'toast'].forEach((id, i) => { const e = $(id), [t, h, o] = m.chips[i]; e.textContent = t; e.hidden = h; e.style.opacity = o; });
  if (vid.playbackRate !== m.rate) vid.playbackRate = m.rate;
  if (m.play) { if (vid.paused) vid.play().catch(() => {}); if (Math.abs(vid.currentTime - m.t) > .15) vid.currentTime = m.t; }
  else { if (!vid.paused) vid.pause(); if (Math.abs(vid.currentTime - m.t) > .004) vid.currentTime = m.t; }
  redraw();
}
export async function openView() { // on the other screen when the browser can tell where it is
  let feat = 'popup,width=1280,height=760';
  try { if ('getScreenDetails' in window) { const sd = await getScreenDetails(), o = sd.screens.find(x => x !== sd.currentScreen); if (o) feat = `popup,left=${o.availLeft},top=${o.availTop},width=${o.availWidth},height=${o.availHeight}`; } } catch {}
  const w = open(location.pathname + '?ecran=vue' + (location.search.includes('src=') ? '&' + location.search.slice(1).split('&').filter(x => x.startsWith('src=')).join('&') : ''), 'atelier360v2vue', feat);
  if (!w) emit('chip', 'Fenêtre bloquée : autorisez les pop-up pour ce site');
}
