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
import * as undo from './undo.js';
import * as store from './store.js';

export const KIND = { instruction: 'Instruction', cut: 'Coupe', transition: 'Transition', text: 'Commentaire' };
let editing = null, ac = null, unfold = null, tool = null, markDraft = null;
const kindOf = n => KIND[n.kind] ? n.kind : 'text';
// v2.44: lane 'rec' = a comment on a recorded run, written inside its green rectangle on the Recording row (« Commenter… »)
export const REC = 'rec';
export const laneOf = n => n.lane === REC ? REC : S.lanes.some(l => l.id === n.lane) ? n.lane : S.lanes[0].id;
const laneName = id => id === REC ? tr('Enregistrement') : S.lanes.find(l => l.id === id)?.name || '';
// undo (v2.44): the comments and lines as they are now; push it before a change
export const snap = () => JSON.stringify({ n: S.notes, l: S.lanes });
export function undoPush(label, s = snap(), key) {
  undo.push(label, () => { const o = JSON.parse(s); S.notes = o.n; S.lanes = o.l; S.noteSel = null; if (!S.lanes.some(l => l.id === S.lane)) S.lane = S.lanes[0].id;
    emit('save'); emit('lanes'); emit('changed'); emit('marks'); render(); }, key);
}
export const shown = n => !S.tagFilter || (n.tags || []).some(t => t.toLowerCase() === S.tagFilter.toLowerCase());
export const sorted = () => S.notes.slice().sort((a, b) => a.frame - b.frame);
export const editingNote = () => editing;
const desc = txt => String(txt || '').replace(tags.TAG_RX, '').replace(/\s+/g, ' ').trim(); // the text without its #tags
export function noteJump(dir) { // v2.44: it does not select the comment (the arrows would move it instead of the cursor)
  // v2.45, as in review.py: it stops at the start AND the end of each passage (every shown comment, all lines)
  const f = frame(), B = [];
  for (const n of sorted().filter(shown)) { B.push({ f: n.frame, n, end: false }); if (n.frame2 != null) B.push({ f: n.frame2, n, end: true }); }
  B.sort((a, b) => a.f - b.f); const hit = dir > 0 ? B.find(b => b.f > f) : B.reverse().find(b => b.f < f), n = hit?.n;
  if (n) { seek(hit.f); deselect(); emit('chip', `${hit.end ? tr('fin') + ' · ' : ''}${(n.tags || []).map(t => '#' + t).join(' ')} ${desc(n.text)}`.trim().slice(0, 80) || '·'); }
  else emit('chip', dir > 0 ? 'Pas d’annotation après' : 'Pas d’annotation avant');
}
export function render() {
  const f = frame(), L = sorted().filter(n => shown(n) && n.id !== editing?.id); // v2.46: the comment being edited is the form, not a row
  const nn = S.tagFilter ? `${L.length} / ${S.notes.length}` : S.notes.length ? String(S.notes.length) : ''; if ($('noteN').textContent !== nn) $('noteN').textContent = nn;
  $('noteFilter').hidden = !S.tagFilter;
  if (S.tagFilter) $('noteFilter').innerHTML = `Filtre ${tags.pill(S.tagFilter)} <span class="mutet">${L.length} / ${S.notes.length}</span> <button id="nfOff" class="btn sm" type="button">✕</button>`;
  // v2.43, one line: [tags] description… ▸ ; ▸ unfolds: the same line wraps to show all the text (v2.44: not written twice), then the frames and the line
  const h = L.length ? L.map(n => { const ln = { name: laneName(laneOf(n)) }, open = unfold === n.id, c = tags.noteColor(n);
    const cls = [editing?.id === n.id || (n.frame <= f && f <= (n.frame2 ?? n.frame)) ? 'cur' : '', S.noteSel === n.id ? 'sel' : '', c ? 'nc0' : '', open ? 'open' : ''].join(' ');
    return `<li data-id="${esc(n.id)}" class="${cls}"${c ? ` style="--nc:${c}"` : ''}><div class="nl1"><span class="nlTags">${(n.tags || []).map(tags.pill).join('')}</span>`
      + `<span class="nlTx" translate="no">${esc(desc(n.text)) || '<span class="mutet">—</span>'}</span>`
      + `<button class="nlX" type="button" aria-expanded="${open}" title="Détails">${open ? '▾' : '▸'}</button></div>`
      + (open ? `<div class="nl2"><span class="small">img ${n.frame}${n.frame2 != null ? ' → ' + n.frame2 : ''} · ${fmt(n.frame)} · ligne : <span translate="no">${esc(ln.name)}</span>${n.marks?.length ? ` · ${n.marks.length} dessin(s)` : ''}</span>`
      + `<span><button class="btn sm nlE" type="button">Modifier</button></span></div>` : '') + '</li>'; }).join('')
    : editing ? '' : `<li class="empty">${S.tagFilter ? 'Aucun commentaire avec ce tag.' : 'Aucune annotation. « + Annoter ici », N, ou double clic sur une ligne de la timeline.'}</li>`;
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
  $('nfLane').innerHTML = S.lanes.map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('') + `<option value="${REC}">${esc(tr('Enregistrement'))}</option><option value="__new">＋ Nouvelle ligne…</option>`;
  $('nfLane').value = sel;
}
export function edit(n, lane, range) { // n: an annotation, or null for a new one at this frame (on « lane », else the current line; range [a, b]: a passage)
  const f = frame(); emit('noteEdit'); // v2.46: its menu opens first (a hidden field takes no focus)
  editing = n ? { ...n, marks: (n.marks || []).map(m => ({ ...m })) } : { id: uid(), clip: S.CLIP, target: 'timeline', kind: 'text', frame: range ? range[0] : f, text: '', lane: lane || S.lane || S.lanes[0].id, marks: [], ...(range ? { frame2: range[1] } : {}) };
  // an old Coupe / Transition / Instruction keeps its kind through its tag
  const k = kindOf(editing), kt = { cut: 'cut', transition: 'transition', instruction: 'instruction' }[k];
  if (kt && !(editing.tags || tags.parse(editing.text)).some(t => t.toLowerCase() === kt)) editing.text = ((editing.text || '') + ' #' + kt).trim();
  $('nfF').value = editing.frame; $('nfF2').value = editing.frame2 ?? Math.min(S.N - 1, editing.frame + Math.round(2 * S.fps));
  $('nfRange').checked = editing.frame2 != null;
  laneOptions(laneOf(editing));
  $('nfText').value = editing.text || ''; $('nfDel').hidden = !n; showF2(); setTool(null); markSel = -1;
  $('noteForm').hidden = false; $('nfText').focus(); tagBar(); marksInfo(); render(); emit('changed');
}
const showF2 = () => { $('nfF2').disabled = !$('nfRange').checked; $('nfNow2').disabled = !$('nfRange').checked; };
function close() { editing = null; markSel = -1; mDrag = null; setTool(null); ac?.close(); $('noteForm').hidden = true; render(); emit('changed'); emit('marks'); }
export const formOpen = () => !!editing;
// v2.42: the comment being written (new, form open) is drawn on the timeline as it will be: after a click-drag the rectangle stays until saved / cancelled
// v2.44: formRange() = the same for a saved comment being edited (the timeline draws it where the form says, live)
export function formRange() {
  if (!editing || $('noteForm').hidden) return null;
  const a = +$('nfF').value, b = $('nfRange').checked ? +$('nfF2').value : null, l = $('nfLane').value;
  return Number.isFinite(a) ? { id: editing.id, isNew: !S.notes.some(n => n.id === editing.id), lane: l && l !== '__new' ? l : laneOf(editing), a: Math.min(a, b ?? a), b: b == null ? null : Math.max(a, b) } : null;
}
export function draft() { const r = formRange(); return r?.isNew ? r : null; }
// v2.44: the rectangle of the comment being written / edited can be dragged on the timeline: it writes the form
export function setFormRange(a, b, lane) {
  if (!editing) return; $('nfF').value = a;
  if (b != null) { $('nfRange').checked = true; showF2(); $('nfF2').value = b; }
  if (lane && lane !== $('nfLane').value) $('nfLane').value = lane;
  emit('changed');
}
export function setNote(n, before) { undoPush('commentaire', before); const i = S.notes.findIndex(x => x.id === n.id); i < 0 ? S.notes.push(n) : S.notes[i] = n; emit('save'); emit('changed'); emit('marks'); render(); }
export function delNote(id) { undoPush('suppression du commentaire'); S.notes = S.notes.filter(x => x.id !== id); if (S.noteSel === id) S.noteSel = null; emit('save'); emit('changed'); emit('marks'); render(); }

