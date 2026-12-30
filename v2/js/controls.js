// HOTAS (Thrustmaster T.Flight HOTAS X), numpad and keyboard. The mapping lives in localStorage ('atelier360v2:hotas',
// 'atelier360v2:numpad'), set from the settings view; defaults = the user's assignment (hotas.html).
import { tr } from './i18n.js';
import { S, emit } from './state.js';
import { clamp } from './util.js';
import { frame, seek, play, playing, setRate, seeking, vid } from './video.js';
import { projCycle, projSet, fvSet } from './view.js';
import { trkCycle, trkSet } from './track.js';
import { stickInput, nudge, libreToggle, aimLinkSet, aimAlign, aimFree, following, baseFov, ressortHere } from './stick.js';
import { recToggle, recAnswer, replayToggle, recStart, runNav, runHere, runDelete, runPlay, leaveReplay, punchIn } from './rec.js';
import { noteJump } from './notes.js';
import { log, anomaly, mark } from './log.js';
import BINDING from '../hotas-binding.json' with { type: 'json' };

// raw controls of the HOTAS X in Chrome (Mac): b = button index, a = axis index, h = hat (axis 9 value)
export const BIND = { trig: ['b', 0], b2: ['b', 1], b3: ['b', 2], b4: ['b', 3], b5: ['b', 4], b6: ['b', 5], b7: ['b', 6], b8: ['b', 7], se: ['b', 8], st: ['b', 9], b11: ['b', 10], b12: ['b', 11],
  hatU: ['h', 9, -1], hatR: ['h', 9, -.42857], hatD: ['h', 9, .14286], hatL: ['h', 9, .71429], sx: ['a', 0], sy: ['a', 1], tw: ['a', 5], thr: ['a', 2], rk: ['a', 6] };
export const NAME = { trig: '1', b2: '2', b3: '3', b4: '4', b5: '5', b6: '6', b7: '7', b8: '8', se: 'SE', st: 'ST', b11: '11', b12: '12', hatU: 'hat ↑', hatR: 'hat →', hatD: 'hat ↓', hatL: 'hat ←', sx: 'X', sy: 'Y', tw: 'twist', thr: 'gaz', rk: 'bascule' };
export const STICK = ['trig', 'b2', 'b3', 'b4', 'hatU', 'hatD', 'hatL', 'hatR', 'sx', 'sy', 'tw'], THROTTLE = ['b5', 'b6', 'b7', 'b8', 'se', 'st', 'b11', 'b12', 'thr', 'rk'];
// THE assignment: v2/hotas-binding.json (in the repository, versioned). Never replace it by defaults written here.
export const REF = Object.fromEntries(Object.keys(BIND).map(id => { const c = BINDING.controls[id] || {}; return [id, { act: c.act ?? '', inv: !!c.inv, bind: c.bind || BIND[id] }]; }));
export const DEF = Object.fromEntries(Object.entries(REF).map(([id, c]) => [id, c.act]));
export const DEF_INV = Object.fromEntries(Object.entries(REF).map(([id, c]) => [id, c.inv]));
export const ACT_BT = { '': 'Rien', next: 'Image suivante', prev: 'Image précédente', fwd1: '+1 s', back1: '−1 s', hat: 'Flèches (selon le mode du 2)', hatMode: 'Flèches : mouvement / 1 s / image / sensibilité',
  libre: 'Vue libre ↔ vue ressort', aimLink: '⚫ Viseur sur la ◆ Cible + Vue libre · maintenu : Viseur libre', aimFree: '⚫ Viseur libre', aimOpp: '⚫ Viseur opposé à la ◆ Cible', projCycle: 'Projection suivante', trk: 'Suivi suivant · maintenu : aucun suivi',
  play: 'Lecture / pause (vue au manche)', replay: 'Relire l’enregistrement / pause', recStart: 'Début de l’enregistrement (puis du précédent… puis de la séquence) ; en lecture, continue', runNext: 'Fin de l’enregistrement (puis du suivant… puis de la séquence) ; en lecture, continue', rec: 'Rec · arrêt → boucle', recKeep: '12 : relire le passage (hors enregistrement) · en Rec : arrêter et garder · Garder ? : garder · maintenu 2 s : annuler / supprimer le passage', runPlay: 'Relire le passage depuis son début', skiLines: 'Lignes des skis', trkPrev: 'Suivi précédent', trkFree: 'Suivi libre', 'proj:flat': 'Projection : normale', 'proj:fish': 'Projection : fisheye', 'proj:planet': 'Projection : petite planète', 'proj:tunnel': 'Projection : tunnel',
  hdgL: 'Tourner à gauche (maintenu)', hdgR: 'Tourner à droite (maintenu)', pitchU: 'Regarder plus haut (maintenu)', pitchD: 'Regarder plus bas (maintenu)', zoomIn: 'Zoomer (maintenu)', zoomOut: 'Dézoomer (maintenu)', level: 'Horizon à plat', noteNext: 'Annotation suivante', notePrev: 'Annotation précédente', bug: '🐞 Noter un bug dans le journal' };
