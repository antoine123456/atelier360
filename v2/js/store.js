// files and saving. Sources, in order: ?src=URL · files next to the page · the Mac's server (scripts/serve_atelier.py,
// http://localhost:8360) · a folder picked by hand. Every change goes back to atelier360_<clip>.json through POST /save
// (+ dated versions on the server), with a copy in this browser. keys, scenes and the notes on the videos pass through untouched.
import { S, emit } from './state.js';
import { BUILD, VERSION } from './version.js';
import { GCH } from './rec.js';

export const LOCAL = 'http://localhost:8360/';
const P = new URLSearchParams(location.search);
const NOSAVE = P.has('nosave');
let base = '', srv = false, files = null, loadedGyro = [];
const getJ = (u, ms = 5000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal, cache: 'no-store' }).then(r => { clearTimeout(t); return r.ok ? r.json() : Promise.reject(new Error(r.status)); }); };
export const mediaURL = n => files ? URL.createObjectURL(files[n]) : base + n;
export const serverOn = () => srv;
// the Mac's server API (v2.36: clips, tags, switch); rejects without the server
export async function api(path, body) {
  if (!srv) throw new Error('pas de serveur');
  const r = await fetch((base || LOCAL) + 'api/' + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || r.status); return j;
}
export const thumbURL = c => (base || LOCAL) + 'api/thumb?clip=' + encodeURIComponent(c);

export async function open() { // -> true when a source answered
  const tries = [P.get('src'), '', LOCAL].filter(x => x != null);
  for (const b of tries) {
    try { const [d, o] = await Promise.all([getJ(b + 'data.json', 2500), getJ(b + 'orient.json', 6000)]); base = b; srv = b === LOCAL || !!P.get('src'); await start(d, o, n => getJ(b + n, 4000)); return true; } catch {}
  }
  return false;
}
export async function openFiles(list) { // the folder picked by hand
  const by = re => [...list].find(f => re.test(f.name.toLowerCase()));
  const d = by(/^data.*\.json$/), o = by(/^orient.*\.json$/), v = by(/^orig.*\.mp4$/);
  const miss = [!d && 'data.json', !o && 'orient.json', !v && 'orig.mp4'].filter(Boolean);
  if (miss.length) throw new Error('Il manque : ' + miss.join(', '));
  files = { 'orig.mp4': v }; srv = false;
  const txt = async f => JSON.parse(await f.text());
  await start(await txt(d), await txt(o), async n => { const f = by(new RegExp('^' + n.replace('.', '\\.') + '$')); if (!f) throw 0; return txt(f); });
}
async function start(d, o, get) {
  S.D = d; S.fps = d.meta.fps; S.N = d.meta.frames; S.Q = o.q;
  S.join = d.meta.join || null; // v2.39 raccord: the end of clip A then the start of clip B (serve_atelier /api/join)
  S.CLIP = S.join ? S.join.id : `${d.meta.clip.slice(-3)}_s${String(d.meta.seg).padStart(2, '0')}`;
  const [tg, notes] = await Promise.all([get('targets.json').catch(() => null), get(`atelier360_${S.CLIP}.json`).catch(() => null)]);
  let doc = notes;
  if (!doc) { try { doc = JSON.parse(localStorage.getItem('atelier360v2:' + S.CLIP) || 'null'); } catch {} } // no file on the server: this browser's copy
  apply(doc || {});
  emit('loaded', tg);
}
function apply(o) {
  const mine = x => !x.clip || x.clip === S.CLIP;
  const all = (o.notes || []).filter(mine);
  S.notes = all.filter(n => n.target === 'timeline'); S.otherNotes = all.filter(n => n.target !== 'timeline');
  S.keys = (o.keys || []).filter(mine).sort((a, b) => a.frame - b.frame); S.scenes = (o.scenes || []).filter(mine);
  loadedGyro = (o.gyro || []).filter(mine);
  S.G = []; for (const g of loadedGyro) (g.rows || []).forEach((r, i) => { if (r) S.G[g.c * GCH + i] = r; });
  S.GS = null;
  // v2.36: comment lines (lanes) of the timeline; a comment without one is on the first
  S.lanes = Array.isArray(o.lanes) && o.lanes.length ? o.lanes.map(l => ({ id: String(l.id), name: String(l.name || 'Commentaires') })) : [{ id: 'l1', name: 'Commentaires' }];
  for (const n of S.notes) if (!S.lanes.some(l => l.id === n.lane)) n.lane = S.lanes[0].id;
}
export function doc() { // the file as saved (same contract as v1: directed_shot.py / render_atelier.py read it)
  const gyro = [], nc = Math.ceil(S.N / GCH);
  for (let c = 0; c < nc; c++) {
    const rows = []; let any = false;
    for (let i = 0; i < GCH; i++) { const r = S.G[c * GCH + i]; rows.push(r ? r.map((v, k) => k === 4 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10) : null); if (r) any = true; }
    if (any || loadedGyro.some(g => g.c === c)) gyro.push({ id: `${S.CLIP}_${c}`, clip: S.CLIP, c, rows });
  }
  return { app: 'atelier360', clip: S.CLIP, iteration: 1, editor: `${VERSION} ${BUILD}`, saved: new Date().toISOString(),
    lanes: S.lanes, notes: [...S.otherNotes, ...S.notes], scenes: S.scenes, keys: S.keys, gyro };
}
let T = 0, last = '';
export function save(now) { clearTimeout(T); T = setTimeout(() => flush(), now ? 0 : 1200); }
export async function flush(snap) {
  if (!S.D || S.viewer) return;
  const o = doc(), body = JSON.stringify(o), cmp = JSON.stringify({ ...o, saved: 0 });
  if (cmp === last && !snap) return; last = cmp;
  try { localStorage.setItem('atelier360v2:' + S.CLIP, body); } catch {}
  if (NOSAVE) return emit('status', 'Enregistré dans ce navigateur (mode essai : rien envoyé au Mac)');
  if (!srv) return emit('status', `Enregistré dans ce navigateur · ${new Date().toLocaleTimeString()} — sans le serveur du Mac, exportez le fichier`);
  try {
    const r = await fetch((base || LOCAL) + 'save' + (snap ? '?snap=1' : ''), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body });
    const j = await r.json(); if (!j.ok) throw new Error(j.error);
    emit('status', `Enregistré sur le Mac : ${j.file}${j.version ? ' (+ version datée)' : ''} · ${new Date().toLocaleTimeString()}`);
  } catch (e) { emit('status', 'Copie sur le Mac impossible : ' + e.message + ' (gardé dans ce navigateur)'); last = ''; }
}
export function exportFile() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(doc(), null, 1)], { type: 'application/json' }));
  a.download = `atelier360_${S.CLIP}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); flush(true);
}
// the journal (log.js) → POST /log on the Mac's server (output/atelier_<clip>/logs/); without a server it stays in this browser
export async function sendLog(o) {
  if (!srv || (NOSAVE && !P.has('log'))) return true;
  const r = await fetch((base || LOCAL) + 'log', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) });
  return (await r.json()).ok === true;
}
// first load: remember what the file held, so opening it does not count as a change
export function markClean() { last = JSON.stringify({ ...doc(), saved: 0 }); }
