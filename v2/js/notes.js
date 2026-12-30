// timeline comments: what to do in post (instruction), a passage to cut (coupe a → b), a transition, a text.
// Stored in notes as {id, clip, target:'timeline', kind: instruction|cut|transition|text, frame, frame2?, text, lane, tags}
// (v1 timeline notes are kind 'text'). v2.36: on comment lines (S.lanes, one at first, « + » adds one), any comment can
// cover a passage (frame → frame2), « #tag » in the text = a tag (tags.js: autocompletion, browser, filter).
import { S, emit, fmt } from './state.js';
import { $, esc, uid } from './util.js';
import { frame, seek } from './video.js';
import * as tags from './tags.js';

export const KIND = { instruction: 'Instruction', cut: 'Coupe', transition: 'Transition', text: 'Commentaire' };
export const KCOL = { instruction: '--view', cut: '--trv', transition: '#9b7ee0', text: '--mute' };
let editing = null, ac = null;
const kindOf = n => KIND[n.kind] ? n.kind : 'text';
export const laneOf = n => S.lanes.some(l => l.id === n.lane) ? n.lane : S.lanes[0].id;
export const shown = n => !S.tagFilter || (n.tags || []).some(t => t.toLowerCase() === S.tagFilter.toLowerCase());
export const sorted = () => S.notes.slice().sort((a, b) => a.frame - b.frame);
export function noteJump(dir) {
  const f = frame(), L = sorted().filter(shown), n = dir > 0 ? L.find(n => n.frame > f) : L.reverse().find(n => n.frame < f);
  if (n) { seek(n.frame); emit('chip', `${KIND[kindOf(n)]} · ${n.text || ''}`.slice(0, 80)); } else emit('chip', dir > 0 ? 'Pas d’annotation après' : 'Pas d’annotation avant');
}
const tagHTML = txt => esc(txt).replace(tags.TAG_RX, (m, n) => tags.pill(n));
export function render() {
  const f = frame(), L = sorted().filter(shown), multi = S.lanes.length > 1;
  $('noteFilter').hidden = !S.tagFilter;
  if (S.tagFilter) $('noteFilter').innerHTML = `Filtre ${tags.pill(S.tagFilter)} <span class="mutet">${L.length} / ${S.notes.length}</span> <button id="nfOff" class="btn sm" type="button">✕</button>`;
  const h = L.length ? L.map(n => { const k = kindOf(n), ln = S.lanes.find(l => l.id === laneOf(n));
    return `<li data-id="${esc(n.id)}" class="${editing?.id === n.id || (n.frame <= f && f <= (n.frame2 ?? n.frame)) ? 'cur' : ''}"><span class="nk kc-${k}">${KIND[k]}${multi ? `<small>${esc(ln.name)}</small>` : ''}</span><span>img ${n.frame}${n.frame2 != null ? ' → ' + n.frame2 : ''} · <span translate="no">${tagHTML(n.text || '')}</span></span></li>`; }).join('')
    : `<li class="empty">${S.tagFilter ? 'Aucun commentaire avec ce tag.' : 'Aucune annotation. « + Annoter ici », N, ou double clic sur une ligne de la timeline.'}</li>`;
  if ($('noteList').innerHTML !== h) $('noteList').innerHTML = h;
}
// the tags most used, under the text: a click puts one in (or takes it out)
function tagBar() {
  if ($('noteForm').hidden) return;
  const now = tags.parse($('nfText').value).map(t => t.toLowerCase());
  const L = tags.list().map(t => ({ t, n: Object.values(tags.count(t.name)).reduce((s, v) => s + v, 0) })).sort((a, b) => b.n - a.n || a.t.name.localeCompare(b.t.name)).slice(0, 12);
  $('nfTags').innerHTML = L.map(({ t }) => `<span class="tagP${now.includes(t.name.toLowerCase()) ? ' on' : ''}" data-tag="${esc(t.name)}" style="--tc:${tags.CCOL[t.cat] || tags.CCOL.autre}" title="${esc(t.desc || tags.CATS[t.cat] || '')}">#${esc(t.name)}</span>`).join('')
    + `<button id="nfTagB" class="btn sm" type="button" title="Tous les tags (T)">Tags…</button>`;
}
export function edit(n, lane, range) { // n: an annotation, or null for a new one at this frame (on « lane », else the current line; range [a, b]: a passage)
  const f = frame();
  editing = n || { id: uid(), clip: S.CLIP, target: 'timeline', kind: 'text', frame: range ? range[0] : f, text: '', lane: lane || S.lane || S.lanes[0].id, ...(range ? { frame2: range[1] } : {}) };
  $('nfKind').value = kindOf(editing); $('nfF').value = editing.frame; $('nfF2').value = editing.frame2 ?? Math.min(S.N - 1, editing.frame + Math.round(2 * S.fps));
  $('nfRange').checked = editing.frame2 != null;
  $('nfLane').innerHTML = S.lanes.map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join(''); $('nfLane').value = laneOf(editing); $('nfLane').hidden = S.lanes.length < 2;
  $('nfText').value = editing.text || ''; $('nfDel').hidden = !n; showF2();
  $('noteForm').hidden = false; $('nfText').focus(); tagBar(); render(); emit('changed');
}
const showF2 = () => { const cut = $('nfKind').value === 'cut'; if (cut) $('nfRange').checked = true; $('nfRange').disabled = cut; $('nfF2').disabled = !$('nfRange').checked; $('nfNow2').disabled = !$('nfRange').checked; };
function close() { editing = null; ac?.close(); $('noteForm').hidden = true; render(); emit('changed'); }
// v2.42: the comment being written (new, form open) is drawn on the timeline as it will be: after a click-drag the rectangle stays until saved / cancelled
export function draft() {
  if (!editing || $('noteForm').hidden || S.notes.some(n => n.id === editing.id)) return null;
  const a = +$('nfF').value, b = $('nfRange').checked ? +$('nfF2').value : null;
  return Number.isFinite(a) ? { lane: S.lanes.length > 1 ? $('nfLane').value : laneOf(editing), a: Math.min(a, b ?? a), b: b == null ? null : Math.max(a, b) } : null;
}
export function setNote(n) { const i = S.notes.findIndex(x => x.id === n.id); i < 0 ? S.notes.push(n) : S.notes[i] = n; emit('save'); emit('changed'); render(); }
export function delNote(id) { S.notes = S.notes.filter(x => x.id !== id); emit('save'); emit('changed'); render(); }

