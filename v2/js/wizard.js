// « Refaire l'attribution » : the user teaches each command with the HOTAS in hand. Nothing is named by guess: each step
// says what the command must DO (its action) and in which direction; whatever axis / button / hat value really moves is
// recorded (Chrome index), with the sign that makes the gesture do that. Saved as local changes (setMapping), then
// « Copier pour Claude » makes it the repository reference (v2/hotas-binding.json).
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import { BIND, NAME, mapping, setMapping, bindingJSON } from './controls.js';
import { hotasSVG } from './settings.js';

// axis action -> [what to do, sign of the action the gesture must give (+1 / -1)]
const AX_ASK = {
  hdg: ['TOURNER la vue : pousse-la dans le sens qui doit tourner vers la DROITE', 1],
  pitch: ['LEVER / BAISSER le regard : pousse-la dans le sens qui doit faire regarder plus HAUT', 1],
  roll: ['PENCHER l’horizon : pousse-la dans le sens qui doit pencher vers la DROITE', 1],
  fov: ['ZOOMER : bouge-la dans le sens qui doit RAPPROCHER (zoomer)', -1],
  proj: ['changer de PROJECTION : bouge-la dans le sens qui va vers la PETITE PLANÈTE', 1],
  speed: ['la LECTURE (vitesse) : pousse-la dans le sens qui doit faire AVANCER la vidéo', -1], // throttle(): forward needs a negative value
};
const HAT_ASK = { hatU: 'HAUT', hatR: 'DROITE', hatD: 'BAS', hatL: 'GAUCHE' };
const ORDER = ['thr', 'rk', 'sx', 'sy', 'tw', 'hatU', 'hatR', 'hatD', 'hatL', 'trig', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'se', 'st', 'b11', 'b12'];

let W = null; // { steps, i, res: {id: {bind, inv?}}, base, wait, done, t0, hint }
const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); } catch { return []; } };
const snap = () => pads().map(p => ({ k: p.index, id: p.id, ax: [...p.axes], bt: p.buttons.map(b => b.pressed) }));
const kind = id => BIND[id][0] === 'a' ? 'a' : /^hat/.test(id) ? 'h' : 'b';
const desc = b => b[0] === 'a' ? `axe ${b[1]}` : b[0] === 'b' ? `bouton ${b[1]}` : `chapeau (axe ${b[1]} = ${(+b[2]).toFixed(2)})`;
const ACTN = { next: 'image suivante', hatMode: 'flèches : mouvement / 1 s / image / sensibilité', libre: 'vue libre ↔ ressort', aimOpp: '⚫ Viseur opposé à la ◆ Cible', projCycle: 'projection suivante',
  trk: 'suivi suivant (maintenu : aucun suivi)', aimLink: '⚫ Viseur sur la ◆ Cible + Vue libre (maintenu : Viseur libre)', runNext: 'fin de l’enregistrement (puis du suivant)', play: 'lecture / pause', replay: 'relire l’enregistrement', recStart: 'début de l’enregistrement (puis du précédent)',
  rec: 'Rec', recKeep: 'relire le passage · en Rec : arrêter et garder · Garder ? : garder · maintenu 2 s : annuler / supprimer', '': '(rien pour l’instant)' };

function prompt(id) {
  const M = mapping(), a = M[id].act, k = kind(id);
  if (k === 'a') { const q = AX_ASK[a]; return q ? `Bouge la commande qui sert à ${q[0]}.` : `Bouge la commande dessinée en bleu (action : ${esc(a || 'rien')}).`; }
  if (k === 'h') return `Pousse le chapeau (la petite croix en haut du manche) vers le <b>${HAT_ASK[id]}</b> et garde-le.`;
  return `Appuie sur le bouton qui doit faire : <b>${esc(ACTN[a] ?? a)}</b>.`;
}
export function start() {
  W = { steps: ORDER.filter(id => BIND[id]), i: 0, res: {}, base: null, wait: performance.now() + 300, done: null, t0: 0, pad: null };
  S.wiz = true; $('wiz').hidden = false; draw(); requestAnimationFrame(loop);
}
function stop(msg) { W = null; S.wiz = false; $('wiz').hidden = true; if (msg) emit('chip', msg); emit('mapping'); }
function next(d = 1) { W.i = Math.max(0, W.i + d); W.base = null; W.done = null; W.wait = performance.now() + 250; if (W.i >= W.steps.length) return finish(); draw(); }
function used(b, self) { return Object.entries(W.res).find(([id, r]) => id !== self && r.bind[0] === b[0] && r.bind[1] === b[1] && (b[0] !== 'h' || Math.abs(r.bind[2] - b[2]) < .05))?.[0]; }