// ---------- selection (v2.43) ----------
export function select(id, quiet) { S.noteSel = id; if (id && S.sel) { S.sel = null; emit('selRun'); } if (!quiet) { const n = S.notes.find(x => x.id === id); if (n) seek(n.frame); } render(); emit('changed'); emit('marks'); }
export const deselect = () => { if (!S.noteSel) return false; S.noteSel = null; render(); emit('changed'); emit('marks'); return true; };
export const selNote = () => S.notes.find(n => n.id === S.noteSel) || null;
export function delSelected() { const n = selNote(); if (!n) return false; delNote(n.id); emit('chip', 'Commentaire supprimé'); return true; }
export function moveSelected(df, dl) { // ← → frames, ↑ ↓ lines
  const n = selNote(); if (!n) return false; undoPush('déplacement du commentaire', snap(), 'mv:' + n.id);
  if (df) { const len = (n.frame2 ?? n.frame) - n.frame, a = Math.max(0, Math.min(S.N - 1 - len, n.frame + df)); n.frame = a; if (n.frame2 != null) n.frame2 = a + len; seek(a); }
  if (dl) { const i = S.lanes.findIndex(l => l.id === laneOf(n)), j = Math.max(0, Math.min(S.lanes.length - 1, i + dl)); n.lane = S.lanes[j].id; }
  emit('save'); emit('changed'); render(); return true;
}