// ---------- comment lines ----------
export function addLane() {
  const id = 'l' + uid(); S.lanes.push({ id, name: `Ligne ${S.lanes.length + 1}` }); S.lane = id;
  emit('save'); emit('lanes'); return id;
}
export function renameLane(id, name) { const l = S.lanes.find(l => l.id === id); if (!l || !name.trim()) return; l.name = name.trim().slice(0, 40); emit('save'); emit('lanes'); render(); }
export function delLane(id) {
  if (S.lanes.length < 2) return emit('chip', 'Il reste une ligne au moins');
  const l = S.lanes.find(l => l.id === id), N = S.notes.filter(n => laneOf(n) === id);
  if (N.length && !confirm(`Supprimer la ligne « ${l.name} » et ses ${N.length} commentaire(s) ?`)) return;
  S.notes = S.notes.filter(n => laneOf(n) !== id); S.lanes = S.lanes.filter(x => x.id !== id); if (S.lane === id) S.lane = S.lanes[0].id;
  emit('save'); emit('lanes'); render();
}

export function init() {
  S.lanes = [{ id: 'l1', name: 'Commentaires' }];
  ac = tags.autocomplete($('nfText'));
  $('nfText').addEventListener('input', tagBar);
  $('noteAdd').onclick = () => edit(null);
  $('nfKind').onchange = showF2; $('nfRange').onchange = showF2;
  for (const id of ['nfF', 'nfF2', 'nfRange', 'nfLane']) $(id).addEventListener('input', () => emit('changed')); // the draft rectangle follows the form
  $('nfNow').onclick = () => { $('nfF').value = frame(); emit('changed'); }; $('nfNow2').onclick = () => { $('nfRange').checked = true; showF2(); $('nfF2').value = frame(); emit('changed'); }; // « image actuelle »
  $('nfCancel').onclick = close;
  $('nfDel').onclick = () => { if (editing) delNote(editing.id); close(); };
  $('nfTags').addEventListener('pointerdown', e => {
    const p = e.target.closest('[data-tag]'); if (!p) return; e.preventDefault();
    const i = $('nfText'), t = '#' + p.dataset.tag, rx = new RegExp(t.replace(/[-]/g, '\\-') + '(?![\\p{L}\\p{N}_-])\\s?', 'iu');
    i.value = rx.test(i.value) ? i.value.replace(rx, '').trimEnd() : (i.value.trimEnd() + ' ' + t + ' ').trimStart();
    i.focus(); tagBar();
  });
  $('nfTags').addEventListener('click', e => { if (e.target.id === 'nfTagB') tags.open(); });
  $('noteForm').onsubmit = e => {
    e.preventDefault(); if (!editing) return;
    const k = $('nfKind').value, a = Math.max(0, Math.min(S.N - 1, +$('nfF').value || 0)), b = Math.max(0, Math.min(S.N - 1, +$('nfF2').value || a));
    const text = $('nfText').value.trim(), tg = tags.parse(text);
    const n = { ...editing, kind: k, frame: $('nfRange').checked ? Math.min(a, b) : a, text, lane: $('nfLane').value || laneOf(editing), tags: tg };
    if ($('nfRange').checked && a !== b) n.frame2 = Math.max(a, b); else delete n.frame2;
    for (const z of ['x1', 'y1', 'x2', 'y2']) if (!(z in n)) n[z] = 0; // v1 readers expect them
    tags.ensure(tg); S.lane = n.lane;
    setNote(n); close(); emit('chip', `${KIND[k]} enregistrée à ${fmt(n.frame)}` + (tg.length ? ' · ' + tg.map(t => '#' + t).join(' ') : ''));
  };
  $('noteForm').addEventListener('keydown', e => { if (e.key === 'Escape' && !ac.isOpen()) { e.stopPropagation(); close(); } });
  $('noteFilter').onclick = e => { if (e.target.id === 'nfOff') tags.setFilter(null); };
  $('noteList').onclick = e => {
    const p = e.target.closest('.tagP'); if (p) { tags.setFilter(p.dataset.tag); return; } // a tag: show only its comments
    const li = e.target.closest('li[data-id]'); if (!li) return; const n = S.notes.find(x => x.id === li.dataset.id); if (n) { seek(n.frame); edit(n); }
  };
}
