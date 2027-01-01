// tags of the comments (v2.36): « #flor », « #chute »… written in a comment's text. One list for every clip
// (output/tags.json through the Mac's server, a copy in this browser), each tag with a category and a description.
// Autocompletion while typing « # » in a comment, and the tag browser (T): add, rename, describe, delete, filter.
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import * as store from './store.js';

export const CATS = { personne: 'Personne', action: 'Action', lieu: 'Lieu', plan: 'Plan', autre: 'Autre' };
export const CCOL = { personne: '#ff7a2f', action: '#ff3b3b', lieu: '#29c46b', plan: '#3d9bff', autre: '#8d98a8' };
const LS = 'atelier360v2:tags';
export const TAG_RX = /#([\p{L}\p{N}_-]+)/gu;
let T = [], uses = {}, saveT = 0;
export const list = () => T;
export const get = n => T.find(t => t.name.toLowerCase() === String(n).toLowerCase());
// v2.43: a tag may have its own colour (tag browser swatch), else its category's
export const color = n => get(n)?.color || CCOL[get(n)?.cat] || CCOL.autre;
export const noteColor = n => (n.tags || []).length ? color(n.tags[0]) : KIND_TAG[n.kind] ? color(n.kind) : null; // a comment = its first tag's colour (an old typed one: its kind's tag; none: grey)
// v2.43 starter set (the user's choice), added once per browser when missing; #cut / #transition / #instruction also give the
// comment its kind for the renders (render_atelier.py: COUPE / TRANSITION / INSTRUCTION)
export const STARTER = [['cut', '#ff3b3b', 'plan', 'cut this passage out'], ['transition', '#9b7ee0', 'plan', 'a transition here'],
  ['instruction', '#3d9bff', 'plan', 'something to do in post'], ['slowmo', '#19b5a5', 'plan', 'slow motion'], ['zoom', '#5ac8fa', 'plan', 'zoom in / out'],
  ['fall', '#ff7a2f', 'action', 'a fall'], ['jump', '#f5c400', 'action', 'a jump'], ['turn', '#29c46b', 'action', 'a turn'],
  ['person', '#ff5fa2', 'personne', 'someone to show'], ['keep', '#9bd400', 'autre', 'keep this as it is']];
export const KIND_TAG = { cut: 'cut', transition: 'transition', instruction: 'instruction' };
export const kindOfTags = tg => { for (const t of tg || []) { const k = KIND_TAG[t.toLowerCase()]; if (k) return k; } return 'text'; };
function seed() {
  try { if (localStorage.getItem('atelier360v2:tagSeed') === '1') return false; localStorage.setItem('atelier360v2:tagSeed', '1'); } catch { return false; }
  let add = false; for (const [name, c, cat, desc] of STARTER) if (!get(name)) { T.push({ name, cat, desc, color: c }); add = true; }
  return add;
}
export const parse = txt => { const s = new Map(); for (const m of String(txt || '').matchAll(TAG_RX)) if (!s.has(m[1].toLowerCase())) s.set(m[1].toLowerCase(), m[1]); return [...s.values()]; };
// uses: the other clips (from the server) + this clip as it is now
const here = () => { const u = {}; for (const t of [...S.notes.flatMap(n => n.tags || []), ...(S.clipTags || [])]) u[t.toLowerCase()] = (u[t.toLowerCase()] || 0) + 1; return u; }; // comments + the clip's own tags
export function count(n) { const k = n.toLowerCase(), o = { ...(uses[k] || {}) }; delete o[S.CLIP]; const h = here()[k] || 0; if (h) o[S.CLIP] = h; return o; }

export async function load() {
  try { T = JSON.parse(localStorage.getItem(LS) || '[]'); } catch { T = []; }
  if (saveT) await post(); else await pending;
  const j = await store.api('tags').catch(() => null);
  if (j?.ok) { T = j.tags || []; uses = j.uses || {}; try { localStorage.setItem(LS, JSON.stringify(T)); } catch {} }
  // v2.44: a Mac server older than 01/01 dropped the colours: give the starter tags theirs back
  let fix = false; if (!T.some(t => t.color)) for (const [name, c] of STARTER) { const t = get(name); if (t) { t.color = c; fix = true; } }
  if (seed() || fix) save(); else emit('tags');
}
let pending = null;
const post = () => { clearTimeout(saveT); saveT = 0; return pending = store.api('tags', { tags: T }).catch(() => emit('status', 'Tags gardés dans ce navigateur (serveur du Mac absent)')); };
function save(now) {
  try { localStorage.setItem(LS, JSON.stringify(T)); } catch {}
  clearTimeout(saveT); if (now) post(); else saveT = setTimeout(post, 400);
  emit('tags'); return pending;
}
export function ensure(names) { // tags typed in a comment and not in the list yet: added (category « autre »)
  let add = false;
  for (const n of names) if (!get(n)) { T.push({ name: n, cat: 'autre', desc: '' }); add = true; }
  if (add) save();
}
export function put(name, o) { const t = get(name); if (t) Object.assign(t, o); else T.push({ name, cat: 'autre', desc: '', ...o }); save(); }

