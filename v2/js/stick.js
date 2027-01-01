// how the stick, the mouse and the arrows move the view.
// Vue libre (3): the view goes where it is pushed and stays there. Vue ressort: it comes back to where ressort was switched on.
// While the view follows something (the ◆ Cible once 7 / 4 links the Viseur to it, or the recording in replay) the moves are offsets
// around that point. Viseur libre: a tracking mode only shows the Cible.
import { S, emit } from './state.js';
import { wrap, clamp } from './util.js';
import { fvSet, fovMax } from './view.js';
import { trkView } from './track.js';
import { solveAt, punchIn } from './rec.js';
import { frame } from './video.js';

let anchView = null, fovBase = null;
const ZR = 1.4; // zoom rate at full twist (e-folds / s)
function base(f) {
  if (S.replay) { const v = solveAt(f); if (v) return v; }
  // Viseur libre: the ◆ Cible is only shown, the view does not follow it (28/12)
  if (S.trk && S.aimLink) { const t = trkView(f); if (t) return { hdg: t.hdg, pitch: t.pitch, roll: 0, fov: fovBase ?? S.fvs.fov, d: S.fvs.d }; }
  if (!S.libre && anchView) return anchView;
  return null;
}
export const following = () => !!base(frame());
export const baseFov = () => { const b = base(frame()); return S.proj?.fov ?? b?.fov ?? S.fvs.fov; };
// v2.44 (« le mode ressort semble ne pas fonctionner »: the journal showed the mouse moving the anchor with the view, so nothing came back):
// the mouse / trackpad / arrows push the view off its rest; 0.25 s after the last push (stick at neutral) it glides back, like the stick
let nudgeT = 0, stickT = 0, relaxT = 0, held = false;
export const holdSpring = on => { held = on; nudgeT = performance.now(); }; // a mouse button held on the view: no return yet
function relax() {
  const now = performance.now(), dt = Math.min(.1, (now - (relaxT || now)) / 1000); relaxT = now;
  if (S.libre || S.replay || held || now - nudgeT < 250 || now - stickT < 60) return;
  const k = 1 - Math.exp(-dt * 8), near = (a, w, e) => Math.abs(a - w) < e ? w : a + (w - a) * k;
  S.look = [near(S.look[0], S.anch[0], .05), near(S.look[1], S.anch[1], .05)]; S.zoom = near(S.zoom, S.anch[2], .002);
}
export function follow(f) { // every screen frame: the view = what it follows + the offsets
  const b = base(f); if (!b) return; relax();
  if (S.replay) { fvSet(b); return; } // replay = exactly the recording: its direction, horizon, zoom and projection, no offset on top
  const P = S.proj, d = P ? P.d : b.d ?? S.fvs.d, f0 = P ? P.fov : b.fov, hi = fovMax(d);
  S.zoom = clamp(S.zoom, Math.log(20 / f0), Math.log(hi / f0)); // the zoom offset stops at the limits (no hidden zoom to unwind)
  // the vertical offset stops at the zenith / nadir too: no hidden offset that the stick must unwind before the view moves again
  // (planet / tunnel while following: the stick Y moves around the projection's pitch, which used to be locked)
  // v2.21: the ⚫ Viseur on the ◆ Cible (7 / 4) centres it in every projection: planet / tunnel kept their fixed pitch (nadir /
  // zenith) and only turned towards the Cible, so with 7 on the Viseur was not on it (« ne marche pas toujours »)
  const p0 = P?.pitch != null && !(S.trk && S.aimLink) ? P.pitch : b.pitch; S.look[1] = clamp(S.look[1], -90 - p0, 90 - p0);
  fvSet({ hdg: wrap(b.hdg + S.look[0]), pitch: clamp(p0 + S.look[1], -90, 90), roll: b.roll ?? S.fvs.roll, fov: f0 * Math.exp(S.zoom), d });
}
export function resetOffsets() { S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0]; fovBase = S.fvs.fov; if (!S.libre) anchView = { ...S.fvs }; }
export function stickInput(dt, h, p, z) { // deflections −1..1 (summed over the devices)
  const span = Math.min(S.fvs.fov, 180) * .9 * dt, b = base(frame());
  if (S.replay && b) { if (h || p || z) { if (!S.recLoop && punchIn()) return stickInput(dt, h, p, z); if (performance.now() - warnT > 3000) { warnT = performance.now(); emit('chip', 'Garder la prise ? 12 garder · 12 maintenu annuler · 11 continuer'); } } return; } // RELECTURE: a move = Rec over it
  if (b && !S.libre) { // ressort: spring offsets around the anchor (full deflection 100° / 60° / ×2.5 zoom)
    if (ratchet) { if (Math.abs(h) < .02 && Math.abs(p) < .02 && Math.abs(z) < .02) ratchet = false; else h = p = z = 0; } // after an image step: the stick counts again once back at neutral
    if (Math.abs(h) < .02 && Math.abs(p) < .02 && Math.abs(z) < .02) return; // at neutral: follow() brings it back (after the mouse too)
    stickT = performance.now();
    const k = 1 - Math.exp(-dt * 10), want = [S.anch[0] + h * 100, S.anch[1] + p * 60, S.anch[2] + z * Math.log(2.5)];
    const near = (a, w, e) => Math.abs(a - w) < e ? w : a + (w - a) * k;
    S.look = [near(S.look[0], want[0], .05), near(S.look[1], want[1], .05)]; S.zoom = near(S.zoom, want[2], .002);
    return;
  }
  if (!h && !p && !z) return;
  if (b) { S.look = [S.look[0] + h * span, S.look[1] + p * span]; S.zoom += z * ZR * dt; return; } // libre around the point: the offset stays
  const v = S.fvs; fvSet({ ...v, hdg: v.hdg + h * span, pitch: v.pitch + p * span, fov: v.fov * Math.exp(z * ZR * dt) });
}
let warnT = 0, ratchet = false;
// v2.22, the user: « passing to the next frame with the trigger and having the sticky on set the new sticky center where it was
// when pressing the trigger ». Vue ressort + an image step (trigger, hat, arrows): the view's position becomes the ressort's rest;
// the stick is then ignored until it is back at neutral (so the view stays put while you let go), and moves from there again.
export function ressortHere() {
  if (S.libre || S.replay || !base(frame())) return;
  S.anch = [S.look[0], S.look[1], S.zoom]; ratchet = true;
}
export function nudge(dh, dp, dz = 0) { // mouse drag, wheel, arrows in move mode
  if (S.replay && base(frame())) { if (!S.recLoop && punchIn()) return nudge(dh, dp, dz); return; }
  if (base(frame())) { S.look = [S.look[0] + dh, S.look[1] + dp]; S.zoom += dz; nudgeT = performance.now(); return; } // ressort: the rest stays, the view comes back (v2.44)
  const v = S.fvs; fvSet({ ...v, hdg: v.hdg + dh, pitch: v.pitch + dp, fov: v.fov * Math.exp(dz) });
}
export function libreToggle() {
  S.libre = !S.libre;
  if (!S.libre) { // ressort: here is where it comes back
    if (S.trk || S.replay) S.anch = [S.look[0], S.look[1], S.zoom];
    else { anchView = { ...S.fvs }; S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0]; }
  } else if (!S.trk && !S.replay) { anchView = null; S.look = [0, 0]; S.zoom = 0; }
  emit('chip', S.libre ? 'Vue libre : le manche déplace la vue et le Viseur, ils restent' : 'Vue ressort : retour ici au neutre'); emit('mode');
}
export function aimLinkSet(m) { // 7: Viseur suit la Cible · 4: opposé — the same button again: free
  // v2.21: already on but pushed off the Cible (Vue libre keeps the stick's offset): the same button first puts it back on the Cible
  if (S.aimLink === m && S.trk && (Math.abs(S.look[0]) > 3 || Math.abs(S.look[1]) > 3)) {
    S.look = [0, 0]; S.anch = [0, 0, 0]; emit('chip', m === 'same' ? 'Viseur recentré sur la Cible (encore 7 : libre)' : 'Viseur recentré à l’opposé de la Cible'); emit('mode'); return; }
  S.aimLink = S.aimLink === m ? null : m;
  if (S.trk) { S.look = [0, 0]; S.anch = [0, 0, 0]; }
  emit('chip', S.aimLink === 'same' ? 'Viseur → Cible' : S.aimLink === 'opp' ? 'Viseur ↔ opposé de la Cible' : 'Viseur libre (au centre)');
  if (S.aimLink && !S.trk) emit('chip', 'Pas de Cible : choisissez un suivi (gaz 6)');
  emit('mode');
}
// v2.33: the zoom offset is folded into the new base (it stayed on top of it: every 7 multiplied the zoom again)
// v2.33 (« pressing W should align visor and aim and engage sticky »): 7 / W = the ⚫ Viseur on the ◆ Cible + Vue libre, every press
// (pressing again no longer frees it — that toggling, with the zoom bug, felt like zooming); held 0.6 s = Viseur libre
export function aimAlign() {
  S.aimLink = 'same'; if (S.trk) { S.look = [0, 0]; S.anch = [0, 0, 0]; }
  if (!S.libre) { S.libre = true; anchView = null; }
  emit('chip', S.trk ? 'Viseur sur la Cible · Vue libre (7 maintenu : Viseur libre)' : 'Pas de Cible : choisissez un suivi (gaz 6)'); emit('mode');
}
export function aimFree() { S.aimLink = null; if (S.trk) { S.look = [0, 0]; S.anch = [0, 0, 0]; } emit('chip', 'Viseur libre (au centre)'); emit('mode'); }
export function modeChanged() { fovBase = S.fvs.fov; S.zoom = 0; if (S.anch) S.anch[2] = 0; if (S.proj) S.proj.fov = S.fvs.fov; if (!S.libre && !S.trk && !S.replay) anchView = { ...S.fvs }; }
