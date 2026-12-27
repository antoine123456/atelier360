// 🎯 tracking modes: the ◆ Cible from targets.json (track_targets.py / track_skis.py / track_gaze.py); move, skis and slope
// fall back to data.json (travel direction, smoothed for the slope)
import { S, emit, val } from './state.js';
import { rad, deg, wrap, clamp } from './util.js';
import { frame } from './video.js';

export const TRK = [['head', 'tête'], ['move', 'sens du mouvement'], ['skis', 'skis'], ['slope', 'pente'], ['gaze', 'regard'], ['person', 'personne']];
export const TRKN = Object.fromEntries(TRK);
let fb = null, base = null;
export const trkBase = () => base;
export function trkLoad(t) { S.TG = t && t.t ? t : null; fb = null; }
function fallback() {
  if (fb) return fb;
  const sk = [], sl = [], sg = Math.round(3 * S.fps), Wn = Math.round(9 * S.fps);
  for (let f = 0; f < S.N; f++) sk[f] = [val(f, 'trv_hdg'), clamp(val(f, 'trv_slope'), -35, 10)];
  for (let f = 0; f < S.N; f++) {
    let x = 0, y = 0, p = 0, w = 0;
    for (let i = Math.max(0, f - Wn); i <= Math.min(S.N - 1, f + Wn); i++) {
      const g = Math.exp(-(((i - f) / sg) ** 2) / 2), c = Math.max(.2, val(i, 'trv_conf')), h = rad(val(i, 'trv_hdg'));
      x += Math.cos(h) * c * g; y += Math.sin(h) * c * g; p += clamp(val(i, 'trv_slope'), -35, 10) * g; w += g;
    }
    sl[f] = [deg(Math.atan2(y, x)), clamp(p / w, -30, 0)];
  }
  return fb = { skis: sk, slope: sl };
}
export const trkHas = m => !!(S.TG?.t?.[m]?.some(v => v)) || m === 'move' || m === 'skis' || m === 'slope';
export function trkTarget(f, m = S.trk) {
  if (!m || !S.D) return null;
  f = clamp(f, 0, S.N - 1);
  let v = S.TG?.t?.[m]?.[f];
  if (v === undefined && (m === 'move' || m === 'skis' || m === 'slope')) v = fallback()[m === 'move' ? 'skis' : m][f];
  return v ? { hdg: v[0], pitch: v[1] } : null;
}
export function trkView(f) { // where the view follows: the Cible, or its opposite (4)
  const t = trkTarget(f) || base; if (t) base = t;
  if (!t || S.aimLink !== 'opp') return t;
  return { hdg: wrap(t.hdg + 180), pitch: -t.pitch };
}
export function trkSet(m) {
  if (m && !trkHas(m)) { emit('chip', `Pas de suivi « ${TRKN[m]} » sur ce segment`); m = null; }
  S.trk = m; base = null; S.look = [0, 0]; S.zoom = 0; S.anch = [0, 0, 0];
  if (m) trkView(frame());
  emit('chip', m ? `Suivi : ${TRKN[m]}` + (S.aimLink ? '' : ' · ◆ Cible affichée, la vue ne la suit pas (7 : le Viseur la suit)') : 'Suivi : libre'); emit('mode');
}
export function trkCycle(dir = 1) { // HOTAS 6: libre → tête → … (only the modes this segment has)
  const all = [null, ...TRK.map(t => t[0]).filter(trkHas)], i = all.indexOf(S.trk);
  trkSet(all[(i + dir + all.length) % all.length]);
}
