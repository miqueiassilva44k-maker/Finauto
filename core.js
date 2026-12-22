const KEY='finauto_v4', PKEY='finauto_nm';
const curM=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const addM=(k,o)=>{const[y,m]=k.split('-').map(Number);const d=new Date(y,m-1+o,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const lastD=k=>{const[y,m]=k.split('-').map(Number);return new Date(y,m,0).getDate()};
const fML=k=>{const[y,m]=k.split('-').map(Number);return['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][m-1]+'/'+y};
const fBRL=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const safeD=(k,d)=>k+'-'+String(Math.min(Math.max(1,d),lastD(k))).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const defState=()=>{const c=curM();return{
 tx:[
  {id:'t1',d:c+'-05',desc:'Salário Mensal',cat:'Salário',tp:'receita',pg:'Pix',amt:5800},
  {id:'t2',d:c+'-06',desc:'Aluguel',cat:'Moradia',tp:'despesa',pg:'Pix',amt:1600},
  {id:'t3',d:c+'-08',desc:'Supermercado',cat:'Alimentação',tp:'despesa',pg:'Débito',amt:680.5},
  {id:'t4',d:c+'-10',desc:'Uber Centro',cat:'Transporte',tp:'despesa',pg:'Crédito',amt:32.9},
  {id:'t5',d:c+'-12',desc:'Netflix & Spotify',cat:'Assinaturas',tp:'despesa',pg:'Crédito',amt:79.8}
 ],
 rec:[
  {id:'r1',desc:'Salário Mensal',cat:'Salário',tp:'receita',amt:5800},
  {id:'r2',desc:'Aluguel',cat:'Moradia',tp:'despesa',amt:1600},
  {id:'r3',desc:'Internet Fibra',cat:'Moradia',tp:'despesa',amt:119.9}
 ],
 metas:{'Moradia':1900,'Alimentação':1000,'Transporte':350,'Lazer':400,'Assinaturas':150,'Compras':500,'Saúde':300},
 regras:[{k:'UBER',c:'Transporte'},{k:'IFOOD',c:'Alimentação'},{k:'MERCADO',c:'Alimentação'},{k:'ALUGUEL',c:'Moradia'},{k:'NETFLIX',c:'Assinaturas'},{k:'SALARIO',c:'Salário'},{k:'SALÁRIO',c:'Salário'}],
 ativos:[{id:'a1',nome:'Reserva Tesouro Selic',val:18500},{id:'a2',nome:'CDB 100% CDI',val:6200}]
}};

let state=(()=>{try{const r=localStorage.getItem(KEY);return r?JSON.parse(r):defState()}catch(e){return defState()}})();
const save=()=>localStorage.setItem(KEY,JSON.stringify(state));

function toast(m){const t=document.getElementById('toast');document.getElementById('tmsg').textContent=m;t.classList.remove('hidden');clearTimeout(window._t);window._t=setTimeout(()=>t.classList.add('hidden'),2800)}
function editName(){const n=prompt('Nome do perfil:',localStorage.getItem(PKEY)||'');if(n===null)return;localStorage.setItem(PKEY,n.trim());document.getElementById('pname').textContent=n.trim()||'Sem nome'}
function exportBkp(){const p={app:'FinAuto',name:localStorage.getItem(PKEY)||'',state};const b=new Blob([JSON.stringify(p,null,2)],{type:'application/json'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='finauto_backup_'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(u);toast('Backup JSON exportado!')}
function importBkp(){const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const p=JSON.parse(r.result);const s=p.state||p;if(!Array.isArray(s.tx)){toast('Backup inválido');return}if(!confirm('Importar backup? Substitui seus dados atuais.'))return;state={...defState(),...s};save();if(p.name){localStorage.setItem(PKEY,p.name);document.getElementById('pname').textContent=p.name}renderAll();toast('Backup importado!')}catch(e){toast('JSON inválido')}};r.readAsText(f)};i.click()}
function exportCSV(){const h=['Data','Descrição','Categoria','Tipo','Pagamento','Valor'];const rows=state.tx.map(t=>[t.d,'"'+String(t.desc).replace(/"/g,'""')+'"',t.cat,t.tp,t.pg,t.amt.toFixed(2).replace('.',',')]);const csv='\uFEFF'+[h.join(';'),...rows.map(r=>r.join(';'))].join('\n');const b=new Blob([csv],{type:'text/csv;charset=utf-8;'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='finauto_'+getM()+'.csv';a.click();URL.revokeObjectURL(u);toast('CSV exportado!')}
function resetAll(){if(!confirm('Restaurar dados de exemplo?'))return;state=defState();save();renderAll();toast('Dados restaurados!')}
function switchTab(t){['dash','tx','rec','reg','pat'].forEach(x=>document.getElementById('tab-'+x).classList.toggle('hidden',x!==t));document.querySelectorAll('.tab-btn').forEach(b=>{const a=b.dataset.tab===t;b.classList.toggle('border-brand-600',a);b.classList.toggle('text-brand-600',a);b.classList.toggle('border-transparent',!a);b.classList.toggle('text-slate-600',!a)});renderAll()}
function initMonths(){const c=curM(),o=[];for(let i=-2;i<=6;i++)o.push(addM(c,i));document.getElementById('month').innerHTML=o.map(m=>'<option value="'+m+'"'+(m===c?' selected':'')+'>'+fML(m)+'</option>').join('')}
const getM=()=>document.getElementById('month').value||curM();

function catRule(t){const u=t.toUpperCase();for(const r of state.regras)if(u.includes(r.k.toUpperCase()))return r.c;return 'Outros'}
function parseSmart(raw,base){const t=raw.trim();const pm=t.match(/(\d+)\s*(?:x|vezes)\b/i);const parc=pm?Math.min(Math.max(parseInt(pm[1],10),1),24):1;let day=new Date().getDate();const ts=t.replace(/(\d+)\s*(?:x|vezes)\b/ig,'');const dm=ts.match(/\bdia\s+(\d{1,2})\b/i);if(dm)day=parseInt(dm[1],10);day=Math.min(Math.max(1,day),lastD(base));const cv=ts.replace(/\bR\$\s*/gi,'').replace(/\bdia\s+\d{1,2}\b/gi,'');const vm=cv.match(/(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);if(!vm)return{err:'Informe um valor. Ex: Almoço 45,50'};let vs=vm[1];if(vs.includes(','))vs=vs.replace(/\./g,'').replace(',','.');const amt=parseFloat(vs);if(!isFinite(amt)||amt<=0)return{err:'Valor inválido'};let pg='Pix';if(/cr[eé]dito|cart[aã]o/i.test(t))pg='Crédito';else if(/d[eé]bito/i.test(t))pg='Débito';else if(/dinheiro/i.test(t))pg='Dinheiro';const cat=catRule(t);const rec=/sal[aá]rio|recebi|freela|dividendos|reembolso|cashback/i.test(t)||cat==='Salário';const tp=rec?'receita':'despesa';let desc=t.replace(vm[0],'').replace(/(\d+)\s*(?:x|vezes)\b/ig,'').replace(/\b(cr[eé]dito|d[eé]bito|pix|dinheiro|cart[aã]o|r\$)\b/ig,'').replace(/\bdia\s+\d{1,2}\b/gi,'').replace(/\s{2,}/g,' ').trim();if(!desc)desc=cat;desc=desc[0].toUpperCase()+desc.slice(1);return{parc,day,amt,pg,cat,tp,desc}}

document.addEventListener('submit',e=>{if(e.target.id!=='sform')return;e.preventDefault();const raw=document.getElementById('sin').value.trim();if(!raw)return;const base=getM();const r=parseSmart(raw,base);if(r.err){toast(r.err);return}const vp=r.amt/r.parc;for(let i=0;i<r.parc;i++){const mk=addM(base,i);state.tx.push({id:'t_'+Date.now()+'_'+i,d:safeD(mk,r.day),desc:r.parc>1?r.desc+' ('+(i+1)+'/'+r.parc+')':r.desc,cat:r.cat,tp:r.tp,pg:r.pg,amt:Number(vp.toFixed(2))})}save();document.getElementById('sin').value='';renderAll();toast(r.parc>1?'Lançado em '+r.parc+'x de '+fBRL(vp):'Lançado: '+r.desc+' '+fBRL(r.amt))});
