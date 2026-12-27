// the 360 video (orig.mp4): frame number, seeks (one at a time, the last asked wins), play / pause
import { S, emit } from './state.js';
import { log, caller, anomaly } from './log.js';
export const vid = document.createElement('video');
vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.id = 'vid';
let want = null; // frame asked while a seek is still running
export const frame = () => want != null ? want : Math.max(0, Math.min(S.N - 1, Math.floor(vid.currentTime * S.fps + 1e-3)));
export const shownFrame = () => Math.max(0, Math.min(S.N - 1, Math.floor(vid.currentTime * S.fps + 1e-3)));
export const seeking = () => vid.seeking || want != null;
export function seek(f) {
  f = Math.max(0, Math.min(S.N - 1, Math.round(f)));
  log('seek', { to: f, from: frame(), busy: vid.seeking, by: caller() }); lastSeekBy = caller();
  if (!vid.paused) { vid.pause(); emit('play', false); }
  want = f;
  if (!vid.seeking) vid.currentTime = (f + .5) / S.fps;
  emit('frame', f);
}
vid.addEventListener('seeked', () => {
  if (want != null && want !== shownFrame()) { vid.currentTime = (want + .5) / S.fps; return; }
  want = null; emit('frame', frame()); emit('seeked');
});
export const playing = () => !vid.paused;
let askedPlay = -1e9, lastSeekBy = '';
export function play(on = vid.paused) {
  log('play()', { on, paused: vid.paused, by: caller() });
  if (on) { askedPlay = performance.now(); want = null; vid.playbackRate = 1; vid.play().catch(e => emit('toast', e.name === 'NotAllowedError' ? 'Cliquez une fois dans la page pour autoriser la lecture' : 'Lecture impossible : ' + e.message)); }
  else vid.pause();
  emit('play', on);
}
vid.addEventListener('ended', () => emit('play', false));
export function load(url) { if (/^https?:/.test(url)) vid.crossOrigin = 'anonymous'; vid.src = url; }
export function jump(f) { // go to a frame without stopping the playback (the take's loop)
  log('jump', { to: f, by: caller() });
  want = null; vid.currentTime = (Math.max(0, Math.min(S.N - 1, f)) + .5) / S.fps;
}
export function setRate(r) { if (vid.playbackRate !== r) { if (Math.abs(vid.playbackRate - r) > .05) log('rate', { r, by: caller() }); vid.playbackRate = r; } }
// the video's own events, in the journal; a playback nobody asked for (no play() in the last 0.8 s) is noted and stopped
for (const ev of ['play', 'pause', 'ratechange', 'waiting', 'stalled', 'ended', 'error'])
  vid.addEventListener(ev, () => log('v.' + ev, { ct: vid.currentTime, rate: vid.playbackRate, paused: vid.paused }));
vid.addEventListener('play', () => {
  if (S.viewer || performance.now() - askedPlay < 800) return;
  anomaly('autoplay', { ct: vid.currentTime, lastSeekBy }); vid.pause(); emit('play', false); emit('chip', '⚠ La vidéo est partie toute seule : arrêtée, noté dans le journal');
});
