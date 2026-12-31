(function(){
const CL=['Renda Fixa','Ações','FII','ETF','Cripto','Fundo','Outro'];
const COR=['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#64748b'];
let invChart=null;

function norm(){
  state.ativos=state.ativos||[];
  state.ativos.forEach(a=>{
    if(a.inv===undefined) a.inv=Number(a.val||0);
    if(a.atual===undefined) a.atual=Number(a.val||a.inv||0);
    if(!a.classe) a.classe='Outro';
    if(a.inst===undefined) a.inst='';
    if(a.reserva===undefined) a.reserva=/reserva|emerg/i.test(a.nome||'');
    a.val=Number(a.atual||0);
  });
}
function setupUI(){
  const sec=document.getElementById('tab-pat');
  if(!sec||sec._inv)return;
  sec._inv=true;
  sec.innerHTML=`
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
    <div class="bg-white p-4 rounded-2xl border shadow-sm"><div class="text-[11px] uppercase text-slate-500">Total Investido</div><p id="inv-tot-inv" class="text-lg font-bold mt-1">R$ 0,00</p></div>
    <div class="bg-white p-4 rounded-2xl border shadow-sm"><div class="text-[11px] uppercase text-slate-500">Valor Atual</div><p id="inv-tot-at" class="text-lg font-bold mt-1">R$ 0,00</p></div>
    <div class="bg-white p-4 rounded-2xl border shadow-sm"><div class="text-[11px] uppercase text-slate-500">Rentabilidade</div><p id="inv-rent" class="text-lg font-bold mt-1">R$ 0,00</p><p id="inv-rent-pct" class="text-[11px] text-slate-500 mt-0.5">0%</p></div>
    <div class="bg-white p-4 rounded-2xl border shadow-sm"><div class="text-[11px] uppercase text-slate-500">Reserva de Emergência</div><p id="inv-res" class="text-lg font-bold mt-1">R$ 0,00</p></div>
  </div>
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div class="bg-white p-4 rounded-2xl border shadow-sm">
      <h3 class="font-semibold text-sm mb-2">Alocação por classe</h3>
      <div class="h-56"><canvas id="inv-chart"></canvas></div>
    </div>
    <div class="bg-white p-4 rounded-2xl border shadow-sm">
      <h3 class="font-semibold text-sm mb-3">Adicionar investimento</h3>
      <form id="inv-form" onsubmit="addInv(event)" class="space-y-2">
        <input id="inv-nome" required placeholder="Ex: Tesouro Selic 2029, PETR4, Bitcoin" class="w-full text-sm px-2.5 py-2 border rounded-lg">
        <div class="grid grid-cols-2 gap-2">
          <select id="inv-classe" class="text-sm px-2.5 py-2 border rounded-lg">${CL.map(c=>'<option>'+c+'</option>').join('')}</select>
          <input id="inv-inst" placeholder="Corretora/Banco (opcional)" class="text-sm px-2.5 py-2 border rounded-lg">
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input id="inv-investido" required type="number" step="0.01" placeholder="Valor investido (R$)" class="text-sm px-2.5 py-2 border rounded-lg">
          <input id="inv-atual" type="number" step="0.01" placeholder="Valor atual (R$)" class="text-sm px-2.5 py-2 border rounded-lg">
        </div>
        <label class="flex items-center gap-2 text-xs text-slate-600"><input id="inv-reserva" type="checkbox" class="rounded"> É reserva de emergência (liquidez imediata)?</label>
        <div class="flex gap-2 justify-end pt-1">
          <button type="button" id="inv-cancel" onclick="cancelInv()" class="hidden px-3 py-1.5 bg-slate-100 text-slate-800 text-xs rounded-lg border">Cancelar</button>
          <button type="submit" id="inv-save" class="px-4 py-2 bg-brand-600 text-white text-xs font-medium rounded-lg">Salvar investimento</button>
        </div>
      </form>
    </div>
  </div>
  <div class="bg-white p-4 rounded-2xl border shadow-sm">
    <div class="flex justify-between items-center gap-2 mb-3">
      <h3 class="font-semibold text-sm">Minha carteira</h3>
      <select id="inv-filter" onchange="renderInv()" class="text-xs px-2 py-1.5 border rounded-lg">
        <option value="">Todas as classes</option>${CL.map(c=>'<option>'+c+'</option>').join('')}
      </select>
    </div>
    <div id="inv-list" class="space-y-2"></div>
  </div>`;
}
window.renderInv=function(){
  norm();
  const at=state.ativos;
  const ti=at.reduce((s,a)=>s+a.inv,0);
  const ta=at.reduce((s,a)=>s+a.atual,0);
  const tr=ta-ti;
  const tp=ti>0?((tr/ti)*100):0;
  const tres=at.filter(a=>a.reserva).reduce((s,a)=>s+a.atual,0);
  const g=id=>document.getElementById(id);
  if(!g('inv-tot-at'))return;
  g('inv-tot-inv').textContent=fBRL(ti);
  g('inv-tot-at').textContent=fBRL(ta);
  g('inv-rent').textContent=(tr>=0?'+':'-')+' '+fBRL(Math.abs(tr));
  g('inv-rent').className='text-lg font-bold mt-1 '+(tr>=0?'text-emerald-600':'text-rose-600');
  g('inv-rent-pct').textContent=(tp>=0?'+':'')+tp.toFixed(1)+'%';
  g('inv-res').textContent=fBRL(tres);

  const porC={}; at.forEach(a=>porC[a.classe]=(porC[a.classe]||0)+a.atual);
  const labs=Object.keys(porC), vals=Object.values(porC);
  if(invChart)invChart.destroy();
  const cv=g('inv-chart');
  if(cv&&window.Chart){
    invChart=new Chart(cv,{
      type:'doughnut',
      data:{labels:labs.length?labs:['Sem ativos'],datasets:[{data:vals.length?vals:[1],backgroundColor:COR.slice(0,labs.length||1),borderWidth:0}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{boxWidth:10,font:{size:10}}}}}
    });
  }

  const f=g('inv-filter').value;
  const list=at.filter(a=>!f||a.classe===f);
  g('inv-list').innerHTML=list.length?list.map(a=>{
    const r=a.atual-a.inv, rp=a.inv>0?((r/a.inv)*100):0;
    return '<div class="p-3 rounded-xl border bg-slate-50 flex justify-between items-center gap-2">'+
      '<div><p class="text-sm font-semibold">'+esc(a.nome)+' <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 border">'+esc(a.classe)+'</span>'+(a.reserva?' <span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">Reserva</span>':'')+'</p>'+
      '<p class="text-xs text-slate-500">'+(a.inst?esc(a.inst)+' • ':'')+'Inv: '+fBRL(a.inv)+' · Atual: '+fBRL(a.atual)+'</p>'+
      '<p class="text-xs font-semibold mt-0.5 '+(r>=0?'text-emerald-600':'text-rose-600')+'">'+(r>=0?'+':'-')+' '+fBRL(Math.abs(r))+' ('+(rp>=0?'+':'')+rp.toFixed(1)+'%)</p></div>'+
      '<div class="flex gap-1 shrink-0">'+
      '<button type="button" onclick="editInv(\''+a.id+'\')" class="text-slate-500 hover:text-brand-600 text-xs px-2 py-1">✎</button>'+
      '<button type="button" onclick="delInv(\''+a.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs px-2 py-1">✕</button>'+
      '</div></div>';
  }).join(''):'<p class="text-xs text-slate-400">Nenhum investimento cadastrado.</p>';
};
window.addInv=function(e){
  e.preventDefault();
  const g=id=>document.getElementById(id);
  const nome=g('inv-nome').value.trim();
  const classe=g('inv-classe').value;
  const inst=g('inv-inst').value.trim();
  const inv=parseFloat(g('inv-investido').value);
  let atual=parseFloat(g('inv-atual').value);
  const reserva=g('inv-reserva').checked;
  if(!nome||!isFinite(inv)||inv<0){toast('Informe nome e valor investido');return false}
  if(!isFinite(atual)) atual=inv;
  state.ativos=state.ativos||[];
  if(window._editInv){
    const a=state.ativos.find(x=>x.id===window._editInv);
    if(a){a.nome=nome;a.classe=classe;a.inst=inst;a.inv=inv;a.atual=atual;a.reserva=reserva;a.val=atual}
    cancelInv(true); toast('Investimento atualizado');
  }else{
    state.ativos.push({id:'a_'+Date.now(),nome,classe,inst,inv,atual,reserva,val:atual});
    toast('Investimento adicionado');
  }
  save(); e.target.reset(); renderAll();
  return false;
};
window.editInv=function(id){
  const a=(state.ativos||[]).find(x=>x.id===id); if(!a)return;
  const g=id=>document.getElementById(id);
  g('inv-nome').value=a.nome||''; g('inv-classe').value=a.classe||'Outro';
  g('inv-inst').value=a.inst||''; g('inv-investido').value=a.inv;
  g('inv-atual').value=a.atual; g('inv-reserva').checked=!!a.reserva;
  window._editInv=id;
  g('inv-save').textContent='Salvar alterações';
  g('inv-cancel').classList.remove('hidden');
  g('inv-nome').scrollIntoView({behavior:'smooth',block:'center'});
};
window.cancelInv=function(silent){
  window._editInv=null;
  const g=id=>document.getElementById(id);
  const f=g('inv-form'); if(f)f.reset();
  if(g('inv-save'))g('inv-save').textContent='Salvar investimento';
  if(g('inv-cancel'))g('inv-cancel').classList.add('hidden');
  if(!silent)toast('Edição cancelada');
};
window.delInv=function(id){
  state.ativos=(state.ativos||[]).filter(a=>a.id!==id);
  save(); renderAll(); toast('Investimento removido');
};
// Substitui a renderização antiga da aba Patrimônio pela nova
window.renderPat=function(){ renderInv(); };
function init(){
  norm(); setupUI();
  if(typeof renderAll==='function') renderAll(); else renderInv();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
