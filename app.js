/* Desp — orçado × realizado. Sem dependências, sem build.
 * Dados: localStorage (sempre) + Supabase (opcional): login por e-mail/senha e uma linha JSON por usuário em `budgets`. */
(() => {
'use strict';

/* ───────────────────────── utilitários ───────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now();
const uid = () => now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = c => brl.format((c || 0) / 100);
const toInput = c => (c / 100).toFixed(2).replace('.', ',');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const isoDay = d => `${keyOf(d)}-${pad(d.getDate())}`;
const curKey = () => keyOf(new Date());
const addMonths = (k, n) => { const [y, m] = k.split('-').map(Number); return keyOf(new Date(y, m - 1 + n, 1)); };
const daysIn = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m, 0).getDate(); };
function monthName(k) {
  const [y, m] = k.split('-').map(Number);
  const s = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(y, m - 1, 1));
  return { name: s.charAt(0).toUpperCase() + s.slice(1), year: y };
}
const shortDate = iso => { const [, m, d] = (iso || '').split('-'); return d ? `${d}/${m}` : ''; };

function parseMoney(str) {
  let s = String(str ?? '').trim().replace(/[R$\s]/g, '');
  if (!s) return NaN;
  let neg = false;
  if (s[0] === '-') { neg = true; s = s.slice(1); }
  s = s.replace(/[^\d.,]/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc > -1) s = s.replace(',', '.');
  else if (ld > -1) { const p = s.split('.'); if (p.length > 2 || p[p.length - 1].length === 3) s = p.join(''); }
  const n = parseFloat(s);
  return isFinite(n) ? Math.round(n * 100) * (neg ? -1 : 1) : NaN;
}

const I = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  logo: '<svg viewBox="0 0 512 512"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#lg)"/><rect x="127" y="122" width="108" height="268" rx="30" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="24"/><rect x="277" y="122" width="108" height="268" rx="30" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="24"/><path d="M277 300h108v60a30 30 0 0 1-30 30H307a30 30 0 0 1-30-30z" fill="#fff"/><path d="M127 230h108v130a30 30 0 0 1-30 30h-48a30 30 0 0 1-30-30z" fill="#fff"/></svg>',
};

/* ───────────────────────── dados ───────────────────────── */
const KEY_DATA = 'desp:data:v1', KEY_SB = 'desp:sb:v1', KEY_SKIP = 'desp:skip-login';
const PALETTE = ['#6366f1', '#14b8a6', '#f59e0b', '#0ea5e9', '#ef4444', '#8b5cf6', '#ec4899', '#f97316', '#475569', '#10b981'];
const DEFAULT_CATS = [
  ['moradia', 'Moradia', '🏠', '#6366f1'], ['consumo', 'Contas de consumo', '💡', '#14b8a6'],
  ['alimentacao', 'Alimentação', '🛒', '#f59e0b'], ['transporte', 'Transporte', '🚗', '#0ea5e9'],
  ['saude', 'Saúde', '🩺', '#ef4444'], ['educacao', 'Educação', '🎓', '#8b5cf6'],
  ['assinaturas', 'Assinaturas', '📺', '#ec4899'], ['lazer', 'Lazer', '🎉', '#f97316'],
  ['cartao', 'Cartão e dívidas', '💳', '#475569'], ['outros', 'Outros', '📦', '#94a3b8'],
].map(([id, name, icon, color], order) => ({ id, name, icon, color, order, u: 0 }));

const freshDoc = () => ({ v: 1, cats: DEFAULT_CATS.map(c => ({ ...c })), months: {} });
function normalize(d) {
  d = d && typeof d === 'object' ? d : {};
  d.v = 1;
  d.cats = Array.isArray(d.cats) && d.cats.length ? d.cats : DEFAULT_CATS.map(c => ({ ...c }));
  d.months = d.months && typeof d.months === 'object' ? d.months : {};
  for (const m of Object.values(d.months)) {
    m.items = Array.isArray(m.items) ? m.items : [];
    for (const it of m.items) it.entries = Array.isArray(it.entries) ? it.entries : [];
  }
  return d;
}
function loadDoc() {
  try { const raw = localStorage.getItem(KEY_DATA); if (raw) return normalize(JSON.parse(raw)); } catch (e) { /* ignore */ }
  return freshDoc();
}
let doc = loadDoc();
let storageOk = true;

/* mescla por id; o registro com `u` (timestamp) maior vence; lançamentos são mesclados à parte */
const newer = (a, b) => ((b.u || 0) > (a.u || 0) ? b : a);
function mergeById(a, b, fn) {
  const m = new Map();
  for (const x of a || []) m.set(x.id, x);
  for (const y of b || []) { const x = m.get(y.id); m.set(y.id, x ? fn(x, y) : y); }
  return [...m.values()];
}
const mergeItem = (a, b) => ({ ...newer(a, b), entries: mergeById(a.entries, b.entries, newer) });
function mergeDocs(a, b) {
  const months = {};
  for (const k of new Set([...Object.keys(a.months), ...Object.keys(b.months)])) {
    const x = a.months[k], y = b.months[k];
    months[k] = x && y ? { started: !!(x.started || y.started), items: mergeById(x.items, y.items, mergeItem) } : JSON.parse(JSON.stringify(x || y));
  }
  return normalize({ v: 1, cats: mergeById(a.cats, b.cats, newer), months });
}
function canon(d) {
  const sortKeys = o => Array.isArray(o) ? o.map(sortKeys)
    : o && typeof o === 'object' ? Object.keys(o).sort().reduce((r, k) => (r[k] = sortKeys(o[k]), r), {}) : o;
  const c = JSON.parse(JSON.stringify(d));
  const byId = (x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
  c.cats.sort((x, y) => (x.order ?? 99) - (y.order ?? 99) || byId(x, y));
  for (const m of Object.values(c.months)) { m.items.sort(byId); m.started = !!m.started; for (const it of m.items) it.entries.sort(byId); }
  return JSON.stringify(sortKeys(c));
}

function saveLocal() {
  try { localStorage.setItem(KEY_DATA, JSON.stringify(doc)); storageOk = true; } catch (e) { storageOk = false; }
}
function persist() { saveLocal(); schedulePush(); }

const live = a => (a || []).filter(x => !x.del);
const ensureMonth = k => doc.months[k] || (doc.months[k] = { started: false, items: [] });
const items = (k, kind) => live(doc.months[k]?.items).filter(i => !kind || i.kind === kind);
const findItem = (k, id) => items(k).find(i => i.id === id);
const entriesOf = it => live(it.entries);
const actual = it => entriesOf(it).reduce((s, e) => s + (e.amount || 0), 0);
const byDue = (a, b) => (a.day || 99) - (b.day || 99) || a.name.localeCompare(b.name, 'pt-BR');
const liveCats = () => live(doc.cats).slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
const catOf = id => liveCats().find(c => c.id === id) || liveCats().find(c => c.id === 'outros') || liveCats()[0];

function addCat(name, icon) {
  const cats = liveCats();
  const ex = cats.find(c => c.name.toLowerCase() === name.toLowerCase());
  if (ex) return ex.id;
  const c = { id: 'c' + uid(), name, icon: icon || '📦', color: PALETTE[cats.length % PALETTE.length], order: Math.max(0, ...doc.cats.map(c => c.order ?? 0)) + 1, u: now() };
  doc.cats.push(c);
  return c.id;
}

function totals(k) {
  const t = { ip: 0, ia: 0, ep: 0, ea: 0, toPay: 0, toPayN: 0, lateN: 0 };
  for (const it of items(k)) {
    const a = actual(it);
    if (it.kind === 'i') { t.ip += it.planned; t.ia += a; continue; }
    t.ep += it.planned; t.ea += a;
    if (!it.paid) {
      const rem = Math.max(it.planned - a, 0);
      if (rem > 0) { t.toPay += rem; t.toPayN++; if (dueInfo(it, k).t === 'late') t.lateN++; }
    }
  }
  return t;
}

function dueInfo(it, k) {
  const inc = it.kind === 'i';
  if (it.paid) return { t: 'paid', label: inc ? 'Recebido' : 'Pago', diff: null };
  if (!it.day) return { t: 'none', label: '', diff: null };
  const [y, m] = k.split('-').map(Number);
  const d = Math.min(it.day, daysIn(k));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((new Date(y, m - 1, d) - today) / 864e5);
  if (diff < 0) return { t: 'late', label: `Atrasado · dia ${d}`, diff, d };
  if (diff === 0) return { t: 'soon', label: inc ? 'Recebe hoje' : 'Vence hoje', diff, d };
  if (diff <= 5) return { t: 'soon', label: `${inc ? 'Recebe' : 'Vence'} em ${diff}d`, diff, d };
  return { t: 'pending', label: `${inc ? 'Recebe' : 'Vence'} dia ${d}`, diff, d };
}

function defaultDate(k, it) {
  const t = new Date();
  if (keyOf(t) === k) return isoDay(t);
  return `${k}-${pad(Math.min(it?.day || 1, daysIn(k)))}`;
}

/* ───────────────────────── ações ───────────────────────── */
function addItem(k, kind, d) {
  const m = ensureMonth(k); m.started = true;
  const it = { id: uid(), kind, name: d.name, cat: kind === 'e' ? d.cat || 'outros' : null, planned: d.planned || 0, day: d.day || null, paid: false, entries: [], u: now() };
  m.items.push(it); persist(); return it;
}
function delItem(k, id) {
  const it = findItem(k, id); if (!it) return;
  it.del = true; it.u = now(); ensureMonth(k).started = true; persist();
  toast('Conta excluída', { undo: () => { it.del = false; it.u = now(); persist(); render(); } });
}
/* conta marcada como paga/recebida só com o lançamento automático (= orçado): se o orçado muda, o realizado acompanha */
function followPlanned(it) {
  const live = entriesOf(it);
  if (!it.paid || !live.length || !live.every(e => e.auto)) return false;
  if (it.planned <= 0) { for (const e of live) { e.del = true; e.u = now(); } return true; }
  if (live.length === 1 && live[0].amount === it.planned) return false;
  const [first, ...rest] = live;
  first.amount = it.planned; first.u = now();
  for (const e of rest) { e.del = true; e.u = now(); }
  return true;
}
function reconcileAuto(d) {
  let changed = false;
  for (const m of Object.values(d.months)) for (const it of m.items) if (!it.del && followPlanned(it)) changed = true;
  return changed;
}
function setPaid(k, it, v) {
  it.paid = v; it.u = now();
  if (v) {
    if (!entriesOf(it).length && it.planned > 0) it.entries.push({ id: uid(), amount: it.planned, date: defaultDate(k, it), note: '', auto: true, u: now() });
  } else {
    for (const e of it.entries) if (e.auto && !e.del) { e.del = true; e.u = now(); }
  }
  persist();
}
function addEntry(k, it, { amount, date, note }) {
  for (const e of it.entries) if (e.auto && !e.del) { e.del = true; e.u = now(); } // o valor real substitui o lançamento automático do "pago"
  it.entries.push({ id: uid(), amount, date, note: note || '', u: now() });
  if (!it.paid && (it.planned <= 0 || actual(it) >= it.planned)) { it.paid = true; it.u = now(); }
  persist();
}
/* valor digitado no formulário de lançamento do sheet e ainda não enviado */
function pendingEntry() {
  const f = $('.entry-form');
  if (!f || S.sheet?.type !== 'item' || S.sheet.mode !== 'edit') return null;
  const amount = parseMoney(f.amount.value);
  return isNaN(amount) || amount === 0 ? null : { amount, date: f.date.value, note: f.note.value.trim() };
}
function commitPending(k, it) {
  const e = pendingEntry(); if (!e) return false;
  addEntry(k, it, { ...e, date: e.date || defaultDate(k, it) });
  const f = $('.entry-form'); f.amount.value = ''; f.note.value = '';
  return true;
}
function sourceMonth(k) {
  for (let i = 1; i <= 24; i++) { const p = addMonths(k, -i); if (items(p).length) return p; }
  return null;
}
function copyMonth(from, to) {
  const m = ensureMonth(to); m.started = true;
  const made = [];
  for (const it of items(from)) {
    if (m.items.some(x => x.id === it.id)) continue;
    const c = { id: it.id, kind: it.kind, name: it.name, cat: it.cat, planned: it.planned, day: it.day, paid: false, entries: [], u: 0 };
    m.items.push(c); made.push(c);
  }
  persist(); return made;
}
function clearItems(keys) {
  const hit = [];
  for (const k of keys) {
    const m = doc.months[k]; if (!m) continue;
    for (const it of m.items) if (!it.del) { it.del = true; it.u = now(); hit.push(it); }
    m.started = true;
  }
  persist(); return hit;
}

/* ───────────────────────── estado de UI ───────────────────────── */
const S = { key: curKey(), tab: 'e', sheet: null, editing: false, dirty: false, sync: { status: 'off', at: null, err: null } };

function toast(msg, { undo, label = 'Desfazer', ms = 6000 } = {}) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${esc(label)}</button>` : ''}`;
  if (undo) el.querySelector('button').onclick = () => { undo(); el.remove(); };
  $('#toasts').append(el);
  setTimeout(() => el.remove(), ms);
}

/* ───────────────────────── renderização ───────────────────────── */
function bar(p, cls = '') { return `<div class="progress ${cls}"><span style="width:${Math.min(Math.max(p, 0), 100)}%"></span></div>`; }

function pillHTML() {
  const status = !sbEnabled ? 'off' : !session ? 'login' : S.sync.status;
  const map = { off: ['off', 'Só neste aparelho', 'Local'], login: ['off', 'Entrar para sincronizar', 'Entrar'], ok: ['ok', 'Sincronizado', 'Em dia'], busy: ['busy', 'Sincronizando…', 'Sincr…'], err: ['err', 'Erro ao sincronizar', 'Erro'], offline: ['err', 'Sem conexão', 'Offline'] };
  const [cls, txt, short] = map[status] || map.off;
  return `<button class="pill ${cls}" data-act="settings" title="Sincronização"><span class="dot"></span><span class="txt">${txt}</span><span class="txt-s">${short}</span></button>`;
}
function updatePill() { const el = $('.pill'); if (el) el.outerHTML = pillHTML(); }

function headerHTML(k, t) {
  const { name, year } = monthName(k);
  const saldoAtual = t.ia - t.ea, saldoPrev = t.ip - t.ep;
  return `<div class="hero"><div class="wrap">
    <div class="bar">
      <div class="brand">${I.logo}<span>desp</span></div>
      <nav class="mnav" aria-label="Mês">
        <button data-act="prev" aria-label="Mês anterior">${I.left}</button>
        <button class="mlabel" data-act="today" title="Ir para o mês atual"><b>${name}</b><span>${year}</span>${k !== curKey() ? '<i>Hoje</i>' : ''}</button>
        <button data-act="next" aria-label="Próximo mês">${I.right}</button>
      </nav>
      <div class="tools">${pillHTML()}<button class="icon-btn" data-act="settings" aria-label="Configurações">${I.gear}</button></div>
    </div>
    <div class="balance">
      <div><div class="lbl">Saldo atual</div><div class="big">${money(saldoAtual)}</div><div class="sub">recebido − pago</div></div>
      <div class="alt"><div class="lbl">Saldo previsto</div><div class="mid">${money(saldoPrev)}</div><div class="sub">receitas − orçado</div></div>
    </div>
  </div></div>`;
}

function statsHTML(t) {
  const over = t.ea > t.ep && t.ep > 0;
  return `<div class="stats">
    <div class="card stat"><div class="lbl"><i style="background:var(--pos)"></i>Receitas</div><b>${money(t.ia)}</b><small>de ${money(t.ip)} previstos</small>${bar(pct(t.ia, t.ip))}</div>
    <div class="card stat"><div class="lbl"><i style="background:var(--neg)"></i>Despesas</div><b>${money(t.ea)}</b><small>de ${money(t.ep)} orçados${over ? ` · <em>${money(t.ea - t.ep)} acima</em>` : ''}</small>${bar(pct(t.ea, t.ep), over ? 'over' : 'neutral')}</div>
    <div class="card stat"><div class="lbl"><i style="background:var(--warn)"></i>Falta pagar</div><b>${money(t.toPay)}</b><small>${t.toPayN ? `${t.toPayN} ${t.toPayN === 1 ? 'conta pendente' : 'contas pendentes'}` : 'Nada pendente'}${t.lateN ? ` · <em>${t.lateN} ${t.lateN === 1 ? 'atrasada' : 'atrasadas'}</em>` : ''}</small></div>
  </div>`;
}

function rowHTML(it, k) {
  const inc = it.kind === 'i';
  const a = actual(it), n = entriesOf(it).length, st = dueInfo(it, k);
  const partial = inc && it.paid && a > 0 && a < it.planned;
  const chip = partial ? '<span class="chip soon">Recebido parcial</span>' : st.t === 'none' ? '' : `<span class="chip ${st.t === 'pending' ? '' : st.t}">${esc(st.label)}</span>`;
  const extra = st.t === 'paid' && it.day ? `<span>dia ${it.day}</span>` : '';
  let diff = '—', dcls = '';
  if (inc && a === 0 && !it.paid && it.planned > 0) diff = money(it.planned);
  else if (a !== 0 || it.paid) {
    const r = it.planned - a;
    if (inc) { diff = r < 0 ? `+${money(-r)}` : money(r); dcls = r < 0 ? 'pos' : ''; }
    else { diff = money(r); dcls = r < 0 ? 'neg' : 'pos'; }
  }
  return `<div class="row ${it.paid ? 'is-paid' : ''}" data-id="${it.id}">
    <button class="chk" data-act="check" data-id="${it.id}" role="checkbox" aria-checked="${it.paid}" aria-label="${inc ? 'Marcar como recebido' : 'Marcar como pago'}: ${esc(it.name)}">${I.check}</button>
    <button class="nm" data-act="open" data-id="${it.id}"><span class="t">${esc(it.name)}</span><span class="meta">${chip}${extra}</span></button>
    <div class="amt plan" data-label="Orçado"><button data-act="plan" data-plan="${it.id}" class="${it.planned ? '' : 'zero'}" aria-label="Editar orçado de ${esc(it.name)}">${money(it.planned)}</button></div>
    <div class="amt act" data-label="${inc ? 'Recebido' : 'Realizado'}"><button data-act="open" data-id="${it.id}">${a ? money(a) : '<span class="add">+ Lançar</span>'}${n > 1 ? `<span class="cnt">${n}×</span>` : ''}</button></div>
    <div class="amt diff ${dcls}" data-label="${inc ? 'A receber' : 'Disponível'}">${diff}</div>
  </div>`;
}

function listHTML(k) {
  const inc = S.tab === 'i';
  const list = items(k, S.tab).sort(byDue);
  const head = `<div class="thead"><span></span><span>Conta</span><span>Orçado</span><span>${inc ? 'Recebido' : 'Realizado'}</span><span>${inc ? 'A receber' : 'Disponível'}</span></div>`;
  if (!list.length) return `<div class="card empty-mini">${inc ? 'Nenhuma receita neste mês.' : 'Nenhuma despesa neste mês.'}<br><br><button class="btn primary" data-act="new">${I.plus}${inc ? 'Adicionar receita' : 'Adicionar conta'}</button></div>`;
  if (inc) {
    const p = list.reduce((s, i) => s + i.planned, 0), a = list.reduce((s, i) => s + actual(i), 0);
    return head + `<div class="card group sec-card"><div class="ghead"><div class="gico" style="background:var(--pos-bg)">💰</div><div class="gt"><b>Receitas do mês</b><small>${list.length} ${list.length === 1 ? 'item' : 'itens'}</small></div><div class="gs"><b>${money(a)}</b><br>de ${money(p)}</div></div><div class="gbar"><span style="width:${Math.min(pct(a, p), 100)}%;background:var(--pos)"></span></div>${list.map(i => rowHTML(i, k)).join('')}</div>`;
  }
  const groups = new Map();
  for (const it of list) { const c = catOf(it.cat); if (!groups.has(c.id)) groups.set(c.id, { c, its: [] }); groups.get(c.id).its.push(it); }
  const ordered = [...groups.values()].sort((x, y) => (x.c.order ?? 99) - (y.c.order ?? 99));
  return head + ordered.map(({ c, its }) => {
    const p = its.reduce((s, i) => s + i.planned, 0), a = its.reduce((s, i) => s + actual(i), 0);
    const over = a > p && p > 0;
    return `<div class="card group"><div class="ghead"><div class="gico" style="background:${c.color}22">${esc(c.icon)}</div><div class="gt"><b>${esc(c.name)}</b><small>${its.length} ${its.length === 1 ? 'conta' : 'contas'}</small></div><div class="gs"><b style="${over ? 'color:var(--neg)' : ''}">${money(a)}</b><br>de ${money(p)}</div></div><div class="gbar"><span style="width:${Math.min(pct(a, p), 100)}%;background:${over ? 'var(--neg)' : c.color}"></span></div>${its.map(i => rowHTML(i, k)).join('')}</div>`;
  }).join('');
}

function donutHTML(k) {
  const exp = items(k, 'e');
  const useAct = exp.some(i => actual(i) > 0);
  const by = new Map();
  for (const it of exp) { const v = useAct ? actual(it) : it.planned; if (v > 0) by.set(catOf(it.cat).id, (by.get(catOf(it.cat).id) || 0) + v); }
  const total = [...by.values()].reduce((s, v) => s + v, 0);
  const rows = [...by.entries()].map(([id, v]) => ({ c: catOf(id), v })).sort((a, b) => b.v - a.v);
  const R = 70, C = 2 * Math.PI * R;
  let off = 0;
  const segs = rows.map(({ c, v }) => {
    const len = (v / total) * C, gap = rows.length > 1 ? 2.5 : 0;
    const s = `<circle cx="84" cy="84" r="${R}" stroke="${c.color}" stroke-dasharray="${Math.max(len - gap, 0.5)} ${C}" stroke-dashoffset="${-off}"/>`;
    off += len; return s;
  }).join('');
  return `<div class="card"><h3>Despesas por categoria <small>${useAct ? 'realizado' : 'orçado'}</small></h3>
    <div class="donut"><svg viewBox="0 0 168 168"><circle class="ring" cx="84" cy="84" r="${R}"/>${segs}</svg><div class="mid"><b>${money(total)}</b><small>${useAct ? 'gasto' : 'orçado'}</small></div></div>
    ${rows.length ? `<div class="legend"><ul>${rows.map(({ c, v }) => `<li><i style="background:${c.color}"></i><span>${esc(c.icon)} ${esc(c.name)}</span><b>${pct(v, total)}%</b></li>`).join('')}</ul></div>` : '<p class="muted" style="text-align:center">Sem dados ainda.</p>'}</div>`;
}

function upcomingHTML(k) {
  const list = items(k, 'e').filter(i => !i.paid && i.day && Math.max(i.planned - actual(i), 0) > 0)
    .map(i => ({ i, st: dueInfo(i, k) })).sort((a, b) => a.st.diff - b.st.diff).slice(0, 5);
  return `<div class="card"><h3>Próximos vencimentos</h3>${list.length ? `<ul class="next">${list.map(({ i, st }) => `
    <li><button data-act="open" data-id="${i.id}"><span class="when ${st.t === 'late' ? 'late' : ''}"><b>${st.d}</b><small>${st.t === 'late' ? 'atras.' : 'dia'}</small></span>
    <span class="nn"><b>${esc(i.name)}</b><small>${st.t === 'late' ? `Atrasado há ${-st.diff}d` : st.diff === 0 ? 'Hoje' : `Em ${st.diff} dias`}</small></span><span class="v">${money(Math.max(i.planned - actual(i), 0))}</span></button></li>`).join('')}</ul>` : '<p class="muted">Nenhuma conta com vencimento pendente. 🎉</p>'}</div>`;
}

function emptyMonthHTML(k) {
  const src = sourceMonth(k), { name } = monthName(k);
  if (src) {
    const its = items(src), exp = its.filter(i => i.kind === 'e').reduce((s, i) => s + i.planned, 0), inc = its.filter(i => i.kind === 'i').reduce((s, i) => s + i.planned, 0);
    return `<div class="card empty"><div class="ill">📅</div><h2>${name} ainda não tem orçamento</h2>
      <p>Copie receitas e contas de <b>${monthName(src).name}</b> (${its.length} itens · receitas ${money(inc)} · despesas ${money(exp)}). Depois é só ajustar os valores e ir lançando o realizado.</p>
      <div class="acts"><button class="btn primary" data-act="copy" data-from="${src}">Copiar de ${monthName(src).name}</button><button class="btn" data-act="blank">Começar do zero</button></div></div>`;
  }
  return `<div class="card empty"><div class="ill">🧾</div><h2>Monte seu orçamento de ${name}</h2>
    <p>Cadastre receitas e contas fixas com o valor previsto. Durante o mês, lance o realizado em cada uma. Os próximos meses nascem copiados deste.</p>
    <div class="acts"><button class="btn primary" data-act="new" data-kind="e">${I.plus}Adicionar conta</button><button class="btn" data-act="new" data-kind="i">Adicionar receita</button></div></div>`;
}

function render() {
  if (S.editing) { S.dirty = true; return; }
  S.dirty = false;
  const k = S.key, t = totals(k), empty = !items(k).length && !doc.months[k]?.started;
  const ne = items(k, 'e').length, ni = items(k, 'i').length;
  const body = empty ? emptyMonthHTML(k) : `<div class="cols"><section>
      <div class="toolbar"><div class="seg" role="tablist"><button role="tab" class="${S.tab === 'e' ? 'on' : ''}" data-act="tab" data-tab="e">Despesas <em>${ne}</em></button><button role="tab" class="${S.tab === 'i' ? 'on' : ''}" data-act="tab" data-tab="i">Receitas <em>${ni}</em></button></div>
      <button class="btn primary" data-act="new">${I.plus}${S.tab === 'i' ? 'Nova receita' : 'Nova conta'}</button></div>
      ${listHTML(k)}${items(k).length ? `<button class="linkbtn" data-act="clear" data-scope="month">Limpar este mês</button>` : ''}</section><aside class="side">${donutHTML(k)}${upcomingHTML(k)}</aside></div>`;
  $('#app').innerHTML = headerHTML(k, t) + `<div class="wrap main">${statsHTML(t)}${empty ? '<div style="margin-top:22px">' + body + '</div>' : body}</div>` +
    (empty ? '' : `<button class="fab" data-act="new" aria-label="Adicionar">${I.plus}</button>`) +
    (storageOk ? '' : '<div class="wrap"><p class="err-text">Seu navegador está bloqueando o armazenamento local. Ative o armazenamento ou conecte a sincronização para não perder dados.</p></div>');
}

/* ───────────────────────── edição inline do orçado ───────────────────────── */
function editPlanned(id) {
  const btn = $(`[data-plan="${id}"]`);
  const it = findItem(S.key, id);
  if (!btn || !it) return;
  const inp = document.createElement('input');
  inp.className = 'inline-input'; inp.inputMode = 'decimal'; inp.placeholder = '0,00';
  inp.value = it.planned ? toInput(it.planned) : '';
  inp.setAttribute('aria-label', `Orçado de ${it.name}`);
  btn.replaceWith(inp); inp.focus(); inp.select(); S.editing = true;
  let done = false;
  const finish = (commit, dir = 0, lazy = false) => {
    if (done) return; done = true; S.editing = false;
    if (commit) {
      const c = parseMoney(inp.value || '0'), cur = findItem(S.key, id);
      if (cur && !isNaN(c) && Math.max(c, 0) !== cur.planned) { cur.planned = Math.max(c, 0); cur.u = now(); followPlanned(cur); persist(); }
    }
    if (lazy) { // blur por clique em outro botão: re-renderiza só depois do clique, senão ele se perde
      const go = () => { clearTimeout(t); render(); };
      const t = setTimeout(go, 700);
      document.addEventListener('pointerup', () => setTimeout(go, 0), { once: true });
      return;
    }
    render();
    if (dir) {
      const ids = $$('[data-plan]').map(b => b.dataset.plan), i = ids.indexOf(id) + dir;
      if (ids[i]) editPlanned(ids[i]);
    }
  };
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); finish(true, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Escape') finish(false);
  });
  inp.addEventListener('blur', () => finish(true, 0, true));
}

