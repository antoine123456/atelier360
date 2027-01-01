// v2.42 — the guided tour: bubbles pointing at the editor, step by step (Back / Next / Skip, ← → Esc).
// Opens by itself on the first visit (localStorage atelier360v2:guide unset) and in the demo (?demo); « ? Guide » replays it.
// The keys shown come from the current assignment (HOTAS buttons + keyboard), so they stay right after a rebinding.
import { $ } from './util.js';
import { EN } from './i18n.js';
import { mapping, keyMap, keyName, NAME, KEYS } from './controls.js';

const LS = 'atelier360v2:guide';
const k = s => `<span class="k">${s}</span>`;
// every way to do an action: the HOTAS buttons it is on, then their keyboard keys and the direct keys
function keys(act, { hotas = true } = {}) {
  const M = mapping(), KM = keyMap(), out = [];
  const ids = Object.keys(M).filter(id => M[id].act === act && !/^(hat|sx|sy|tw|thr|rk)/.test(id));
  if (hotas) for (const id of ids) out.push(k((EN ? 'HOTAS ' : 'HOTAS ') + NAME[id]));
  for (const id of ids) if (KM[id]) out.push(k(keyName(KM[id])));
  for (const x of KEYS) if (x.id === act && KM[x.id]) out.push(k(keyName(KM[x.id])));
  return [...new Set(out)].join(' / ') || k('—');
}
const ui = id => k(keyName(keyMap()['ui:' + id]));

