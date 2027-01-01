// small shared helpers: DOM, maths of the sphere (same conventions as scripts/shots.py and the v1 editor)
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
export const wrap = d => ((d + 540) % 360 + 360) % 360 - 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
export function rotM(y, p, r) { // Rz(yaw) Ry(pitch) Rx(roll), degrees
  [y, p, r] = [y, p, r].map(rad);
  const Rz = [[Math.cos(y), -Math.sin(y), 0], [Math.sin(y), Math.cos(y), 0], [0, 0, 1]];
  const Ry = [[Math.cos(p), 0, -Math.sin(p)], [0, 1, 0], [Math.sin(p), 0, Math.cos(p)]];
  const Rx = [[1, 0, 0], [0, Math.cos(r), -Math.sin(r)], [0, Math.sin(r), Math.cos(r)]];
  return mul(mul(Rz, Ry), Rx);
}
export const sph = (h, p) => { h = rad(h); p = rad(p); return [Math.cos(p) * Math.cos(h), Math.cos(p) * Math.sin(h), Math.sin(p)]; };
export const unsph = v => ({ hdg: deg(Math.atan2(v[1], v[0])), pitch: deg(Math.asin(clamp(v[2], -1, 1))) });
export function slerp(a, b, t) {
  const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1), w = Math.acos(d);
  if (w < 1e-4) return a;
  const s = Math.sin(w), ka = Math.sin((1 - t) * w) / s, kb = Math.sin(t * w) / s;
  return [0, 1, 2].map(i => ka * a[i] + kb * b[i]);
}
export const ease = t => t * t * (3 - 2 * t);
// CSS colours resolved for canvas drawing (light-dark() is not a canvas colour)
const cache = new Map(); let probe = null;
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => cache.clear());
export const cssClear = () => cache.clear(); // v2.46: the light / dark switch
export function css(n) {
  let c = cache.get(n); if (c) return c;
  if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.documentElement.append(probe); }
  probe.style.color = `var(${n})`; c = getComputedStyle(probe).color; cache.set(n, c); return c;
}
// fit a canvas to its box (device pixels), returns [ctx, width, height] in CSS pixels
export function fit(c) {
  const r = c.getBoundingClientRect(), k = devicePixelRatio || 1, W = Math.round(r.width * k), H = Math.round(r.height * k);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return [x, r.width, r.height];
}
