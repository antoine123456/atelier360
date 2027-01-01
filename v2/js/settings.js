// settings view and the tools window's figures: the drawn T.Flight HOTAS X (throttle on the left, stick on the right, as the
// manual shows them) and the user's numpad (its photo: Num, ⇥ / * ⌫, 7 8 9 −, 4 5 6 +, 1 2 3 Entrée, 0 00 .), each control
// labelled with its action now. In the settings: a dropdown per control, « inverser » for the axes and a live box per axis.
import { tr } from './i18n.js';
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import { BIND, NAME, STICK, THROTTLE, ACT_BT, ACT_AX, ACT_NP, NP_KEYS, HAT, V1_GONE, mapping, setMapping, npMapping, setNp, resetMappings, changed, v1Diff, bindingJSON, live, KEYS, UI_NAME, keyMap, keyChanges, keyName, setKey, resetKeys } from './controls.js';

const isAx = id => BIND[id][0] === 'a';
const SHORT = { '': 'Rien', next: 'Image suivante', prev: 'Image précédente', fwd1: '+1 s', back1: '−1 s', hatMode: 'Flèches : mode', libre: 'Vue libre ↔ ressort',
  aimLink: '⚫ sur la ◆ + Vue libre · maintenu : Viseur libre', aimOpp: '⚫ opposé à la ◆', projCycle: 'Projection suivante', trk: 'Suivi suivant · maintenu : aucun', trkPrev: 'Suivi précédent', trkFree: 'Suivi libre',
  play: 'Lecture / pause', replay: 'Relire le passage', runPlay: 'Relire le passage', recStart: '⏮ Début enreg. / préc.', runNext: '⏭ Fin enreg. / suiv.', rec: '● Rec', recKeep: 'Relire · Rec : garder · 2 s annuler / suppr.', skiLines: 'Lignes des skis',
  'proj:flat': 'Normale', 'proj:fish': 'Fisheye', 'proj:planet': 'Petite planète', 'proj:tunnel': 'Tunnel', hdgL: 'Tourner ←', hdgR: 'Tourner →', pitchU: 'Regarder ↑',
  pitchD: 'Regarder ↓', zoomIn: 'Zoomer', zoomOut: 'Dézoomer', level: 'Horizon à plat', noteNext: 'Annotation suiv.', notePrev: 'Annotation préc.',
  hdg: 'Cap', pitch: 'Assiette', roll: 'Roulis', fov: 'Zoom', proj: 'Projection', speed: 'Vitesse de lecture' };