// target: a selector, or a function giving a rect; place: where the bubble goes (below / above / left / right / auto)
const STEPS = () => [
  { box: () => { const r = $('stage').getBoundingClientRect(), s = Math.max(50, Math.min(r.width, r.height) * .07); if (r.width < 100) return null; return { left: r.left + r.width / 2 - s, top: r.top + r.height / 2 - s, width: 2 * s, height: 2 * s, round: true }; },
    en: ['⚫ The Aim', `The round in the middle is the <b>Aim</b>: the centre of what will be recorded. <b>Double click on the centre of the round</b> and the mouse / trackpad steers the view (move = look around; two-finger scroll or pinch = zoom; ${k('Esc')} lets the mouse go). A drag on the view turns it too.`],
    fr: ['⚫ Le Viseur', `Le rond au milieu est le <b>Viseur</b> : le centre de ce qui sera enregistré. <b>Double-cliquez au centre du rond</b> et la souris / le trackpad dirige la vue (bouger = regarder ; défilement à deux doigts ou pincement = zoom ; ${k('Échap')} libère la souris). Glisser sur la vue la tourne aussi.`] },
  { sel: '#chProj',
    en: ['Perspectives', `${keys('projCycle')} switches the projection: Normal → Fisheye → Little planet → Tunnel → Normal. A double click on the view (outside the Aim) or a click on this chip does it too; it shows the current one and its field of view, coloured when not Normal. The chips beside it: the ⚫ Aim and Free / Spring view, clickable too.`],
    fr: ['Projections', `${keys('projCycle')} change de projection : Normale → Fisheye → Petite planète → Tunnel → Normale. Un double clic sur la vue (hors du Viseur) ou un clic sur cette puce aussi ; elle montre la projection et son champ, colorée hors Normale. Les puces voisines : le ⚫ Viseur et Vue libre / ressort, cliquables aussi.`] },
  { sel: '#chTrk',
    en: ['Tracking', `${keys('trk')} cycles the 🎯 tracking modes (head, gaze, person, skis, slope, direction of travel): the green ◆ <b>Target</b> shows the tracked point. ${keys('aimLink')} puts the ⚫ Aim on the ◆ Target, so the view follows it; held: free Aim again.`],
    fr: ['Suivi', `${keys('trk')} fait défiler les suivis 🎯 (tête, regard, personne, skis, pente, sens du mouvement) : le ◆ vert, la <b>Cible</b>, montre le point suivi. ${keys('aimLink')} met le ⚫ Viseur sur la ◆ Cible : la vue la suit ; maintenu : Viseur libre.`] },
  { sel: '#stage', place: 'inside',
    en: ['● Record', `${keys('rec')} starts recording (red REC). <b>The video does not play by itself</b>: move forward with ${keys('next')} (next frame, held = repeats), the arrows in « ± 1 s » or « ± 1 frame » mode (${keys('hatMode')} switches the mode), or play it with ${keys('play')} or the throttle. <b>What is recorded</b> is the view at the Aim on every frame you pass: its direction, horizon, zoom and projection. Steer it with the mouse, the stick or a tracking mode.`],
    fr: ['● Enregistrer', `${keys('rec')} lance l’enregistrement (REC rouge). <b>La vidéo ne démarre pas seule</b> : avancez avec ${keys('next')} (image suivante, maintenu = répété), les flèches en mode « ± 1 s » ou « ± 1 image » (${keys('hatMode')} change le mode), ou lancez la lecture avec ${keys('play')} ou les gaz. <b>Ce qui est enregistré</b>, c’est la vue au Viseur à chaque image passée : direction, horizon, zoom et projection. Dirigez-la à la souris, au manche ou avec un suivi.`] },
  { sel: '#chMode',
    en: ['Keep or cancel', `${keys('recKeep')} stops and asks « Keep the take? »: the same again keeps it; held 2 s cancels it. ${keys('rec')} continues the take.`],
    fr: ['Garder ou annuler', `${keys('recKeep')} arrête et demande « Garder la prise ? » : la même encore la garde ; maintenu 2 s, l’annule. ${keys('rec')} continue la prise.`] },
  { sel: '#tl', place: 'above',
    en: ['Replay and record over', `The green strip on <b>Recording</b> is what is recorded. Click it, or a run in the <b>Recordings</b> menu, to select it: replay, comment, delete it, or change its field / projection / tracking as a whole (applied at once, ⌘Z undoes). ${keys('recKeep')} replays the run: the view plays it exactly. <b>Move during the replay and you record over it</b> from that frame (punch-in).`],
    fr: ['Relire et réenregistrer', `La bande verte de <b>Enregistrement</b>, c’est ce qui est enregistré. Un clic dessus, ou sur un passage du menu <b>Enregistrements</b>, le sélectionne : relire, commenter, supprimer, ou changer son champ / sa projection / son suivi en entier (appliqué tout de suite, ⌘Z annule). ${keys('recKeep')} relit le passage : la vue le joue exactement. <b>Bougez pendant la relecture et vous enregistrez par-dessus</b> depuis cette image.`] },
  { sel: '#fClips', place: 'right',
    en: ['Choosing a clip', `The <b>Clip</b> menu (▸) lists the clips: search, tag, rename (the identifier stays), « Open » another clip; « All… » (or ${ui('clips')}) opens the big browser, sorted and filtered by tag. <b>Transition between two clips</b>: « A » on the first card, « B » on the next one (or drag their pictures onto A and B): the end of A and the start of B open as one clip, to match the movement across the cut.`],
    fr: ['Choisir un clip', `Le menu <b>Clip</b> (▸) liste les clips : chercher, tagger, renommer (l’identifiant reste), « Ouvrir » un autre clip ; « Tous… » (ou ${ui('clips')}) ouvre le grand navigateur, trié et filtré par tag. <b>Raccord entre deux clips</b> : « A » sur la première carte, « B » sur la suivante (ou glisser leurs images sur A et B) : la fin de A et le début de B s’ouvrent comme un seul clip, pour accorder le mouvement.`] },
  { sel: '.notesBox', place: 'right',
    en: ['Comments', `${ui('note')} or « + Comment here » comments the current frame. On a comment line of the timeline: <b>click-drag</b> = a comment over a passage, <b>double click</b> = a comment there (or edit the one under the pointer). <b>A click selects</b> a comment: ${k('⌫')} deletes it, ← → move it a frame (⇧ 1 s), ↑ ↓ to another line; drag its middle to move it (also onto another line), its edges to resize it. In the form: the line menu (＋ New line…), ↗ Arrow / ◯ Circle to draw on the view, attached to the comment.`],
    fr: ['Commentaires', `${ui('note')} ou « + Annoter ici » commente l’image affichée. Sur une ligne de commentaires : <b>cliquer-glisser</b> = un commentaire sur un passage, <b>double clic</b> = un commentaire à cet endroit (ou modifier celui sous le pointeur). <b>Un clic sélectionne</b> : ${k('⌫')} le supprime, ← → le déplacent d’une image (⇧ 1 s), ↑ ↓ vers une autre ligne ; glisser son milieu le déplace (aussi vers une autre ligne), ses bords le redimensionnent. Dans le formulaire : le menu des lignes (＋ Nouvelle ligne…), ↗ Flèche / ◯ Cercle pour dessiner sur la vue, attachés au commentaire.`] },
  { sel: '#tagsB',
    en: ['Tags', `Type <b>#</b> in a comment: tags are suggested (↑ ↓, Tab or Enter). ${ui('tags')} opens the tag browser: category, description, rename / delete everywhere, « Filter » to show only its comments. Clips take tags too (in the clip browser).`],
    fr: ['Tags', `Tapez <b>#</b> dans un commentaire : les tags sont proposés (↑ ↓, Tab ou Entrée). ${ui('tags')} ouvre le navigateur des tags : catégorie, description, renommer / supprimer partout, « Filtrer » pour ne voir que ses commentaires. Les clips ont aussi des tags (navigateur des clips).`] },
  { sel: '#setB',
    en: ['Settings', `Every HOTAS control, numpad key and keyboard key can be reassigned here, and « EN | FR » sets the language (the browser's by default). The buttons beside it: ⧉ two screens, # tags, ◐ light / dark, « ? » replays this tour, 🐞 notes a bug in the log for Claude.`],
    fr: ['Réglages', `Chaque commande du HOTAS, touche du pavé et du clavier se réattribue ici, et « EN | FR » choisit la langue (celle du navigateur par défaut). Les boutons voisins : ⧉ deux écrans, # tags, ◐ clair / sombre, « ? » relance cette visite, 🐞 note un bug dans le journal pour Claude.`] },
];