// v1 actions that v2 no longer has (keys, aim mode, scenes…): shown as such, they do nothing
export const V1_GONE = { aim: 'Mode viser', key: 'Poser une clé', keyDel: 'Supprimer la clé', recDel: 'Supprimer l’enregistrement', follow: 'Suivre l’enregistrement', plan: 'Suivre le plan', center: 'Recentrer', sIn: 'Début de scène', sOut: 'Fin de scène', note: 'Note', esc: 'Échap', shift: 'Modificateur', other: 'Autre', scrub: 'Position dans le temps', aimX: 'Viseur ↔', aimY: 'Viseur ↕' };
export const ACT_AX = { '': 'Rien', hdg: 'Cap', pitch: 'Assiette', roll: 'Roulis', fov: 'Zoom', proj: 'Projection', speed: 'Vitesse de lecture' };
export const HAT = { move: ['Flèches : mouvement', { hatL: 'hdgL', hatR: 'hdgR', hatU: 'pitchU', hatD: 'pitchD' }], sec: ['Flèches : 1 s', { hatL: 'back1', hatR: 'fwd1', hatU: 'noteNext', hatD: 'notePrev' }],
  frame: ['Flèches : image', { hatL: 'prev', hatR: 'next', hatU: 'noteNext', hatD: 'notePrev' }],
  sens: ['Flèches : sensibilité', { hatU: 'sensXYUp', hatD: 'sensXYDn', hatR: 'sensZUp', hatL: 'sensZDn' }] }; // ↑ ↓ manche (cap / assiette) · → ← zoom
export const NUMPAD_DEF = { Numpad7: 'trk:head', Numpad8: 'trk:gaze', Numpad9: 'trk:person', Numpad4: 'trk:skis', Numpad5: 'trk:', Numpad6: 'trk:move', Numpad1: 'trk:slope', Numpad2: 'skiLines', Numpad3: 'aimOpp',
  Numpad0: 'play', NumpadDecimal: 'aimLink', NumpadDivide: 'proj:flat', NumpadMultiply: 'proj:fish', NumpadSubtract: 'proj:planet', NumpadAdd: 'proj:tunnel', NumpadEnter: 'keep' };
export const ACT_NP = { '': 'Rien', 'trk:head': 'Suivi : tête', 'trk:gaze': 'Suivi : regard', 'trk:person': 'Suivi : personne', 'trk:skis': 'Suivi : skis', 'trk:': 'Suivi : libre', 'trk:move': 'Suivi : sens du mouvement',
  'trk:slope': 'Suivi : pente', skiLines: 'Lignes des skis', aimOpp: 'Viseur opposé à la Cible', aimLink: 'Viseur suit la Cible', 'proj:flat': 'Normale', 'proj:fish': 'Fisheye', 'proj:planet': 'Petite planète',
  'proj:tunnel': 'Tunnel', keep: 'Garder la prise', play: 'Lecture / pause', replay: 'Relire l’enregistrement', rec: 'Rec', libre: 'Vue libre ↔ ressort', projCycle: 'Projection suivante' };
export const NP_KEYS = { Numpad7: '7', Numpad8: '8', Numpad9: '9', Numpad4: '4', Numpad5: '5', Numpad6: '6', Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad0: '0', NumpadDecimal: '.', NumpadDivide: '/', NumpadMultiply: '*', NumpadSubtract: '−', NumpadAdd: '+', NumpadEnter: '⏎' };

