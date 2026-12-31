(function(){
const K='finauto_saldo_ini';
const getIni=()=>Number(localStorage.getItem(K)||0);
window.editSaldoIni=function(){
  const cur=getIni();
  const v=prompt('Saldo inicial em conta (R$):', String(cur).replace('.',','));
  if(v===null)return;
  const raw=v.trim();
  const n=parseFloat(raw.includes(',')?raw.replace(/\./g,'').replace(',','.'):raw);
  if(!isFinite(n)){toast('Valor inválido');return}
  localStorage.setItem(K,String(n));
  renderAll();
  toast('Saldo inicial atualizado');
};
function inject(){
  const dash=document.getElementById('tab-dash');
  if(!dash)return;
  const grid=dash.querySelector('.grid');
  if(!grid||grid._bal)return;
  grid._bal=true;
  grid.className='grid grid-cols-2 lg:grid-cols-5 gap-3';
  const salCard=document.getElementById('k-sal');
  if(salCard){
    const box=salCard.closest('div');
    const card=document.createElement('div');
    card.id='bal-card';
    card.className='bg-white p-4 rounded-2xl border shadow-sm';
    card.innerHTML='<div class="text-[11px] uppercase text-slate-500 flex justify-between items-center"><span>Saldo Atual</span><button onclick="editSaldoIni()" class="text-slate-400 hover:text-brand-600 text-xs" title="Editar saldo inicial">✎</button></div><p id="k-atual" class="text-xl font-bold mt-1">R$ 0,00</p><p id="k-atual-sub" class="text-[11px] text-slate-500 mt-1">Confirmado no mês</p>';
    if(box&&box.parentElement) box.parentElement.insertBefore(card, box);
    else grid.appendChild(card);
  }
  const sob=document.getElementById('k-sob');
  if(sob){
    const sb=sob.closest('div');
    if(sb) sb.classList.add('col-span-2','lg:col-span-1');
  }
}
function upd(){
  const g=id=>document.getElementById(id);
  if(!g('k-atual'))return;
  const m=getM();
  const allConf=state.tx.filter(t=>!t.pend && t.d.slice(0,7)<=m);
  const rec=allConf.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
  const desp=allConf.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
  const mConf=state.tx.filter(t=>!t.pend && t.d.startsWith(m));
  const recM=mConf.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
  
  const desEl=g('k-desp');
if(desEl){desEl.textContent=(despM>0?'- ':'')+fBRL(despM);desEl.className='text-xl font-bold mt-1 text-rose-600';}const despM=mConf.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
  const salM=recM-despM;
  const ini=getIni();
  const acum=ini+rec-desp;
  const el=g('k-atual');
  el.textContent=fBRL(salM);
  el.className='text-xl font-bold mt-1 '+(salM>=0?'text-emerald-600':'text-rose-600');
  const sub=g('k-atual-sub');
  if(ini!==0||Math.abs(acum-salM)>0.005){
    sub.innerHTML='Acumulado em conta: <b>'+fBRL(acum)+'</b>'+(ini?' (inicial '+fBRL(ini)+')':'');
  }else{
    sub.textContent='Receitas − Despesas confirmadas';
  }
  const taxa=g('k-taxa');
  if(taxa && taxa.textContent.includes('Conf:')){
    taxa.textContent=taxa.textContent.replace(/\s*·\s*Conf:.*/,'');
  }
}
function hook(){
  inject();
  if(typeof window.renderAll==='function' && !window.renderAll._bal){
    const orig=window.renderAll;
    window.renderAll=function(){ orig(); upd(); };
    window.renderAll._bal=true;
  }
  upd();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',hook); else hook();
})();
const mConf=state.tx.filter(t=>!t.pend && t.d.startsWith(m));
const recM=mConf.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
const despM=mConf.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