let i = -1, steps = [], el = null;
export const isOpen = () => i >= 0;
export function open(at = 0) {
  steps = STEPS(); i = at;
  if (!el) {
    el = document.createElement('div'); el.id = 'guide'; el.setAttribute('translate', 'no');
    el.innerHTML = '<div class="gRing"></div><div class="gBub" role="dialog" aria-live="polite"><i class="gArr"></i><div class="gHead"><b class="gT"></b><span class="gN mono"></span></div><div class="gTx"></div><div class="row end"><button class="btn sm gSkip" type="button"></button><span class="grow"></span><button class="btn sm gBack" type="button"></button><button class="btn sm pri gNext" type="button"></button></div></div>';
    document.body.append(el);
    el.querySelector('.gSkip').onclick = close; el.querySelector('.gBack').onclick = () => go(-1); el.querySelector('.gNext').onclick = () => go(1);
    el.addEventListener('pointerdown', e => { if (e.target === el || e.target.classList.contains('gRing')) e.stopPropagation(); });
    addEventListener('resize', () => isOpen() && show());
  }
  el.hidden = false; show();
}
export function close() { if (!el) return; i = -1; el.hidden = true; try { localStorage.setItem(LS, '1'); } catch {} }
function go(d) { const j = i + d; if (j < 0) return; if (j >= steps.length) return close(); i = j; show(); }
function show() {
  const s = steps[i], [title, text] = EN ? s.en : s.fr, last = i === steps.length - 1;
  el.querySelector('.gT').textContent = title; el.querySelector('.gN').textContent = `${i + 1} / ${steps.length}`;
  el.querySelector('.gTx').innerHTML = text;
  el.querySelector('.gSkip').textContent = EN ? 'Skip' : 'Passer'; el.querySelector('.gBack').textContent = EN ? '← Back' : '← Retour';
  el.querySelector('.gBack').disabled = i === 0; el.querySelector('.gNext').textContent = last ? (EN ? 'Done' : 'Terminer') : (EN ? 'Next →' : 'Suivant →');
  const t = s.box ? s.box() || undefined : document.querySelector(s.sel)?.getBoundingClientRect();
  if (!(t?.width > 0) && (show.tries = (show.tries || 0) + 1) < 20) { setTimeout(() => isOpen() && show(), 250); } else if (t?.width > 0) show.tries = 0; // the layout is not ready yet
  const ring = el.querySelector('.gRing'), bub = el.querySelector('.gBub'), arr = el.querySelector('.gArr');
  const W = innerWidth, H = innerHeight, p = 6;
  const r = t && t.width ? { l: t.left - p, t: t.top - p, w: t.width + 2 * p, h: t.height + 2 * p } : { l: W / 2, t: H / 2, w: 0, h: 0 };
  Object.assign(ring.style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: t?.round ? '50%' : '10px' });
  bub.style.left = bub.style.top = '0px'; const bw = bub.offsetWidth, bh = bub.offsetHeight, g = 14;
  let place = s.place || 'auto';
  if (place === 'auto') place = r.t + r.h + g + bh < H ? 'below' : r.t - g - bh > 0 ? 'above' : r.l + r.w + g + bw < W ? 'right' : 'left';
  let x, y;
  if (place === 'below') { x = r.l + r.w / 2 - bw / 2; y = r.t + r.h + g; }
  else if (place === 'above') { x = r.l + r.w / 2 - bw / 2; y = r.t - g - bh; }
  else if (place === 'right') { x = r.l + r.w + g; y = r.t + Math.min(40, r.h / 2) - 20; }
  else if (place === 'left') { x = r.l - g - bw; y = r.t + Math.min(40, r.h / 2) - 20; }
  else { x = r.l + r.w / 2 - bw / 2; y = r.t + r.h - bh - 24; } // inside (a big area): at its bottom
  x = Math.max(10, Math.min(W - bw - 10, x)); y = Math.max(10, Math.min(H - bh - 10, y));
  bub.style.left = x + 'px'; bub.style.top = y + 'px';
  arr.className = 'gArr ' + place; arr.hidden = place === 'inside';
  if (place === 'below' || place === 'above') arr.style.left = Math.max(14, Math.min(bw - 28, r.l + r.w / 2 - x - 7)) + 'px', arr.style.top = '';
  else arr.style.top = Math.max(14, Math.min(bh - 28, r.t + Math.min(40, r.h / 2) - y - 7)) + 'px', arr.style.left = '';
  el.querySelector('.gNext').focus({ preventScroll: true });
}
// keys: the tour takes them all while it is open (nothing reaches the editor)
document.addEventListener('keydown', e => {
  if (!isOpen()) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'Enter') go(1); else if (e.key === 'ArrowLeft') go(-1);
}, true);
export function init() {
  $('guideB').onclick = () => open(0);
  const seen = (() => { try { return localStorage.getItem(LS); } catch { return '1'; } })();
  return !seen || new URLSearchParams(location.search).has('demo');
}