const LS = 'atelier360v2:hotas', LSN = 'atelier360v2:numpad', LS1 = 'atelier360:hotas';
// v1's assignment (same site, same browser storage): what the user set in hotas.html / the v1 editor, with v1's migrations
// m1–m14 applied on a copy (nothing written back). v2 starts from it; a change made in the v2 settings wins for that control.
export const V1_ACT = { sticky: 'libre', off: '', pFlat: 'proj:flat', pFish: 'proj:fish', pPlanet: 'proj:planet', pTunnel: 'proj:tunnel', keyNext: 'noteNext', keyPrev: 'notePrev' };
function v1Migrate(M) {
  const L = k => { try { return localStorage.getItem('atelier360:hotas:' + k); } catch { return '1'; } }, all = () => Object.values(M), b = (c, i) => c.bind?.t === 'b' && c.bind.i === i;
  if (!L('m1') && M.sx?.act === 'roll' && M.sy?.act === 'pitch') { M.sx.act = 'pitch'; M.sy.act = 'roll'; }
  if (!L('m2')) for (const c of all()) if (c.bind?.t === 'a' && (c.bind.i === 0 || c.bind.i === 1)) { c.act = c.bind.i === 0 ? 'hdg' : 'pitch'; c.inv = false; c.mode = 'rate'; }
  if (!L('m3')) for (const c of all()) { if (b(c, 0)) c.act = 'next'; else if (b(c, 1)) c.act = 'aim'; else if (b(c, 2) && !c.act) c.act = 'rec'; if (c.act === 'fov') c.inv = !c.inv; }
  if (!L('m4')) for (const c of all()) if (c.bind?.t === 'a' && c.bind.i === 1) c.inv = !c.inv;
  if (!L('m5')) for (const c of all()) { if (b(c, 1)) c.act = 'hatMode'; else if (b(c, 3)) c.act = 'aim'; }
  if (!L('m6')) for (const c of all()) { if (b(c, 6) && (!c.act || c.act === 'keyPrev')) c.act = 'trk'; else if (b(c, 7) && (!c.act || c.act === 'keyNext')) c.act = 'trkFree'; }
  if (!L('m7')) for (const c of all()) if (b(c, 4) && (!c.act || c.act === 'play')) c.act = 'projCycle';
  if (!L('m8')) for (const c of all()) if (b(c, 7)) c.act = 'play';
  if (!L('m9')) for (const c of all()) { if (c.bind?.t !== 'b') continue; const a = { 10: 'rec', 11: 'recDel', 8: 'replay', 2: '', 3: '', 5: '' }[c.bind.i]; if (a !== undefined) c.act = a; }
  if (!L('m10')) for (const c of all()) { if (b(c, 5)) c.act = 'trk'; else if (b(c, 6)) c.act = 'key'; }
  if (!L('m11')) for (const c of all()) if (b(c, 9)) c.act = 'recStart';
  if (!L('m12')) for (const c of all()) { if (b(c, 11)) c.act = 'aimLink'; else if (b(c, 3)) c.act = 'aimOpp'; }
  if (!L('m13')) for (const c of all()) if (b(c, 2)) c.act = 'sticky';
  if (!L('m14')) for (const c of all()) { if (b(c, 6)) c.act = 'aimLink'; else if (b(c, 11)) c.act = 'recKeep'; }
  return M;
}
export function v1Mapping() { // -> {id: {act, inv, bind}} exactly as v1 resolves it (stored entry, else its defaults)
  let M = null; try { M = JSON.parse(localStorage.getItem(LS1) || 'null'); } catch {}
  if (!M) return null;
  M = v1Migrate(M);
  return Object.fromEntries(Object.keys(BIND).map(id => {
    const m = M[id], hat = /^hat/.test(id);
    let act = m ? (m.act || '') : DEF[id]; act = V1_ACT[act] ?? act;
    if (hat) act = 'hat'; // v1: the arrows always follow the mode of the 2
    if (id === 'b8' && act === 'play') act = 'runNext'; // 27/12: 8 = end of the recorded passage, then the next one (ST: start, then the previous one); play / pause stays on 0, Space, the throttle
    return [id, { act, inv: m ? !!m.inv : !!DEF_INV[id], bind: m?.bind ? [m.bind.t, m.bind.i, m.bind.v] : BIND[id] }];
  }));
}
const LSD = 'atelier360v2:hotas:changes'; // only what was changed in the v2 settings, field by field
try { localStorage.removeItem(LS); } catch {} // v2.01 saved a whole map of its own defaults there: it hid the real assignment
const changes = () => { try { return JSON.parse(localStorage.getItem(LSD) || '{}'); } catch { return {}; } };
export function mapping() {
  const D = changes();
  return Object.fromEntries(Object.keys(BIND).map(id => [id, { act: D[id]?.act ?? REF[id].act, inv: D[id]?.inv ?? REF[id].inv, bind: D[id]?.bind ?? REF[id].bind }]));
}
export function v1Diff() { // controls where hotas.html (v1, this browser) says something else than the reference
  const V = v1Mapping(); if (!V) return [];
  return Object.keys(BIND).filter(id => !/^hat/.test(id) && (V[id].act !== REF[id].act && !(id === 'b8' && V[id].act === 'play') || V[id].inv !== REF[id].inv || String(V[id].bind) !== String(REF[id].bind)));
}
export const changed = () => Object.keys(changes()).filter(id => BIND[id]);
export function setMapping(id, o) {
  const D = changes(); D[id] = { ...D[id], ...o };
  for (const k of Object.keys(D[id])) if (JSON.stringify(D[id][k]) === JSON.stringify(REF[id][k])) delete D[id][k]; // back to the reference: not a change
  if (!Object.keys(D[id]).length) delete D[id];
  try { localStorage.setItem(LSD, JSON.stringify(D)); } catch {} HM = mapping(); emit('mapping');
}
export function bindingJSON() { // the current assignment, in the file's format (to save it as the new reference)
  const M = mapping(); return JSON.stringify({ ...BINDING, saved: new Date().toISOString().slice(0, 10), controls: Object.fromEntries(Object.entries(M).map(([id, c]) => [id, { bind: c.bind, act: c.act, ...(BIND[id][0] === 'a' ? { inv: c.inv } : {}) }])) }, null, 1);
}
export function npMapping() { let M = {}; try { M = JSON.parse(localStorage.getItem(LSN) || '{}'); } catch {} return { ...NUMPAD_DEF, ...M }; }
export function setNp(code, act) { const M = npMapping(); M[code] = act; try { localStorage.setItem(LSN, JSON.stringify(M)); } catch {} emit('mapping'); }
export function resetMappings() { try { localStorage.removeItem(LSD); localStorage.removeItem(LSN); } catch {} HM = mapping(); emit('mapping'); }
let HM = mapping(); addEventListener('storage', e => { if (e.key === LSD) { HM = mapping(); emit('mapping'); } });
try { let h = localStorage.getItem('atelier360v2:hat') || localStorage.getItem('hotasHat'); if (h === 'time') h = 'sec'; if (HAT[h]) S.hat = h; } catch {} // v1's arrow mode until changed here

