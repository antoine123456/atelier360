// HOTAS (Thrustmaster T.Flight HOTAS X), numpad and keyboard. The mapping lives in localStorage ('atelier360v2:hotas',
// 'atelier360v2:numpad'), set from the settings view; defaults = the user's assignment (hotas.html).
import { S, emit } from './state.js';
import { clamp } from './util.js';
import { frame, seek, play, playing, setRate, seeking, vid } from './video.js';
import { projCycle, projSet, fvSet } from './view.js';
import { trkCycle, trkSet } from './track.js';
import { stickInput, nudge, libreToggle, aimLinkSet } from './stick.js';
import { recToggle, recAnswer, replayToggle, recStart } from './rec.js';
import { noteJump } from './notes.js';

// raw controls of the HOTAS X in Chrome (Mac): b = button index, a = axis index, h = hat (axis 9 value)
export const BIND = { trig: ['b', 0], b2: ['b', 1], b3: ['b', 2], b4: ['b', 3], b5: ['b', 4], b6: ['b', 5], b7: ['b', 6], b8: ['b', 7], se: ['b', 8], st: ['b', 9], b11: ['b', 10], b12: ['b', 11],
  hatU: ['h', 9, -1], hatR: ['h', 9, -.42857], hatD: ['h', 9, .14286], hatL: ['h', 9, .71429], sx: ['a', 0], sy: ['a', 1], tw: ['a', 5], thr: ['a', 2], rk: ['a', 6] };
export const NAME = { trig: '1', b2: '2', b3: '3', b4: '4', b5: '5', b6: '6', b7: '7', b8: '8', se: 'SE', st: 'ST', b11: '11', b12: '12', hatU: 'hat ↑', hatR: 'hat →', hatD: 'hat ↓', hatL: 'hat ←', sx: 'X', sy: 'Y', tw: 'twist', thr: 'gaz', rk: 'bascule' };
export const STICK = ['trig', 'b2', 'b3', 'b4', 'hatU', 'hatD', 'hatL', 'hatR', 'sx', 'sy', 'tw'], THROTTLE = ['b5', 'b6', 'b7', 'b8', 'se', 'st', 'b11', 'b12', 'thr', 'rk'];
export const DEF = { trig: 'next', b2: 'hatMode', b3: 'libre', b4: 'aimOpp', b5: 'projCycle', b6: 'trk', b7: 'aimLink', b8: 'play', se: 'replay', st: 'recStart', b11: 'rec', b12: 'recKeep',
  hatU: 'hat', hatD: 'hat', hatL: 'hat', hatR: 'hat', sx: 'hdg', sy: 'pitch', tw: 'fov', thr: 'speed', rk: 'proj' };
export const DEF_INV = { sy: true, tw: true };
export const ACT_BT = { '': 'Rien', next: 'Image suivante', prev: 'Image précédente', fwd1: '+1 s', back1: '−1 s', hat: 'Flèches (selon le mode du 2)', hatMode: 'Flèches : mouvement / 1 s / image',
  libre: 'Vue libre ↔ vue ressort', aimLink: '⚫ Viseur suit la ◆ Cible', aimOpp: '⚫ Viseur opposé à la ◆ Cible', projCycle: 'Projection suivante', trk: 'Suivi suivant',
  play: 'Lecture / pause (vue au manche)', replay: 'Relire l’enregistrement / pause', recStart: 'Début de l’enregistrement', rec: 'Rec · arrêt → boucle', recKeep: 'Garder · maintenu 2 s : annuler', skiLines: 'Lignes des skis' };
export const ACT_AX = { '': 'Rien', hdg: 'Cap', pitch: 'Assiette', roll: 'Roulis', fov: 'Zoom', proj: 'Projection', speed: 'Vitesse de lecture' };
export const HAT = { move: ['Flèches : mouvement', { hatL: 'hdgL', hatR: 'hdgR', hatU: 'pitchU', hatD: 'pitchD' }], sec: ['Flèches : 1 s', { hatL: 'back1', hatR: 'fwd1', hatU: 'noteNext', hatD: 'notePrev' }],
  frame: ['Flèches : image', { hatL: 'prev', hatR: 'next', hatU: 'noteNext', hatD: 'notePrev' }] };