export const short = a => SHORT[a] ?? (V1_GONE[a] ? `(v1) ${V1_GONE[a]}` : a);
const opts = (O, cur) => (cur && !(cur in O) ? `<option value="${esc(cur)}" selected>${esc(V1_GONE[cur] ? `(v1) ${V1_GONE[cur]} — absent de la v2, sans effet` : cur)}</option>` : '') +
  Object.entries(O).map(([v, t]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');

// ---------- the HOTAS drawing ----------
// control point on the drawing, and where its label goes (L = column left of the throttle, R = right of the stick, B = under the bases)
const P = {
  rk: [400, 147, 'L', 92], b5: [345, 205, 'L', 160], b7: [420, 200, 'L', 222], b6: [350, 255, 'L', 284], b8: [425, 250, 'L', 346], thr: [497, 330, 'L', 420],
  sx: [740, 66, 'R', 56], hatU: [742, 122, 'R', 104], b3: [787, 150, 'R', 152], sy: [846, 190, 'R', 200], b4: [768, 210, 'R', 248], b2: [694, 168, 'R', 296], trig: [676, 266, 'R', 344], tw: [780, 342, 'R', 392],
  se: [622, 479, 'B', 300], st: [677, 479, 'B', 540], b11: [802, 479, 'B', 780], b12: [857, 479, 'B', 1020],
};
const BODY = `<g class="hx-body">
<rect x="262" y="448" width="262" height="96" rx="26"/>
<path d="M330 452 L304 250 Q298 168 352 160 L440 154 Q482 154 478 204 L466 452 Z"/>
<rect x="578" y="436" width="326" height="112" rx="30"/>
<rect x="714" y="300" width="54" height="142" rx="14"/>
<path d="M690 312 Q662 170 718 108 Q742 88 778 108 Q818 160 792 312 Z"/>
<circle class="hx-in" cx="742" cy="142" r="20"/>
<circle class="hx-led" cx="741" cy="490" r="7"/><text class="hx-tiny" x="741" y="512" text-anchor="middle">HOME</text>
<rect class="hx-fix" x="636" y="512" width="34" height="14" rx="4"/><rect class="hx-fix" x="812" y="512" width="34" height="14" rx="4"/>
<text class="hx-tiny" x="653" y="540" text-anchor="middle">PRESET</text><text class="hx-tiny" x="829" y="540" text-anchor="middle">MAPPING</text>
<text class="hx-cap" x="392" y="568" text-anchor="middle">MANETTE DES GAZ</text><text class="hx-cap" x="741" y="568" text-anchor="middle">MANCHE</text>
</g>`;
const ARR = d => `<path class="hx-arr" d="${d}" marker-start="url(#hxa)" marker-end="url(#hxa)"/><path class="hx-hit" d="${d}"/>`;
function control(id, hot) { // the control itself
  const c = hot ? ' hot' : '', [x, y] = P[id];
  if (id === 'hatU') return `<g class="hx-c${c}" data-id="hatU">${['M742 128 l-7 -9 h14z', 'M742 156 l-7 9 h14z', 'M728 142 l-9 -7 v14z', 'M756 142 l9 -7 v14z'].map(d => `<path d="${d}"/>`).join('')}<circle cx="742" cy="142" r="4"/></g>`;
  if (id === 'trig') return `<g class="hx-c${c}" data-id="trig"><path d="M688 240 Q662 252 668 290 Q678 304 694 288 Z"/><text x="${x - 1}" y="${y + 5}" text-anchor="middle">1</text></g>`;
  if (id === 'rk') return `<g class="hx-c hx-ax${c}" data-id="rk"><rect x="360" y="140" width="80" height="15" rx="7"/>${ARR('M368 128 h64')}</g>`;
  if (id === 'thr') return `<g class="hx-c hx-ax${c}" data-id="thr">${ARR('M497 262 V400')}</g>`;
  if (id === 'sx') return `<g class="hx-c hx-ax${c}" data-id="sx">${ARR('M684 66 H800')}</g>`;
  if (id === 'sy') return `<g class="hx-c hx-ax${c}" data-id="sy">${ARR('M846 124 V256')}</g>`;
  if (id === 'tw') return `<g class="hx-c hx-ax${c}" data-id="tw">${ARR('M700 352 Q741 328 782 352')}</g>`;
  if (['se', 'st', 'b11', 'b12'].includes(id)) return `<g class="hx-c${c}" data-id="${id}"><rect x="${x - 22}" y="${y - 14}" width="44" height="28" rx="6"/><text x="${x}" y="${y + 5}" text-anchor="middle">${NAME[id]}</text></g>`;
  return `<g class="hx-c${c}" data-id="${id}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 5}" text-anchor="middle">${NAME[id]}</text></g>`;
}
function lead(id, hot) { // drawn under the bodies: only the part outside them shows
  const [x, y, side, t] = P[id], c = hot ? ' hot' : '', bw = Math.max(30, (id === 'hatU' ? 3 : isAx(id) ? 5 : NAME[id].length) * 9 + 14);
  const d = side === 'L' ? `M238 ${t} H${Math.min(x - 30, 280)} L${x} ${y}` : side === 'R' ? `M${x} ${y} L${Math.max(x + 30, 890)} ${t} H930` : `M${x} ${y + 14} V586 L${t + bw / 2} 600`;
  return `<path class="hx-lead${c}" d="${d}"/>`;
}
function callout(id, label, inv, hot, b) { // axes: badge = the Chrome axis index really bound (no guessed physical name)
  const [x, y, side, t] = P[id], c = hot ? ' hot' : '', nm = id === 'hatU' ? 'hat' : isAx(id) && b ? `axe ${b[1]}` : NAME[id];
  const bw = Math.max(30, nm.length * 9 + 14), txt = esc(label) + (inv ? ' <tspan class="hx-inv">⇅ inversé</tspan>' : '');
  const badge = (bx, by) => `<rect class="hx-badge" x="${bx}" y="${by - 13}" width="${bw}" height="26" rx="6"/><text class="hx-bn" x="${bx + bw / 2}" y="${by + 5}" text-anchor="middle">${esc(nm)}</text>`;
  if (side === 'L') { const bx = 238 - bw; return `<g class="hx-co${c}" data-id="${id}">${badge(bx, t)}<text class="hx-lbl" x="${bx - 8}" y="${t + 5}" text-anchor="end">${txt}</text></g>`; }
  if (side === 'R') return `<g class="hx-co${c}" data-id="${id}">${badge(930, t)}<text class="hx-lbl" x="${938 + bw}" y="${t + 5}">${txt}</text></g>`;
  return `<g class="hx-co${c}" data-id="${id}">${badge(t, 612)}<text class="hx-lbl" x="${t + bw + 8}" y="617">${txt}</text></g>`;
}
export function hotasSVG(M = mapping(), hot = null) {
  if (/^hat/.test(hot || '')) hot = 'hatU';
  const lbl = id => { const a = M[id].act; if (a === 'hat') return { move: 'Flèches : tourner / regarder', sec: 'Flèches : ± 1 s · ↑ ↓ annotations', frame: 'Flèches : ± 1 image · ↑ ↓ annotations', sens: 'Flèches : sensibilité · ↑ ↓ manche · → ← zoom' }[S.hat]; return short(a); };
  const ids = [...THROTTLE, ...STICK].filter(id => !/^hat[DLR]$/.test(id));
  return `<svg class="hxSvg" viewBox="-20 30 1300 610" role="img" aria-label="Thrustmaster T.Flight HOTAS X : manette des gaz à gauche, manche à droite, avec l’action de chaque commande">
<defs><marker id="hxa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="hx-ah"/></marker></defs>
${ids.map(id => lead(id, hot === id)).join('')}${BODY}${ids.map(id => control(id, hot === id)).join('')}${ids.map(id => callout(id, lbl(id), isAx(id) && M[id].inv, hot === id, M[id].bind)).join('')}</svg>`;
}

// ---------- the numpad (as in the user's photo) ----------
const NP_LAY = [ // [label, code or null, col, row, rows, fixed text]
  ['⇥', null, 0, 0, 1, '—'], ['/', 'NumpadDivide', 1, 0], ['*', 'NumpadMultiply', 2, 0], ['⌫', null, 3, 0, 1, 'annuler la prise'],
  ['7', 'Numpad7', 0, 1], ['8', 'Numpad8', 1, 1], ['9', 'Numpad9', 2, 1], ['−', 'NumpadSubtract', 3, 1],
  ['4', 'Numpad4', 0, 2], ['5', 'Numpad5', 1, 2], ['6', 'Numpad6', 2, 2], ['+', 'NumpadAdd', 3, 2],
  ['1', 'Numpad1', 0, 3], ['2', 'Numpad2', 1, 3], ['3', 'Numpad3', 2, 3], ['Entrée', 'NumpadEnter', 3, 3, 2],
  ['0', 'Numpad0', 0, 4], ['00', null, 1, 4, 1, '= 0 (une fois)'], ['.', 'NumpadDecimal', 2, 4],
];
const npShort = a => ({ 'trk:head': '🎯 tête', 'trk:gaze': '🎯 regard', 'trk:person': '🎯 personne', 'trk:skis': '🎯 skis', 'trk:': '🎯 libre', 'trk:move': '🎯 sens du mouvement', 'trk:slope': '🎯 pente',
  aimOpp: '⚫ opposé à la ◆', aimLink: '⚫ suit la ◆', keep: 'garder la prise', play: 'lecture / pause' }[a] ?? short(a));
function wrapT(t, n = 11) { const L = ['']; for (const x of t.split(' ')) { const s = (L.at(-1) + ' ' + x).trim(); if (s.length > n && L.at(-1)) L.push(x); else L[L.length - 1] = s; } return L.slice(0, 3); }
export function numpadSVG(NP = npMapping(), hot = null) {
  const X = c => 22 + c * 92, Y = r => 74 + r * 86;
  const keys = NP_LAY.map(([k, code, c, r, rs = 1, fix]) => {
    const t = fix ?? npShort(NP[code] ?? ''), h = rs * 86 - 10, x = X(c), y = Y(r);
    return `<g class="np-k${hot && hot === code ? ' hot' : ''}${code ? '' : ' np-fixed'}" data-np="${code || ''}"><rect x="${x}" y="${y}" width="84" height="${h}" rx="9"/>` +
      `<text class="np-l" x="${x + 9}" y="${y + 22}">${esc(k)}</text>` + wrapT(tr(t)).map((s, i) => `<text class="np-a" x="${x + 9}" y="${y + 43 + i * 15}">${esc(s)}</text>`).join('') + '</g>';
  }).join('');
  return `<svg class="npSvg" viewBox="0 0 412 520" role="img" aria-label="Pavé numérique : chaque touche avec son action">
<rect class="np-body" x="4" y="4" width="404" height="512" rx="26"/>
<rect class="np-num" x="24" y="30" width="58" height="22" rx="6"/><text class="np-s" x="53" y="45" text-anchor="middle">Num</text><circle cx="102" cy="41" r="4" fill="#3dff8a"/>
${keys}</svg>`;
}

// ---------- settings rows ----------
function row(id, M) {
  const ax = isAx(id), m = M[id];
  const b = m.bind, idx = b[0] === 'a' ? `axe ${b[1]}` : b[0] === 'b' ? `bouton ${b[1]}` : 'chapeau';
  return `<div class="srow${changed().includes(id) ? ' chg' : ''}" data-id="${id}"><span class="k" title="${idx} (Chrome)">${NAME[id]}</span><span class="bix">${idx}</span><select aria-label="Action de ${NAME[id]}">${opts(ax ? ACT_AX : ACT_BT, m.act)}</select>` +
    (ax ? `<label><input type="checkbox"${m.inv ? ' checked' : ''}>inverser</label><div class="axbox" role="img" aria-label="Entrée de ${NAME[id]}"><div class="dz"></div><div class="c"></div><div class="m"></div></div><span class="axv">+0,00</span>` : '') + '</div>';
}
let lastHot = '';
const curHot = () => live.hot && performance.now() - live.hotT < 1500 ? live.hot : null;
const curNp = () => live.npHot && performance.now() - live.npT < 1500 ? live.npHot : null;
export function build() {
  const M = mapping();
  $('setFig').innerHTML = hotasSVG(M);
  const ch = changed(), vd = v1Diff();
  $('setSrc').innerHTML = `Référence : <code>v2/hotas-binding.json</code> (dans le dépôt, versionnée : votre attribution v1 réelle du 27/12).` +
    (ch.length ? ` <b>Modifié dans ce navigateur : ${ch.map(id => NAME[id]).join(', ')}</b> — « Copier pour Claude » pour en faire la nouvelle référence.` : ' Aucun changement local.') +
    (vd.length ? ` hotas.html (v1) diffère pour : ${vd.map(id => NAME[id]).join(', ')}.` : '');
  $('setThr').innerHTML = THROTTLE.map(id => row(id, M)).join('');
  $('setStk').innerHTML = STICK.map(id => row(id, M)).join('');
  const NP = npMapping();
  $('setNpFig').innerHTML = numpadSVG(NP);
  $('setNp').innerHTML = Object.entries(NP_KEYS).map(([code, k]) => `<div class="srow" data-np="${code}"><span class="k">${esc(k)}</span><select aria-label="Action de la touche ${esc(k)}">${opts(ACT_NP, NP[code] ?? '')}</select></div>`).join('');
  for (const r of document.querySelectorAll('#settings .srow[data-id], #settings .srow[data-np]')) { // v2.44: not the keyboard rows (no menu: it threw and cut build() short)
    const s = r.querySelector('select'), c = r.querySelector('input[type=checkbox]');
    s.onchange = () => { r.dataset.np ? setNp(r.dataset.np, s.value) : setMapping(r.dataset.id, { act: s.value }); build(); };
    if (c) c.onchange = () => { setMapping(r.dataset.id, { inv: c.checked }); build(); };
  }
  const go = sel => { const r = document.querySelector(sel); if (r) { r.scrollIntoView({ block: 'nearest' }); r.querySelector('select')?.focus(); } };
  $('setFig').onclick = e => { const g = e.target.closest('[data-id]'); if (g) go(`#settings .srow[data-id="${g.dataset.id}"]`); };
  $('setNpFig').onclick = e => { const g = e.target.closest('[data-np]'); if (g?.dataset.np) go(`#settings .srow[data-np="${g.dataset.np}"]`); };
  keyboard(); lastHot = '';
}
// ---------- the keyboard (v2.38): every key changeable ----------
const KIND = { btn: 'Boutons du HOTAS (tenus comme eux)', hat: 'Flèches (selon leur mode ; ⇧ + ← → = ± 1 s)', act: 'Actions directes', ui: 'Éditeur' };
const ACTN = { cancel: 'Annuler la prise', bug: '🐞 Noter un bug', esc: 'Sortir (vue souris, sélection…)' };
const kname = id => UI_NAME[id] || ACTN[id] || NAME[id] || short(id);
let capture = null;
function kbLabel(k) {
  if (k.kind === 'btn') { let a = mapping()[k.id]?.act ?? ''; if (a === 'hat') a = HAT[S.hat][1][k.id]; return `<b>${esc(NAME[k.id])}</b> <span class="mutet">${esc(short(a))}</span>`; }
  if (k.kind === 'hat') return `<b>${esc(NAME[k.id] || k.id)}</b> <span class="mutet">${esc(short(HAT[S.hat][1][k.id] || ''))}</span>`;
  return esc(kname(k.id));
}
export function keyboard() {
  const M = keyMap(), C = keyChanges();
  $('setKb').innerHTML = Object.keys(KIND).map(kind => `<span class="lab">${KIND[kind]}</span>` + KEYS.filter(k => k.kind === kind).map(k =>
    `<div class="srow kb${k.id in C ? ' chg' : ''}${capture === k.id ? ' cap' : ''}" data-key="${k.id}"><span class="kbl">${kbLabel(k)}</span>`
    + `<button class="k kbk" type="button" title="Changer la touche${k.id in C ? ` (par défaut : ${esc(keyName(k.def))})` : ''}">${capture === k.id ? 'touche ?' : esc(keyName(M[k.id]))}</button>`
    + `<button class="btn sm kbx" type="button" title="Aucune touche"${M[k.id] ? '' : ' disabled'}>✕</button></div>`).join('')).join('');
}
function startCapture(id) { capture = id; keyboard(); $('setKbMsg').textContent = 'Appuyez sur la nouvelle touche · Échap : annuler'; }
addEventListener('keydown', e => {
  if (!capture) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn'].includes(e.key)) return;
  const id = capture; capture = null;
  if (e.key === 'Escape') { $('setKbMsg').textContent = ''; return keyboard(); }
  if (e.code.startsWith('Numpad')) { $('setKbMsg').textContent = 'Le pavé numérique se règle dans son propre cadre.'; return keyboard(); }
  const was = setKey(id, e.key);
  $('setKbMsg').textContent = `${keyName(e.key)} → ${kname(id)}` + (was.length ? ` · n’ont plus de touche : ${was.map(kname).join(', ')}` : '');
  keyboard();
}, true);
function kbHelp() { // the line under the numpad: the keys as they are now
  const M = keyMap(), short2 = { trig: '1', b2: '2', b3: '3', b4: '4', b5: '5', b6: '6', b7: '7', b8: '8', se: 'SE', st: 'ST', b11: '11', b12: '12' };
  const P = KEYS.filter(k => M[k.id]).map(k => `${keyName(M[k.id])} ${k.kind === 'btn' ? short2[k.id] : tr(k.kind === 'hat' ? 'flèche' : kname(k.id)).toLowerCase()}`);
  $('kbHelp').textContent = tr('Clavier (Réglages → Clavier pour changer) :') + ' ' + P.join(' · ') + (M.hatL && M.hatR ? ` · ⇧ ${keyName(M.hatL)} ${keyName(M.hatR)} ± 1 s` : '');
}
export function figures() { // the tools window (two screens): the same drawings, read-only
  kbHelp();
  $('hotasFig').innerHTML = hotasSVG(mapping(), curHot());
  $('npFig').innerHTML = numpadSVG(npMapping(), curNp());
  lastHot = '';
}
export function tick(now) { // live boxes, the last pressed control lit on the drawings
  const open = !$('settings').hidden, h = `${curHot()}|${curNp()}|${S.hat}`;
  if (open) {
    $('setConn').textContent = live.pad ? 'connecté · pressez une commande pour la repérer' : 'HOTAS non détecté : branchez-le, puis pressez un bouton';
    $('setConn').style.color = live.pad ? 'var(--up)' : 'var(--mute)';
    if (h !== lastHot) { lastHot = h; $('setFig').innerHTML = hotasSVG(mapping(), curHot()); $('setNpFig').innerHTML = numpadSVG(npMapping(), curNp()); }
    for (const r of document.querySelectorAll('#settings .srow[data-id]')) {
      const id = r.dataset.id, a = live.ax[id]; r.classList.toggle('hot', curHot() === id);
      if (!a) continue;
      const b = r.querySelector('.axbox'); if (!b) continue;
      const pos = Math.max(-1, Math.min(1, a.raw)), rp = a.rest;
      b.querySelector('.dz').style.cssText = `left:${(50 + (rp - a.dz) * 50).toFixed(1)}%;width:${(a.dz * 100).toFixed(1)}%`;
      const m = b.querySelector('.m'); m.style.left = (50 + pos * 50).toFixed(1) + '%'; m.classList.toggle('act', !!a.v);
      r.querySelector('.axv').textContent = (pos >= 0 ? '+' : '') + pos.toFixed(2).replace('.', ',');
    }
    for (const r of document.querySelectorAll('#settings .srow[data-np]')) r.classList.toggle('hot', curNp() === r.dataset.np);
  } else if (S.dual && h !== lastHot) { lastHot = h; $('hotasFig').innerHTML = hotasSVG(mapping(), curHot()); $('npFig').innerHTML = numpadSVG(npMapping(), curNp()); }
}
export function init() {
  $('setB').onclick = () => { build(); $('settings').hidden = false; };
  $('setClose').onclick = () => { capture = null; $('settings').hidden = true; };
  $('setKb').addEventListener('click', e => { const r = e.target.closest('[data-key]'); if (!r) return;
    if (e.target.closest('.kbk')) startCapture(r.dataset.key);
    if (e.target.closest('.kbx')) { setKey(r.dataset.key, ''); $('setKbMsg').textContent = ''; keyboard(); } });
  $('setKbDef').onclick = () => { if (confirm('Remettre toutes les touches du clavier par défaut ?')) { resetKeys(); $('setKbMsg').textContent = ''; keyboard(); } };
  $('setDef').onclick = () => { if (confirm('Revenir à l’attribution de référence (v2/hotas-binding.json) et aux touches par défaut du pavé ?')) { resetMappings(); build(); } };
  $('setCopy').onclick = async () => { const t = bindingJSON(); try { await navigator.clipboard.writeText(t); emit('chip', 'Attribution copiée : collez-la à Claude pour la garder comme référence'); } catch { prompt('Copiez :', t); } };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').hidden) $('settings').hidden = true; });
}
export { emit };