// ---------- axis sensitivity (2 → « Flèches : sensibilité »: ↑ ↓ the stick, → ← the zoom), kept in this browser ----------
S.sens = { xy: 1, z: 1 }; try { Object.assign(S.sens, JSON.parse(localStorage.getItem('atelier360v2:sens') || '{}')); } catch {}
const SENS = [.25, .35, .5, .7, 1, 1.4, 2, 2.8, 4];
function sensStep(a) {
  const k = a.startsWith('sensXY') ? 'xy' : 'z', up = a.endsWith('Up'), i = SENS.reduce((b, x, j) => Math.abs(x - S.sens[k]) < Math.abs(SENS[b] - S.sens[k]) ? j : b, 0);
  S.sens[k] = SENS[clamp(i + (up ? 1 : -1), 0, SENS.length - 1)]; try { localStorage.setItem('atelier360v2:sens', JSON.stringify(S.sens)); } catch {}
  emit('chip', `Sensibilité ${k === 'xy' ? 'manche (cap / assiette)' : 'zoom'} ×${String(S.sens[k]).replace('.', ',')}`);
}
export const sensTxt = () => `sens. manche ×${String(S.sens.xy).replace('.', ',')} · zoom ×${String(S.sens.z).replace('.', ',')}`;

// ---------- actions ----------
const stepHold = { susp: false }; // a frame / second step pauses the throttle until it is moved again
function step(n) { ressortHere(); seek(frame() + n); stepHold.susp = true; thrPos = null; }
// v2.25: the arrows' function set directly (on-screen « Flèches » switch), same as cycling with 2
export function setHat(h) { if (!HAT[h]) return; S.hat = h; try { localStorage.setItem('atelier360v2:hat', S.hat); } catch {} emit('chip', HAT[S.hat][0]); emit('mode'); }
export function act(a, ctx = {}) {
  if (a) { log('act', { a, by: ctx.by }); live.input = performance.now(); }
  switch (a) {
    case 'next': return step(1); case 'prev': return step(-1);
    case 'fwd1': return step(Math.round(S.fps)); case 'back1': return step(-Math.round(S.fps));
    case 'sensXYUp': case 'sensXYDn': case 'sensZUp': case 'sensZDn': return sensStep(a);
    case 'hatMode': { const o = Object.keys(HAT); return setHat(o[(o.indexOf(S.hat) + 1) % o.length]); }
    case 'libre': return libreToggle();
    case 'aimLink': return aimAlign(); case 'aimFree': return aimFree(); case 'aimOpp': return aimLinkSet('opp');
    case 'projCycle': return projCycle(1);
    case 'trk': return trkCycle(1); case 'trkPrev': return trkCycle(-1); case 'trkFree': return trkSet(null);
    case 'level': return fvSet({ ...S.fvs, roll: 0 });
    case 'play': return play(); // SE, 0, Espace: only play / pause, whatever the state (RELECTURE stays RELECTURE)
    case 'replay': case 'runPlay': return S.rec || S.recAsk ? null : runPlay();
    case 'esc': return leaveReplay('Vue libre');
    case 'recStart': return recStart(); case 'runNext': return runNav(1);
    case 'rec': return recToggle();
    case 'keep': return S.recAsk ? recAnswer(true) : emit('chip', 'Rien à garder : ⏎ / 12 servent après une prise');
    case 'cancel': return S.recAsk ? recAnswer(false) : null;
    case 'skiLines': S.skiLines = !S.skiLines; emit('chip', S.skiLines ? 'Lignes des skis' : 'Lignes des skis masquées'); return emit('mode');
    case 'bug': return mark(ctx.by ? 'bouton ' + ctx.by : '');
    case 'noteNext': return noteJump(1); case 'notePrev': return noteJump(-1);
  }
  if (a?.startsWith('trk:')) return trkSet(a.slice(4) || null);
  if (a?.startsWith('proj:')) return projSet(a.slice(5));
}

