// v2.44 (« ctrl z pour rétablir un commentaire supprimé (et en général une action) »): one stack of undoable actions, ⌘Z / Ctrl+Z pops
// the last one. Comments and lines (notes.js: a snapshot of S.notes + S.lanes before the change), a recorded run's field / projection /
// tracking change and a deleted run (timeline.js: the rows as they were). 50 levels, in memory.
import { emit } from './state.js';
import { t as tr } from './i18n.js';
const ST = [];
export function push(label, restore, key) { // key: consecutive pushes with the same key within 1.5 s count as one (arrows held…)
  const now = performance.now(), top = ST[ST.length - 1];
  if (key && top?.key === key && now - top.t < 1500) { top.t = now; return; }
  ST.push({ label, restore, key, t: now }); if (ST.length > 50) ST.shift();
}
export function undo() {
  const u = ST.pop(); if (!u) { emit('chip', 'Rien à annuler'); return false; }
  u.restore(); emit('chip', tr('Annulé : {}', tr(u.label))); return true;
}
export const size = () => ST.length;
