// timeline annotations: what to do in post (instruction), a passage to cut (coupe a → b), a transition, a text.
// Stored in notes as {id, clip, target:'timeline', kind: instruction|cut|transition|text, frame, frame2?, text} (v1 timeline notes are kind 'text').
import { S, emit, fmt } from './state.js';
import { $, esc, uid } from './util.js';
import { frame, seek } from './video.js';

export const KIND = { instruction: 'Instruction', cut: 'Coupe', transition: 'Transition', text: 'Texte' };
export const KCOL = { instruction: '--view', cut: '--trv', transition: '#9b7ee0', text: '--mute' };
let editing = null;
const kindOf = n => KIND[n.kind] ? n.kind : 'text';
export const sorted = () => S.notes.slice().sort((a, b) => a.frame - b.frame);
export function noteJump(dir) {
  const f = frame(), L = sorted(), n = dir > 0 ? L.find(n => n.frame > f) : L.reverse().find(n => n.frame < f);
  if (n) { seek(n.frame); emit('chip', `${KIND[kindOf(n)]} · ${n.text || ''}`.slice(0, 80)); } else emit('chip', dir > 0 ? 'Pas d’annotation après' : 'Pas d’annotation avant');
}
export function render() {
  const f = frame(), L = sorted();
  $('noteList').innerHTML = L.length ? L.map(n => { const k = kindOf(n);
    return `<li data-id="${esc(n.id)}" class="${editing?.id === n.id || (n.frame <= f && f <= (n.frame2 ?? n.frame)) ? 'cur' : ''}"><span class="nk kc-${k}">${KIND[k]}</span><span>img ${n.frame}${n.frame2 != null ? ' → ' + n.frame2 : ''} · ${esc(n.text || '')}</span></li>`; }).join('')
    : '<li class="empty">Aucune annotation. « + Annoter ici » ou N.</li>';
}
export function edit(n) { // n: an annotation, or null for a new one at this frame
  const f = frame();
  editing = n || { id: uid(), clip: S.CLIP, target: 'timeline', kind: 'instruction', frame: f, text: '' };
  $('nfKind').value = kindOf(editing); $('nfF').value = editing.frame; $('nfF2').value = editing.frame2 ?? Math.min(S.N - 1, editing.frame + Math.round(2 * S.fps));
  $('nfText').value = editing.text || ''; $('nfDel').hidden = !n; showF2();
  $('noteForm').hidden = false; $('nfText').focus(); render();
}
const showF2 = () => { $('nfF2L').hidden = $('nfKind').value !== 'cut'; };
function close() { editing = null; $('noteForm').hidden = true; render(); }
export function setNote(n) { const i = S.notes.findIndex(x => x.id === n.id); i < 0 ? S.notes.push(n) : S.notes[i] = n; emit('save'); emit('changed'); render(); }
export function delNote(id) { S.notes = S.notes.filter(x => x.id !== id); emit('save'); emit('changed'); render(); }
export function init() {
  $('noteAdd').onclick = () => edit(null);
  $('nfKind').onchange = showF2;
  $('nfNow').onclick = () => { $('nfF').value = frame(); }; $('nfNow2').onclick = () => { $('nfF2').value = frame(); }; // « image actuelle »
  $('nfCancel').onclick = close;
  $('nfDel').onclick = () => { if (editing) delNote(editing.id); close(); };
  $('noteForm').onsubmit = e => {
    e.preventDefault(); if (!editing) return;
    const k = $('nfKind').value, a = Math.max(0, Math.min(S.N - 1, +$('nfF').value || 0)), b = Math.max(0, Math.min(S.N - 1, +$('nfF2').value || a));
    const n = { ...editing, kind: k, frame: k === 'cut' ? Math.min(a, b) : a, text: $('nfText').value.trim() };
    if (k === 'cut') n.frame2 = Math.max(a, b); else delete n.frame2;
    for (const z of ['x1', 'y1', 'x2', 'y2']) if (!(z in n)) n[z] = 0; // v1 readers expect them
    setNote(n); close(); emit('chip', `${KIND[k]} enregistrée à ${fmt(n.frame)}`);
  };
  $('noteForm').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  $('noteList').onclick = e => { const li = e.target.closest('li[data-id]'); if (!li) return; const n = S.notes.find(x => x.id === li.dataset.id); if (n) { seek(n.frame); edit(n); } };
}