// ---------- HOTAS polling ----------
const pick = pads => { // the HOTAS whatever Chrome's mapping, else the pad the attribution assistant was done with
  const c = pads.filter(p => p && p.connected); let id = null; try { id = localStorage.getItem('atelier360v2:padId'); } catch {}
  return c.find(p => /hotas|thrustmaster|044f/i.test(p.id)) || (id && c.find(p => p.id === id)) || null; };
export let fwdPad = null; let fwdLatch = []; // a press that comes and goes between two polls (editor busy, messages in a burst) still counts
export const setFwdPad = p => { fwdPad = { p, at: performance.now() }; p.buttons.forEach((b, i) => { if (b.pressed) fwdLatch[i] = true; }); };
const FWD_FRESH = 800; // ms: the video window's pad is still the one in use (250 dropped it at every hiccup: « HOTAS en pause »)
let prev = {}, T = 0, rep = {}, hold = {}, rest = {}, thr0 = null, thrOn = false, thrV0 = null, thrPos = null, thrPlay = false;
// v2.23: on-screen HOTAS buttons (« lorsque la manette n'est pas connectée ») — a pressed on-screen button is a pressed button of
// a virtual pad read through the same mapping, so every behaviour (12 held 2 s, 6 held, trigger repeat, hat by mode) is the HOTAS's
export const vpad = { on: {} };
export const realPad = () => { let pads = []; try { pads = [...(navigator.getGamepads?.() || [])]; } catch {} return pick(pads); };
function vPad() {
  const b = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), ax = Array(10).fill(0);
  for (const id in BIND) { const bd = HM[id].bind || BIND[id];
    if (bd[0] === 'b' && vpad.on[id]) b[bd[1]] = { pressed: true, value: 1 };
    else if (bd[0] === 'h') { if (ax[bd[1]] === 0) ax[bd[1]] = 3; if (vpad.on[id]) ax[bd[1]] = bd[2]; } } // hat: 3 = neutral (no direction within .08)
  return { id: 'Boutons à l’écran', virtual: true, connected: true, mapping: '', buttons: b, axes: ax };
}
export const live = { pad: null, ax: {}, hot: null, hotT: 0, npHot: null, npT: 0, input: 0 }; // for the settings view
const CTR = new Set(['sx', 'sy', 'tw', 'rk']);
export const REC_LONG = 2000, TRK_LONG = 600;
export function poll(now) {
  const dt = Math.min(.05, (now - T) / 1000 || 0); T = now;
  let pads = []; try { pads = [...(navigator.getGamepads?.() || [])]; } catch {}
  const useFwd = !document.hasFocus() && fwdPad && now - fwdPad.at < FWD_FRESH; // the video window has the focus: it forwards the pad
  const kb = Object.values(kbd).some(Boolean); // keyboard arrows held (also forwarded by the video window)
  let p = useFwd ? fwdPad.p : !document.hasFocus() && kb ? vPad() : pick(pads) || vPad();
  if (useFwd) p = { ...p, buttons: p.buttons.map((b, i) => fwdLatch[i] && !b.pressed ? { pressed: true, value: 1 } : b) }; // released since: seen once, up next poll
  fwdLatch = [];
  live.pad = p;
  if ((p?.id || null) !== padSeen) { padSeen = p?.id || null; log('padPick', { id: padSeen, fwd: useFwd, n: pads.filter(Boolean).length, mapping: p?.mapping, axes: p?.axes.length, sy: Object.fromEntries(['sx', 'sy', 'tw', 'thr', 'rk'].map(k => [k, HM[k]])) }); }
  if (!p) { S.devOn = false; prev = {}; return; }
  if (!document.hasFocus() && !useFwd && !kb) { if (S.devOn) log('padPause', { reason: 'focus' }); S.devOn = false; emit('status', 'HOTAS en pause : cliquez dans une fenêtre de l’éditeur'); return; } // Chrome freezes a pad's values in a window without the focus
  S.devOn = true;
  const M = HM;
  const raw = id => { const [t, i, v] = M[id].bind || BIND[id]; if (t === 'b') return p.buttons[i]?.pressed ? 1 : 0; const x = p.axes[i] ?? 0; if (t === 'h') return Math.abs(x - v) < .08 ? 1 : 0; return x; };
  const ax = id => { // dead zone around the rest point the stick really comes back to (learnt near the centre only)
    let v = raw(id); if (Math.abs(v) > 1.01) return 0;
    const st = rest[id] ||= { v: 0, last: v, t: now };
    if (Math.abs(v - st.last) > .03) { st.last = v; st.t = now; }
    else if (now - st.t > 1200 && Math.abs(v) < .1 && Math.abs(v - st.v) > .005) { log('rest', { id, from: st.v, to: v }); st.v = v; } // learnt only near the centre (0.2 learnt a held push as the rest)
    const dz = id === 'sx' || id === 'sy' ? .04 : .1; // stick X / Y: small dead zone around the learnt rest (0.1 felt like a dead angle)
    if (Math.abs(v) < dz) v = st.v;
    v -= st.v; const o = Math.abs(v) < dz ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - dz) / (1 - dz));
    live.ax[id] = { raw: raw(id), rest: st.v, dz, v: o };
    const L = axLog[id] ||= { raw: 9, t: 0 }, rw = raw(id); if (Math.abs(L.raw - rw) > .02 && now - L.t > 100) { L.raw = rw; L.t = now; log('ax', { id, raw: rw, rest: st.v, v: o, act: M[id].act, inv: M[id].inv }); live.input = now; }
    return M[id].inv ? -o : o;
  };
  const cur = {}; for (const id in BIND) if (BIND[id][0] !== 'a') cur[id] = raw(id) || (kbd[id] ? 1 : 0);
  const was = prev; prev = cur;
  if (S.wiz) return; // the attribution assistant is listening: no action
  // axes
  let h = 0, pt = 0, z = 0;
  for (const id of ['sx', 'sy', 'tw', 'rk']) {
    const a = M[id].act, v = ax(id); if (!a || !v) continue;
    if (a === 'hdg') h += v; else if (a === 'pitch') pt += v; else if (a === 'fov') z += v;
    else if ((a === 'roll' || a === 'proj') && S.replay && !S.recLoop) punchIn();
    if (a === 'roll') { const o = S.fvs; emitView({ ...o, roll: clamp(o.roll + v * 45 * dt, -60, 60) }); }
    else if (a === 'proj') { const o = S.fvs, d = clamp(o.d + v * .8 * dt, 0, 1); if (following()) S.proj = { fov: baseFov(), pitch: S.proj?.pitch ?? null, d }; emitView({ ...o, d }); }
  }
  for (const id in cur) { // held buttons that move the view (the arrows in move mode, or any button given these actions)
    if (!cur[id]) continue; let a = M[id].act; if (a === 'hat') a = HAT[S.hat][1][id];
    if (a === 'hdgL') h -= 1; else if (a === 'hdgR') h += 1; else if (a === 'pitchU') pt += 1; else if (a === 'pitchD') pt -= 1; else if (a === 'zoomIn') z -= 1; else if (a === 'zoomOut') z += 1;
  }
  stickInput(dt, h * S.sens.xy, pt * S.sens.xy, z * S.sens.z);
  axWatch(now, M);
  throttle(now, dt, M.thr.act === 'speed' ? raw('thr') * (M.thr.inv ? -1 : 1) : null);
  // buttons
  for (const id in cur) {
    let a = M[id].act; if (a === 'hat') a = HAT[S.hat][1][id];
    const on = cur[id], hit = on && !was[id];
    if (hit) { live.hot = id; live.hotT = now; live.input = now; log('btn', { id, on: 1, a }); } else if (!on && was[id]) log('btn', { id, on: 0, a });
    if (hit && S.replay && !S.recLoop && /^(hdg[LR]|pitch[UD]|zoom(In|Out))$/.test(a)) punchIn(); // arrows in move mode: a move too
    if (!a || /^(hdg[LR]|pitch[UD]|zoom(In|Out))$/.test(a) || V1_GONE[a]) continue;
    if (a === 'recKeep') { // 12: short press keeps the take, held 2 s cancels it (only while « Garder ? » is asked)
      // 12 — the state machine (v2/etats.html): REC: short = stop + keep, held 2 s = stop + cancel · GARDER ?: short = keep, held = cancel
      // · LIBRE / RELECTURE: short = replay the passage from its start, held 2 s on a passage = delete it
      if (hit) { hold[id] = now; hold.run = null; }
      else if (on && hold[id] != null && (S.rec || S.recAsk || hold.run || (hold.run = runHere()))) {
        const t = now - hold[id]; S.holdP = t > 250 ? Math.min(1, t / REC_LONG) : 0; S.holdRun = S.rec || S.recAsk ? null : hold.run;
        if (t > REC_LONG) { hold[id] = null; S.holdP = 0; S.holdRun = null; log('act', { a: '12 maintenu', rec: S.rec, ask: S.recAsk });
          if (S.rec) { recToggle(false); recAnswer(false); } else if (S.recAsk) recAnswer(false); else { if (S.replay) leaveReplay(); runDelete(hold.run.a, hold.run.b); } hold.run = null; } }
      else if (!on && was[id] && hold[id] != null) { const t = now - hold[id]; hold[id] = null; S.holdP = 0; S.holdRun = null; hold.run = null;
        if (S.recAsk) act('keep'); else if (S.rec) { log('act', { a: '12 en Rec', t: Math.round(t) }); recToggle(false); recAnswer(true); } // REC: released before 2 s = stop + keep (600 ms–2 s did nothing)
        else if (t < 600) act('runPlay', { by: '12' }); }
      continue;
    }
    if (a === 'aimLink') { // 7 / W (v2.33): short press = Viseur on the Cible + Vue libre (on release); held 0.6 s = Viseur libre
      if (hit) hold[id] = now;
      else if (on && hold[id] != null && now - hold[id] > TRK_LONG) { hold[id] = null; log('act', { a: 'aimFree', by: NAME[id] + ' maintenu' }); live.input = now; aimFree(); }
      else if (!on && was[id] && hold[id] != null) { hold[id] = null; act('aimLink', { by: NAME[id] }); }
      continue;
    }
    if (a === 'trk') { // 6: short press = next tracking mode (on release); held 0.6 s = no tracking (28/12)
      if (hit) hold[id] = now;
      else if (on && hold[id] != null && now - hold[id] > TRK_LONG) { hold[id] = null; log('act', { a: 'trkFree', by: NAME[id] + ' maintenu' }); live.input = now; trkSet(null); }
      else if (!on && was[id] && hold[id] != null) { hold[id] = null; act('trk', { by: NAME[id] }); }
      continue;
    }
    const n = { next: 1, prev: -1, fwd1: 1, back1: -1 }[a];
    if (n) { // repeat while held: 350 ms, then 15 / s; released = nothing left armed
      if (hit) { act(a); rep[id] = now + 350; }
      else if (!on) delete rep[id];
      else if (rep[id] != null && now > rep[id] && !seeking()) { act(a); rep[id] = now + 1000 / 15; }
      continue;
    }
    if (hit) act(a, { by: NAME[id] });
  }
}
const emitView = v => fvSet(v);
let padSeen, axLog = {}, axW = {};
// watchdog: a stick axis held off its rest for 0.4 s while the view does not move along it → an « anomaly » line, once per push
let vPrev = null;
function axWatch(now, M) { // S.fvs here = the view drawn last frame (follow() ran after the previous poll)
  const v0 = vPrev || S.fvs; vPrev = { ...S.fvs };
  for (const id of ['sx', 'sy']) {
    const a = M[id].act, L = live.ax[id]; if (!L || (a !== 'hdg' && a !== 'pitch')) continue;
    const w = axW[id] ||= { t: 0, moved: 0, done: false };
    if (Math.abs(L.v) < .25) { w.t = 0; w.moved = 0; w.done = false; continue; }
    if (!w.t) { w.t = now; w.moved = 0; }
    w.moved += Math.abs(a === 'hdg' ? ((S.fvs.hdg - v0.hdg + 540) % 360) - 180 : S.fvs.pitch - v0.pitch);
    if (!w.done && now - w.t > 400) { w.done = true; if (w.moved < .5) {
      anomaly('axe sans effet', { id, act: a, raw: L.raw, rest: L.rest, v: L.v, inv: M[id].inv, moved: w.moved, pitchLimit: Math.abs(S.fvs.pitch) > 89 });
      emit('status', `⚠ manche ${NAME[id]} poussé sans effet sur la vue : noté dans le journal`); } }
  }
}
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
// v2.26: the keyboard arrows are the HOTAS hat: held while the key is down, so they follow the « Flèches » mode
// (mouvement turns / looks, ± 1 s, ± 1 image, sensibilité) — they always stepped the image before. Shift + ← → = ± 1 s.
export const kbd = {};
// v2.38: every keyboard key can be changed in Réglages → Clavier (localStorage atelier360v2:keys, only the changes).
// kind btn = a HOTAS button (held like it: same long presses, repeats); hat = the arrows (follow the « Flèches » mode;
// Shift + the ← / → keys = ± 1 s); act = an action at once; ui = the editor (annotate, instruments, tags, clips).
export const KEYS = [
  ['trig', 'btn', 'a'], ['b2', 'btn', 'Tab'], ['b3', 'btn', 'l'], ['b4', 'btn', 'e'], ['b5', 'btn', 'p'], ['b6', 'btn', 'x'], ['b7', 'btn', 'w'], ['b8', 'btn', 'd'],
  ['se', 'btn', ' '], ['st', 'btn', 'q'], ['b11', 'btn', 'r'], ['b12', 'btn', 'Enter'],
  ['hatL', 'hat', 'ArrowLeft'], ['hatR', 'hat', 'ArrowRight'], ['hatU', 'hat', 'ArrowUp'], ['hatD', 'hat', 'ArrowDown'],
  ['cancel', 'act', 'Backspace'], ['bug', 'act', 'b'], ['trk', 'act', 's'], ['skiLines', 'act', 'g'], ['esc', 'act', 'Escape'], ['recStart', 'act', 'Home'], ['runNext', 'act', 'End'],
  ['ui:note', 'ui', 'n'], ['ui:inst', 'ui', 'i'], ['ui:tags', 'ui', 't'], ['ui:clips', 'ui', 'c']].map(([id, kind, def]) => ({ id, kind, def }));
