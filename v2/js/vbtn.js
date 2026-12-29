// v2.23 — the HOTAS buttons on screen, where the instruments are (« lorsque la manette n'est pas connectée, ajoute des boutons
// correspondants aux boutons du HOTAS ; mets-les là où se trouvent les capteurs, avec la possibilité de basculer entre capteurs
// et boutons »). Capteurs / Boutons: the user's choice is kept; without a choice, Boutons when no HOTAS is seen, else Capteurs.
// A button held on screen = that HOTAS button held (controls.vpad): same actions, same long presses, same repeats.
import { S, on } from './state.js';
import { $, esc } from './util.js';
import { NAME, HAT, mapping, vpad, realPad, setHat, KB, KBN, KBTN, npMapping, NP_KEYS, keyMap, keyName } from './controls.js';
import { short } from './settings.js';

const LS = 'atelier360v2:instMode';
// v2.24: tidy rows of four, short labels (the full ones are in the tooltip)
const STICK = [['trig', '1'], ['b2', '2'], ['b3', '3'], ['b4', '4'], ['hatL', '←'], ['hatU', '↑'], ['hatD', '↓'], ['hatR', '→']];
const THROT = [['b5', '5'], ['b6', '6'], ['b7', '7'], ['b8', '8'], ['se', 'SE'], ['st', 'ST'], ['b11', '11'], ['b12', '12']];
const TINY = { next: 'image +1', prev: 'image −1', fwd1: '+1 s', back1: '−1 s', noteNext: 'annot. suiv.', notePrev: 'annot. préc.', hatMode: 'mode flèches',
  libre: 'libre / ressort', aimOpp: '⚫ opposé ◆', aimLink: '⚫ sur ◆ · tenu : libre', projCycle: 'projection', trk: 'suivi · tenu : aucun', runNext: 'fin ⏭',
  recStart: 'début ⏮', play: 'lecture', rec: '● Rec', recKeep: 'garder · tenu : annuler', hdgL: 'tourner ←', hdgR: 'tourner →', pitchU: 'regarder ↑',
  pitchD: 'regarder ↓', sensXYUp: 'manche +', sensXYDn: 'manche −', sensZUp: 'zoom sens. +', sensZDn: 'zoom sens. −', zoomIn: 'zoom +', zoomOut: 'zoom −', skiLines: 'lignes skis', level: 'horizon' };
// v2.25: « Flèches » switch under the stick (the function of ← ↑ ↓ →, as button 2 cycles it)
const HATS = [['move', 'mouvement'], ['sec', '± 1 s'], ['frame', '± 1 image'], ['sens', 'sensibilité']];
let mode = null, shown = null;
const choice = () => { try { return localStorage.getItem(LS); } catch { return null; } };
const act = id => { const M = mapping(); let a = M[id]?.act ?? ''; if (a === 'hat') a = HAT[S.hat][1][id]; return a || ''; };
const label = id => { const a = act(id); return TINY[a] ?? short(a); };
// v2.27: the keyboard key that does the same, in the button's corner (arrows: the keyboard arrows are the hat)
const HATK = { hatL: '←', hatU: '↑', hatD: '↓', hatR: '→' };
const keyOf = id => { const KM = keyMap(); if (HATK[id]) return KM[id] ? keyName(KM[id]) : '';
  const kb = Object.keys(KBTN).find(k => KBTN[k] === id); if (kb) return keyName(kb); let a = mapping()[id]?.act; if (a === 'hat') a = HAT[S.hat][1][id];
  const k = Object.keys(KB).find(k => KB[k] === a);
  if (k) return keyName(k);
  if (a === 'fwd1' && KM.hatR) return '⇧ ' + keyName(KM.hatR); if (a === 'back1' && KM.hatL) return '⇧ ' + keyName(KM.hatL);
  const np = a && Object.entries(npMapping()).find(([, v]) => v === a); return np ? 'pavé ' + NP_KEYS[np[0]] : ''; };
function btn([id, k]) {
  if (id === 'ph') return '<button class="ph" tabindex="-1" aria-hidden="true"></button>';
  return `<button type="button" data-v="${id}" title="HOTAS ${esc(NAME[id])} : ${esc(short(act(id)))}"><b>${esc(k)}</b><span>${esc(label(id))}</span><kbd>${esc(keyOf(id))}</kbd></button>`;
}
function render() {
  const box = $('vbtn');
  box.innerHTML = `<div class="grp"><span class="lab">Manche</span><div class="grid">${STICK.map(btn).join('')}</div>` +
    `<span class="lab">Flèches ← ↑ ↓ →</span><div class="hats" role="group" aria-label="Fonction des flèches">${HATS.map(([h, t]) =>
      `<button type="button" data-hat="${h}" title="${esc(HAT[h][0])}" aria-pressed="false">${esc(t)}</button>`).join('')}</div></div>` +
    `<div class="grp"><span class="lab">Manette des gaz</span><div class="grid">${THROT.map(btn).join('')}</div></div>`;
}
function hatOn() { for (const b of $('vbtn').querySelectorAll('button[data-hat]')) { const o = b.dataset.hat === S.hat; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); } }
function relabel() { hatOn(); for (const b of $('vbtn').querySelectorAll('button[data-v]')) { const t = label(b.dataset.v), s = b.querySelector('span'), kb = b.querySelector('kbd'), kt = keyOf(b.dataset.v);
  if (s.textContent !== t) s.textContent = t; if (kb.textContent !== kt) { kb.textContent = kt; kb.title = kt ? 'Clavier : ' + kt : ''; } } }
function apply() {
  const want = choice() || (realPad() ? 'inst' : 'btn');
  if (want === shown) return; shown = want;
  document.body.classList.toggle('vbtnOn', want === 'btn'); $('vbtn').hidden = want !== 'btn';
  $('ibInst').classList.toggle('on', want === 'inst'); $('ibBtn').classList.toggle('on', want === 'btn');
  $('ibInst').setAttribute('aria-pressed', want === 'inst'); $('ibBtn').setAttribute('aria-pressed', want === 'btn');
  if (want === 'btn') relabel();
}
const release = id => { if (vpad.on[id]) { vpad.on[id] = false; $('vbtn').querySelector(`[data-v="${id}"]`)?.classList.remove('down'); } };
export function init() {
  render();
  const box = $('vbtn');
  box.addEventListener('click', e => { const h = e.target.closest('button[data-hat]'); if (h) { setHat(h.dataset.hat); relabel(); } });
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
