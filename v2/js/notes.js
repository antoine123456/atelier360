// timeline comments. Stored in notes as {id, clip, target:'timeline', kind: instruction|cut|transition|text, frame, frame2?, text,
// lane, tags, marks?} (v1 timeline notes are kind 'text'). v2.36: on comment lines (S.lanes, one at first, « + » adds one), any
// comment can cover a passage (frame → frame2), « #tag » in the text = a tag (tags.js: autocompletion, browser, filter).
// v2.43: no type menu any more: the colour is the first tag's, and the kind (read by render_atelier.py) comes from the tags
// #cut / #transition / #instruction. A click selects a comment (S.noteSel: ⌫ deletes it, ← → / ↑ ↓ move it), a double click
// edits it. marks: arrows / circles drawn on the view, [{type: 'arrow'|'circle', a: [hdg, pitch], b: [hdg, pitch]}] on the sphere.
import { S, emit, fmt } from './state.js';
import { $, esc, uid } from './util.js';
import { frame, seek } from './video.js';
import { t as tr } from './i18n.js';
import * as tags from './tags.js';

export const KIND = { instruction: 'Instruction', cut: 'Coupe', transition: 'Transition', text: 'Commentaire' };
let editing = null, ac = null, unfold = null, tool = null, markDraft = null;
const kindOf = n => KIND[n.kind] ? n.kind : 'text';
export const laneOf = n => S.lanes.some(l => l.id === n.lane) ? n.lane : S.lanes[0].id;
export const shown = n => !S.tagFilter || (n.tags || []).some(t => t.toLowerCase() === S.tagFilter.toLowerCase());
export const sorted = () => S.notes.slice().sort((a, b) => a.frame - b.frame);
export const editingNote = () => editing;
const desc = txt => String(txt || '').replace(tags.TAG_RX, '').replace(/\s+/g, ' ').trim(); // the text without its #tags
export function noteJump(dir) {
  const f = frame(), L = sorted().filter(shown), n = dir > 0 ? L.find(n => n.frame > f) : L.reverse().find(n => n.frame < f);
  if (n) { seek(n.frame); select(n.id, true); emit('chip', `${(n.tags || []).map(t => '#' + t).join(' ')} ${desc(n.text)}`.trim().slice(0, 80) || '·'); }
  else emit('chip', dir > 0 ? 'Pas d’annotation après' : 'Pas d’annotation avant');
}
export function render() {
  const f = frame(), L = sorted().filter(shown);
  $('noteFilter').hidden = !S.tagFilter;
  if (S.tagFilter) $('noteFilter').innerHTML = `Filtre ${tags.pill(S.tagFilter)} <span class="mutet">${L.length} / ${S.notes.length}</span> <button id="nfOff" class="btn sm" type="button">✕</button>`;
  // v2.43, one line: [tags] description… ▸ ; ▸ unfolds: the same line wraps to show all the text (v2.44: not written twice), then the frames and the line
  const h = L.length ? L.map(n => { const ln = S.lanes.find(l => l.id === laneOf(n)), open = unfold === n.id, c = tags.noteColor(n);
    const cls = [editing?.id === n.id || (n.frame <= f && f <= (n.frame2 ?? n.frame)) ? 'cur' : '', S.noteSel === n.id ? 'sel' : '', c ? 'nc0' : '', open ? 'open' : ''].join(' ');
    return `<li data-id="${esc(n.id)}" class="${cls}"${c ? ` style="--nc:${c}"` : ''}><div class="nl1"><span class="nlTags">${(n.tags || []).map(tags.pill).join('')}</span>`
      + `<span class="nlTx" translate="no">${esc(desc(n.text)) || '<span class="mutet">—</span>'}</span>`
      + `<button class="nlX" type="button" aria-expanded="${open}" title="Détails">${open ? '▾' : '▸'}</button></div>`
      + (open ? `<div class="nl2"><span class="small">img ${n.frame}${n.frame2 != null ? ' → ' + n.frame2 : ''} · ${fmt(n.frame)} · ligne : <span translate="no">${esc(ln.name)}</span>${n.marks?.length ? ` · ${n.marks.length} dessin(s)` : ''}</span>`
      + `<span><button class="btn sm nlE" type="button">Modifier</button></span></div>` : '') + '</li>'; }).join('')
    : `<li class="empty">${S.tagFilter ? 'Aucun commentaire avec ce tag.' : 'Aucune annotation. « + Annoter ici », N, ou double clic sur une ligne de la timeline.'}</li>`;
  if ($('noteList').innerHTML !== h) $('noteList').innerHTML = h;
}
// the tags most used under the text (the starter set first for a comment without tags): a click puts one in (or takes it out)
function tagBar() {
  if ($('noteForm').hidden) return;
  const now = tags.parse($('nfText').value).map(t => t.toLowerCase()), st = new Set(tags.STARTER.map(s => s[0]));
  const L = tags.list().map(t => ({ t, n: Object.values(tags.count(t.name)).reduce((s, v) => s + v, 0) + (!now.length && st.has(t.name.toLowerCase()) ? 1e6 : 0) }))
    .sort((a, b) => b.n - a.n || a.t.name.localeCompare(b.t.name)).slice(0, 12);
  $('nfTags').innerHTML = L.map(({ t }) => `<span class="tagP${now.includes(t.name.toLowerCase()) ? ' on' : ''}" data-tag="${esc(t.name)}" style="--tc:${tags.color(t.name)}" title="${esc(t.desc || tags.CATS[t.cat] || '')}">#${esc(t.name)}</span>`).join('');
}
function laneOptions(sel) {
  $('nfLane').innerHTML = S.lanes.map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('') + `<option value="__new">＋ Nouvelle ligne…</option>`;
  $('nfLane').value = sel;
}
export function edit(n, lane, range) { // n: an annotation, or null for a new one at this frame (on « lane », else the current line; range [a, b]: a passage)
  const f = frame();
  editing = n ? { ...n, marks: (n.marks || []).map(m => ({ ...m })) } : { id: uid(), clip: S.CLIP, target: 'timeline', kind: 'text', frame: range ? range[0] : f, text: '', lane: lane || S.lane || S.lanes[0].id, marks: [], ...(range ? { frame2: range[1] } : {}) };
  // an old Coupe / Transition / Instruction keeps its kind through its tag
  const k = kindOf(editing), kt = { cut: 'cut', transition: 'transition', instruction: 'instruction' }[k];
  if (kt && !(editing.tags || tags.parse(editing.text)).some(t => t.toLowerCase() === kt)) editing.text = ((editing.text || '') + ' #' + kt).trim();
  $('nfF').value = editing.frame; $('nfF2').value = editing.frame2 ?? Math.min(S.N - 1, editing.frame + Math.round(2 * S.fps));
  $('nfRange').checked = editing.frame2 != null;
  laneOptions(laneOf(editing));
  $('nfText').value = editing.text || ''; $('nfDel').hidden = !n; showF2(); setTool(null);
  $('noteForm').hidden = false; $('nfText').focus(); tagBar(); marksInfo(); render(); emit('changed');
}
const showF2 = () => { $('nfF2').disabled = !$('nfRange').checked; $('nfNow2').disabled = !$('nfRange').checked; };
function close() { editing = null; setTool(null); ac?.close(); $('noteForm').hidden = true; render(); emit('changed'); emit('marks'); }
export const formOpen = () => !!editing;
// v2.42: the comment being written (new, form open) is drawn on the timeline as it will be: after a click-drag the rectangle stays until saved / cancelled
export function draft() {
  if (!editing || $('noteForm').hidden || S.notes.some(n => n.id === editing.id)) return null;
  const a = +$('nfF').value, b = $('nfRange').checked ? +$('nfF2').value : null, l = $('nfLane').value;
  return Number.isFinite(a) ? { lane: l && l !== '__new' ? l : laneOf(editing), a: Math.min(a, b ?? a), b: b == null ? null : Math.max(a, b) } : null;
}
export function setNote(n) { const i = S.notes.findIndex(x => x.id === n.id); i < 0 ? S.notes.push(n) : S.notes[i] = n; emit('save'); emit('changed'); emit('marks'); render(); }
export function delNote(id) { S.notes = S.notes.filter(x => x.id !== id); if (S.noteSel === id) S.noteSel = null; emit('save'); emit('changed'); emit('marks'); render(); }