export const UI_NAME = { 'ui:note': 'Annoter ici', 'ui:inst': 'Instruments (afficher / masquer)', 'ui:tags': 'Navigateur des tags', 'ui:clips': 'Navigateur des clips' };
const LSK = 'atelier360v2:keys';
const kk = k => k.length === 1 ? k.toLowerCase() : k;
export const keyChanges = () => { try { return JSON.parse(localStorage.getItem(LSK) || '{}'); } catch { return {}; } };
export const keyMap = () => { const c = keyChanges(), M = {}; for (const k of KEYS) M[k.id] = k.id in c ? c[k.id] : k.def; return M; }; // id → key ('' = none)
// the inverse maps, rebuilt on every change: KB key → action, KBTN key → HOTAS button, ARW key → hat, KUI key → editor
export let KB = {}, KBTN = {}, ARW = {}, KUI = {};
function rebuild() {
  const M = keyMap(); KB = {}; KBTN = {}; ARW = {}; KUI = {};
  for (const k of KEYS) { const key = M[k.id]; if (!key) continue; ({ btn: KBTN, hat: ARW, act: KB, ui: KUI })[k.kind][kk(key)] = k.kind === 'ui' ? k.id.slice(3) : k.id; }
}
rebuild();
export function setKey(id, key) { // a key used elsewhere leaves its old place (returned)
  const c = keyChanges(), M = keyMap(), was = key ? KEYS.filter(k => k.id !== id && kk(M[k.id] || '') === kk(key)).map(k => k.id) : [];
  for (const o of was) c[o] = ''; c[id] = key; for (const k of KEYS) if (c[k.id] === k.def) delete c[k.id];
  try { localStorage.setItem(LSK, JSON.stringify(c)); } catch {} rebuild(); keysOff(); emit('mapping'); return was;
}
export function resetKeys() { try { localStorage.removeItem(LSK); } catch {} rebuild(); keysOff(); emit('mapping'); }
addEventListener('storage', e => { if (e.key === LSK) { rebuild(); emit('mapping'); } });
export const uiKey = e => !e.metaKey && !e.ctrlKey && !e.altKey && !e.target?.matches?.('input,select,textarea') ? KUI[kk(e.key)] : undefined;
export const KBN = { ' ': 'Espace', Enter: '⏎', Backspace: '⌫', Escape: 'Échap', Home: 'fn ←', End: 'fn →', Tab: 'Tab', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Delete: 'Suppr', PageUp: 'PgUp', PageDown: 'PgDn' };
export const keyName = k => !k ? '—' : KBN[k] ? tr(KBN[k]) : (k.length === 1 ? k.toUpperCase() : k);
export function keyUp(e) { if (e.target?.matches?.('input,select,textarea')) return; const id = ARW[kk(e.key)] || KBTN[kk(e.key)]; if (id) { kbd[id] = false; e.preventDefault(); } }
export const keysOff = () => { for (const id in kbd) kbd[id] = false; };
let last0 = 0;
export function key(e) {
  if (e.target?.matches?.('input,select,textarea')) return false;
  const np = npMapping()[e.code];
  if (np !== undefined && e.code.startsWith('Numpad')) {
    e.preventDefault(); const t = performance.now(); live.npHot = e.code; live.npT = t;
    if (e.code === 'Numpad0' && t - last0 < 120) return true; // the « 00 » key sends two 0s: once
    if (e.code === 'Numpad0') last0 = t;
    if (np) act(np); return true; }
  const k = e.key, sh = e.shiftKey, h = ARW[kk(k)];
  if (h && sh && (h === 'hatL' || h === 'hatR')) { e.preventDefault(); act(h === 'hatR' ? 'fwd1' : 'back1'); return true; }
  if (h && !sh) { e.preventDefault(); kbd[h] = true; return true; }
  if (KBTN[kk(k)] && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); kbd[KBTN[kk(k)]] = true; return true; }
  const A = KB[kk(k)];
  if (A) { e.preventDefault(); act(A); return true; }
  if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); nudge(0, k === 'ArrowUp' ? 3 : -3); return true; } // only when ↑ ↓ were given to something else
  return false;
}
export { vid };
