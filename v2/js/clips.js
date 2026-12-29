// the clip browser (v2.36, C or the clip name in the top bar): every output/atelier_<clip>/ the Mac's server knows,
// with a still, its name (renamable: output/clips.json) above the original one (009_s05 · VID_…_009 · segment 5),
// length, comments and tags. « Ouvrir » saves this clip, asks the server to serve the other one, and reloads.
import { S, emit } from './state.js';
import { $, esc } from './util.js';
import * as store from './store.js';
import * as tags from './tags.js';

let L = [], q = '';
export let alias = '';
const sec = v => (v ?? 0).toFixed(1).replace('.', ',') + ' s';
const mmss = v => { v = Math.round(v || 0); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
export function head() { // the top bar: the alias (if any) then the original name
  $('clip').textContent = alias || S.CLIP || ''; $('clipO').textContent = alias ? S.CLIP : '';
  document.title = `Atelier 360 · ${alias ? alias + ' · ' : ''}${S.CLIP}`;
}
export async function load() {
  const j = await store.api('clips').catch(() => null); L = j?.clips || [];
  alias = L.find(c => c.clip === S.CLIP)?.alias || ''; head(); return !!j;
}
export async function open() {
  $('clipsBox').hidden = false; $('clList').innerHTML = '<div class="mutet small">Chargement…</div>';
  if (!await load()) { $('clList').innerHTML = '<div class="mutet">La liste des clips vient du serveur du Mac (<code>scripts/serve_atelier.py</code>) : il ne répond pas.</div>'; return; }
  render(); $('clQ').focus();
}
export const close = () => { if ($('clipsBox').contains(document.activeElement)) document.activeElement.blur(); $('clipsBox').hidden = true; };
function render() {
  const ql = q.toLowerCase();
  const V = L.filter(c => !ql || [c.clip, c.alias, c.orig, ...(c.tags || [])].some(s => String(s || '').toLowerCase().includes(ql)));
  $('clList').innerHTML = V.length ? V.map(c => `<div class="clCard${c.current ? ' cur' : ''}" data-clip="${esc(c.clip)}">
    <div class="clTh">${c.thumb ? `<img loading="lazy" alt="" src="${esc(store.thumbURL(c.clip))}">` : ''}<span class="clDur mono">${sec(c.dur)}</span></div>
    <div class="clTx">
      <input class="clName" value="${esc(c.alias)}" placeholder="${esc(c.clip)}" title="Renommer (vide = nom d’origine)" aria-label="Nom du clip" spellcheck="false">
      <div class="clOrig small mutet mono" title="Nom d’origine"><b>${esc(c.clip)}</b> · segment ${c.seg} · à ${mmss(c.start)} du fichier<br>${esc(c.orig)}.insv</div>
      <div class="clMeta small">${c.comments} commentaire(s) ${(c.tags || []).slice(0, 8).map(t => tags.pill(t)).join(' ')}</div>
    </div>
    <div class="clAct">${c.current ? '<span class="chip small">ouvert</span>' : '<button class="btn sm pri clOpen" type="button">Ouvrir</button>'}</div></div>`).join('')
    : '<div class="mutet small">Aucun clip ne correspond.</div>';
}
async function rename(clip, a) {
  const j = await store.api('clips/rename', { clip, alias: a }).catch(e => (emit('chip', 'Renommage impossible : ' + e.message), null)); if (!j) return;
  const c = L.find(c => c.clip === clip); if (c) c.alias = j.alias; if (clip === S.CLIP) { alias = j.alias; head(); }
  emit('chip', j.alias ? `${clip} s’appelle maintenant « ${j.alias} »` : `${clip} : nom d’origine`);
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
  $('clList').addEventListener('change', e => { if (e.target.matches('.clName')) rename(e.target.closest('[data-clip]').dataset.clip, e.target.value.trim()); });
  $('clList').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.clName')) e.target.blur(); });
  $('clList').addEventListener('click', e => { if (e.target.matches('.clOpen')) go(e.target.closest('[data-clip]').dataset.clip); });
  $('clipsBox').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
}
