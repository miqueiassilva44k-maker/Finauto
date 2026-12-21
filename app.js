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
