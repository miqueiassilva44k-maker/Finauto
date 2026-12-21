// =========================================================
// FinAuto — lógica principal (parte 1 de 2)
// =========================================================
const STORAGE_KEY = 'finauto_planilha_v1';
const PROFILE_KEY = 'finauto_profile_name';
const LAST_BACKUP_KEY = 'finauto_last_backup';
const SCHEMA_VERSION = 2;

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
function addMonths(monthKey, offset) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function lastDayOfMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${nomes[m - 1]}/${y}`;
}
function formatBRL(val) {
  return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function safeDateForMonth(monthKey, day) {
  const max = lastDayOfMonth(monthKey);
  return `${monthKey}-${String(Math.min(Math.max(1, day), max)).padStart(2, '0')}`;
}
function slugify(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const defaultState = () => {
  const cur = getCurrentMonthKey();
  return {
    _version: SCHEMA_VERSION,
    transactions: [
      { id: 't1', date: `${cur}-05`, desc: 'Salário Mensal', category: 'Salário', type: 'receita', method: 'Pix', amount: 5800 },
      { id: 't2', date: `${cur}-06`, desc: 'Aluguel Apartamento', category: 'Moradia', type: 'despesa', method: 'Pix', amount: 1600 },
      { id: 't3', date: `${cur}-08`, desc: 'Supermercado Assaí', category: 'Alimentação', type: 'despesa', method: 'Débito', amount: 680.50 },
      { id: 't4', date: `${cur}-10`, desc: 'Uber Centro', category: 'Transporte', type: 'despesa', method: 'Crédito', amount: 32.90 }
    ],
    recorrentes: [
      { id: 'r1', desc: 'Salário Mensal', category: 'Salário', type: 'receita', amount: 5800 },
      { id: 'r2', desc: 'Aluguel', category: 'Moradia', type: 'despesa', amount: 1600 }
    ],
    metas: { 'Moradia': 1900, 'Alimentação': 1000, 'Transporte': 350, 'Lazer': 400, 'Assinaturas': 150, 'Compras': 500 },
    regras: [
      { keyword: 'UBER', category: 'Transporte' },
      { keyword: 'IFOOD', category: 'Alimentação' },
      { keyword: 'ALUGUEL', category: 'Moradia' },
      { keyword: 'NETFLIX', category: 'Assinaturas' },
      { keyword: 'SALARIO', category: 'Salário' },
      { keyword: 'SALÁRIO', category: 'Salário' }
    ],
    ativos: [
      { id: 'a1', nome: 'Reserva de Emergência', valor: 18500 }
    ]
  };
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed._version || parsed._version < SCHEMA_VERSION) {
      return { ...defaultState(), ...parsed, _version: SCHEMA_VERSION };
    }
    return parsed;
  } catch (e) { return defaultState(); }
}
let state = loadState();
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

let lastUndo = null;
function pushUndo(snapshot, label) { lastUndo = { snapshot: JSON.parse(JSON.stringify(snapshot)), label }; }
function undoLastAction() {
  if (!lastUndo) return;
  state = lastUndo.snapshot;
  saveState();
  showToast(`Desfeito: ${lastUndo.label}`);
  lastUndo = null;
  document.getElementById('toast-undo').classList.add('hidden');
  renderAll();
}
function showToast(msg, allowUndo = false) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-undo').classList.toggle('hidden', !allowUndo);
  toast.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add('hidden'), allowUndo ? 6000 : 3200);
}
// =========================================================
// PERFIL E BACKUP
// =========================================================
function getProfileName() { return localStorage.getItem(PROFILE_KEY) || ''; }
function setProfileName(name) { localStorage.setItem(PROFILE_KEY, name); renderProfileName(); }
function renderProfileName() {
  const label = document.getElementById('profile-name-label');
  if (label) label.textContent = getProfileName() || 'Sem nome';
}
function editProfileName() {
  const next = prompt('Nome do perfil:', getProfileName());
  if (next === null) return;
  setProfileName(next.trim());
  showToast('Nome do perfil atualizado!');
}
function formatDateTimeBR(d) {
  const dt = d instanceof Date ? d : new Date(d);
  return dt.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function renderLastBackup() {
  const el = document.getElementById('last-backup-label');
  if (!el) return;
  const raw = localStorage.getItem(LAST_BACKUP_KEY);
  el.textContent = raw ? `Último backup: ${formatDateTimeBR(raw)}` : 'Nenhum backup exportado ainda';
}
function exportBackup() {
  const payload = { app: 'FinAuto', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), profileName: getProfileName() || null, state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finauto_backup_${slugify(getProfileName()) || 'perfil'}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
  renderLastBackup();
  showToast('Backup exportado!');
}
function validateBackup(obj) {
  if (!obj || typeof obj !== 'object') return 'Arquivo inválido.';
  if (obj.app && obj.app !== 'FinAuto') return 'Não parece ser backup do FinAuto.';
  const s = obj.state || obj;
  if (!Array.isArray(s.transactions)) return 'Sem lançamentos.';
  if (!Array.isArray(s.recorrentes)) return 'Sem recorrentes.';
  if (!s.metas) return 'Sem metas.';
  if (!Array.isArray(s.regras)) return 'Sem regras.';
  if (!Array.isArray(s.ativos)) return 'Sem ativos.';
  return null;
}
function importBackup() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const err = validateBackup(parsed);
        if (err) { showToast('Importação falhou: ' + err); return; }
        const incoming = parsed.state || parsed;
        if (!confirm(`Importar backup com ${incoming.transactions.length} lançamentos? Substituirá seus dados atuais.`)) return;
        pushUndo(state, 'importação de backup');
        state = { ...defaultState(), ...incoming, _version: SCHEMA_VERSION };
        saveState();
        if (parsed.profileName) setProfileName(parsed.profileName);
        renderAll();
        showToast(`Backup importado (${incoming.transactions.length} lançamentos).`, true);
      } catch (e) { showToast('JSON inválido.'); }
    };
    reader.readAsText(file);
  };
  input.click();
}

// =========================================================
// NAVEGAÇÃO
// =========================================================
function switchTab(tabId) {
  ['dashboard','lancamentos','recorrentes','regras','patrimonio'].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tabId);
  });
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle('border-brand-600', isActive);
    btn.classList.toggle('text-brand-600', isActive);
    btn.classList.toggle('border-transparent', !isActive);
    btn.classList.toggle('text-slate-600', !isActive);
  });
  renderAll();
}
function initMonthFilters() {
  const cur = getCurrentMonthKey();
  const options = [];
  for (let i = -2; i <= 6; i++) options.push(addMonths(cur, i));
  const html = options.map(m => `<option value="${m}" ${m === cur ? 'selected' : ''}>${formatMonthLabel(m)}</option>`).join('');
  document.getElementById('month-filter').innerHTML = html;
  document.getElementById('month-filter-mobile').innerHTML = html;
}
function getSelectedMonth() { return document.getElementById('month-filter').value || getCurrentMonthKey(); }
function syncMonthFilter(val) { document.getElementById('month-filter').value = val; renderAll(); }

// =========================================================
// PARSER INTELIGENTE
// =========================================================
function detectCategory(text) {
  const upper = text.toUpperCase();
  for (const r of state.regras) {
    if (upper.includes(r.keyword.toUpperCase())) return r.category;
  }
  return 'Outros';
}
function parseSmartInput(raw, baseMonth) {
  const errors = [];
  const text = raw.trim();
  const parcelMatch = text.match(/(\d+)\s*(?:x|vezes)\b/i);
  const parcelas = parcelMatch ? Math.min(Math.max(parseInt(parcelMatch[1], 10), 1), 24) : 1;
  let day = new Date().getDate();
  const textSemParcela = text.replace(/(\d+)\s*(?:x|vezes)\b/ig, '');
  const dm = textSemParcela.match(/\bdia\s+(\d{1,2})\b/i);
  if (dm) day = parseInt(dm[1], 10);
  day = Math.min(Math.max(1, day), lastDayOfMonth(baseMonth));
  const cleanedForVal = textSemParcela.replace(/\bR\$\s*/gi, '').replace(/\bdia\s+\d{1,2}\b/gi, '');
  const valMatch = cleanedForVal.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  if (!valMatch) { errors.push('Não encontrei um valor. Ex: "Almoço 45,50 débito"'); return { errors }; }
  let valorStr = valMatch[1];
  if (valorStr.includes(',')) valorStr = valorStr.replace(/\./g, '').replace(',', '.');
  const totalAmount = parseFloat(valorStr);
  if (!isFinite(totalAmount) || totalAmount <= 0) { errors.push('Valor inválido.'); return { errors }; }
  let method = 'Pix';
  if (/cr[eé]dito|cart[aã]o/i.test(text)) method = 'Crédito';
  else if (/d[eé]bito/i.test(text)) method = 'Débito';
  else if (/dinheiro|esp[eé]cie/i.test(text)) method = 'Dinheiro';
  const category = detectCategory(text);
  const isReceita = /sal[aá]rio|recebi|freela|dividendos|reembolso|cashback|b[oô]nus/i.test(text) || category === 'Salário';
  const type = isReceita ? 'receita' : 'despesa';
  let desc = text.replace(valMatch[0], '').replace(/(\d+)\s*(?:x|vezes)\b/ig, '')
    .replace(/\b(cr[eé]dito|d[eé]bito|pix|dinheiro|esp[eé]cie|cart[aã]o|r\$)\b/ig, '')
    .replace(/\bdia\s+\d{1,2}\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  if (!desc) desc = category;
  desc = desc.charAt(0).toUpperCase() + desc.slice(1);
  return { errors, parcelas, day, totalAmount, method, category, type, desc };
}
document.getElementById('smart-input-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = document.getElementById('smart-input').value.trim();
  if (!raw) return;
  const baseMonth = getSelectedMonth();
  const result = parseSmartInput(raw, baseMonth);
  if (result.errors?.length) { showToast(result.errors[0]); return; }
  const { parcelas, day, totalAmount, method, category, type, desc } = result;
  const valorParcela = totalAmount / parcelas;
  pushUndo(state, 'lançamento adicionado');
  for (let i = 0; i < parcelas; i++) {
    const mKey = addMonths(baseMonth, i);
    state.transactions.push({
      id: 't_' + Date.now() + '_' + i,
      date: safeDateForMonth(mKey, day),
      desc: parcelas > 1 ? `${desc} (Parcela ${i + 1}/${parcelas})` : desc,
      category, type, method, amount: Number(valorParcela.toFixed(2))
    });
  }
  saveState();
  document.getElementById('smart-input').value = '';
  renderAll();
  showToast(parcelas > 1 ? `Lançado "${desc}" em ${parcelas}x de ${formatBRL(valorParcela)}` : `Lançado "${desc}" • ${formatBRL(totalAmount)}`, true);
});
// =========================================================
// RENDERIZAÇÃO GERAL
// =========================================================
let chartCategorias = null;
let chartProjecao = null;

function renderAll() {
  const month = getSelectedMonth();
  const monthTx = state.transactions.filter(t => t.date.startsWith(month));
  const receitas = monthTx.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0);
  const despesas = monthTx.filter(t => t.type === 'despesa').reduce((s, t) => s + t.amount, 0);
  const faturaCredito = monthTx.filter(t => t.type === 'despesa' && t.method === 'Crédito').reduce((s, t) => s + t.amount, 0);
  const nextMonth = addMonths(month, 1);
  const faturaNext = state.transactions.filter(t => t.date.startsWith(nextMonth) && t.type === 'despesa' && t.method === 'Crédito').reduce((s, t) => s + t.amount, 0);
  const saldo = receitas - despesas;
  const taxaPoupanca = receitas > 0 ? ((saldo / receitas) * 100).toFixed(0) : 0;
  const totalPatrimonio = state.ativos.reduce((s, a) => s + a.valor, 0);
  const custoBase = despesas > 0 ? despesas : 2500;
  const mesesSobrevivencia = (totalPatrimonio / custoBase).toFixed(1);

  document.getElementById('kpi-receitas').textContent = formatBRL(receitas);
  document.getElementById('kpi-despesas').textContent = formatBRL(despesas);
  document.getElementById('kpi-fatura').textContent = `Cartão: ${formatBRL(faturaCredito)} · Próx. mês: ${formatBRL(faturaNext)}`;
  const saldoEl = document.getElementById('kpi-saldo');
  saldoEl.textContent = formatBRL(saldo);
  saldoEl.className = `text-2xl font-bold mt-2 ${saldo >= 0 ? 'text-emerald-600' : 'text-rose-600'}`;
  document.getElementById('kpi-taxa-poupanca').textContent = `Taxa de poupança: ${taxaPoupanca}%`;
  document.getElementById('kpi-sobrevivencia').textContent = `${mesesSobrevivencia} meses`;

  const porCat = {};
  monthTx.filter(t => t.type === 'despesa').forEach(t => {
    porCat[t.category] = (porCat[t.category] || 0) + t.amount;
  });

  let alertMsg = `No mês de ${formatMonthLabel(month)}, seu saldo previsto é de ${formatBRL(saldo)}.`;
  const estouradas = Object.entries(state.metas).filter(([cat, lim]) => (porCat[cat] || 0) >= lim);
  if (estouradas.length > 0) alertMsg = `Atenção: você atingiu ou ultrapassou o limite em ${estouradas.map(e => e[0]).join(', ')}.`;
  else if (saldo > 0) alertMsg = `Ótimo trabalho! Você está poupando ${taxaPoupanca}% da sua renda este mês.`;
  document.getElementById('smart-alert-text').textContent = alertMsg;

  renderCharts(porCat, month);
  renderSemaforo(porCat);
  renderTransactions();
  renderRecorrentes();
  renderMetas();
  renderRegras();
  renderPatrimonio();
  renderProfileName();
  renderLastBackup();
  lucide.createIcons();
}

function renderCharts(porCat, currentMonth) {
  const labels = Object.keys(porCat);
  const data = Object.values(porCat);
  const ctx1 = document.getElementById('chart-categorias');
  if (chartCategorias) chartCategorias.destroy();
  chartCategorias = new Chart(ctx1, {
    type: 'doughnut',
    data: {
      labels: labels.length ? labels : ['Sem despesas'],
      datasets: [{ data: data.length ? data : [1], backgroundColor: ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#64748b'], borderWidth: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 12 } } } } }
  });

  const projLabels = [];
  const projValues = [];
  const fixoReceita = state.recorrentes.filter(r => r.type === 'receita').reduce((s, r) => s + r.amount, 0);
  const fixoDespesa = state.recorrentes.filter(r => r.type === 'despesa').reduce((s, r) => s + r.amount, 0);
  let acumulado = 0;
  for (let i = 0; i < 6; i++) {
    const m = addMonths(currentMonth, i);
    projLabels.push(formatMonthLabel(m));
    const txM = state.transactions.filter(t => t.date.startsWith(m));
    let recM = txM.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0);
    let despM = txM.filter(t => t.type === 'despesa').reduce((s, t) => s + t.amount, 0);
    if (i > 0 && recM === 0) recM = fixoReceita;
    if (i > 0 && despM < fixoDespesa) despM += fixoDespesa;
    acumulado += (recM - despM);
    projValues.push(Number(acumulado.toFixed(2)));
  }
  const ctx2 = document.getElementById('chart-projecao');
  if (chartProjecao) chartProjecao.destroy();
  chartProjecao = new Chart(ctx2, {
    type: 'line',
    data: { labels: projLabels, datasets: [{ label: 'Saldo Acumulado Projetado (R$)', data: projValues, borderColor: '#4f46e5', backgroundColor: 'rgba(99,102,241,0.1)', fill: true, tension: 0.35, pointRadius: 4, pointBackgroundColor: '#4f46e5' }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => 'R$ ' + v.toLocaleString('pt-BR') } } } }
  });
}

function renderSemaforo(porCat) {
  const container = document.getElementById('semaforo-container');
  container.innerHTML = Object.entries(state.metas).map(([cat, limite]) => {
    const gasto = porCat[cat] || 0;
    const realPct = limite > 0 ? Math.round((gasto / limite) * 100) : 0;
    const pct = Math.min(realPct, 100);
    let barColor = 'bg-emerald-500', badge = 'text-emerald-700 bg-emerald-50';
    if (realPct >= 100) { barColor = 'bg-rose-500'; badge = 'text-rose-700 bg-rose-50'; }
    else if (realPct >= 80) { barColor = 'bg-amber-500'; badge = 'text-amber-700 bg-amber-50'; }
    return `<div class="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70">
      <div class="flex items-center justify-between mb-1.5"><span class="text-sm font-semibold text-slate-800">${cat}</span><span class="text-xs font-bold px-2 py-0.5 rounded-full ${badge}">${realPct}%</span></div>
      <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${barColor} transition-all duration-500" style="width: ${pct}%"></div></div>
      <div class="flex justify-between text-xs text-slate-500 mt-1.5"><span>${formatBRL(gasto)} gastos</span><span>Meta: ${formatBRL(limite)}</span></div>
    </div>`;
  }).join('');
}
// =========================================================
// LANÇAMENTOS (tabela)
// =========================================================
function renderTransactions() {
  const month = getSelectedMonth();
  const q = (document.getElementById('search-tx').value || '').toLowerCase();
  const typeFilter = document.getElementById('filter-type').value;
  const list = state.transactions
    .filter(t => t.date.startsWith(month))
    .filter(t => typeFilter === 'todos' || t.type === typeFilter)
    .filter(t => t.desc.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));
  const body = document.getElementById('tx-table-body');
  const empty = document.getElementById('tx-empty');
  if (list.length === 0) { body.innerHTML = ''; empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  body.innerHTML = list.map(t => `
    <tr class="hover:bg-slate-50 transition">
      <td class="px-4 py-3 text-slate-500 whitespace-nowrap">${t.date.split('-').reverse().join('/')}</td>
      <td class="px-4 py-3 font-medium text-slate-900">${escapeHtml(t.desc)}</td>
      <td class="px-4 py-3"><span class="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-700">${escapeHtml(t.category)}</span></td>
      <td class="px-4 py-3 text-slate-600">${escapeHtml(t.method)}</td>
      <td class="px-4 py-3 text-right font-semibold whitespace-nowrap ${t.type === 'receita' ? 'text-emerald-600' : 'text-rose-600'}">${t.type === 'receita' ? '+' : '-'} ${formatBRL(t.amount)}</td>
      <td class="px-4 py-3 text-center whitespace-nowrap">
        <button onclick="deleteTx('${t.id}')" aria-label="Excluir" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
      </td>
    </tr>`).join('');
  lucide.createIcons();
}
function deleteTx(id) {
  pushUndo(state, 'lançamento excluído');
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState(); renderAll(); showToast('Lançamento removido.', true);
}

// =========================================================
// RECORRENTES
// =========================================================
function renderRecorrentes() {
  const container = document.getElementById('recorrentes-list');
  container.innerHTML = state.recorrentes.map(r => `
    <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between bg-slate-50/50">
      <div><p class="text-sm font-semibold text-slate-800">${escapeHtml(r.desc)}</p>
      <p class="text-xs text-slate-500">${escapeHtml(r.category)} • <span class="${r.type === 'receita' ? 'text-emerald-600' : 'text-rose-600'} font-medium">${formatBRL(r.amount)}</span></p></div>
      <button onclick="deleteRecorrente('${r.id}')" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
    </div>`).join('');
}
function addRecorrente(e) {
  e.preventDefault();
  const desc = document.getElementById('rec-desc').value.trim();
  const amount = parseFloat(document.getElementById('rec-valor').value);
  const type = document.getElementById('rec-tipo').value;
  const category = detectCategory(desc);
  pushUndo(state, 'recorrente adicionado');
  state.recorrentes.push({ id: 'r_' + Date.now(), desc, amount, type, category });
  saveState(); e.target.reset(); renderAll(); showToast('Item recorrente adicionado!', true);
}
function deleteRecorrente(id) {
  pushUndo(state, 'recorrente excluído');
  state.recorrentes = state.recorrentes.filter(r => r.id !== id);
  saveState(); renderAll(); showToast('Recorrente removido.', true);
}
function aplicarRecorrentesNoMes() {
  const month = getSelectedMonth();
  let count = 0;
  state.recorrentes.forEach(r => {
    const exists = state.transactions.some(t => t.date.startsWith(month) && t.desc === r.desc && t.method === 'Automático');
    if (!exists) {
      state.transactions.push({ id: 't_rec_' + Date.now() + '_' + count, date: safeDateForMonth(month, 1), desc: r.desc, category: r.category, type: r.type, method: 'Automático', amount: r.amount });
      count++;
    }
  });
  if (count > 0) pushUndo(state, 'recorrentes aplicados');
  saveState(); renderAll();
  showToast(count > 0 ? `${count} fixos aplicados em ${formatMonthLabel(month)}!` : 'Todos já lançados.', count > 0);
}

// =========================================================
// METAS
// =========================================================
function renderMetas() {
  const container = document.getElementById('metas-list');
  container.innerHTML = Object.entries(state.metas).map(([cat, val]) => `
    <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
      <span class="text-sm font-medium text-slate-800">${escapeHtml(cat)}</span>
      <div class="flex items-center gap-1.5">
        <span class="text-xs text-slate-500">R$</span>
        <input type="number" value="${val}" onchange="updateMeta('${escapeHtml(cat)}', this.value)" class="w-24 text-sm text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg" />
      </div>
    </div>`).join('');
}
function updateMeta(cat, val) {
  state.metas[cat] = Math.max(0, parseFloat(val) || 0);
  saveState(); renderAll(); showToast(`Meta de ${cat} atualizada!`);
}

// =========================================================
// REGRAS
// =========================================================
function renderRegras() {
  const container = document.getElementById('regras-list');
  container.innerHTML = state.regras.map((r, idx) => `
    <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
      <strong class="text-brand-700">${escapeHtml(r.keyword)}</strong> &rarr; ${escapeHtml(r.category)}
      <button onclick="deleteRegra(${idx})" class="ml-1 text-slate-400 hover:text-rose-600">&times;</button>
    </span>`).join('');
}
function addRegra(e) {
  e.preventDefault();
  const keyword = document.getElementById('regra-keyword').value.trim().toUpperCase();
  const category = document.getElementById('regra-categoria').value;
  state.regras.push({ keyword, category });
  saveState(); e.target.reset(); renderAll(); showToast(`Regra: ${keyword} → ${category}`);
}
function deleteRegra(idx) { state.regras.splice(idx, 1); saveState(); renderAll(); }

// =========================================================
// PATRIMÔNIO
// =========================================================
function renderPatrimonio() {
  const total = state.ativos.reduce((s, a) => s + a.valor, 0);
  document.getElementById('patrimonio-total').textContent = formatBRL(total);
  document.getElementById('ativos-list').innerHTML = state.ativos.map(a => `
    <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between">
      <div><p class="text-sm font-semibold text-slate-800">${escapeHtml(a.nome)}</p>
      <p class="text-lg font-bold text-emerald-600 mt-1">${formatBRL(a.valor)}</p></div>
      <button onclick="deleteAtivo('${a.id}')" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
    </div>`).join('');
}
function addAtivo(e) {
  e.preventDefault();
  const nome = document.getElementById('ativo-nome').value.trim();
  const valor = parseFloat(document.getElementById('ativo-valor').value);
  pushUndo(state, 'ativo adicionado');
  state.ativos.push({ id: 'a_' + Date.now(), nome, valor });
  saveState(); e.target.reset(); renderAll(); showToast('Ativo adicionado!', true);
}
function deleteAtivo(id) {
  pushUndo(state, 'ativo excluído');
  state.ativos = state.ativos.filter(a => a.id !== id);
  saveState(); renderAll(); showToast('Ativo removido.', true);
}

// =========================================================
// CSV, RESET E INICIALIZAÇÃO
// =========================================================
function exportCSV() {
  const header = ['Data','Descrição','Categoria','Tipo','Pagamento','Valor'];
  const rows = state.transactions.map(t => [t.date, `"${String(t.desc).replace(/"/g, '""')}"`, t.category, t.type, t.method, t.amount.toFixed(2).replace('.', ',')]);
  const csv = '\uFEFF' + [header.join(';'), ...rows.map(r => r.join(';'))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finauto_lancamentos_${getSelectedMonth()}.csv`;
  a.click(); URL.revokeObjectURL(url);
  showToast('CSV exportado!');
}
function resetState() {
  if (!confirm('Isso apagará seus dados e restaurará o exemplo. Continuar?')) return;
  pushUndo(state, 'reset aplicado');
  state = defaultState(); saveState(); renderAll();
  showToast('Dados restaurados.', true);
}

window.addEventListener('DOMContentLoaded', () => {
  initMonthFilters();
  renderAll();
});
