// the edited view: WebGL reprojection of the levelled 360 (orient.json), the ⚫ Viseur, the ◆ Cible and the ski lines
import { S, emit, val } from './state.js';
import { rad, deg, wrap, clamp, rotM, mul, fit } from './util.js';
import { vid, frame, seeking } from './video.js';
import { trkTarget, trkBase } from './track.js';

let cv = null, ov = null, gl = null, prog = null, tex = null, U = {};
let texT = -1, texF = 0, cbT = 0, dirty = true;
export const texFrame = () => texF;
// the frame on screen, not the clock: playing (frame callbacks), and while a seek runs (stepping / throttle backward: frame() is already
// the target, the image is still the old one; following the target turned the view away from the image — « en arrière, perd le suivi »)
export const shownFrame = () => RVFC && (seeking() || (!vid.paused && performance.now() - cbT < 250)) ? texF : frame();
const RVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

export function init(canvas, overlay) {
  cv = canvas; ov = overlay;
  gl = cv.getContext('webgl2') || cv.getContext('webgl'); if (!gl) { emit('toast', 'WebGL indisponible'); return; }
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;uniform vec2 S;varying vec2 p;void main(){p=a*S;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 p;uniform sampler2D T;uniform mat3 M;uniform float F,D;
void main(){float r=max(length(p),1e-6);float k=r/(F*(D+1.));float th=atan(k)+asin(clamp(k*D/sqrt(1.+k*k),-1.,1.));
vec3 c=M*vec3(cos(th),p.x/r*sin(th),p.y/r*sin(th));
gl_FragColor=texture2D(T,vec2(atan(c.y,c.x)/6.2831853+.5,.5-asin(clamp(c.z,-1.,1.))/3.1415927));}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ['M', 'F', 'D', 'S']) U[n] = gl.getUniformLocation(prog, n);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  const wrapS = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (RVFC) { const cb = (now, m) => { cbT = performance.now(); upload(Math.round(m.mediaTime * S.fps)); vid.requestVideoFrameCallback(cb); }; vid.requestVideoFrameCallback(cb); }
}
function upload(f) { // the texture and its stabilising rotation always belong to the same frame
  if (!gl || vid.readyState < 2) return;
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, vid);
  texT = vid.currentTime; texF = Math.max(0, Math.min(S.N - 1, f)); dirty = true;
}
export const redraw = () => { dirty = true; };
// widest field before the image turns over: the focal (d + cos(fov/2)) / sin(fov/2) reaches 0 at fov/2 = 90° + asin(d)
// (flat 180°, stereographic 360°); kept 12° short of it so the edges never flip
export const fovMax = (d = S.fvs.d) => Math.min(330, 2 * (90 + deg(Math.asin(clamp(d, 0, 1)))) - 12);
export function fvSet(v) {
  const o = S.fvs;
  o.hdg = wrap(+v.hdg); o.pitch = clamp(+v.pitch, -90, 90); o.roll = clamp(+(v.roll || 0), -90, 90); o.d = clamp(+v.d, 0, 1); o.fov = clamp(+v.fov, 20, fovMax(o.d));
  dirty = true; emit('view');
}
export const focal = () => { const hh = rad(Math.min(S.fvs.fov, 359) / 2); return (S.fvs.d + Math.cos(hh)) / Math.sin(hh); };
export function aimToView(a, v = S.fvs) { // -> [x, y] in half-widths from the centre, y up; null when behind
  const M = rotM(v.hdg, v.pitch, v.roll), h = rad(a.hdg), p = rad(a.pitch), d = [Math.cos(p) * Math.cos(h), Math.cos(p) * Math.sin(h), Math.sin(p)];
  const c = [0, 1, 2].map(j => M[0][j] * d[0] + M[1][j] * d[1] + M[2][j] * d[2]), z = v.d + c[0];
  if (z < .02) return null; const F = focal(); return [F * c[1] / z, F * c[2] / z];
}
export function viewToAim(x, y) { // same formula as the shader
  const v = S.fvs, r = Math.max(Math.hypot(x, y), 1e-6), k = r / focal(), th = Math.atan(k) + Math.asin(clamp(k * v.d / Math.sqrt(1 + k * k), -1, 1));
  const c = [Math.cos(th), x / r * Math.sin(th), y / r * Math.sin(th)], w = rotM(v.hdg, v.pitch, v.roll).map(m => m[0] * c[0] + m[1] * c[1] + m[2] * c[2]);
  return { hdg: deg(Math.atan2(w[1], w[0])), pitch: deg(Math.asin(clamp(w[2], -1, 1))) };
}
export function linkAim(f = frame()) { // Viseur suit la Cible (7) / opposé (4)
  if (!S.aimLink || !S.trk || S.rec) return null;
  const t = trkTarget(f) || trkBase(); if (!t) return null;
  return S.aimLink === 'opp' ? { hdg: wrap(t.hdg + 180), pitch: -t.pitch } : t;
}
export const hasRec = () => S.G.some(Boolean);
export function aimNow(f = frame()) { // where the ⚫ Viseur is
  if (S.viewer && S.remoteAim) return S.remoteAim;
  if (S.rec || S.replay) return viewToAim(0, 0); // Rec and replay: always the centre
  const l = linkAim(f); if (l) return l;
  if (S.devOn || S.replay || hasRec() || S.trk) return viewToAim(0, 0); // vue libre / ressort: the centre
  return S.D ? { hdg: val(f, 'view_hdg'), pitch: val(f, 'view_pitch') } : viewToAim(0, 0); // nothing recorded: Plan v1
}
export function cible(f = frame()) { return S.viewer ? S.remoteDia : S.trk ? trkTarget(f) || trkBase() : null; }
const seen = p => p && Math.abs(p[0]) < 1.05 && Math.abs(p[1]) < .65;

