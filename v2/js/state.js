// the editor's shared state: one object, read and written by every module; `emit` tells the others what changed
export const S = {
  D: null, N: 1, fps: 29.97, CLIP: '', Q: null, TG: null, // data.json, frames, rate, clip id (014_s02), orient.json rotations, targets.json
  fvs: { hdg: 0, pitch: 0, roll: 0, fov: 80, d: 0 }, // the edited view: direction, horizon, zoom (deg), projection 0 flat → 1 stereographic
  G: [], GS: null, // recorded track: G[f] = [hdg, pitch, roll, fov, d]; GS: the same, smoothed (σ 0.2 s, like camera_solve.py)
  keys: [], scenes: [], otherNotes: [], notes: [], // keys / scenes / notes on the videos: passed through untouched; notes = timeline annotations
  trk: null, // tracking mode: null (libre) | head | move | skis | slope | gaze | person
  aimLink: null, // null | 'same' (Viseur suit la Cible) | 'opp' (Viseur opposé à la Cible)
  libre: true, // vue libre (offsets stay) or vue ressort (back to where ressort was switched on)
  look: [0, 0], zoom: 0, anch: [0, 0, 0], // offsets around the followed point (deg, deg, log fov ratio); ressort anchor
  rec: false, recAsk: false, recTake: null, recLoop: null, recWait: null, recSnap: null, recF: -1,
  replay: false, replayRun: null, // RELECTURE: the view plays the recorded track (of the passage replayRun, started by 12)
  hat: 'frame', // arrows mode: move | sec | frame
  skiLines: false,
  devOn: false, // a HOTAS is driving (window focused)
  thr: 0, // throttle playback speed shown in the HUD (x real time, 0 = stopped)
  sel: null, // selected run on the green stripe {a, b}
  dual: false, viewer: false, // two-screen mode (tools window) / this window is the video window
};
const L = new Map();
export const on = (ev, fn) => { if (!L.has(ev)) L.set(ev, []); L.get(ev).push(fn); };
export const emit = (ev, ...a) => { for (const fn of L.get(ev) || []) { try { fn(...a); } catch (e) { console.error(ev, e); } } };
export const fmt = f => { const s = f / S.fps; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`; };
export const val = (f, n) => { const D = S.D; if (!D) return 0; f = Math.max(0, Math.min(S.N - 1, f)); return D.f[f][D.meta.fields.indexOf(n)]; };