export const NUMPAD_DEF = { Numpad7: 'trk:head', Numpad8: 'trk:gaze', Numpad9: 'trk:person', Numpad4: 'trk:skis', Numpad5: 'trk:', Numpad6: 'trk:move', Numpad1: 'trk:slope', Numpad2: 'skiLines', Numpad3: 'aimOpp',
  Numpad0: 'play', NumpadDecimal: 'aimLink', NumpadDivide: 'proj:flat', NumpadMultiply: 'proj:fish', NumpadSubtract: 'proj:planet', NumpadAdd: 'proj:tunnel', NumpadEnter: 'keep' };
export const ACT_NP = { '': 'Rien', 'trk:head': 'Suivi : tête', 'trk:gaze': 'Suivi : regard', 'trk:person': 'Suivi : personne', 'trk:skis': 'Suivi : skis', 'trk:': 'Suivi : libre', 'trk:move': 'Suivi : sens du mouvement',
  'trk:slope': 'Suivi : pente', skiLines: 'Lignes des skis', aimOpp: 'Viseur opposé à la Cible', aimLink: 'Viseur suit la Cible', 'proj:flat': 'Normale', 'proj:fish': 'Fisheye', 'proj:planet': 'Petite planète',
  'proj:tunnel': 'Tunnel', keep: 'Garder la prise', play: 'Lecture / pause', replay: 'Relire l’enregistrement', rec: 'Rec', libre: 'Vue libre ↔ ressort', projCycle: 'Projection suivante' };
export const NP_KEYS = { Numpad7: '7', Numpad8: '8', Numpad9: '9', Numpad4: '4', Numpad5: '5', Numpad6: '6', Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad0: '0', NumpadDecimal: '.', NumpadDivide: '/', NumpadMultiply: '*', NumpadSubtract: '−', NumpadAdd: '+', NumpadEnter: '⏎' };

const LS = 'atelier360v2:hotas', LSN = 'atelier360v2:numpad';
export function mapping() { let M = {}; try { M = JSON.parse(localStorage.getItem(LS) || '{}'); } catch {} return Object.fromEntries(Object.keys(BIND).map(id => [id, { act: M[id]?.act ?? DEF[id], inv: M[id]?.inv ?? !!DEF_INV[id] }])); }
export function setMapping(id, o) { const M = mapping(); M[id] = { ...M[id], ...o }; try { localStorage.setItem(LS, JSON.stringify(M)); } catch {} HM = M; emit('mapping'); }
export function npMapping() { let M = {}; try { M = JSON.parse(localStorage.getItem(LSN) || '{}'); } catch {} return { ...NUMPAD_DEF, ...M }; }
export function setNp(code, act) { const M = npMapping(); M[code] = act; try { localStorage.setItem(LSN, JSON.stringify(M)); } catch {} emit('mapping'); }
export function resetMappings() { try { localStorage.removeItem(LS); localStorage.removeItem(LSN); } catch {} HM = mapping(); emit('mapping'); }
let HM = mapping(); addEventListener('storage', e => { if (e.key === LS) HM = mapping(); });
try { const h = localStorage.getItem('atelier360v2:hat'); if (HAT[h]) S.hat = h; } catch {}

// ---------- actions ----------
const stepHold = { susp: false }; // a frame / second step pauses the throttle until it is moved again
function step(n) { seek(frame() + n); stepHold.susp = true; thrPos = null; }
export function act(a, ctx = {}) {
  switch (a) {
    case 'next': return step(1); case 'prev': return step(-1);
    case 'fwd1': return step(Math.round(S.fps)); case 'back1': return step(-Math.round(S.fps));
    case 'hatMode': { const o = ['move', 'sec', 'frame']; S.hat = o[(o.indexOf(S.hat) + 1) % 3]; try { localStorage.setItem('atelier360v2:hat', S.hat); } catch {} emit('chip', HAT[S.hat][0]); return emit('mode'); }
    case 'libre': return libreToggle();
    case 'aimLink': return aimLinkSet('same'); case 'aimOpp': return aimLinkSet('opp');
    case 'projCycle': return projCycle(1);
    case 'trk': return trkCycle(1);
    case 'play': if (S.replay && !S.recLoop) { S.replay = false; emit('mode'); } return play();
    case 'replay': return replayToggle();
    case 'recStart': return recStart();
    case 'rec': return recToggle();
    case 'keep': return S.recAsk ? recAnswer(true) : emit('chip', 'Rien à garder : ⏎ / 12 servent après une prise');
    case 'cancel': return S.recAsk ? recAnswer(false) : null;
    case 'skiLines': S.skiLines = !S.skiLines; emit('chip', S.skiLines ? 'Lignes des skis' : 'Lignes des skis masquées'); return emit('mode');
    case 'noteNext': return noteJump(1); case 'notePrev': return noteJump(-1);
  }
  if (a?.startsWith('trk:')) return trkSet(a.slice(4) || null);
  if (a?.startsWith('proj:')) return projSet(a.slice(5));
}