// ---------- selection (v2.43) ----------
export function select(id, quiet) { S.noteSel = id; if (id && S.sel) { S.sel = null; emit('selRun'); } if (!quiet) { const n = S.notes.find(x => x.id === id); if (n) seek(n.frame); } render(); emit('changed'); emit('marks'); }
export const deselect = () => { if (!S.noteSel) return false; S.noteSel = null; render(); emit('changed'); emit('marks'); return true; };
export const selNote = () => S.notes.find(n => n.id === S.noteSel) || null;
export function delSelected() { const n = selNote(); if (!n) return false; delNote(n.id); emit('chip', 'Commentaire supprimé'); return true; }
export function moveSelected(df, dl) { // ← → frames, ↑ ↓ lines
  const n = selNote(); if (!n) return false;
  if (df) { const len = (n.frame2 ?? n.frame) - n.frame, a = Math.max(0, Math.min(S.N - 1 - len, n.frame + df)); n.frame = a; if (n.frame2 != null) n.frame2 = a + len; seek(a); }
  if (dl) { const i = S.lanes.findIndex(l => l.id === laneOf(n)), j = Math.max(0, Math.min(S.lanes.length - 1, i + dl)); n.lane = S.lanes[j].id; }
  emit('save'); emit('changed'); render(); return true;
}