// ---------- rename / delete: the comments of this clip here, every other clip's file on the server ----------
const rxOf = a => new RegExp('#' + a.replace(/[-]/g, '\\-') + '(?![\\p{L}\\p{N}_-])', 'giu');
function local(a, b) {
  let k = 0;
  for (const n of S.notes) if ((n.tags || []).some(t => t.toLowerCase() === a.toLowerCase())) {
    n.text = n.text.replace(rxOf(a), b ? '#' + b : a); n.tags = parse(n.text); k++;
  }
  if (k) { emit('save'); emit('changed'); }
  return k;
}
async function server(a, b) { await store.flush(); const j = await store.api('tags/rename', { from: a, to: b }).catch(() => null); return j?.ok ? j.changed : null; }
export async function rename(a, b) {
  if (!b || a === b) return; if (get(b) && b.toLowerCase() !== a.toLowerCase()) return emit('chip', `#${b} existe déjà`);
  const k = local(a, b), t = get(a); if (t) t.name = b; await save(true); const r = await server(a, b);
  delete uses[a.toLowerCase()]; await load();
  emit('chip', `#${a} → #${b} : ${k} commentaire(s) ici` + (r != null ? `, ${Math.max(0, r - k)} dans les autres clips` : ''));
  emit('notes');
}
export async function remove(a) {
  const u = count(a), n = Object.values(u).reduce((s, v) => s + v, 0);
  if (n && !confirm(`Supprimer le tag #${a} ? Il est dans ${n} commentaire(s) (${Object.keys(u).join(', ')}) : le « # » y est retiré, le mot reste.`)) return;
  local(a, ''); T = T.filter(t => t.name.toLowerCase() !== a.toLowerCase()); await save(true); await server(a, '');
  if (S.tagFilter?.toLowerCase() === a.toLowerCase()) setFilter(null);
  await load(); emit('notes');
}
export function setFilter(n) { S.tagFilter = n; emit('notes'); emit('changed'); render(); }

// ---------- autocompletion in a text input ----------
export function autocomplete(inp) {
  const box = document.createElement('div'); box.className = 'tagAc'; box.hidden = true; inp.after(box);
  let items = [], cur = 0, at = -1;
  const word = () => { const v = inp.value, c = inp.selectionStart ?? v.length, m = /#([\p{L}\p{N}_-]*)$/u.exec(v.slice(0, c)); return m ? { q: m[1], a: c - m[0].length, c } : null; };
  const close = () => { box.hidden = true; items = []; };
  const show = () => {
    const w = word(); if (!w) return close(); at = w.a;
    const q = w.q.toLowerCase(), all = T.map(t => ({ ...t, n: Object.values(count(t.name)).reduce((s, v) => s + v, 0) }));
    items = all.filter(t => t.name.toLowerCase().includes(q)).sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || b.n - a.n || a.name.localeCompare(b.name)).slice(0, 8);
    if (q && !get(w.q)) items.push({ name: w.q, cat: 'autre', desc: 'nouveau tag', fresh: true });
    if (!items.length) return close(); cur = Math.min(cur, items.length - 1);
    box.innerHTML = items.map((t, i) => `<div class="tai${i === cur ? ' on' : ''}" data-i="${i}"><i style="background:${t.color || CCOL[t.cat] || CCOL.autre}"></i><b>#${esc(t.name)}</b><span class="tac">${t.fresh ? '+ nouveau' : CATS[t.cat] || ''}</span><span class="tad">${esc(t.fresh ? '' : t.desc || '')}</span></div>`).join('');
    box.hidden = false;
  };
  const pick = i => { const t = items[i], w = word(); if (!t || !w) return; const v = inp.value; inp.value = v.slice(0, w.a) + '#' + t.name + ' ' + v.slice(w.c); const c = w.a + t.name.length + 2; inp.setSelectionRange(c, c); close(); inp.dispatchEvent(new Event('input')); };
  inp.addEventListener('input', () => { cur = 0; show(); });
  inp.addEventListener('click', show);
  inp.addEventListener('blur', () => setTimeout(close, 150));
  inp.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; show(); }
    else if (e.key === 'Tab' || e.key === 'Enter') { // Enter on a word already complete: no completion, the form is sent
      const w = word(), t = items[cur];
      if (e.key === 'Enter' && (!t || t.name.toLowerCase() === w?.q.toLowerCase())) { close(); return; }
      e.preventDefault(); e.stopPropagation(); pick(cur); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  box.addEventListener('pointerdown', e => { const d = e.target.closest('[data-i]'); if (d) { e.preventDefault(); pick(+d.dataset.i); } });
  return { close, isOpen: () => !box.hidden };
}
// a tag as a small pill (in the comment list, the form)
export const pill = n => `<span class="tagP" data-tag="${esc(n)}" style="--tc:${color(n)}" title="${esc(get(n)?.desc || CATS[get(n)?.cat] || '')}">#${esc(n)}</span>`;