function skiLines(x, w, h) { // parallel lines on the snow along the skis (pavé 2)
  const f = texF, t = trkTarget(f, 'skis'), sk = S.TG?.ski2?.[f], ch = S.TG?.cam_h || 1.4; if (!t && !sk) return;
  const sp = rad(clamp(t ? t.pitch : -10, -30, 5));
  const proj = v => { const n = Math.hypot(...v), a = aimToView({ hdg: deg(Math.atan2(v[1], v[0])), pitch: deg(Math.asin(v[2] / n)) });
    return a && Math.abs(a[0]) < 4 && Math.abs(a[1]) < 4 ? [(1 + a[0]) * w / 2, h / 2 - a[1] * w / 2] : null; };
  const line = (o0, hdg, o, k0, k1, col, lw) => {
    const hd = rad(hdg), d = [Math.cos(sp) * Math.cos(hd), Math.cos(sp) * Math.sin(hd), Math.sin(sp)], l = [-Math.sin(hd), Math.cos(hd), 0];
    x.beginPath(); let on = false;
    for (let k = k0; k < k1; k = k < 2 ? k + .1 : k * 1.12) {
      const q = proj([o0[0] + o * l[0] + k * d[0], o0[1] + o * l[1] + k * d[1], -ch + k * d[2]]); if (!q) { on = false; continue; }
      on ? x.lineTo(...q) : x.moveTo(...q); on = true;
    }
    x.strokeStyle = '#000a'; x.lineWidth = lw + 3; x.stroke(); x.strokeStyle = col; x.lineWidth = lw; x.stroke();
  };
  if (sk) {
    const c = [(sk[0][0] + sk[1][0]) / 2, (sk[0][1] + sk[1][1]) / 2];
    for (let o = -4; o <= 4; o++) if (o) line(c, t ? t.hdg : sk[0][2], o, -1, 80, '#ffffff60', 1.5);
    for (const [sx, sy, hdg, len] of sk) { line([sx, sy], hdg, 0, -len / 2, 80, '#ffd23d', 3); line([sx, sy], hdg, 0, -len / 2, len / 2, '#ff5a1f', 5); }
  } else {
    for (let o = -4; o <= 4; o++) if (o) line([0, 0], t.hdg, o, -3, 80, '#ffffff60', 1.5);
    line([0, 0], t.hdg, -.12, -3, 80, '#ffd23d', 3); line([0, 0], t.hdg, .12, -3, 80, '#ffd23d', 3);
  }
}
function overlay() {
  const [x, w, h] = fit(ov); x.clearRect(0, 0, w, h);
  if (S.skiLines && S.D) skiLines(x, w, h);
  const p = aimToView(aimNow(texF)); if (seen(p)) { // hollow, as in v1: the image stays visible through them
    const px = (1 + p[0]) * w / 2, py = h / 2 - p[1] * w / 2, R = Math.max(12, w * .03);
    x.beginPath(); x.arc(px, py, R, 0, 7); x.strokeStyle = '#ffffffb0'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#000'; x.lineWidth = 4; x.stroke(); }
  marks(x, w, h);
  const dia = cible(texF);
  if (dia) { const t = aimToView(dia); if (seen(t)) { const px = (1 + t[0]) * w / 2, py = h / 2 - t[1] * w / 2, R = Math.max(8, w * .018);
    x.beginPath(); x.moveTo(px, py - R); x.lineTo(px + R, py); x.lineTo(px, py + R); x.lineTo(px - R, py); x.closePath();
    x.strokeStyle = '#000a'; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#3dff8a'; x.lineWidth = 2.5; x.stroke(); } }
}
// v2.43: the arrows / circles drawn on the view for a comment, on the sphere (they stay on the scene when the view turns)
let MARKS = () => []; export const setMarksSource = fn => { MARKS = fn; };
const dirV = ([hd, p]) => { const h = rad(hd), q = rad(p); return [Math.cos(q) * Math.cos(h), Math.cos(q) * Math.sin(h), Math.sin(q)]; };
const vDir = v => { const n = Math.hypot(...v) || 1; return { hdg: deg(Math.atan2(v[1], v[0])), pitch: deg(Math.asin(clamp(v[2] / n, -1, 1))) }; };
function marks(x, w, h) {
  const L = MARKS(texF); if (!L.length) return;
  const P = d => { const a = aimToView(vDir(d)); return a && Math.abs(a[0]) < 4 && Math.abs(a[1]) < 4 ? [(1 + a[0]) * w / 2, h / 2 - a[1] * w / 2] : null; };
  const path = pts => { x.beginPath(); let on = false; for (const q of pts) { if (!q) { on = false; continue; } on ? x.lineTo(...q) : x.moveTo(...q); on = true; } };
  const stroke = (cl, lw) => { x.strokeStyle = '#000a'; x.lineWidth = lw + 3; x.stroke(); x.strokeStyle = cl; x.lineWidth = lw; x.stroke(); };
  for (const { marks: M, color, on, sel } of L) M.forEach((m, mi) => {
    x.globalAlpha = on ? 1 : .55; const A = dirV(m.a), B = dirV(m.b), lw = Math.max(2.5, w * .004) * (mi === sel ? 1.6 : 1);
    if (m.type === 'circle') { // all the points at the same angle from the centre
      const r = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)), u0 = Math.abs(A[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
      const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nz = v => { const n = Math.hypot(...v); return v.map(c => c / n); };
      const e1 = nz(cr(A, u0)), e2 = cr(A, e1), pts = [];
      for (let i = 0; i <= 64; i++) { const t = i / 64 * 2 * Math.PI; pts.push(P(A.map((c, j) => c * Math.cos(r) + Math.sin(r) * (e1[j] * Math.cos(t) + e2[j] * Math.sin(t))))); }
      path(pts); stroke(color, lw);
    } else { // a great-circle arc from the base to the tip, then the head
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(P(A.map((c, j) => c * (1 - t) + B[j] * t))); }
      path(pts); stroke(color, lw);
      const tip = P(B), pre = P(A.map((c, j) => c * .08 + B[j] * .92));
      if (tip && pre) { const an = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]), L2 = Math.max(12, w * .018);
        x.beginPath(); x.moveTo(...tip); x.lineTo(tip[0] - L2 * Math.cos(an - .45), tip[1] - L2 * Math.sin(an - .45)); x.lineTo(tip[0] - L2 * Math.cos(an + .45), tip[1] - L2 * Math.sin(an + .45)); x.closePath();
        x.fillStyle = '#000a'; x.fill(); x.save(); x.translate(0, 0); x.fillStyle = color; x.fill(); x.restore(); }
    }
    // v2.44: the selected drawing shows its handles (the ends of the arrow; the centre and the edge point of the circle)
    if (mi === sel) for (const q of [P(A), P(B)]) if (q) { x.beginPath(); x.arc(q[0], q[1], Math.max(5, w * .006), 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#000'; x.lineWidth = 2; x.stroke(); }
    x.globalAlpha = 1;
  });
}
// v2.44: where a direction on the sphere is on the view, in CSS pixels of the view (null when behind / far off)
export function dirToPx(d, r) { const a = aimToView(vDir(dirV(d))); return a && Math.abs(a[0]) < 4 && Math.abs(a[1]) < 4 ? [(1 + a[0]) * r.width / 2, r.height / 2 - a[1] * r.width / 2] : null; }
export const dirMid = (p, q, t) => { const A = dirV(p), B = dirV(q), v = vDir(A.map((c, j) => c * (1 - t) + B[j] * t)); return [v.hdg, v.pitch]; };
export function drawNow() {
  if (!gl || !S.Q || !dirty) return; dirty = false;
  const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.25), w = Math.round(r.width * k), h = Math.round(r.height * k);
  if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const live = RVFC && performance.now() - cbT < 250 && !vid.paused; // playing: the frame callbacks upload
  if (vid.readyState >= 2 && !live && !vid.seeking && texT !== vid.currentTime) upload(Math.floor(vid.currentTime * S.fps + 1e-3)); // not mid-seek: currentTime is the target, the image not yet
  const q = S.Q[texF] || S.Q[0], Qm = [q.slice(0, 3), q.slice(3, 6), q.slice(6, 9)], v = S.fvs;
  const M = mul(Qm, rotM(v.hdg, v.pitch, v.roll)), hh = rad(Math.min(v.fov, 359) / 2);
  gl.uniformMatrix3fv(U.M, false, [M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]);
  gl.uniform1f(U.F, (v.d + Math.cos(hh)) / ((v.d + 1) * Math.sin(hh))); gl.uniform1f(U.D, v.d); gl.uniform2f(U.S, 1, h / w);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  overlay();
}
export const isDirty = () => dirty;

// projections: presets keep the direction (plat / fisheye), or look straight down / up (planète / tunnel)
export const PRE = { flat: { pitch: 0, fov: 80, d: 0 }, fish: { pitch: -10, fov: 170, d: .6 }, planet: { pitch: -90, fov: 270, d: 1 }, tunnel: { pitch: 90, fov: 250, d: 1 } };
export const PROJ = ['flat', 'fish', 'planet', 'tunnel'], PROJN = { flat: 'Normale', fish: 'Fisheye', planet: 'Petite planète', tunnel: 'Tunnel' };
// v2.42: planet / tunnel = the preset last chosen (S.projN), not the pitch sign: once the stick or the follow moved a tunnel's
// pitch below 0 it read « planet », so the next press chose tunnel again and the cycle looked stuck after Tunnel
export const projName = (v = S.fvs) => v.d < .3 ? 'flat' : v.d < .85 ? 'fish' : v === S.fvs && (S.projN === 'planet' || S.projN === 'tunnel') ? S.projN : v.pitch > 0 ? 'tunnel' : 'planet';
export function projSet(n) {
  if (S.replay) { emit('chip', 'Relecture : la projection enregistrée est jouée telle quelle'); return; }
  const v = { ...S.fvs, ...PRE[n], roll: 0 };
  if (n === 'flat' || n === 'fish') v.pitch = Math.abs(S.fvs.pitch) > 60 ? PRE[n].pitch : S.fvs.pitch, v.hdg = S.fvs.hdg;
  // while the view follows something (🎯, the recording, ressort) the projection is kept over it, else follow() would put the old one back
  S.proj = { d: v.d, fov: v.fov, pitch: n === 'planet' || n === 'tunnel' ? v.pitch : null }; S.projN = n; S.zoom = 0; S.anch[2] = 0;
  fvSet(v); emit('chip', 'Projection → ' + PROJN[n]);
}
export const projCycle = (dir = 1) => projSet(PROJ[(PROJ.indexOf(projName()) + dir + 4) % 4]);