// ---------- drawings on the view (v2.43) ----------
export const markTool = () => tool;
function setTool(t) { tool = t; $('nfArrow').classList.toggle('on', t === 'arrow'); $('nfCircle').classList.toggle('on', t === 'circle'); document.body.classList.toggle('marking', !!t);
  if (t) emit('chip', t === 'arrow' ? 'Flèche : glissez sur la vue, de la base vers la pointe' : 'Cercle : glissez sur la vue, du centre vers le bord'); }
function marksInfo() { const k = editing?.marks?.length || 0; $('nfMkX').textContent = `✕ ${k}`; $('nfMkX').hidden = !k; } // v2.44: « ✕ 2 » = clear the 2 drawings
export const markStart = a => { if (!tool || !editing) return false; markDraft = { type: tool, a: [a.hdg, a.pitch], b: [a.hdg, a.pitch] }; emit('marks'); return true; };
export const markMove = a => { if (!markDraft) return; markDraft.b = [a.hdg, a.pitch]; emit('marks'); };
export function markEnd() {
  if (!markDraft) return; const m = markDraft; markDraft = null;
  if (Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1]) > .3) { editing.marks.push(m); marksInfo(); }
  setTool(null); emit('marks');
}
// what the view draws now: every comment around this frame with marks (the edited one, with its draft, in full colour)
export function marksAt(f) {
  const out = [];
  for (const n of S.notes) { if (editing?.id === n.id || !n.marks?.length) continue;
    const a = n.frame2 != null ? n.frame : n.frame - S.fps, b = n.frame2 ?? n.frame + S.fps;
    if (f >= a && f <= b && shown(n)) out.push({ marks: n.marks, color: tags.noteColor(n) || '#ffffff', on: S.noteSel === n.id }); }
  if (editing) out.push({ marks: [...editing.marks, ...(markDraft ? [markDraft] : [])], color: tags.noteColor({ tags: tags.parse($('nfText').value) }) || '#ffffff', on: true });
  return out;
}

