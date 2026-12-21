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
