// the clip browser (v2.36, C or the clip name in the top bar): every output/atelier_<clip>/ the Mac's server knows,
// with a still, its name (renamable: output/clips.json) above the original one (009_s05 · VID_…_009 · segment 5),
// length, comments and tags. « Ouvrir » saves this clip, asks the server to serve the other one, and reloads.
// v2.37: tags of the clip itself (« + #tag » on its card, output/clips.json), the clips filtered by tags (all those
// picked in the tag bar) and sorted (original name, name, length, comments, or grouped by tag).
// v2.39: « Raccord… » on a clip, then « début ici » on another = the end of the first and the start of the second
// as one clip (seconds in the header), to match the movement across the cut; each part is saved into its own clip.
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import * as store from './store.js';
import * as tags from './tags.js';
import { t as tr } from './i18n.js';

let L = [], q = '', qS = '', sort = 'orig', want = [], joinA = null, joinB = null, dragging = false, sideOn = false;
let secV = 5; try { secV = +localStorage.getItem('atelier360v2:joinSec') || 5; } catch {}
export let alias = '';
const sec = v => (v ?? 0).toFixed(1).replace('.', ',') + ' s';
const mmss = v => { v = Math.round(v || 0); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
const nm = c => L.find(x => x.clip === c)?.alias || c;
export function head() { // the Clip menu's title: the alias (if any) then the original name
  if (S.join) { $('clip').textContent = `Raccord ${nm(S.join.a)} → ${nm(S.join.b)}`; $('clipO').textContent = `${S.join.a} fin ${(S.join.na / S.fps).toFixed(1).replace('.', ',')} s + ${S.join.b} début`; document.title = `Atelier 360 · raccord ${S.CLIP}`; return; }
  $('clip').textContent = alias || S.CLIP || ''; $('clipO').textContent = alias ? S.CLIP : '';
  document.title = `Atelier 360 · ${alias ? alias + ' · ' : ''}${S.CLIP}`;
}
export async function load() {
  const j = await store.api('clips').catch(() => null); L = j?.clips || [];
  const me = L.find(c => c.clip === S.CLIP); alias = me?.alias || ''; S.clipTags = me?.ctags || []; head(); if (sideOn) renderSide(); return !!j;
}
export async function open() {
  $('clipsBox').hidden = false; $('clList').innerHTML = '<div class="mutet small">Chargement…</div>';
  if (!await load()) { $('clList').innerHTML = '<div class="mutet">La liste des clips vient du serveur du Mac (<code>scripts/serve_atelier.py</code>) : il ne répond pas.</div>'; return; }
  render(); $('clQ').focus();
}
export const close = () => { if ($('clipsBox').contains(document.activeElement)) document.activeElement.blur(); $('clipsBox').hidden = true; };
const allTags = c => [...new Set([...(c.ctags || []), ...(c.tags || [])].map(t => t.toLowerCase()))];
const name = c => (c.alias || c.clip).toLowerCase();
const SORTS = { orig: (a, b) => a.clip.localeCompare(b.clip), nom: (a, b) => name(a).localeCompare(name(b)), duree: (a, b) => b.dur - a.dur,
  comm: (a, b) => b.comments - a.comments || a.clip.localeCompare(b.clip), tag: (a, b) => a.clip.localeCompare(b.clip) };
// v2.46 card (the user's board): the identifier then the editable name as the title, the .insv and where the cut is in it,
// the clip's own tags only (most used first, one scrolling line), A | B = the two ends of a transition (raccord)
const tagN = t => L.filter(c => (c.ctags || []).some(x => x.toLowerCase() === t.toLowerCase())).length;
function card(c) {
  const ct = (c.ctags || []).slice().sort((a, b) => tagN(b) - tagN(a) || a.localeCompare(b));
  return `<div class="clCard${c.current ? ' cur' : ''}" data-clip="${esc(c.clip)}">
    <div class="clTh" draggable="true" title="Glisser sur A ou B du raccord">${c.thumb ? `<img loading="lazy" alt="" draggable="false" src="${esc(store.thumbURL(c.clip))}">` : ''}<span class="clDur mono">${sec(c.dur)}</span></div>
    <div class="clTx">
      <div class="clHd"><span class="clId">${esc(c.clip)}</span><input class="clName" value="${esc(c.alias)}" placeholder="${esc(tr('nom…'))}" title="Renommer (vide = nom d’origine)" aria-label="Nom du clip" spellcheck="false"></div>
      <div class="clOrig small mutet mono" title="Fichier d’origine et temps de la coupe dans ce fichier"><b>${mmss(c.start)} → ${mmss((c.start || 0) + (c.dur || 0))}</b> ${esc(c.orig)}.insv</div>
      <div class="clTags">${ct.map(t => tags.pill(t).replace('class="tagP"', 'class="tagP ct" title="Tag du clip · clic : retirer"')).join('')}<span class="acWrap"><input class="clTagIn" placeholder="+ #tag" aria-label="Ajouter un tag au clip" autocomplete="off" spellcheck="false"></span></div>
    </div>
    <div class="clAct"><span class="seg clAB" role="group" aria-label="Raccord"><button class="btn sm${joinA === c.clip ? ' on' : ''}" data-ab="a" type="button" title="Raccord : ce clip en A (sa fin)">A</button><button class="btn sm${joinB === c.clip ? ' on' : ''}" data-ab="b" type="button" title="Raccord : ce clip en B (son début)">B</button></span>
      ${c.current ? '<span class="chip small">ouvert</span>' : '<button class="btn sm pri clOpen" type="button">Ouvrir</button>'}</div></div>`;
}
// the A | B cartouche, on top of both lists while a transition is being set up (or a card dragged)
function cartouche() {
  const on = joinA || joinB || dragging;
  const h = on ? `<div class="cjH"><span class="lab grow1">Raccord</span><label class="small mutet" title="Secondes de fin de A et de début de B"><input class="clSec" type="number" min="1" max="30" step="1" value="${secV}" style="width:48px"> s</label><button class="btn sm clJoinX" type="button" aria-label="Annuler le raccord">✕</button></div><span class="slot${joinA ? ' on' : ''}" data-slot="a"><b>A</b>${joinA ? esc(nm(joinA)) + ' <span class="mutet">fin</span>' : '<span class="mutet">' + esc(tr('A sur une carte, ou glisser')) + '</span>'}</span>`
    + `<span class="slot${joinB ? ' on' : ''}" data-slot="b"><b>B</b>${joinB ? esc(nm(joinB)) + ' <span class="mutet">début</span>' : '<span class="mutet">' + esc(tr('B sur une carte, ou glisser')) + '</span>'}</span>`
    : '';
  for (const e of document.querySelectorAll('.clJoin')) { if (e.innerHTML !== h && !e.contains(document.activeElement)) e.innerHTML = h; e.hidden = !on; }
}
function pick(ab, clip) {
  if (ab === 'a') joinA = joinA === clip ? null : clip; else joinB = joinB === clip ? null : clip;
  if (joinA && joinA === joinB) { emit('chip', 'A et B : deux clips différents'); if (ab === 'a') joinB = null; else joinA = null; }
  for (const e of document.querySelectorAll('.clJoinMsg')) e.textContent = joinA && joinB ? '' : joinA ? tr('Raccord : fin de {} → choisissez B (le clip qui suit)', nm(joinA)) : joinB ? tr('Raccord : début de {} → choisissez A (le clip d’avant)', nm(joinB)) : '';
  rerender(); if (joinA && joinB) join(joinA, joinB);
}
const rerender = () => { cartouche(); if (!$('clipsBox').hidden) render(); if (sideOn) renderSide(); };
const match = (c, ql) => !ql || [c.clip, c.alias, c.orig, ...allTags(c)].some(s => String(s || '').toLowerCase().includes(ql));
export function renderSide() {
  const V = L.filter(c => match(c, qS.toLowerCase())).sort(SORTS[sort]);
  $('sClList').innerHTML = L.length ? V.length ? V.map(card).join('') : '<div class="mutet small">Aucun clip ne correspond.</div>' : '<div class="mutet small">La liste des clips vient du serveur du Mac (scripts/serve_atelier.py).</div>';
  cartouche(); wire($('sClList'));
}
export function sideOpen(open) { sideOn = open; if (!open) return; if (L.length) renderSide(); else if (S.D) load(); } // before the clip is loaded: main's clips.load() fills it
function wire(root) {
  for (const i of root.querySelectorAll('.clTagIn')) {
    tags.autocomplete(i);
    i.addEventListener('focus', () => { if (!i.value) i.value = '#'; });
    i.addEventListener('blur', () => { if (i.value === '#') i.value = ''; });
    i.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.defaultPrevented) return; e.preventDefault(); addTags(i.closest('[data-clip]').dataset.clip, i.value); });
  }
}
function render() {
  const ql = q.toLowerCase(), wl = want.map(t => t.toLowerCase());
  const V = L.filter(c => match(c, ql) && wl.every(t => allTags(c).includes(t))).sort(SORTS[sort]); cartouche();
  // the tag bar: every tag of the clips (clip tags and comment tags), with how many clips have it
  const n = {}; for (const c of L) for (const t of allTags(c)) n[t] = (n[t] || 0) + 1;
  const show = t => tags.get(t)?.name || L.flatMap(c => [...(c.ctags || []), ...(c.tags || [])]).find(x => x.toLowerCase() === t) || t;
  $('clTagBar').innerHTML = Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)).map(t => tags.pill(show(t)).replace('class="tagP"', `class="tagP${wl.includes(t) ? ' on' : ''}"`).replace(/<\/span>$/, ` <small>${n[t]}</small></span>`)).join('')
    + (want.length ? ' <button id="clTagOff" class="btn sm" type="button">✕ tous</button>' : '') || '<span class="small mutet">Aucun tag : « + #tag » sur une carte.</span>';
  if (!V.length) { $('clList').innerHTML = '<div class="mutet small">Aucun clip ne correspond.</div>'; return; }
  if (sort === 'tag') { // grouped: one section per tag (a clip with several tags is in each), untagged last
    const G = new Map(); for (const c of V) { const T = allTags(c); for (const t of T.length ? T : ['']) { if (!G.has(t)) G.set(t, []); G.get(t).push(c); } }
    $('clList').innerHTML = [...G.keys()].sort((a, b) => (!a) - (!b) || G.get(b).length - G.get(a).length || a.localeCompare(b))
      .map(t => `<div class="clGrp">${t ? tags.pill(show(t)) : '<span class="lab">Sans tag</span>'} <span class="small mutet">${G.get(t).length}</span></div>` + G.get(t).map(card).join('')).join('');
  } else $('clList').innerHTML = V.map(card).join('');
  wire($('clList'));
}
async function setTags(clip, tg) {
  const j = await store.api('clips/tags', { clip, tags: tg }).catch(e => (emit('chip', 'Tags impossibles : ' + e.message), null)); if (!j) return;
  const c = L.find(c => c.clip === clip); if (c) c.ctags = j.tags; if (clip === S.CLIP) S.clipTags = j.tags;
  tags.ensure(j.tags); rerender(); tags.load();
  const i = document.querySelector(`#${$('clipsBox').hidden ? 'sClList' : 'clList'} [data-clip="${CSS.escape(clip)}"] .clTagIn`); i?.focus();
}
function addTags(clip, v) {
  const tg = String(v).split(/[\s,]+/).map(t => t.replace(/^#/, '')).filter(t => /^[\p{L}\p{N}_-]+$/u.test(t)); if (!tg.length) return;
  const c = L.find(c => c.clip === clip); setTags(clip, [...(c?.ctags || []), ...tg]);
}
async function rename(clip, a) {
  const j = await store.api('clips/rename', { clip, alias: a }).catch(e => (emit('chip', 'Renommage impossible : ' + e.message), null)); if (!j) return;
  const c = L.find(c => c.clip === clip); if (c) c.alias = j.alias; if (clip === S.CLIP) { alias = j.alias; head(); }
  emit('chip', j.alias ? `${clip} s’appelle maintenant « ${j.alias} »` : `${clip} : nom d’origine`);
}
async function join(a, b) {
  if (S.rec) return emit('chip', 'Arrêtez l’enregistrement d’abord');
  const sec = Math.max(1, Math.min(30, secV || 5)), msg = t => { for (const e of document.querySelectorAll('.clJoinMsg')) e.textContent = t; };
  await store.flush(true); msg(`Préparation du raccord ${a} → ${b} (${sec} s + ${sec} s)…`);
  const j = await store.api('join', { a, b, sec }).catch(e => (emit('chip', 'Raccord impossible : ' + e.message), null)); if (!j) { msg(''); return; }
  emit('chip', `Raccord ${a} → ${b}…`); setTimeout(() => location.reload(), 150);
}
async function go(clip) {
  if (S.rec) return emit('chip', 'Arrêtez l’enregistrement d’abord');
  await store.flush(true);
  const j = await store.api('switch', { clip }).catch(e => (emit('chip', 'Ouverture impossible : ' + e.message), null)); if (!j) return;
  emit('chip', `Ouverture de ${clip}…`); setTimeout(() => location.reload(), 150);
}
export function init() {
  $('clipB').onclick = open; $('clClose').onclick = close;
  $('clipsBox').addEventListener('pointerdown', e => { if (e.target === $('clipsBox')) close(); });
  $('clQ').oninput = e => { q = e.target.value.trim(); render(); };
  for (const root of [$('clList'), $('sClList')]) {
    root.addEventListener('change', e => { if (e.target.matches('.clName')) rename(e.target.closest('[data-clip]').dataset.clip, e.target.value.trim()); });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.clName')) e.target.blur(); });
    root.addEventListener('click', e => {
      if (e.target.matches('.clOpen')) go(e.target.closest('[data-clip]').dataset.clip);
      const ab = e.target.closest('[data-ab]'); if (ab) { pick(ab.dataset.ab, ab.closest('[data-clip]').dataset.clip); return; }
      const p = e.target.closest('.tagP'); if (!p) return;
      const c = L.find(c => c.clip === p.closest('[data-clip]')?.dataset.clip);
      if (p.classList.contains('ct') && c) setTags(c.clip, c.ctags.filter(t => t !== p.dataset.tag)); // a clip tag: removed
      else if (root === $('clList')) toggle(p.dataset.tag); // a group title: filter by it
    });
    root.addEventListener('dragstart', e => { const th = e.target.closest?.('.clTh'); if (!th) return; e.dataTransfer.setData('text/x-a360-clip', th.closest('[data-clip]').dataset.clip); e.dataTransfer.effectAllowed = 'link'; dragging = true; cartouche(); });
    root.addEventListener('dragend', () => { dragging = false; cartouche(); });
  }
  for (const cj of document.querySelectorAll('.clJoin')) {
    cj.addEventListener('dragover', e => { const sl = e.target.closest('.slot'); if (!sl) return; e.preventDefault(); for (const x of cj.querySelectorAll('.slot')) x.classList.toggle('over', x === sl); });
    cj.addEventListener('dragleave', e => { const sl = e.target.closest('.slot'); sl?.classList.remove('over'); });
    cj.addEventListener('drop', e => { const sl = e.target.closest('.slot'), clip = e.dataTransfer.getData('text/x-a360-clip'); if (!sl || !clip) return; e.preventDefault(); dragging = false;
      const ab = sl.dataset.slot; if ((ab === 'a' ? joinA : joinB) === clip) { cartouche(); return; } pick(ab, clip); });
    cj.addEventListener('click', e => { if (e.target.closest('.clJoinX')) { joinA = joinB = null; for (const m of document.querySelectorAll('.clJoinMsg')) m.textContent = ''; rerender(); } });
    cj.addEventListener('change', e => { if (e.target.matches('.clSec')) { secV = Math.max(1, Math.min(30, +e.target.value || 5)); try { localStorage.setItem('atelier360v2:joinSec', secV); } catch {} } });
  }
  $('sClQ').oninput = e => { qS = e.target.value.trim(); renderSide(); };
  const toggle = t => { const k = want.findIndex(x => x.toLowerCase() === t.toLowerCase()); k < 0 ? want.push(t) : want.splice(k, 1); render(); };
  $('clTagBar').addEventListener('click', e => { if (e.target.id === 'clTagOff') { want = []; render(); return; } const p = e.target.closest('.tagP'); if (p) toggle(p.dataset.tag); });
  $('clSort').onchange = e => { sort = e.target.value; try { localStorage.setItem('atelier360v2:clSort', sort); } catch {} render(); };
  try { sort = localStorage.getItem('atelier360v2:clSort') || 'orig'; } catch {} $('clSort').value = sort;
  $('clipsBox').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
}
