function _safeCat(d){try{if(typeof catRule==='function')return catRule(d);if(typeof catTxt==='function')return catTxt(d)}catch(e){}return 'Outros'}
function getParts(r){
  if(r.parts&&r.parts.length)return r.parts.map(p=>({dia:Number(p.dia)||1,val:Number(p.val)||0}));
  const dias=(r.dias&&r.dias.length)?r.dias:[r.dia||1];
  const val=r.mode==='split'?Number((r.amt/dias.length).toFixed(2)):r.amt;
  return dias.map(d=>({dia:Number(d)||1,val:val}));
}
function recLabel(r){
  const ps=getParts(r);
  const tot=ps.reduce((s,p)=>s+p.val,0);
  return 'Soma: '+fBRL(tot)+' ('+ps.map(p=>'Dia '+p.dia+': '+fBRL(p.val)).join(' + ')+')';
}
function updSum(){
  const v1=parseFloat((document.getElementById('rval1')||{}).value)||0;
  const v2=parseFloat((document.getElementById('rval2')||{}).value)||0;
  const d1=(document.getElementById('rday1')||{}).value||15;
  const d2=(document.getElementById('rday2')||{}).value||30;
  const box=document.getElementById('rsum'); if(!box)return;
  const tot=v1+v2;
  box.textContent='Soma total: '+fBRL(tot)+(v1>0&&v2>0?'  (Dia '+d1+': '+fBRL(v1)+' + Dia '+d2+': '+fBRL(v2)+')':v1>0?'  (Dia '+d1+': '+fBRL(v1)+')':'');
}
function setupRecForm(){
  const old=document.getElementById('rdesc'); if(!old)return;
  const form=old.closest('form'); if(!form||form._built)return;
  form._built=true;
  form.className='space-y-2 mb-4 p-3 bg-slate-50 rounded-xl border';
  form.innerHTML=`
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <input id="rdesc" required placeholder="Ex: Salário, Aluguel" class="text-sm px-2.5 py-2 border rounded-lg">
      <select id="rtipo" class="text-sm px-2.5 py-2 border rounded-lg"><option value="receita">Receita</option><option value="despesa">Despesa</option></select>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 bg-white/40 rounded-xl border">
      <input id="rday1" type="number" min="1" max="31" value="15" placeholder="Dia 1" class="text-sm px-2 py-1.5 border rounded-lg">
      <input id="rval1" type="number" step="0.01" required placeholder="Valor 1 (R$)" class="text-sm px-2 py-1.5 border rounded-lg">
      <input id="rday2" type="number" min="1" max="31" value="30" placeholder="Dia 2 (opc.)" class="text-sm px-2 py-1.5 border rounded-lg">
      <input id="rval2" type="number" step="0.01" placeholder="Valor 2 (opcional)" class="text-sm px-2 py-1.5 border rounded-lg">
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div id="rsum" class="text-xs font-bold text-brand-700">Soma total: R$ 0,00</div>
      <div class="flex gap-2">
        <button type="button" id="rbtn-cancel" onclick="cancelEditRec()" class="hidden px-3 py-1.5 bg-slate-200 text-xs rounded-lg">Cancelar</button>
        <button type="submit" id="rbtn-save" class="px-4 py-2 bg-brand-600 text-white text-xs font-medium rounded-lg">Adicionar recorrente</button>
      </div>
    </div>`;
  form.onsubmit=addRec;
  ['rval1','rval2','rday1','rday2'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('input',updSum)});
  updSum();
}
function renderRec(){
  const el=document.getElementById('rlist'); if(!el)return;
  el.innerHTML=(state.rec||[]).map(r=>{
    const ps=getParts(r);
    const tot=ps.reduce((s,p)=>s+p.val,0);
    const det=ps.map(p=>'Dia '+p.dia+': '+fBRL(p.val)).join(' + ');
    return '<div class="p-3 rounded-xl border bg-slate-50 flex justify-between items-center gap-2">'+
      '<div><p class="text-sm font-semibold">'+esc(r.desc)+' <span class="text-brand-700 font-bold">• Total '+fBRL(tot)+'</span></p>'+
      '<p class="text-xs text-slate-500">'+esc(r.cat||'Outros')+' • '+det+'</p></div>'+
      '<div class="flex gap-1 shrink-0">'+
      '<button type="button" onclick="editRec(\''+r.id+'\')" class="text-slate-500 hover:text-brand-600 text-xs px-2 py-1" title="Editar">✎</button>'+
      '<button type="button" onclick="delRec(\''+r.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs px-2 py-1" title="Excluir">✕</button>'+
      '</div></div>';
  }).join('')||'<p class="text-xs text-slate-400">Nenhum recorrente.</p>';
}
function addRec(e){
  if(e&&e.preventDefault)e.preventDefault();
  const g=id=>document.getElementById(id);
  const d=(g('rdesc').value||'').trim();
  const t=g('rtipo').value||'receita';
  const d1=Math.min(31,Math.max(1,parseInt(g('rday1').value)||1));
  const v1=parseFloat(g('rval1').value);
  const d2=parseInt(g('rday2').value)||0;
  const v2=parseFloat(g('rval2').value)||0;
  if(!d||!isFinite(v1)||v1<=0){toast('Informe descrição e Valor 1 válido');return false}
  const parts=[{dia:d1,val:Number(v1.toFixed(2))}];
  if(v2>0){
    if(d2<1||d2>31){toast('Informe um Dia 2 válido (1 a 31)');return false}
    parts.push({dia:d2,val:Number(v2.toFixed(2))});
  }
  const amt=Number(parts.reduce((s,p)=>s+p.val,0).toFixed(2));
  state.rec=state.rec||[];
  if(window._editRecId){
    const idx=state.rec.findIndex(r=>r.id===window._editRecId);
    if(idx>=0)state.rec[idx]={id:window._editRecId,desc:d,cat:_safeCat(d),tp:t,amt,parts};
    cancelEditRec(true);
    toast('Recorrente atualizado');
  }else{
    state.rec.push({id:'r_'+Date.now(),desc:d,cat:_safeCat(d),tp:t,amt,parts});
    toast('Recorrente adicionado');
  }
  save(); e.target.reset(); g('rday1').value=15; g('rday2').value=30; updSum(); renderAll();
  return false;
}
function editRec(id){
  const r=(state.rec||[]).find(x=>x.id===id); if(!r)return;
  const ps=getParts(r);
  document.getElementById('rdesc').value=r.desc||'';
  document.getElementById('rtipo').value=r.tp||'receita';
  document.getElementById('rday1').value=ps[0].dia||1;
  document.getElementById('rval1').value=ps[0].val||'';
  document.getElementById('rday2').value=ps[1]?ps[1].dia:30;
  document.getElementById('rval2').value=ps[1]?ps[1].val:'';
  window._editRecId=id;
  document.getElementById('rbtn-save').textContent='Salvar alterações';
  document.getElementById('rbtn-cancel').classList.remove('hidden');
  updSum(); document.getElementById('rdesc').scrollIntoView({behavior:'smooth',block:'center'});
}
function cancelEditRec(silent){
  window._editRecId=null;
  const b=document.getElementById('rbtn-save'); if(b)b.textContent='Adicionar recorrente';
  const c=document.getElementById('rbtn-cancel'); if(c)c.classList.add('hidden');
  const d=document.getElementById('rdesc'); if(d&&d.form)d.form.reset();
  const d1=document.getElementById('rday1'); if(d1)d1.value=15;
  const d2=document.getElementById('rday2'); if(d2)d2.value=30;
  updSum();
  if(!silent)toast('Edição cancelada');
}
function delRec(id){state.rec=(state.rec||[]).filter(r=>r.id!==id);save();renderAll();toast('Recorrente removido')}
function applyRec(){
  const m=getM(); let added=0, updated=0;
  (state.rec||[]).forEach(r=>{
    const ps=getParts(r);
    const validDates=ps.map(p=>safeD(m,p.dia));
    state.tx=state.tx.filter(t=>!(t.d.startsWith(m)&&t.desc===r.desc&&t.pg==='Auto'&&!validDates.includes(t.d)));
    ps.forEach((p,idx)=>{
      const dt=safeD(m,p.dia);
      const val=Number(p.val.toFixed(2));
      const ex=state.tx.find(t=>t.d===dt&&t.desc===r.desc&&t.pg==='Auto');
      if(ex){ex.amt=val;ex.cat=r.cat||_safeCat(r.desc);ex.tp=r.tp;updated++}
      else{state.tx.push({id:'tr_'+Date.now()+'_'+added+'_'+idx,d:dt,desc:r.desc,cat:r.cat||_safeCat(r.desc),tp:r.tp,pg:'Auto',amt:val});added++}
    });
  });
  save(); renderAll();
  toast(added||updated?'Fixos aplicados em '+fML(m)+' ('+added+' novos, '+updated+' atualizados)':'Tudo já estava atualizado');
}
function renderMetas(){document.getElementById('mlist').innerHTML=Object.entries(state.metas||{}).map(([c,v])=>'<div class="p-2.5 rounded-xl border flex justify-between items-center"><span class="text-xs font-medium">'+esc(c)+'</span><input type="number" value="'+v+'" onchange="upMeta(\''+esc(c)+'\',this.value)" class="w-20 text-xs text-right px-2 py-1 bg-slate-50 border rounded-lg"></div>').join('')}
function upMeta(c,v){state.metas[c]=Math.max(0,parseFloat(v)||0);save();renderAll();toast('Meta atualizada')}
function renderRules(){document.getElementById('rulist').innerHTML=(state.regras||[]).map((r,i)=>'<span class="px-2.5 py-1 rounded-full text-[11px] bg-slate-100 border inline-flex items-center gap-1"><b class="text-brand-700">'+esc(r.k)+'</b> → '+esc(r.c)+' <button type="button" onclick="delRule('+i+')" class="text-slate-400 hover:text-rose-600">×</button></span>').join('')}
function addRule(e){e.preventDefault();const k=document.getElementById('rk').value.trim().toUpperCase();const c=document.getElementById('rc').value;state.regras=state.regras||[];state.regras.push({k,c});save();e.target.reset();renderAll();toast('Regra adicionada')}
function delRule(i){state.regras.splice(i,1);save();renderAll()}
function renderPat(){const pt=document.getElementById('ptot');if(pt)pt.textContent=fBRL((state.ativos||[]).reduce((s,a)=>s+a.val,0));document.getElementById('alist').innerHTML=(state.ativos||[]).map(a=>'<div class="p-3 rounded-xl border bg-slate-50 flex justify-between items-center"><div><p class="text-xs font-semibold">'+esc(a.nome)+'</p><p class="text-base font-bold text-emerald-600">'+fBRL(a.val)+'</p></div><button type="button" onclick="delPat(\''+a.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs">✕</button></div>').join('')}
function addPat(e){e.preventDefault();const n=document.getElementById('anome').value.trim();const v=parseFloat(document.getElementById('aval').value);state.ativos=state.ativos||[];state.ativos.push({id:'a_'+Date.now(),nome:n,val:v});save();e.target.reset();renderAll();toast('Ativo adicionado')}
function delPat(id){state.ativos=(state.ativos||[]).filter(a=>a.id!==id);save();renderAll();toast('Ativo removido')}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{setupRecForm();if(typeof initMonths==='function')initMonths();if(typeof renderAll==='function')renderAll()});else{setupRecForm();if(typeof initMonths==='function')initMonths();if(typeof renderAll==='function')renderAll()}
