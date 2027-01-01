// v2.46 (the user's visual-ideas board): the left panel as foldable menus (Clip, Instruments, HOTAS buttons, Recordings,
// Comments; ▸ / ▾ kept in localStorage atelier360v2:fold:<name>), the list of recorded runs with the selected run's bar and
// its whole-run settings, the current comment's banner on the view (unrolls left → right when the playhead enters it)
// and the light / dark switch (atelier360v2:theme: '' = the system's, light, dark).
import { S, on, emit, fmt } from './state.js';
import { $, esc, cssClear } from './util.js';
import { frame, seek } from './video.js';
import { runs, runPlay, recToggle } from './rec.js';
import * as notes from './notes.js';
import * as tags from './tags.js';
import { t as tr } from './i18n.js';

const LS = 'atelier360v2:fold:', DEF = { clips: false, inst: true, rec: true, notes: true };
const get = k => { try { const v = localStorage.getItem(LS + k); if (v != null) return v === '1';
  if (k === 'inst') return localStorage.getItem('atelier360v2:inst') !== '0'; } catch {} return DEF[k]; };
const hooks = {};
export const onFold = (k, f) => { hooks[k] = f; };
export const isOpen = k => !document.querySelector(`.fold[data-fold="${k}"]`)?.classList.contains('shut');
export function setFold(k, open, keep = true) {
  const el = document.querySelector(`.fold[data-fold="${k}"]`); if (!el) return;
  el.classList.toggle('shut', !open); const b = el.querySelector('.foldT'); b.setAttribute('aria-expanded', open); b.querySelector('.chev').textContent = open ? '▾' : '▸';
  if (keep) try { localStorage.setItem(LS + k, open ? '1' : '0'); } catch {}
  if (k === 'inst') document.body.classList.toggle('noinst', !open);
  hooks[k]?.(open);
}
export const toggle = k => setFold(k, !isOpen(k));

// ---------- recordings ----------
let lastRuns = '', wasSel = null;
const dur = (a, b) => ((b - a + 1) / S.fps).toFixed(1).replace('.', ',') + ' s';
function renderRuns() {
  if (!S.D) return;
  const R = runs(), f = frame(), sel = S.sel, tot = R.reduce((s, r) => s + r.b - r.a + 1, 0);
  const n = R.length ? `${R.length} · ${(tot / S.fps).toFixed(1).replace('.', ',')} s` : '';
  if ($('runN').textContent !== n) $('runN').textContent = n;
  const h = R.length ? R.map((r, i) => `<li data-a="${r.a}" data-b="${r.b}" class="${r.a <= f && f <= r.b ? 'cur' : ''}${sel && sel.a === r.a && sel.b === r.b ? ' sel' : ''}"><i aria-hidden="true"></i>`
      + `<span class="rT">${i + 1}. img ${r.a} → ${r.b} · ${fmt(r.a)}</span><span class="rD">${dur(r.a, r.b)}</span></li>`).join('')
    : `<li class="empty small">${esc(tr('Rien d’enregistré. « ● Enregistrer » (ou Rec du HOTAS), puis avancez la vidéo.'))}</li>`;
  const key = h + '|' + (sel ? sel.a + ',' + sel.b : '');
  if (key !== lastRuns) {
    lastRuns = key; const act = document.activeElement, park = $('fRec').querySelector('.foldB');
    park.append($('selBar'), $('selEd')); $('runList').innerHTML = h;
    const li = sel && $('runList').querySelector(`li[data-a="${sel.a}"][data-b="${sel.b}"]`);
    if (li) li.after($('selBar'), $('selEd'));
    if (act && act !== document.activeElement && document.contains(act)) act.focus({ preventScroll: true });
  }
  if (sel && !wasSel && !isOpen('rec')) setFold('rec', true); // a run selected on the timeline: its menu opens
  wasSel = sel;
  const rb = $('recB'), t = S.rec ? '■ Arrêter' : '● Enregistrer'; if (rb.textContent !== tr(t)) rb.textContent = tr(t); rb.classList.toggle('live', !!S.rec);
}

// ---------- the current comment on the view ----------
let banIds = '';
function banner() {
  const B = $('noteBan'); if (!S.D || S.viewer) return;
  const f = frame(), ed = notes.editingNote()?.id;
  const L = notes.sorted().filter(n => notes.shown(n) && n.id !== ed && n.frame <= f && f <= (n.frame2 ?? n.frame + Math.round(S.fps)));
  const ids = L.map(n => n.id).join(',');
  if (ids === banIds) return; banIds = ids;
  if (!L.length) { B.hidden = true; B.innerHTML = ''; return; }
  const n = L[L.length - 1], c = tags.noteColor(n), txt = String(n.text || '').replace(tags.TAG_RX, '').replace(/\s+/g, ' ').trim();
  B.style.setProperty('--nc', c || '#8d98a8');
  B.innerHTML = (n.tags || []).slice(0, 3).map(tags.pill).join('') + `<span class="nbTx" translate="no">${esc(txt) || '—'}</span>` + (L.length > 1 ? `<span class="mutet small">+${L.length - 1}</span>` : '');
  B.hidden = false; B.classList.remove('roll'); void B.offsetWidth; B.classList.add('roll');
}

// ---------- light / dark ----------
const TH = ['', 'light', 'dark'], THN = { '': 'Thème : celui du système', light: 'Thème : clair', dark: 'Thème : sombre' };
let theme = ''; try { theme = localStorage.getItem('atelier360v2:theme') || ''; } catch {}
function themeApply() {
  document.documentElement.style.colorScheme = theme || 'light dark'; cssClear(); emit('theme');
  $('themeB').textContent = theme === 'light' ? '☀' : theme === 'dark' ? '☾' : '◐'; $('themeB').title = tr(THN[theme]) + ' · ' + tr('clic : changer');
}

export function init() {
  for (const el of document.querySelectorAll('.fold[data-fold]')) {
    const k = el.dataset.fold; setFold(k, get(k), false);
    el.querySelector('.foldT').addEventListener('click', () => toggle(k));
  }
  $('runList').addEventListener('click', e => { const li = e.target.closest('li[data-a]'); if (!li) return;
    const r = { a: +li.dataset.a, b: +li.dataset.b }, same = S.sel && S.sel.a === r.a && S.sel.b === r.b;
    S.sel = same ? null : r; if (!same) { notes.deselect(); seek(r.a); } emit('selRun'); renderRuns(); });
  $('runList').addEventListener('dblclick', e => { const li = e.target.closest('li[data-a]'); if (li) runPlay({ a: +li.dataset.a, b: +li.dataset.b }); });
  $('recB').onclick = () => recToggle();
  on('changed', renderRuns); on('selRun', renderRuns); on('loaded', () => { lastRuns = ''; renderRuns(); });
  setInterval(() => { renderRuns(); banner(); }, 250);
  on('changed', banner); on('noteEdit', () => isOpen('notes') || setFold('notes', true));
  themeApply();
  $('themeB').onclick = () => { theme = TH[(TH.indexOf(theme) + 1) % TH.length]; try { localStorage.setItem('atelier360v2:theme', theme); } catch {} themeApply(); emit('chip', tr(THN[theme])); };
}