// ---------- the browser ----------
let cat = '', q = '';
export function open() { $('tagsBox').hidden = false; render(); $('tgQ').focus(); }
export const close = () => { if ($('tagsBox').contains(document.activeElement)) document.activeElement.blur(); $('tagsBox').hidden = true; };
export function render() {
  if ($('tagsBox').hidden) return;
  const ql = q.toLowerCase();
  const L = T.map(t => ({ t, u: count(t.name) })).filter(({ t }) => (!cat || t.cat === cat) && (!ql || t.name.toLowerCase().includes(ql) || (t.desc || '').toLowerCase().includes(ql)))
    .sort((a, b) => a.t.cat.localeCompare(b.t.cat) || a.t.name.localeCompare(b.t.name));
  $('tgCats').innerHTML = [['', 'Tous'], ...Object.entries(CATS)].map(([k, v]) => `<button class="btn sm${cat === k ? ' on' : ''}" type="button" data-cat="${k}">${k ? `<i class="dot" style="background:${CCOL[k]}"></i>` : ''}${v} <span class="mutet">${k ? T.filter(t => t.cat === k).length : T.length}</span></button>`).join('');
  $('tgList').innerHTML = L.length ? L.map(({ t, u }) => {
    const h = u[S.CLIP] || 0, o = Object.entries(u).filter(([c]) => c !== S.CLIP).reduce((s, [, v]) => s + v, 0);
    return `<div class="tgRow${S.tagFilter?.toLowerCase() === t.name.toLowerCase() ? ' on' : ''}" data-tag="${esc(t.name)}">
      <span class="tgSw"><input type="color" class="tgCol" value="${color(t.name)}" title="Couleur du tag" aria-label="Couleur du tag">${t.color ? '<button class="tgColX" type="button" title="Couleur de la catégorie">✕</button>' : ''}</span>
      <input class="tgName mono" value="${esc(t.name)}" aria-label="Nom du tag" spellcheck="false">
      <select class="tgCat" aria-label="Catégorie">${Object.entries(CATS).map(([k, v]) => `<option value="${k}"${t.cat === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <input class="tgDesc" value="${esc(t.desc || '')}" placeholder="Description (qui, quoi…)" aria-label="Description">
      <span class="tgUse small mutet" title="${esc(Object.entries(u).map(([c, v]) => `${c} : ${v}`).join('\n'))}">${h} ici · ${o} ailleurs</span>
      <button class="btn sm tgF" type="button" title="Ne montrer que les commentaires avec ce tag">Filtrer</button>
      <button class="btn sm tgX" type="button" title="Supprimer le tag">✕</button></div>`; }).join('')
    : `<div class="mutet small">${T.length ? 'Aucun tag ne correspond.' : 'Aucun tag. Écrivez un nom ci-dessus puis « Ajouter », ou tapez # dans un commentaire.'}</div>`;
}
export function init() {
  $('tagsB').onclick = open; $('tgClose').onclick = close;
  $('tagsBox').addEventListener('pointerdown', e => { if (e.target === $('tagsBox')) close(); });
  $('tgQ').oninput = e => { q = e.target.value.trim().replace(/^#/, ''); render(); };
  $('tgForm').onsubmit = e => {
    e.preventDefault(); const n = $('tgQ').value.trim().replace(/^#/, '').replace(/\s+/g, '_');
    if (!/^[\p{L}\p{N}_-]+$/u.test(n)) return emit('chip', 'Un tag : lettres, chiffres, _ ou - (sans espace)');
    if (get(n)) return emit('chip', `#${n} existe déjà`);
    put(n, { cat: cat || 'autre', desc: '' }); $('tgQ').value = ''; q = ''; render();
    $('tgList').querySelector(`[data-tag="${CSS.escape(n)}"] .tgDesc`)?.focus();
  };
  $('tgCats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; render(); } };
  const row = e => e.target.closest('.tgRow')?.dataset.tag;
  $('tgList').addEventListener('change', e => {
    const n = row(e); if (!n) return;
    if (e.target.matches('.tgCat')) { put(n, { cat: e.target.value }); render(); emit('notes'); }
    if (e.target.matches('.tgDesc')) put(n, { desc: e.target.value.trim() });
    if (e.target.matches('.tgCol')) { put(n, { color: e.target.value }); render(); emit('notes'); emit('changed'); }
    if (e.target.matches('.tgName')) { const b = e.target.value.trim().replace(/^#/, '').replace(/\s+/g, '_'); if (/^[\p{L}\p{N}_-]+$/u.test(b)) rename(n, b); else { e.target.value = n; emit('chip', 'Un tag : lettres, chiffres, _ ou -'); } }
  });
  $('tgList').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  $('tgList').addEventListener('click', e => {
    const n = row(e); if (!n) return;
    if (e.target.matches('.tgF')) { setFilter(S.tagFilter?.toLowerCase() === n.toLowerCase() ? null : n); }
    if (e.target.matches('.tgX')) remove(n);
    if (e.target.matches('.tgColX')) { const t = get(n); if (t) { delete t.color; put(n, {}); } render(); emit('notes'); emit('changed'); }
  });
  $('tagsBox').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
}
