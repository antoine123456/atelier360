// the journal: what the controls, the video and the view did, to corner the last bugs.
// Kept in memory (last 20 000 events), sent every 3 s to the Mac's server (POST /log → output/atelier_<clip>/logs/AAAAMMJJ.jsonl),
// the last 3 000 also kept in this browser (localStorage 'atelier360v2:log'). B (or 🐞) marks « bug ici » with the whole state.
// Watchdogs write an « anomaly » line by themselves: a stick axis pushed with no effect on the view, the video starting with no
// play command, a seek nobody asked for right after a frame step.
import { S, emit } from './state.js';
import { VERSION, BUILD } from './version.js';

const T0 = performance.now(), SID = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '') + '-' + Math.random().toString(36).slice(2, 5);
export const J = []; let out = [], frameFn = () => -1, sendTo = null, lastSent = 0;
export const setFrameFn = fn => { frameFn = fn; };
export const setSink = fn => { sendTo = fn; }; // (lines) => Promise<bool>
const r2 = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
const rnd = o => Array.isArray(o) ? o.map(rnd) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rnd(v)])) : r2(o);
export function log(ev, o = {}) {
  const e = { t: Math.round(performance.now() - T0), f: frameFn(), ev, ...rnd(o) };
  J.push(e); if (J.length > 20000) J.splice(0, 5000);
  out.push(e); if (out.length > 5000) out.splice(0, out.length - 5000);
  return e;
}
// who called (function names of the callers): tells a seek / play asked by the step, the throttle, the loop, ST / 8…
export const caller = () => (new Error().stack || '').split('\n').slice(3, 7).map(s => (s.match(/at (?:async )?([\w$.]+)/) || [])[1]).filter(Boolean).join('<');
export const state = () => ({ fvs: S.fvs, look: S.look, zoom: S.zoom, anch: S.anch, proj: S.proj, trk: S.trk, aimLink: S.aimLink, libre: S.libre,
  replay: S.replay, rec: S.rec, recAsk: S.recAsk, recLoop: S.recLoop && { a: S.recLoop.a, b: S.recLoop.b }, hat: S.hat, sens: S.sens, thr: S.thr, devOn: S.devOn, dual: S.dual, focus: document.hasFocus(), vis: document.visibilityState });
export function start(extra) { log('session', { sid: SID, version: VERSION, build: BUILD, clip: S.CLIP, ua: navigator.userAgent, url: location.href, screen: [screen.width, screen.height], ...extra }); }
export function mark(note = '') { // « bug ici »: the state + the last seconds, sent at once
  const e = log('BUG', { note, ...state() }); emit('chip', '🐞 Noté dans le journal (' + new Date().toLocaleTimeString() + ') : dites-moi ce qui s’est passé'); flush(true); return e;
}
export function anomaly(kind, o) { const e = log('anomaly', { kind, ...o, ...state() }); console.warn('atelier360 anomaly', kind, e); return e; }
export async function flush(now) {
  const t = performance.now(); if (!out.length || (!now && t - lastSent < 3000)) return; lastSent = t;
  const lines = out; out = [];
  try { const keep = J.slice(-3000); localStorage.setItem('atelier360v2:log', JSON.stringify({ sid: SID, J: keep })); } catch {}
  if (!sendTo) return;
  let ok = false; try { ok = await sendTo({ sid: SID, clip: S.CLIP, lines }); } catch {}
  if (!ok) { out = lines.concat(out).slice(-5000); }
}
export function download() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([J.map(e => JSON.stringify(e)).join('\n') + '\n'], { type: 'application/x-ndjson' }));
  a.download = `atelier360_${S.CLIP || 'v2'}_journal_${SID}.jsonl`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
addEventListener('error', e => log('error', { msg: e.message, at: `${e.filename}:${e.lineno}` }));
addEventListener('unhandledrejection', e => log('error', { msg: String(e.reason?.message || e.reason) }));
addEventListener('focus', () => log('focus', { on: true })); addEventListener('blur', () => log('focus', { on: false }));
document.addEventListener('visibilitychange', () => { log('visible', { v: document.visibilityState }); if (document.visibilityState === 'hidden') flush(true); });
addEventListener('gamepadconnected', e => log('pad', { on: true, id: e.gamepad.id, mapping: e.gamepad.mapping, axes: e.gamepad.axes.length, buttons: e.gamepad.buttons.length }));
addEventListener('gamepaddisconnected', e => log('pad', { on: false, id: e.gamepad.id }));
window.__journal = { J, mark, download, flush, state };