// ---------- drawings on the view (v2.43) ----------
export const markTool = () => tool;
function setTool(t) { tool = t; $('nfArrow').classList.toggle('on', t === 'arrow'); $('nfCircle').classList.toggle('on', t === 'circle'); document.body.classList.toggle('marking', !!t);
  if (t) emit('chip', t === 'arrow' ? 'Flèche : glissez sur la vue, de la base vers la pointe' : 'Cercle : glissez sur la vue, d’un bord au bord opposé'); }
function marksInfo() { const k = editing?.marks?.length || 0; $('nfMkX').textContent = `✕ ${k}`; $('nfMkX').hidden = !k; } // v2.44: « ✕ 2 » = clear the 2 drawings
// v2.44: a circle is drawn from a point of its edge: the point where the drag starts stays, the opposite point follows the pointer
// (the centre is half-way); an arrow still goes from its base to its tip
const V = ([h, p]) => { const H = h * Math.PI / 180, P = p * Math.PI / 180; return [Math.cos(P) * Math.cos(H), Math.cos(P) * Math.sin(H), Math.sin(P)]; };
const HP = v => { const n = Math.hypot(...v) || 1; return [Math.atan2(v[1], v[0]) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, v[2] / n))) * 180 / Math.PI]; };
export const angle = (p, q) => { const a = V(p), b = V(q); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI; };
let p0 = null;
export const markStart = a => { if (!tool || !editing) return false; p0 = [a.hdg, a.pitch]; markDraft = { type: tool, a: [...p0], b: [...p0] }; markSel = -1; emit('marks'); return true; };
export const markMove = a => { if (!markDraft) return; const q = [a.hdg, a.pitch];
  if (markDraft.type === 'circle') { const u = V(p0), v = V(q); markDraft.a = HP(u.map((c, i) => c + v[i])); markDraft.b = [...p0]; } else markDraft.b = q;
  emit('marks'); };
// v2.44: the drawings of the comment being edited can be selected (click), moved (drag the line / the centre), reshaped (drag an end
// of the arrow, the edge of the circle) and deleted (⌫); hit testing is done in main.js (screen positions), this keeps the state
let markSel = -1, mDrag = null;
export const marksEdit = () => editing?.marks || null;
export const markSelected = () => editing && markSel >= 0 && editing.marks[markSel] ? markSel : -1;
export function markPick(i, part, at) { markSel = i; mDrag = i >= 0 ? { i, part, at: [at.hdg, at.pitch], orig: JSON.parse(JSON.stringify(editing.marks[i])) } : null; emit('marks'); }
export function markDragTo(at) {
  if (!mDrag) return false; const m = editing.marks[mDrag.i], o = mDrag.orig, q = [at.hdg, at.pitch];
  if (mDrag.part === 'move') { const dh = q[0] - mDrag.at[0], dp = q[1] - mDrag.at[1], mv = p => [p[0] + dh, Math.max(-89.9, Math.min(89.9, p[1] + dp))]; m.a = mv(o.a); m.b = mv(o.b); }
  else m[mDrag.part] = q;
  emit('marks'); return true;
}
export const markDrop = () => { const d = !!mDrag; mDrag = null; if (d) marksInfo(); return d; };
export function markDel() { if (markSelected() < 0) return false; editing.marks.splice(markSel, 1); markSel = -1; marksInfo(); emit('marks'); emit('chip', 'Dessin supprimé'); return true; }
export const markUnsel = () => { if (markSel < 0) return false; markSel = -1; emit('marks'); return true; };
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
  if (editing) out.push({ marks: [...editing.marks, ...(markDraft ? [markDraft] : [])], color: tags.noteColor({ tags: tags.parse($('nfText').value) }) || '#ffffff', on: true, sel: markSelected() });
  return out;
}

