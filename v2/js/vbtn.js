// v2.23 — the HOTAS buttons on screen, where the instruments are (« lorsque la manette n'est pas connectée, ajoute des boutons
// correspondants aux boutons du HOTAS ; mets-les là où se trouvent les capteurs, avec la possibilité de basculer entre capteurs
// et boutons »). v2.42: its own box under the instruments (« Boutons du HOTAS à l’écran » ▸ / ▾), closed by default (atelier360v2:vbtnOpen).
// A button held on screen = that HOTAS button held (controls.vpad): same actions, same long presses, same repeats.
import { S, on } from './state.js';
import { playing } from './video.js';
import { projName } from './view.js';
import { $, esc } from './util.js';
import { NAME, HAT, mapping, vpad, realPad, setHat, KB, KBN, KBTN, npMapping, NP_KEYS, keyMap, keyName } from './controls.js';
import { short } from './settings.js';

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
// v2.42: its own box on the left panel (no longer in place of the instruments): ▸ / ▾ opens it, closed by default, kept
const LSO = 'atelier360v2:vbtnOpen';
const isOpen = () => { try { return localStorage.getItem(LSO) === '1'; } catch { return false; } };
function apply() {
  const want = isOpen();
  if (want === shown) return; shown = want;
  document.body.classList.toggle('vbtnOpen', want); $('vbtn').hidden = !want;
  $('vbtnT').setAttribute('aria-expanded', want); $('vbtnT').querySelector('.chev').textContent = want ? '▾' : '▸';
  if (want) relabel();
}
// v2.46: a button whose function is engaged stays lit (spring view, tracking, Aim on / opposite the Target, projection, play, Rec…)
const ENG = { libre: () => !S.libre, trk: () => !!S.trk, trkPrev: () => !!S.trk, aimLink: () => S.aimLink === 'same', aimOpp: () => S.aimLink === 'opp',
  projCycle: () => projName() !== 'flat', play: () => playing(), rec: () => !!S.rec, recKeep: () => !!(S.recAsk || S.replay), replay: () => !!S.replay, runPlay: () => !!S.replay,
  skiLines: () => !!S.skiLines, hatMode: () => S.hat !== 'frame' }; // 2: lit while the arrows do something else than step frames
function engaged() { if (!shown) return; for (const b of $('vbtn').querySelectorAll('button[data-v]')) { const a = act(b.dataset.v), f = ENG[a] || (a.startsWith('proj:') ? () => projName() === a.slice(5) : a.startsWith('trk:') ? () => (S.trk || '') === a.slice(4) : null);
  b.classList.toggle('eng', !!(f && f())); } }
const release = id => { if (vpad.on[id]) { vpad.on[id] = false; $('vbtn').querySelector(`[data-v="${id}"]`)?.classList.remove('down'); } };
export function init() {
  render();
  const box = $('vbtn');
  box.addEventListener('click', e => { const h = e.target.closest('button[data-hat]'); if (h) { setHat(h.dataset.hat); relabel(); } });
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-v]'); if (!b) return; e.preventDefault();
    b.setPointerCapture(e.pointerId); vpad.on[b.dataset.v] = true; b.classList.add('down'); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(ev, e => { const b = e.target.closest?.('button[data-v]'); if (b) release(b.dataset.v); });
  box.addEventListener('contextmenu', e => e.preventDefault());
  $('vbtnT').onclick = () => { try { localStorage.setItem(LSO, isOpen() ? '0' : '1'); } catch {} apply(); };
  on('mapping', () => { render(); shown = null; apply(); });
  let hat = S.hat; setInterval(() => { apply(); if (S.hat !== hat) { hat = S.hat; relabel(); } engaged(); }, 300);
  addEventListener('blur', () => Object.keys(vpad.on).forEach(release));
  apply();
}
