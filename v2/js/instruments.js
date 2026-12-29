// the four instruments, for the view being edited (not Plan v1): horizon, heading against the travel, camera side view, G-forces
import { S, val } from './state.js';
import { $, rad, wrap, css, fit } from './util.js';
import { projName, PROJN } from './view.js';

function needle(x, cx, cy, r, d, col, w) { x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w; x.translate(cx, cy); x.rotate(rad(d)); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); x.stroke(); x.beginPath(); x.moveTo(0, -r - 4); x.lineTo(-7, -r + 10); x.lineTo(7, -r + 10); x.fill(); x.restore(); }
function g1() { // horizon of the edited view: its roll and pitch
  const [x, w] = fit($('g1')), r = w / 2 - 6, c = w / 2, { roll, pitch } = S.fvs;
  x.clearRect(0, 0, w, w); x.save(); x.beginPath(); x.arc(c, c, r, 0, 7); x.clip();
  x.translate(c, c); x.rotate(rad(-roll)); const off = Math.max(-r, Math.min(r, pitch / 90 * r));
  x.fillStyle = '#3d7fd6'; x.fillRect(-w, -w + off, 2 * w, w); x.fillStyle = '#e9eef4'; x.fillRect(-w, off, 2 * w, w);
  x.strokeStyle = '#223'; x.lineWidth = 2; x.beginPath(); x.moveTo(-w, off); x.lineTo(w, off); x.stroke();
  x.lineWidth = 1; for (let p = -60; p <= 60; p += 20) { if (!p) continue; const y = off - p / 90 * r; x.beginPath(); x.moveTo(-r * .18, y); x.lineTo(r * .18, y); x.stroke(); }
  x.restore();
  x.strokeStyle = css('--acc'); x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(c - r * .5, c); x.lineTo(c - r * .15, c); x.lineTo(c, c + r * .1); x.lineTo(c + r * .15, c); x.lineTo(c + r * .5, c); x.stroke();
  x.strokeStyle = css('--line'); x.lineWidth = 2; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke();
  $('p1').textContent = `roulis ${roll.toFixed(0)}° · tangage ${pitch.toFixed(0)}°`;
}
function g2(f) { // heading: travel up (red), edited view (blue), camera lens (white / black)
  const [x, w] = fit($('g2')), r = w / 2 - 8, c = w / 2;
  const t = val(f, 'trv_hdg'), cam = wrap(val(f, 'cam_hdg') - t), v = wrap(S.fvs.hdg - t), cf = val(f, 'trv_conf');
  x.clearRect(0, 0, w, w); x.strokeStyle = css('--line'); x.lineWidth = 2; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke();
  x.fillStyle = css('--mute'); for (let a = 0; a < 360; a += 30) x.fillRect(c + Math.sin(rad(a)) * (r - 6) - 1, c - Math.cos(rad(a)) * (r - 6) - 1, 2, 2);
  x.font = '9px Inter,sans-serif'; x.textAlign = 'center'; x.fillText('arrière', c, c + r - 10);
  x.globalAlpha = cf < .4 ? .45 : 1; needle(x, c, c, r - 4, 0, css('--trv'), 4); x.globalAlpha = 1;
  needle(x, c, c, r * .62, cam, css('--cam'), 3); needle(x, c, c, r * .82, v, css('--view'), 4);
  x.fillStyle = css('--ink'); x.beginPath(); x.arc(c, c, 5, 0, 7); x.fill();
  $('p2').textContent = `vue ${v > 0 ? '+' : ''}${v.toFixed(0)}° du déplacement`;
}
function g3() { // side view of the virtual camera: tilt and field
  const [x, w] = fit($('g3')), r = w / 2 - 8, c = w / 2, { pitch: p, fov, d } = S.fvs, F = Math.min(359, fov);
  x.clearRect(0, 0, w, w); x.strokeStyle = css('--line'); x.lineWidth = 2; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); x.beginPath(); x.moveTo(c - r, c); x.lineTo(c + r, c); x.stroke();
  x.fillStyle = css('--mute'); x.font = '9px Inter,sans-serif'; x.textAlign = 'center'; x.fillText('ciel', c, c - r + 14); x.fillText('sol', c, c + r - 6);
  const a0 = rad(-p) - rad(F / 2), a1 = rad(-p) + rad(F / 2);
  x.fillStyle = css('--view'); x.globalAlpha = .28; x.beginPath(); x.moveTo(c, c); x.arc(c, c, r - 6, a0, a1); x.closePath(); x.fill(); x.globalAlpha = 1;
  x.strokeStyle = css('--view'); x.lineWidth = 4; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(rad(-p)) * (r - 6), c + Math.sin(rad(-p)) * (r - 6)); x.stroke();
  $('p3').textContent = `${PROJN[projName()].toLowerCase()} · champ ${fov.toFixed(0)}°`;
}
function g4(f) { // G-forces: a target with the last second as a trail, vertical on the side
  const [x, w] = fit($('g4')), r = w / 2 - 14, cx = w / 2 - 8, cy = w / 2, Sg = r / .6;
  x.clearRect(0, 0, w, w); x.strokeStyle = css('--line'); x.lineWidth = 1;
  for (const g of [.2, .4, .6]) { x.beginPath(); x.arc(cx, cy, g * Sg, 0, 7); x.stroke(); }
  x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx + r, cy); x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); x.stroke();
  x.fillStyle = css('--mute'); x.font = '9px Inter,sans-serif'; x.textAlign = 'start'; x.fillText('accélère', cx + 4, cy - r + 9); x.fillText('freine', cx + 4, cy + r - 2);
  x.strokeStyle = css('--acc');
  for (let i = Math.max(0, f - 30); i < f; i++) { x.globalAlpha = (i - f + 30) / 30; x.beginPath(); x.arc(cx + val(i, 'g_side') * Sg, cy - val(i, 'g_fwd') * Sg, 2, 0, 7); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = css('--acc'); x.beginPath(); x.arc(cx + val(f, 'g_side') * Sg, cy - val(f, 'g_fwd') * Sg, 7, 0, 7); x.fill();
  const gu = val(f, 'g_up'), bx = w - 10;
  x.fillStyle = css('--line'); x.fillRect(bx, cy - r, 6, 2 * r); x.fillStyle = css('--up'); x.fillRect(bx, cy, 6, -gu * Sg);
  $('p4').textContent = `lat. ${val(f, 'g_side').toFixed(2).replace('.', ',')} · vert. ${gu > 0 ? '+' : ''}${gu.toFixed(2).replace('.', ',')}`;
}
export function draw(f) {
  if (!S.D || document.body.classList.contains('noinst') || S.viewer || $('g1').clientWidth < 20) return; // not laid out yet
  g1(); g2(f); g3(); g4(f);
}