function loop(now) {
  if (!W) return;
  const cur = snap(), id = W.steps[W.i], k = kind(id);
  $('wizPad').textContent = cur.length ? cur.map(p => `${p.id} · ${p.ax.length} axes · ${p.bt.length} boutons`).join(' | ') : 'Aucune manette vue par Chrome : branche-la et appuie sur un bouton.';
  $('wizRaw').textContent = cur.map(p => p.ax.map((v, i) => `a${i} ${v >= 0 ? '+' : ''}${v.toFixed(2)}`).join('  ') + '   ' + p.bt.map((b, i) => b ? `b${i}` : '').filter(Boolean).join(' ')).join('\n');
  if (W.done) { if (now > W.done) next(); return requestAnimationFrame(loop); }
  // wait for a calm controller (buttons up, axes still) before taking the reference values of this step
  if (!W.base || now < W.wait) {
    const calm = cur.every(p => !p.bt.some(Boolean)) && (!W.prev || cur.every((p, j) => p.ax.every((v, i) => Math.abs(v - (W.prev[j]?.ax[i] ?? v)) < .02)));
    W.prev = cur;
    if (!calm) W.wait = now + 300; else if (now >= W.wait) { W.base = cur; W.t0 = now; }
    $('wizSt').textContent = W.base ? '' : 'Lâche tout…';
    return requestAnimationFrame(loop);
  }
  let hit = null;
  for (const p of cur) {
    const b = W.base.find(x => x.k === p.k); if (!b) continue;
    if (k === 'b' || k === 'h') { const i = p.bt.findIndex((on, i) => on && !b.bt[i]); if (i >= 0) { hit = { bind: ['b', i], pad: p.id }; break; } }
    if (k === 'a') {
      let best = -1, bd = .45;
      p.ax.forEach((v, i) => { if (Math.abs(v) > 1.01 || Math.abs(b.ax[i]) > 1.01) return; const d = Math.abs(v - b.ax[i]); if (d > bd && !used(['a', i], id)) { bd = d; best = i; } });
      if (best >= 0) { const sg = Math.sign(p.ax[best] - b.ax[best]); hit = { bind: ['a', best], sg, pad: p.id }; break; }
    }
    if (k === 'h') { // the hat: one axis jumps to a fixed value (rest = outside −1…1)
      const i = p.ax.findIndex((v, i) => Math.abs(v) <= 1.01 && (Math.abs(b.ax[i]) > 1.01 ? Math.abs(v - b.ax[i]) > .1 : !used(['a', i], id) && Math.abs(v - b.ax[i]) > .3));
      if (i >= 0) { const v = p.ax[i]; if (W.hv?.i === i && Math.abs(W.hv.v - v) < .01) { if (now - W.hv.t > 150) { hit = { bind: ['h', i, Math.round(v * 1e5) / 1e5], pad: p.id }; break; } } else W.hv = { i, v, t: now }; }
    }
  }
  if (hit) {
    const other = used(hit.bind, id);
    if (other) $('wizSt').innerHTML = `⚠ ${desc(hit.bind)} est déjà pris (étape « ${esc(NAME[other])} ») : utilise une autre commande, ou « Retour ».`;
    else {
      const r = { bind: hit.bind };
      if (k === 'a') { const want = AX_ASK[mapping()[id].act]?.[1] ?? 1; r.inv = hit.sg !== want; }
      W.res[id] = r; W.pad = hit.pad; W.hv = null;
      $('wizSt').innerHTML = `✓ <b>${desc(hit.bind)}</b>${k === 'a' ? (r.inv ? ' · inversé' : ' · sens normal') : ''}`;
      W.done = now + 700;
    }
  } else if (k === 'a' && now - W.t0 > 7000) $('wizSt').textContent = 'Rien ne bouge ? Si la LED à côté de HOME est rouge (mode 4 axes : torsion et bascule partagent un axe), appuie sur HOME pour la passer au vert, puis recommence. Sinon « Passer ».';
  requestAnimationFrame(loop);
}
function draw() {
  const id = W.steps[W.i];
  $('wizN').textContent = `${W.i + 1} / ${W.steps.length}`;
  $('wizQ').innerHTML = prompt(id);
  $('wizSt').textContent = '';
  $('wizFig').innerHTML = hotasSVG(mapping(), id);
  const AXL = { hdg: 'Cap', pitch: 'Assiette', roll: 'Roulis', fov: 'Zoom', proj: 'Projection', speed: 'Lecture' }, M = mapping();
  $('wizList').innerHTML = W.steps.map((s, j) => `<span class="${j === W.i ? 'on' : W.res[s] ? 'ok' : ''}">${esc(kind(s) === 'a' ? AXL[M[s].act] || NAME[s] : NAME[s])}${W.res[s] ? ' → ' + desc(W.res[s].bind) : ''}</span>`).join('');
}
async function finish() {
  for (const [id, r] of Object.entries(W.res)) setMapping(id, r);
  try { if (W.pad) localStorage.setItem('atelier360v2:padId', W.pad); } catch {}
  const n = Object.keys(W.res).length, t = bindingJSON();
  stop(`Attribution enregistrée (${n} commandes)`);
  try { await navigator.clipboard.writeText(t); emit('chip', 'Attribution copiée : colle-la à Claude pour en faire la référence'); } catch {}
}
export const state = () => W && { i: W.i, ready: !!W.base && !W.done, id: W.steps[W.i] }; // for the test harness
export function init() {
  $('setWiz').onclick = () => start();
  $('wizSkip').onclick = () => W && next(1);
  $('wizBack').onclick = () => W && next(-1);
  $('wizEnd').onclick = () => W && finish();
  $('wizQuit').onclick = () => W && stop('Attribution inchangée');
}