/* ───────────────────────── sheet: conta / configurações ───────────────────────── */
function closeSheet() {
  if (S.sheet?.type === 'settings' && sbEnabled && !session) { try { localStorage.setItem(KEY_SKIP, '1'); } catch (e) { /* ignore */ } }
  const pend = pendingEntry(), sid = S.sheet?.id, key = S.key;
  if (pend) toast(`Valor ${money(pend.amount)} não foi lançado`, { label: 'Lançar', ms: 9000, undo: () => { const it = findItem(key, sid); if (it) { addEntry(key, it, { ...pend, date: pend.date || defaultDate(key, it) }); render(); } } });
  S.sheet = null; $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; if (S.dirty) render(); }
function openSheet(sh) { S.sheet = sh; renderSheet(); document.body.style.overflow = 'hidden'; }

function summaryHTML(it) {
  const inc = it.kind === 'i', a = actual(it), r = it.planned - a;
  const rl = inc ? (r < 0 ? 'Recebido a mais' : 'A receber') : (r < 0 ? 'Acima do orçado' : 'Disponível');
  return `<div class="three"><div><span class="lbl">${inc ? 'Recebido' : 'Realizado'}</span><b>${money(a)}</b></div><div><span class="lbl">Orçado</span><b>${money(it.planned)}</b></div><div><span class="lbl">${rl}</span><b class="${inc ? (r < 0 ? 'pos' : '') : (r < 0 ? 'neg' : 'pos')}">${money(Math.abs(r))}</b></div></div>
    ${bar(pct(a, it.planned), !inc && a > it.planned && it.planned > 0 ? 'over' : '')}
    ${inc && a > 0 && r > 0 ? `<button class="btn wide" data-act="rest" style="margin-top:10px">Lançar o restante (${money(r)})</button>` : ''}
    <button class="btn wide ${it.paid ? 'paid' : ''}" data-act="check" data-id="${it.id}">${I.check}${it.paid ? (inc ? 'Recebido' : 'Pago') + ' · desmarcar' : (inc ? 'Marcar como recebido' : 'Marcar como pago')}</button>`;
}
function entriesHTML(it) {
  const list = entriesOf(it).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (!list.length) return '<p class="muted" style="margin-top:10px">Nenhum lançamento ainda. Use o campo acima ou marque como pago para lançar o valor orçado.</p>';
  return `<ul class="entries">${list.map(e => `<li data-eid="${e.id}">
    <input class="d" type="date" data-ef="date" value="${esc(e.date)}" aria-label="Data">
    <input class="n" type="text" data-ef="note" value="${esc(e.note)}" placeholder="Observação" aria-label="Observação">
    <input class="a amount" type="text" inputmode="decimal" data-ef="amount" value="${toInput(e.amount)}" aria-label="Valor">
    <button class="x" data-act="del-entry" data-eid="${e.id}" aria-label="Excluir lançamento">${I.x}</button></li>`).join('')}</ul>`;
}
function detailsHTML(it, isNew) {
  const inc = it.kind === 'i', cats = liveCats();
  return `<div class="fields">
    <div class="fld full"><label for="f-name">Nome</label><input id="f-name" type="text" data-f="name" value="${esc(it.name)}" placeholder="${inc ? 'Ex.: Salário' : 'Ex.: Aluguel'}" autocomplete="off" ${isNew ? 'autofocus' : ''}></div>
    ${inc ? '' : `<div class="fld full"><label for="f-cat">Categoria</label><select id="f-cat" data-f="cat">${cats.map(c => `<option value="${c.id}" ${c.id === it.cat ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')}<option value="__new">＋ Nova categoria…</option></select>
      <div class="newcat" id="newcat"><input type="text" data-f="ncicon" value="📦" maxlength="4" aria-label="Ícone"><input type="text" data-f="ncname" placeholder="Nome da categoria" aria-label="Nome da categoria"></div></div>`}
    <div class="fld"><label for="f-planned">Valor orçado</label><input id="f-planned" class="amount" type="text" inputmode="decimal" data-f="planned" value="${it.planned ? toInput(it.planned) : ''}" placeholder="0,00"></div>
    <div class="fld"><label for="f-day">${inc ? 'Dia previsto' : 'Dia do vencimento'}</label><input id="f-day" type="number" min="1" max="31" inputmode="numeric" data-f="day" value="${it.day || ''}" placeholder="—"></div>
  </div>`;
}

function renderSheet() {
  const sh = S.sheet; if (!sh) return;
  const root = $('#sheet-root');
  if (sh.type === 'settings') { root.innerHTML = settingsHTML(); return; }
  const k = S.key, isNew = sh.mode === 'new';
  const it = isNew ? sh.draft : findItem(k, sh.id);
  if (!it) return closeSheet();
  const inc = it.kind === 'i', { name } = monthName(k);
  root.innerHTML = `<div class="overlay" data-act="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-title">
    <div class="sh-head"><div><div class="eyebrow">${inc ? 'Receita' : 'Despesa'} · ${name}</div><h2 id="sh-title">${isNew ? (inc ? 'Nova receita' : 'Nova conta') : esc(it.name)}</h2></div><button class="icon-btn" data-act="close" aria-label="Fechar">${I.x}</button></div>
    ${isNew ? '' : `<div class="sh-sum" id="sh-sum">${summaryHTML(it)}</div>
    <div class="sh-sec"><h3>Lançamentos do ${inc ? 'recebido' : 'realizado'}</h3>
      <form class="entry-form" data-form="entry" autocomplete="off">
        <input class="amount" type="text" inputmode="decimal" name="amount" placeholder="Valor (ex.: 150,00)" aria-label="Valor" required>
        <input type="date" name="date" value="${defaultDate(k, it)}" aria-label="Data">
        <input class="note" type="text" name="note" placeholder="Observação (opcional)" aria-label="Observação">
        <button class="btn primary" type="submit">${I.plus}Lançar</button>
      </form><div id="sh-entries">${entriesHTML(it)}</div></div>`}
    <div class="sh-sec"><h3>Detalhes</h3>${detailsHTML(it, isNew)}</div>
    <div class="sh-foot">${isNew ? '<button class="btn" data-act="close">Cancelar</button><div class="right"><button class="btn" data-act="save-more">Salvar e adicionar outra</button><button class="btn primary" data-act="save">Salvar</button></div>'
      : '<button class="btn danger" data-act="del-item">Excluir conta</button><button class="btn primary" data-act="done">Concluir</button>'}</div>
  </div></div>`;
  if (isNew) setTimeout(() => $('#f-name')?.focus(), 30); else if (!sh.noFocus) setTimeout(() => $('.entry-form input[name=amount]')?.focus(), 30);
}
const refreshSheetParts = it => {
  const s = $('#sh-sum'); if (s) s.innerHTML = summaryHTML(it);
  const e = $('#sh-entries'); if (e) e.innerHTML = entriesHTML(it);
  const h = $('#sh-title'); if (h) h.textContent = it.name;
};

function readDetails() {
  const g = n => $(`[data-f="${n}"]`, $('#sheet-root'));
  const name = g('name').value.trim();
  const planned = parseMoney(g('planned').value || '0');
  const day = parseInt(g('day').value, 10);
  let cat = g('cat')?.value;
  if (cat === '__new') {
    const nn = g('ncname').value.trim();
    if (!nn) return { name, catPending: true };
    cat = addCat(nn, g('ncicon').value.trim());
  }
  return { name, cat, planned: isNaN(planned) ? 0 : Math.max(planned, 0), day: day >= 1 && day <= 31 ? day : null };
}
function saveNew(more) {
  const sh = S.sheet, d = readDetails();
  if (!d.name) { $('#f-name').focus(); $('#f-name').style.borderColor = 'var(--neg)'; return; }
  if (d.catPending) { $('[data-f=ncname]').focus(); return; }
  addItem(S.key, sh.draft.kind, d);
  render();
  if (more) { sh.draft = { kind: sh.draft.kind, name: '', cat: d.cat, planned: 0, day: null }; renderSheet(); toast(`“${d.name}” adicionada`, { ms: 1800 }); }
  else closeSheet();
}

/* configurações / sync ----------------------------------------------------- */
function fmtAgo(ts) {
  if (!ts) return '';
  const s = Math.round((now() - ts) / 1000);
  return s < 10 ? 'agora' : s < 60 ? `há ${s}s` : s < 3600 ? `há ${Math.round(s / 60)} min` : `às ${new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}
function settingsHTML(msg = '') {
  const st = S.sync;
  let block;
  if (!sbEnabled) {
    block = '<p class="note-box" style="margin-top:0">A sincronização com o Supabase ainda não foi configurada neste site. Por enquanto os dados ficam só neste aparelho — use o backup abaixo para não perdê-los.</p>';
  } else if (!session) {
    block = `<p class="muted" style="margin-bottom:12px">Entre com seu e-mail e senha para manter celular e computador iguais.</p>
      <form data-form="login" class="login">
        <div class="fld"><label for="lg-email">E-mail</label><input id="lg-email" type="email" name="email" value="${esc(S.lastEmail || '')}" autocomplete="username" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" required></div>
        <div class="fld"><label for="lg-pass">Senha</label><input id="lg-pass" type="password" name="password" autocomplete="current-password" required></div>
        <button class="btn primary wide" type="submit">Entrar</button>
      </form>${S.authErr ? `<p class="err-text">${esc(S.authErr)}</p>` : ''}`;
  } else {
    const stateTxt = { ok: `Sincronizado ${fmtAgo(st.at)}`, busy: 'Sincronizando…', err: st.err || 'Erro ao sincronizar', offline: 'Sem conexão — as alterações ficam salvas no aparelho e sobem quando voltar.' }[st.status] || 'Aguardando sincronização';
    block = `<div class="sync-state ${st.status === 'ok' ? 'ok' : st.status === 'busy' ? 'busy' : 'err'}"><i></i><span>${esc(stateTxt)}</span></div>
      <p class="muted">Conectado como <b>${esc(session.user.email)}</b></p>
      <div class="kv"><button class="btn" data-act="sync-now">Sincronizar agora</button><button class="btn danger" data-act="logout">Sair</button></div>`;
  }
  return `<div class="overlay" data-act="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-title">
    <div class="sh-head"><div><div class="eyebrow">Configurações</div><h2 id="sh-title">Sincronização e backup</h2></div><button class="icon-btn" data-act="close" aria-label="Fechar">${I.x}</button></div>
    <div class="sh-sec"><h3>Sincronizar celular e computador</h3>${block}${msg ? `<p class="ok-text">${esc(msg)}</p>` : ''}</div>
    <div class="sh-sec"><h3>Limpar dados</h3>
      <div class="kv" style="margin-top:0"><button class="btn danger" data-act="clear" data-scope="month" ${items(S.key).length ? '' : 'disabled'}>Limpar ${monthName(S.key).name} (${items(S.key).length})</button><button class="btn danger" data-act="clear" data-scope="all" ${Object.keys(doc.months).some(m => items(m).length) ? '' : 'disabled'}>Apagar tudo</button></div>
      <p class="muted" style="margin-top:8px">Apaga contas e lançamentos${canSync() ? ' também nos outros aparelhos' : ''}. Você pode desfazer logo depois.</p></div>
    <div class="sh-sec"><h3>Backup</h3><div class="kv" style="margin-top:0"><button class="btn" data-act="export">Exportar backup (.json)</button><button class="btn" data-act="import">Importar backup</button><input type="file" id="import-file" accept="application/json,.json" hidden></div></div>
    <div class="sh-foot"><span class="muted">Dados salvos neste aparelho${canSync() ? ' e no Supabase' : ''}.</span><button class="btn primary" data-act="close">Fechar</button></div></div></div>`;
}

/* ───────────────────────── sincronização (Supabase: login + tabela `budgets`) ───────────────────────── */
const CFG = window.DESP_CONFIG || {};
const SB_URL = String(CFG.supabaseUrl || '').trim().replace(/\/+$/, '');
const SB_KEY = String(CFG.supabaseAnonKey || '').trim();
const sbEnabled = /^https:\/\//.test(SB_URL) && !!SB_KEY;
let session = (() => { try { return JSON.parse(localStorage.getItem(KEY_SB)) || null; } catch (e) { return null; } })();
const saveSession = () => { try { session ? localStorage.setItem(KEY_SB, JSON.stringify(session)) : localStorage.removeItem(KEY_SB); } catch (e) { /* ignore */ } };
const canSync = () => sbEnabled && !!session;
let syncBusy = false, syncAgain = false, pushTimer = null;

class SyncError extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }

async function authCall(path, body) {
  try {
    return await fetch(`${SB_URL}/auth/v1/${path}`, { method: 'POST', cache: 'no-store', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { throw new SyncError('offline', 'Sem conexão'); }
}
function adoptSession(j) {
  session = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(now() / 1000) + (j.expires_in || 3600), user: { id: j.user.id, email: j.user.email } };
  saveSession();
}
async function login(email, password) {
  const r = await authCall('token?grant_type=password', { email, password });
  if (r.status === 429) throw new SyncError('rate', 'Muitas tentativas. Aguarde um pouco e tente de novo.');
  if (r.status === 400 || r.status === 401) {
    const j = await r.json().catch(() => ({}));
    throw new SyncError('auth', j.error_code === 'email_not_confirmed' ? 'E-mail ainda não confirmado no Supabase.' : 'E-mail ou senha incorretos.');
  }
  if (!r.ok) throw new SyncError('http', `Erro ao entrar (${r.status}).`);
  adoptSession(await r.json());
}
async function ensureToken(force = false) {
  if (!session) throw new SyncError('auth', 'Entre para sincronizar.');
  if (!force && session.expires_at - 60 > now() / 1000) return;
  const r = await authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
  if (r.status >= 400 && r.status < 500) { session = null; saveSession(); throw new SyncError('auth', 'Sessão expirada. Entre de novo.'); }
  if (!r.ok) throw new SyncError('http', `Erro de sessão (${r.status}).`);
  adoptSession(await r.json());
}
async function rest(path, opts = {}, retry = true) {
  await ensureToken();
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/${path}`, { ...opts, cache: 'no-store', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json', ...opts.headers } });
  } catch (e) { throw new SyncError('offline', 'Sem conexão'); }
  if (r.status === 401 && retry) { await ensureToken(true); return rest(path, opts, false); }
  if (r.status === 401) { session = null; saveSession(); throw new SyncError('auth', 'Sessão expirada. Entre de novo.'); }
  return r;
}
function httpErr(r) {
  if (r.status === 404) return new SyncError('http', 'Tabela “budgets” não encontrada no Supabase. Rode o SQL de supabase/setup.sql.');
  if (r.status === 403) return new SyncError('http', 'Sem permissão na tabela. Rode o SQL de supabase/setup.sql.');
  return new SyncError('http', `Erro do Supabase (${r.status}).`);
}
/* um ciclo: baixa → mescla → grava com trava otimista (version). Se outro aparelho gravou no meio, repete. */
async function syncOnce() {
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await rest('budgets?select=data,version&limit=1');
    if (!r.ok) throw httpErr(r);
    const row = (await r.json())[0] || null;
    const remote = row ? normalize(row.data) : null;
    const merged = remote ? mergeDocs(doc, remote) : doc, fixed = reconcileAuto(merged), mStr = canon(merged);
    if (fixed || mStr !== canon(doc)) { doc = merged; saveLocal(); render(); }
    if (row && mStr === canon(remote)) return;
    const data = JSON.parse(mStr), rep = { Prefer: 'return=representation' };
    const w = row
      ? await rest(`budgets?user_id=eq.${session.user.id}&version=eq.${row.version}`, { method: 'PATCH', headers: rep, body: JSON.stringify({ data, version: row.version + 1 }) })
      : await rest('budgets', { method: 'POST', headers: rep, body: JSON.stringify({ user_id: session.user.id, data, version: 1 }) });
    if (w.status === 409) continue;
    if (!w.ok) throw httpErr(w);
    if (row && !(await w.json()).length) continue;
    return;
  }
  throw new SyncError('http', 'Conflito ao sincronizar. Tente de novo.');
}
function setSync(status, err = null) {
  S.sync = { status, err, at: status === 'ok' ? now() : S.sync.at };
  updatePill();
  if (S.sheet?.type === 'settings' && !(status === 'busy' && $('[data-form=login]'))) $('#sheet-root').innerHTML = settingsHTML();
}
async function syncNow() {
  if (!canSync()) return;
  if (syncBusy) { syncAgain = true; return; }
  syncBusy = true; setSync('busy');
  try {
    await syncOnce();
    setSync('ok');
  } catch (e) {
    if (e instanceof SyncError) {
      if (e.kind === 'auth') { S.authErr = e.message; if (!S.sheet) toast(`${e.message} Toque em “Entrar para sincronizar”.`, { ms: 8000 }); }
      setSync(e.kind === 'offline' ? 'offline' : 'err', e.message);
    } else { console.error(e); setSync('err', 'Erro inesperado ao sincronizar.'); }
  } finally {
    syncBusy = false;
    if (syncAgain) { syncAgain = false; schedulePush(400); }
  }
}
function schedulePush(ms = 1500) {
  if (!canSync()) return;
  clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, ms);
}

/* ───────────────────────── eventos ───────────────────────── */
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id, k = S.key;
  if (act === 'overlay') { if (e.target === el) closeSheet(); return; }
  switch (act) {
    case 'prev': S.key = addMonths(k, -1); render(); break;
    case 'next': S.key = addMonths(k, 1); render(); break;
    case 'today': S.key = curKey(); render(); break;
    case 'tab': S.tab = el.dataset.tab; render(); break;
    case 'plan': editPlanned(el.dataset.plan); break;
    case 'check': {
      const it = findItem(k, id); if (!it) break;
      const inSheet = S.sheet?.id === id;
      if (!it.paid && inSheet && commitPending(k, it)) { // marcou pago com valor digitado: lança o valor e conta no total
        if (!it.paid) { it.paid = true; it.u = now(); persist(); }
      } else if (!it.paid && it.planned <= 0 && !entriesOf(it).length) { // sem orçado e sem valor: pede o valor em vez de marcar R$ 0
        if (inSheet) $('.entry-form input[name=amount]')?.focus(); else openSheet({ type: 'item', mode: 'edit', id });
        toast('Digite o valor pago e toque em “Lançar”.', { ms: 4000 });
        break;
      } else setPaid(k, it, !it.paid);
      render();
      if (inSheet) refreshSheetParts(it);
      break;
    }
    case 'open': { const it = findItem(k, id); if (it) openSheet({ type: 'item', mode: 'edit', id }); break; }
    case 'new': { const kind = el.dataset.kind || S.tab; openSheet({ type: 'item', mode: 'new', draft: { kind, name: '', cat: kind === 'e' ? 'moradia' : null, planned: 0, day: null } }); break; }
    case 'close': closeSheet(); break;
    case 'done': { const it = findItem(k, S.sheet?.id); if (it) commitPending(k, it); closeSheet(); render(); break; }
    case 'save': saveNew(false); break;
    case 'save-more': saveNew(true); break;
    case 'del-item': { const sid = S.sheet.id; const f = $('.entry-form'); if (f) f.amount.value = ''; closeSheet(); delItem(k, sid); render(); break; }
    case 'del-entry': {
      const it = findItem(k, S.sheet?.id); const en = it?.entries.find(x => x.id === el.dataset.eid);
      if (en) { en.del = true; en.u = now(); persist(); refreshSheetParts(it); render(); }
      break;
    }
    case 'copy': {
      const made = copyMonth(el.dataset.from, k); render();
      toast(`${made.length} itens copiados de ${monthName(el.dataset.from).name}`, { undo: () => { for (const c of made) { c.del = true; c.u = now(); } persist(); render(); } });
      break;
    }
    case 'clear': {
      if (el.dataset.armed !== '1') { // confirmação em 2 toques
        el.dataset.armed = '1'; el.dataset.orig = el.textContent; el.textContent = 'Toque de novo para apagar';
        setTimeout(() => { if (el.isConnected) { el.dataset.armed = ''; el.textContent = el.dataset.orig; } }, 4000);
        break;
      }
      const hit = clearItems(el.dataset.scope === 'all' ? Object.keys(doc.months) : [k]);
      render();
      if (S.sheet?.type === 'settings') $('#sheet-root').innerHTML = settingsHTML();
      toast(`${hit.length} ${hit.length === 1 ? 'item apagado' : 'itens apagados'}`, { undo: () => { for (const it of hit) { it.del = false; it.u = now(); } persist(); render(); if (S.sheet?.type === 'settings') $('#sheet-root').innerHTML = settingsHTML(); }, ms: 10000 });
      break;
    }
    case 'rest': {
      const it = findItem(k, S.sheet?.id); if (!it) break;
      const r = it.planned - entriesOf(it).filter(e => !e.auto).reduce((t, e) => t + e.amount, 0);
      if (r > 0) { addEntry(k, it, { amount: r, date: defaultDate(k, it), note: 'Restante' }); refreshSheetParts(it); render(); }
      break;
    }
    case 'blank': ensureMonth(k).started = true; persist(); render(); break;
    case 'settings': openSheet({ type: 'settings' }); break;
    case 'sync-now': syncNow(); break;
    case 'logout': {
      const tok = session?.access_token;
      if (tok) fetch(`${SB_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok } }).catch(() => {});
      session = null; saveSession(); S.sync = { status: 'off', at: null, err: null }; S.authErr = null; updatePill();
      $('#sheet-root').innerHTML = settingsHTML('Você saiu. Os dados continuam neste aparelho.');
      break;
    }
    case 'export': download(`desp-backup-${isoDay(new Date())}.json`, JSON.stringify(doc, null, 1)); break;
    case 'import': $('#import-file').click(); break;
  }
});