// ---------- comment lines ----------
export function addLane(name) {
  const id = 'l' + uid(); S.lanes.push({ id, name: name || `Ligne ${S.lanes.length + 1}` }); S.lane = id;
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
  $('nfText').addEventListener('input', () => { tagBar(); emit('marks'); });
  $('noteAdd').onclick = () => edit(null);
  $('nfRange').onchange = showF2;
  for (const id of ['nfF', 'nfF2', 'nfRange']) $(id).addEventListener('input', () => emit('changed')); // the draft rectangle follows the form
  $('nfLane').addEventListener('change', () => {
    if ($('nfLane').value !== '__new') return emit('changed');
    const name = prompt(tr('Nom de la nouvelle ligne'), tr('Ligne {}', S.lanes.length + 1));
    if (!name?.trim()) { laneOptions(laneOf(editing)); return; }
    const id = addLane(name.trim().slice(0, 40)); editing.lane = id; laneOptions(id); emit('changed');
  });
  $('nfNow').onclick = () => { $('nfF').value = frame(); emit('changed'); }; $('nfNow2').onclick = () => { $('nfRange').checked = true; showF2(); $('nfF2').value = frame(); emit('changed'); }; // « image actuelle »
  $('nfCancel').onclick = close;
  $('nfDel').onclick = () => { if (editing) delNote(editing.id); close(); };
  $('nfArrow').onclick = () => setTool(tool === 'arrow' ? null : 'arrow'); $('nfCircle').onclick = () => setTool(tool === 'circle' ? null : 'circle');
  $('nfMkX').onclick = () => { if (editing) editing.marks = []; marksInfo(); emit('marks'); };
  $('nfTagB').onclick = () => tags.open();
  $('nfTags').addEventListener('pointerdown', e => {
    const p = e.target.closest('[data-tag]'); if (!p) return; e.preventDefault();
    const i = $('nfText'), t = '#' + p.dataset.tag, rx = new RegExp(t.replace(/[-]/g, '\\-') + '(?![\\p{L}\\p{N}_-])\\s?', 'iu');
    i.value = rx.test(i.value) ? i.value.replace(rx, '').trimEnd() : (i.value.trimEnd() + ' ' + t + ' ').trimStart();
    i.focus(); tagBar(); emit('marks');
  });
  $('noteForm').onsubmit = e => {
    e.preventDefault(); if (!editing) return;
    if (!$('nfText').value.trim() && !editing.marks?.length && draft()) { close(); return emit('chip', 'Commentaire vide : rien enregistré'); } // v2.44
    const a = Math.max(0, Math.min(S.N - 1, +$('nfF').value || 0)), b = Math.max(0, Math.min(S.N - 1, +$('nfF2').value || a));
    const text = $('nfText').value.trim(), tg = tags.parse(text), lane = $('nfLane').value;
    const n = { ...editing, kind: tags.kindOfTags(tg), frame: $('nfRange').checked ? Math.min(a, b) : a, text, lane: lane && lane !== '__new' ? lane : laneOf(editing), tags: tg };
    if ($('nfRange').checked && a !== b) n.frame2 = Math.max(a, b); else delete n.frame2;
    if (!n.marks?.length) delete n.marks;
    for (const z of ['x1', 'y1', 'x2', 'y2']) if (!(z in n)) n[z] = 0; // v1 readers expect them
    tags.ensure(tg); S.lane = n.lane;
    setNote(n); close(); select(n.id, true);
    emit('chip', `Commentaire enregistré à ${fmt(n.frame)}` + (tg.length ? ' · ' + tg.map(t => '#' + t).join(' ') : ''));
  };
  $('noteForm').addEventListener('keydown', e => {
    if (e.key === 'Escape' && !ac.isOpen()) { e.stopPropagation(); if (tool) setTool(null); else close(); }
    // v2.43: ⌫ in the empty text of a comment not saved yet (after a click-drag, N…) = it is deleted
    if (e.key === 'Backspace' && e.target.id === 'nfText' && !e.target.value && draft()) { e.preventDefault(); close(); emit('chip', 'Commentaire supprimé'); }
  });
  $('noteFilter').onclick = e => { if (e.target.id === 'nfOff') tags.setFilter(null); };
  const liOf = e => { const li = e.target.closest('li[data-id]'); return li && S.notes.find(x => x.id === li.dataset.id); };
  $('noteList').onclick = e => {
    const p = e.target.closest('.tagP'); if (p) { tags.setFilter(p.dataset.tag); return; } // a tag: show only its comments
    const n = liOf(e); if (!n) return;
    if (e.target.closest('.nlX')) { unfold = unfold === n.id ? null : n.id; render(); return; }
    if (e.target.closest('.nlE')) { seek(n.frame); edit(n); return; }
    select(n.id);
  };
  $('noteList').ondblclick = e => { if (e.target.closest('.nlX,.tagP')) return; const n = liOf(e); if (n) { seek(n.frame); edit(n); } };
}