// ---------- comment lines ----------
export function addLane(name) {
  undoPush('nouvelle ligne'); const id = 'l' + uid(); S.lanes.push({ id, name: name || `Ligne ${S.lanes.length + 1}` }); S.lane = id;
  emit('save'); emit('lanes'); return id;
}
export function renameLane(id, name) { const l = S.lanes.find(l => l.id === id); if (!l || !name.trim() || l.name === name.trim().slice(0, 40)) return; undoPush('nom de la ligne'); l.name = name.trim().slice(0, 40); emit('save'); emit('lanes'); render(); }
export function delLane(id) {
  if (S.lanes.length < 2) return emit('chip', 'Il reste une ligne au moins');
  const l = S.lanes.find(l => l.id === id), N = S.notes.filter(n => laneOf(n) === id);
  if (N.length && !confirm(`Supprimer la ligne « ${l.name} » et ses ${N.length} commentaire(s) ?`)) return;
  undoPush('suppression de la ligne');
  S.notes = S.notes.filter(n => laneOf(n) !== id); S.lanes = S.lanes.filter(x => x.id !== id); if (S.lane === id) S.lane = S.lanes[0].id;
  emit('save'); emit('lanes'); render();
}

export function init() {
  S.lanes = [{ id: 'l1', name: 'Commentaires' }];
  ac = tags.autocomplete($('nfText'));
  $('nfText').addEventListener('input', () => { tagBar(); emit('marks'); });
  $('noteAdd').onclick = () => edit(null); $('rvB').onclick = reviewOpen;
  $('nfRange').onchange = showF2;
  for (const id of ['nfF', 'nfF2', 'nfRange']) $(id).addEventListener('input', () => emit('changed')); // the draft rectangle follows the form
  // v2.44: changing a frame in the form shows that image (the comment's limits move live on the timeline)
  for (const id of ['nfF', 'nfF2']) $(id).addEventListener('input', () => { const v = +$(id).value; if (Number.isFinite(v)) seek(Math.max(0, Math.min(S.N - 1, v))); });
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
    tags.ensure(tg); if (n.lane !== REC) S.lane = n.lane;
    setNote(n); close(); select(n.id, true);
    emit('chip', `Commentaire enregistré à ${fmt(n.frame)}` + (tg.length ? ' · ' + tg.map(t => '#' + t).join(' ') : ''));
  };
  $('noteForm').addEventListener('keydown', e => {
    if (e.key === 'Escape' && !ac.isOpen()) { e.stopPropagation(); if (tool) setTool(null); else if (!markUnsel()) close(); }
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

// ---------- v2.45: the comments written in review.py on this clip's renders (GET /api/review), brought onto a line of their own ----------
const RV_TAG = { filming: 'filming', filmed: 'filmed', action: 'action', cadrage: 'framing', transition: 'transition', sequence: 'sequence' };
export async function reviewOpen() {
  const B = $('rvBox'); if (!B.hidden) { B.hidden = true; return; }
  let j; try { j = await store.api('review?clip=' + encodeURIComponent(S.CLIP)); } catch (e) { emit('chip', tr('Revue indisponible : {}', e.message)); return; }
  const have = new Set(S.notes.map(n => n.id));
  B.innerHTML = (j.renders.length ? j.renders.map((r, i) => { const k = r.comments.filter(c => !have.has(c.id)).length;
    return `<div class="rvR"><span translate="no" title="${esc(r.video)}">${esc(r.video)}</span><span class="mutet" style="flex:none">${tr('{} / {} nouveaux', k, r.comments.length)}</span><button class="btn sm" type="button" data-i="${i}"${k ? '' : ' disabled'}>${tr('Importer')}</button></div>`; }).join('')
    : `<span class="mutet">${tr('Aucun commentaire de revue sur les rendus de ce clip.')}</span>`) + `<div class="row end"><button class="btn sm" type="button" data-x="1">${tr('Fermer')}</button></div>`;
  B.hidden = false;
  B.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { B.hidden = true; return; }
    const r = j.renders[+b.dataset.i], have = new Set(S.notes.map(n => n.id)), C = r.comments.filter(c => !have.has(c.id)); if (!C.length) return;
    undoPush('import de la revue');
    const name = ('Revue ' + r.video.replace(/\.mp4$/, '').replace(S.CLIP + '_', '')).slice(0, 40);
    let l = S.lanes.find(x => x.name === name); if (!l) { l = { id: 'l' + uid(), name }; S.lanes.push(l); }
    for (const c of C) { const tg = RV_TAG[c.lane]; const text = (c.text + (tg ? ' #' + tg : '')).trim();
      S.notes.push({ id: c.id, clip: S.CLIP, target: 'timeline', kind: tags.kindOfTags(tags.parse(text)), frame: c.frame, ...(c.frame2 != null ? { frame2: c.frame2 } : {}), text, lane: l.id, tags: tags.parse(text), x1: 0, y1: 0, x2: 0, y2: 0 }); }
    tags.ensure(Object.values(RV_TAG).filter(t => C.some(c => RV_TAG[c.lane] === t)));
    B.hidden = true; emit('save'); emit('lanes'); emit('changed'); render(); emit('chip', tr('{} commentaire(s) de la revue sur la ligne « {} »', C.length, name)); };
}