document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.form === 'entry') {
    const it = findItem(S.key, S.sheet?.id); if (!it) return;
    const amount = parseMoney(f.amount.value);
    if (isNaN(amount) || amount === 0) { f.amount.focus(); f.amount.style.borderColor = 'var(--neg)'; return; }
    addEntry(S.key, it, { amount, date: f.date.value || defaultDate(S.key, it), note: f.note.value.trim() });
    refreshSheetParts(it); render();
    f.amount.value = ''; f.note.value = ''; f.amount.style.borderColor = ''; f.amount.focus();
  } else if (f.dataset.form === 'login') {
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Entrando…';
    S.lastEmail = f.email.value.trim();
    try {
      await login(S.lastEmail, f.password.value);
      S.authErr = null; await syncNow();
      $('#sheet-root').innerHTML = settingsHTML(S.sync.status === 'ok' ? 'Conectado! Seus dados estão sincronizados.' : '');
    } catch (err) {
      S.authErr = err instanceof SyncError ? err.message : 'Não foi possível entrar.';
      $('#sheet-root').innerHTML = settingsHTML();
    }
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'import-file' && t.files[0]) {
    t.files[0].text().then(txt => {
      try {
        const inc = JSON.parse(txt);
        if (!inc || typeof inc.months !== 'object') throw new Error('formato');
        doc = mergeDocs(doc, normalize(inc)); persist(); render(); toast('Backup importado e mesclado');
      } catch (err) { toast('Arquivo inválido'); }
    });
    return;
  }
  if (t.dataset.f === 'cat') { $('#newcat')?.classList.toggle('on', t.value === '__new'); if (t.value === '__new') $('[data-f=ncname]').focus(); }
  if (t.dataset.ef) {
    const it = findItem(S.key, S.sheet?.id), en = it?.entries.find(x => x.id === t.closest('li').dataset.eid); if (!en) return;
    const f = t.dataset.ef;
    if (f === 'amount') { const c = parseMoney(t.value); if (isNaN(c)) { t.value = toInput(en.amount); return; } en.amount = c; t.value = toInput(c); }
    else en[f] = t.value;
    en.auto = false; en.u = now(); persist(); refreshSheetParts(it); render();
    return;
  }
  if (t.dataset.f && S.sheet?.mode === 'edit') {
    const it = findItem(S.key, S.sheet.id); if (!it) return;
    const d = readDetails();
    if (d.catPending || !d.name) { if (!d.name) t.value = it.name; return; }
    const madeCat = it.kind === 'e' && $('[data-f=cat]').value === '__new';
    Object.assign(it, { name: d.name, planned: d.planned, day: d.day }); if (it.kind === 'e') it.cat = d.cat;
    it.u = now(); followPlanned(it); persist(); refreshSheetParts(it); render();
    if (t.dataset.f === 'planned') t.value = d.planned ? toInput(d.planned) : '';
    if (madeCat) { S.sheet.noFocus = true; renderSheet(); }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.sheet && !S.editing) closeSheet();
  if (e.key === 'Enter' && S.sheet?.mode === 'new' && e.target.matches('[data-f]') && e.target.tagName === 'INPUT') { e.preventDefault(); saveNew(e.shiftKey); }
});

/* ───────────────────────── boot ───────────────────────── */
function boot() {
  try { localStorage.removeItem('desp:sync:v1'); } catch (e) { /* legado (Gist) */ }
  if (reconcileAuto(doc)) saveLocal();
  render();
  syncNow();
  if (sbEnabled && !session && !localStorage.getItem(KEY_SKIP)) setTimeout(() => !S.sheet && openSheet({ type: 'settings' }), 350);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => { if (canSync()) setSync('offline', 'Sem conexão'); });
  setInterval(() => { if (!document.hidden && !S.editing) syncNow(); }, 60000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
})();