// ---------- HOTAS polling ----------
const pick = pads => pads.find(p => p && p.connected && p.mapping !== 'standard' && /hotas|thrustmaster|044f/i.test(p.id)) || null;
export let fwdPad = null; export const setFwdPad = p => { fwdPad = { p, at: performance.now() }; };
let prev = {}, T = 0, rep = {}, hold = {}, rest = {}, thr0 = null, thrOn = false, thrV0 = null, thrPos = null, thrPlay = false;
export const live = { pad: null, ax: {}, hot: null, hotT: 0 }; // for the settings view
const CTR = new Set(['sx', 'sy', 'tw', 'rk']);
export const REC_LONG = 2000;
export function poll(now) {
  const dt = Math.min(.05, (now - T) / 1000 || 0); T = now;
  let pads = []; try { pads = [...(navigator.getGamepads?.() || [])]; } catch {}
  const useFwd = !document.hasFocus() && fwdPad && now - fwdPad.at < 250; // the video window has the focus: it forwards the pad
  const p = useFwd ? fwdPad.p : pick(pads);
  live.pad = p;
  if (!p) { S.devOn = false; prev = {}; return; }
  if (!document.hasFocus() && !useFwd) { S.devOn = false; emit('status', 'HOTAS en pause : cliquez dans une fenêtre de l’éditeur'); return; } // Chrome freezes a pad's values in a window without the focus
  S.devOn = true;
  const M = HM;
  const raw = id => { const [t, i, v] = BIND[id]; if (t === 'b') return p.buttons[i]?.pressed ? 1 : 0; const x = p.axes[i] ?? 0; if (t === 'h') return Math.abs(x - v) < .08 ? 1 : 0; return x; };
  const ax = id => { // dead zone around the rest point the stick really comes back to (learnt near the centre only)
    let v = raw(id); if (Math.abs(v) > 1.01) return 0;
    const st = rest[id] ||= { v: 0, last: v, t: now };
    if (Math.abs(v - st.last) > .03) { st.last = v; st.t = now; } else if (now - st.t > 1200 && Math.abs(v) < .2) st.v = v;
    if (Math.abs(v) < .1) v = st.v;
    v -= st.v; const dz = .1, o = Math.abs(v) < dz ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - dz) / (1 - dz));
    live.ax[id] = { raw: raw(id), rest: st.v, dz, v: o }; return M[id].inv ? -o : o;
  };
  const cur = {}; for (const id in BIND) if (BIND[id][0] !== 'a') cur[id] = raw(id);
  const was = prev; prev = cur;
  // axes
  let h = 0, pt = 0, z = 0;
  for (const id of ['sx', 'sy', 'tw', 'rk']) {
    const a = M[id].act, v = ax(id); if (!a || !v) continue;
    if (a === 'hdg') h += v; else if (a === 'pitch') pt += v; else if (a === 'fov') z += v;
    else if (a === 'roll') { const o = S.fvs; emitView({ ...o, roll: clamp(o.roll + v * 45 * dt, -60, 60) }); }
    else if (a === 'proj') { const o = S.fvs; emitView({ ...o, d: clamp(o.d + v * .8 * dt, 0, 1) }); }
  }
  for (const [id, k] of [['hatL', -1], ['hatR', 1], ['hatU', 1], ['hatD', -1]]) { // arrows in move mode: held = turn
    if (!cur[id] || M[id].act !== 'hat' || S.hat !== 'move') continue;
    if (id === 'hatL' || id === 'hatR') h += k; else pt += k;
  }
  stickInput(dt, h, pt, z);
  throttle(now, dt, M.thr.act === 'speed' ? raw('thr') * (M.thr.inv ? -1 : 1) : null);
  // buttons
  for (const id in cur) {
    let a = M[id].act; if (a === 'hat') a = HAT[S.hat][1][id];
    const on = cur[id], hit = on && !was[id];
    if (hit) { live.hot = id; live.hotT = now; }
    if (!a || a === 'hdgL' || a === 'hdgR' || a === 'pitchU' || a === 'pitchD') continue;
    if (a === 'recKeep') { // 12: short press keeps the take, held 2 s cancels it (only while « Garder ? » is asked)
      if (hit) hold[id] = now;
      else if (on && hold[id] != null && S.recAsk) { const t = now - hold[id]; S.holdP = t > 250 ? Math.min(1, t / REC_LONG) : 0; if (t > REC_LONG) { hold[id] = null; S.holdP = 0; recAnswer(false); } }
      else if (!on && was[id] && hold[id] != null) { hold[id] = null; S.holdP = 0; act('keep'); }
      continue;
    }
    const n = { next: 1, prev: -1, fwd1: 1, back1: -1 }[a];
    if (n) { // repeat while held: 350 ms, then 15 / s; released = nothing left armed
      if (hit) { act(a); rep[id] = now + 350; }
      else if (!on) delete rep[id];
      else if (rep[id] != null && now > rep[id] && !seeking()) { act(a); rep[id] = now + 1000 / 15; }
      continue;
    }
    if (hit) act(a);
  }
}
const emitView = v => fvSet(v);
function throttle(now, dt, v) { // throttle: forward plays forward, back plays backward, the middle (±20 %) stops; waits until it is moved once
  if (v == null) return;
  v = -v; live.ax.thr = { raw: -v, rest: 0, dz: .2, v: S.thr ? 1 : 0 };
  if (thr0 == null) thr0 = v; if (!thrOn && Math.abs(v - thr0) > .05) thrOn = true;
  if (!thrOn) { S.thr = 0; return; }
  if (stepHold.susp === true) stepHold.susp = v; // a step: hold the throttle until it moves
  if (typeof stepHold.susp === 'number') { if (Math.abs(v - stepHold.susp) < .08) { S.thr = 0; return; } stepHold.susp = false; }
  const dz = .2, t = Math.abs(v), r = t < dz ? 0 : Math.sign(v) * ((t - dz) / (1 - dz)) ** 2 * 4;
  S.thr = r;
  if (r > .06) { // forward: the video plays at that rate (smooth)
    setRate(clamp(r, .07, 4)); if (!playing()) { play(true); setRate(clamp(r, .07, 4)); } thrPlay = true; thrPos = null; return;
  }
  if (thrPlay) { thrPlay = false; if (playing()) play(false); setRate(1); }
  if (r < -.06 || (r > 0 && r <= .06)) { // backward (or very slow): frame by frame, one seek at a time
    if (thrPos == null) thrPos = frame() + .5;
    thrPos = clamp(thrPos + r * S.fps * dt, 0, S.N - .01);
    const f = Math.floor(thrPos); if (f !== frame() && !seeking()) seek(f);
  } else thrPos = null;
}

// ---------- keyboard and numpad ----------
export function key(e) {
  if (e.target?.matches?.('input,select,textarea')) return false;
  const np = npMapping()[e.code];
  if (np !== undefined && e.code.startsWith('Numpad')) { e.preventDefault(); if (np) act(np); return true; }
  const k = e.key, sh = e.shiftKey;
  const A = { ' ': 'play', ArrowRight: sh ? 'fwd1' : 'next', ArrowLeft: sh ? 'back1' : 'prev', Enter: 'keep', Backspace: 'cancel', r: 'rec', R: 'rec', p: 'projCycle', P: 'projCycle',
    s: 'trk', S: 'trk', l: 'libre', L: 'libre', g: 'skiLines', G: 'skiLines', e: 'replay', E: 'replay', Home: 'recStart' }[k];
  if (A) { e.preventDefault(); act(A); return true; }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); nudge(0, k === 'ArrowUp' ? 3 : -3); return true; }
  return false;
}
export { vid };
