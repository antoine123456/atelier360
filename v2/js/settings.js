// settings view: every HOTAS control and numpad key with its action (dropdown), « inverser » for the axes and a live box
// showing the axis input; plus the read-only figures of the two-screen tools window
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import { BIND, NAME, STICK, THROTTLE, ACT_BT, ACT_AX, ACT_NP, NP_KEYS, HAT, mapping, setMapping, npMapping, setNp, resetMappings, live } from './controls.js';

const isAx = id => BIND[id][0] === 'a';
const opts = (O, cur) => Object.entries(O).map(([v, t]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
const THR_SVG = '<svg width="100%" height="96" viewBox="0 0 300 96" role="img" aria-label="Manette des gaz"><rect x="30" y="18" width="240" height="72" rx="24" fill="var(--soft)" stroke="var(--line)"/><rect x="60" y="4" width="74" height="52" rx="14" fill="var(--panel)" stroke="var(--line)"/>' + [[82, 22, 5], [112, 22, 6], [82, 42, 7], [112, 42, 8]].map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="8" fill="var(--line)"/><text x="${x}" y="${y + 3}" fill="var(--ink)" font-size="9" font-family="Inter" text-anchor="middle">${t}</text>`).join('') + '<text x="200" y="62" fill="var(--mute)" font-size="11" font-family="Inter" text-anchor="middle">GAZ</text></svg>';
const STK_SVG = '<svg width="100%" height="96" viewBox="0 0 300 96" role="img" aria-label="Manche"><rect x="90" y="56" width="120" height="36" rx="12" fill="var(--soft)" stroke="var(--line)"/><rect x="125" y="4" width="50" height="62" rx="20" fill="var(--panel)" stroke="var(--line)"/>' + [[150, 20, 9, 'hat'], [136, 40, 6, 2], [164, 40, 6, 3], [150, 55, 6, 4], [116, 32, 6, 1]].map(([x, y, r, t]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--line)"/><text x="${x}" y="${y + 3}" fill="var(--ink)" font-size="8" font-family="Inter" text-anchor="middle">${t}</text>`).join('') + '<text x="150" y="84" fill="var(--mute)" font-size="11" font-family="Inter" text-anchor="middle">MANCHE</text></svg>';

function row(id, M) {
  const ax = isAx(id), m = M[id];
  return `<div class="srow" data-id="${id}"><span class="k">${NAME[id]}</span><select aria-label="Action de ${NAME[id]}">${opts(ax ? ACT_AX : ACT_BT, m.act)}</select>` +
    (ax ? `<label><input type="checkbox"${m.inv ? ' checked' : ''}>inverser</label><div class="axbox" role="img" aria-label="Entrée de ${NAME[id]}"><div class="dz"></div><div class="c"></div><div class="m"></div></div><span class="axv">+0,00</span>` : '') + '</div>';
}
export function build() {
  const M = mapping();
  $('setThr').innerHTML = THR_SVG + THROTTLE.map(id => row(id, M)).join('');
  $('setStk').innerHTML = STK_SVG + STICK.map(id => row(id, M)).join('');
  const NP = npMapping();
  $('setNp').innerHTML = Object.entries(NP_KEYS).map(([code, k]) => `<div class="srow" data-np="${code}"><span class="k">${esc(k)}</span><select aria-label="Action de la touche ${esc(k)}">${opts(ACT_NP, NP[code] ?? '')}</select></div>`).join('');
  for (const r of document.querySelectorAll('#settings .srow')) {
    const s = r.querySelector('select'), c = r.querySelector('input[type=checkbox]');
    s.onchange = () => r.dataset.np ? setNp(r.dataset.np, s.value) : setMapping(r.dataset.id, { act: s.value });
    if (c) c.onchange = () => setMapping(r.dataset.id, { inv: c.checked });
  }
  figures();
}
export function figures() { // the tools window: what each button does now (two screens)
  const M = mapping(), lbl = id => { const a = M[id].act; if (a === 'hat') return HAT[S.hat][0]; return (isAx(id) ? ACT_AX : ACT_BT)[a] || 'Rien'; };
  const col = (svg, ids) => `<div class="col">${svg}${ids.filter(id => !/^hat[UDR]$/.test(id)).map(id => `<div class="hrow" data-id="${id}"><span class="k">${/^hat/.test(id) ? 'hat' : NAME[id]}</span>${esc(lbl(id))}</div>`).join('')}</div>`;
  $('hotasFig').innerHTML = col(THR_SVG, THROTTLE) + col(STK_SVG, STICK);
  const NP = npMapping(), lay = [['Verr', null], ['/', 'NumpadDivide'], ['*', 'NumpadMultiply'], ['−', 'NumpadSubtract'], ['7', 'Numpad7'], ['8', 'Numpad8'], ['9', 'Numpad9'], ['+', 'NumpadAdd', 'grid-row:span 2'],
    ['4', 'Numpad4'], ['5', 'Numpad5'], ['6', 'Numpad6'], ['1', 'Numpad1'], ['2', 'Numpad2'], ['3', 'Numpad3'], ['⏎', 'NumpadEnter', 'grid-row:span 2'], ['0', 'Numpad0', 'grid-column:span 2'], ['.', 'NumpadDecimal']];
  $('npFig').innerHTML = lay.map(([k, c, st]) => `<div style="${st || ''}"><b>${esc(k)}</b>${esc(c ? (ACT_NP[NP[c]] || 'Rien').replace(/^Suivi : /, '') : '—')}</div>`).join('');
}
export function tick(now) { // live boxes and the last pressed control
  const open = !$('settings').hidden;
  if (open) {
    $('setConn').textContent = live.pad ? 'connecté · pressez une commande pour la repérer' : 'HOTAS non détecté : branchez-le, puis pressez un bouton';
    $('setConn').style.color = live.pad ? 'var(--up)' : 'var(--mute)';
    for (const r of document.querySelectorAll('#settings .srow[data-id]')) {
      const id = r.dataset.id, a = live.ax[id]; r.classList.toggle('hot', live.hot === id && now - live.hotT < 1500);
      if (!a) continue;
      const b = r.querySelector('.axbox'); if (!b) continue;
      const pos = Math.max(-1, Math.min(1, a.raw)), rp = a.rest;
      b.querySelector('.dz').style.cssText = `left:${(50 + (rp - a.dz) * 50).toFixed(1)}%;width:${(a.dz * 100).toFixed(1)}%`;
      const m = b.querySelector('.m'); m.style.left = (50 + pos * 50).toFixed(1) + '%'; m.classList.toggle('act', !!a.v);
      r.querySelector('.axv').textContent = (pos >= 0 ? '+' : '') + pos.toFixed(2).replace('.', ',');
    }
  }
  if (S.dual) for (const r of document.querySelectorAll('#hotasFig .hrow')) r.classList.toggle('hot', live.hot === r.dataset.id && now - live.hotT < 1500);
}
export function init() {
  $('setB').onclick = () => { build(); $('settings').hidden = false; };
  $('setClose').onclick = () => { $('settings').hidden = true; };
  $('setDef').onclick = () => { if (confirm('Revenir aux attributions par défaut (HOTAS et pavé numérique) ?')) { resetMappings(); build(); } };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').hidden) $('settings').hidden = true; });
}
export { emit };
