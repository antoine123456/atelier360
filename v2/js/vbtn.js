// v2.23 — the HOTAS buttons on screen, where the instruments are (« lorsque la manette n'est pas connectée, ajoute des boutons
// correspondants aux boutons du HOTAS ; mets-les là où se trouvent les capteurs, avec la possibilité de basculer entre capteurs
// et boutons »). Capteurs / Boutons: the user's choice is kept; without a choice, Boutons when no HOTAS is seen, else Capteurs.
// A button held on screen = that HOTAS button held (controls.vpad): same actions, same long presses, same repeats.
import { S, on } from './state.js';
import { $, esc } from './util.js';
import { NAME, HAT, mapping, vpad, realPad } from './controls.js';
import { short } from './settings.js';

const LS = 'atelier360v2:instMode';
const STICK = [['ph'], ['hatU', '↑'], ['ph'], ['hatL', '←'], ['trig', '1'], ['hatR', '→'], ['b2', '2'], ['hatD', '↓'], ['b3', '3'], ['b4', '4']];
const THROT = [['b5', '5'], ['b6', '6'], ['b7', '7'], ['b8', '8'], ['se', 'SE'], ['st', 'ST'], ['b11', '11'], ['b12', '12']];
let mode = null, shown = null;
const choice = () => { try { return localStorage.getItem(LS); } catch { return null; } };
function label(id) { const M = mapping(); let a = M[id]?.act ?? ''; if (a === 'hat') a = HAT[S.hat][1][id]; return short(a || ''); }
function btn([id, k]) {
  if (id === 'ph') return '<button class="ph" tabindex="-1" aria-hidden="true"></button>';
  return `<button type="button" data-v="${id}" title="HOTAS ${esc(NAME[id])}"><b>${esc(k)}</b><span>${esc(label(id))}</span></button>`;
}
function render() {
  const box = $('vbtn');
  box.innerHTML = `<div class="grp"><span class="lab">Manche</span><div class="grid">${STICK.map(btn).join('')}</div></div>` +
    `<div class="grp"><span class="lab">Manette des gaz</span><div class="grid">${THROT.map(btn).join('')}</div></div>`;
}
function relabel() { for (const b of $('vbtn').querySelectorAll('button[data-v]')) { const t = label(b.dataset.v), s = b.querySelector('span'); if (s.textContent !== t) s.textContent = t; } }
function apply() {
  const want = choice() || (realPad() ? 'inst' : 'btn');
  if (want === shown) return; shown = want;
  document.body.classList.toggle('vbtn', want === 'btn'); $('vbtn').hidden = want !== 'btn';
  $('ibInst').classList.toggle('on', want === 'inst'); $('ibBtn').classList.toggle('on', want === 'btn');
  $('ibInst').setAttribute('aria-pressed', want === 'inst'); $('ibBtn').setAttribute('aria-pressed', want === 'btn');
  if (want === 'btn') relabel();
}
const release = id => { if (vpad.on[id]) { vpad.on[id] = false; $('vbtn').querySelector(`[data-v="${id}"]`)?.classList.remove('down'); } };
export function init() {
  render();
  const box = $('vbtn');
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-v]'); if (!b) return; e.preventDefault();
    b.setPointerCapture(e.pointerId); vpad.on[b.dataset.v] = true; b.classList.add('down'); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(ev, e => { const b = e.target.closest?.('button[data-v]'); if (b) release(b.dataset.v); });
  box.addEventListener('contextmenu', e => e.preventDefault());
  $('ibInst').onclick = () => { try { localStorage.setItem(LS, 'inst'); } catch {} apply(); };
  $('ibBtn').onclick = () => { try { localStorage.setItem(LS, 'btn'); } catch {} apply(); };
  on('mapping', () => { render(); shown = null; apply(); });
  let hat = S.hat; setInterval(() => { apply(); if (S.hat !== hat) { hat = S.hat; relabel(); } }, 500);
  addEventListener('blur', () => Object.keys(vpad.on).forEach(release));
  apply();
}
