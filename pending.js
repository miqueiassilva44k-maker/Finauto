(function(){
const _cat=d=>{try{return catRule(d)}catch(e){return 'Outros'}};
const cleanDesc=s=>String(s||'').replace(/\s+pendente$/i,'');
(state.tx||[]).forEach(t=>{t.desc=cleanDesc(t.desc)});
(function(){const st=document.createElement('style');st.textContent='.pend-row{background:rgba(245,158,11,.08)!important;box-shadow:inset 3px 0 0 #f59e0b!important}.dark .pend-row{background:rgba(245,158,11,.12)!important}.pend-badge{background:#fef3c7;color:#92400e;font-size:10px;font-weight:700;padding:2px 6px;border-radius:9999px;margin-left:4px}.dark .pend-badge{background:rgba(245,158,11,.22);color:#fbbf24}.btn-confirm{background:#10b981!important;color:#fff!important;font-weight:700;border-radius:8px;padding:5px 9px;font-size:12px;line-height:1;display:inline-flex;align-items:center;justify-content:center;min-width:30px;min-height:30px}.btn-del{margin-left:14px;color:#94a3b8;font-size:14px;padding:5px 7px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;min-width:30px;min-height:30px}.btn-del:hover{color:#fb7185;background:rgba(244,63,94,.12)}';document.head.appendChild(st)})();
window.confirmTx=function(id){
  const t=state.tx.find(x=>x.id===id); if(!t)return;
  delete t.pend; save(); renderAll();
  toast('Confirmado: '+cleanDesc(t.desc)+' '+fBRL(t.amt));
};
window.delTx=function(id){
  const t=state.tx.find(x=>x.id===id); if(!t)return;
  if(!confirm('Excluir "'+cleanDesc(t.desc)+'" ('+fBRL(t.amt)+')?'))return;
  state.tx=state.tx.filter(x=>x.id!==id); save(); renderAll();
  toast('Lançamento removido');
};
window.applyRec=function(){
  const m=getM(); let added=0, updated=0, pend=0;
  (state.rec||[]).forEach(r=>{
    const ps=getParts(r);
    const validDates=ps.map(p=>safeD(m,p.dia));
    state.tx=state.tx.filter(t=>!(t.d.startsWith(m)&&t.desc===r.desc&&t.pg==='Auto'&&t.pend&&!validDates.includes(t.d)));
    ps.forEach((p,idx)=>{
      const dt=safeD(m,p.dia), val=Number(p.val.toFixed(2)), cat=r.cat||_cat(r.desc);
      const ex=state.tx.find(t=>t.d===dt&&t.desc===r.desc&&t.pg==='Auto');
      if(ex){
        if(ex.amt!==val||ex.cat!==cat){ex.amt=val;ex.cat=cat;ex.tp=r.tp;updated++}
        if(ex.pend)pend++;
      }else{
        state.tx.push({id:'tr_'+Date.now()+'_'+added+'_'+idx,d:dt,desc:r.desc,cat:cat,tp:r.tp,pg:'Auto',amt:val,pend:true});
        added++;pend++;
      }
    });
  });
  save(); renderAll();
  toast(added||updated?('Fixos agendados: '+added+' novos ('+pend+' pendentes)'):'Tudo já estava agendado');
};
window.renderTx=function(){
  const m=getM();
  const q=(document.getElementById('q').value||'').toLowerCase();
  const ftEl=document.getElementById('ft');
  if(ftEl&&!ftEl.querySelector('option[value="pendente"]')){
    ftEl.insertAdjacentHTML('beforeend','<option value="pendente">Pendentes</option><option value="confirmado">Confirmados</option>');
  }
  const ft=ftEl?ftEl.value:'todos';
  const list=state.tx
    .filter(t=>t.d.startsWith(m))
    .filter(t=>ft==='todos'||(ft==='pendente'?t.pend:(ft==='confirmado'?!t.pend:t.tp===ft)))
    .filter(t=>cleanDesc(t.desc).toLowerCase().includes(q)||t.cat.toLowerCase().includes(q))
    .sort((a,b)=>b.d.localeCompare(a.d));
  const tb=document.getElementById('tb');
  if(!list.length){tb.innerHTML='<tr><td colspan="6" class="text-center py-6 text-slate-400 text-xs">Nenhum lançamento neste mês.</td></tr>';return}
  tb.innerHTML=list.map(t=>'<tr class="border-b '+(t.pend?'pend-row':'')+'"><td class="py-2 text-xs text-slate-500">'+t.d.split('-').reverse().join('/')+'</td><td class="text-sm">'+esc(cleanDesc(t.desc))+(t.pend?' <span class="pend-badge">Pendente</span>':'')+'</td><td><span class="text-[11px] px-2 py-0.5 rounded-full bg-slate-100">'+esc(t.cat)+'</span></td><td class="text-xs">'+esc(t.pg)+'</td><td class="text-right text-sm font-semibold '+(t.tp==='receita'?'text-emerald-600':'text-rose-600')+'">'+(t.tp==='receita'?'+':'-')+' '+fBRL(t.amt)+'</td><td class="text-center whitespace-nowrap">'+(t.pend?'<button onclick="confirmTx(\''+t.id+'\')" class="btn-confirm" title="Confirmar">✓</button>':'')+'<button onclick="delTx(\''+t.id+'\')" class="btn-del" title="Excluir">✕</button></td></tr>').join('');
};
function renderPendBox(txPend){
  const dash=document.getElementById('tab-dash'); if(!dash)return;
  let box=document.getElementById('pend-box');
  if(!txPend.length){if(box)box.remove();return;}
  const totPend=txPend.reduce((s,t)=>s+t.amt,0);
  if(!box){
    box=document.createElement('div'); box.id='pend-box';
    const a=document.getElementById('alert'); const anchor=a?a.closest('div'):null;
    if(anchor&&anchor.parentElement) anchor.parentElement.insertBefore(box, anchor.nextSibling);
    else dash.prepend(box);
  }
  box.className='pend-box rounded-2xl p-4 space-y-2';
  box.innerHTML='<div class="pend-title">🔔 Pendentes do mês ('+txPend.length+') — Total '+fBRL(totPend)+'</div>'+
    '<div class="space-y-1.5">'+txPend.map(t=>'<div class="pend-item flex justify-between items-center p-2.5 rounded-xl text-xs gap-2"><div><span class="font-semibold">'+t.d.split('-').reverse().slice(0,2).join('/')+' • '+esc(cleanDesc(t.desc))+'</span> <span class="'+(t.tp==='receita'?'text-emerald-600':'text-rose-600')+' font-bold">'+(t.tp==='receita'?'+':'-')+' '+fBRL(t.amt)+'</span></div><button onclick="confirmTx(\''+t.id+'\')" class="btn-confirm shrink-0">✓ Confirmar</button></div>').join('')+'</div>';
}
window.renderAll=function(){
  const m=getM();
  const txAll=state.tx.filter(t=>t.d.startsWith(m));
  const txConf=txAll.filter(t=>!t.pend);
  const txPend=txAll.filter(t=>t.pend);
  const recConf=txConf.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
  const despConf=txConf.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
  const recPend=txPend.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
  const despPend=txPend.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
  const totalRec=recConf+recPend, totalDesp=despConf+despPend;
  const saldoPrev=totalRec-totalDesp, saldoConf=recConf-despConf;
  const taxa=totalRec>0?Math.round((saldoPrev/totalRec)*100):0;
  const pat=(state.ativos||[]).reduce((s,a)=>s+a.val,0);
  const sob=totalDesp>0?(pat/totalDesp).toFixed(1):'0.0';
  const fatConf=txConf.filter(t=>t.tp==='despesa'&&t.pg==='Crédito').reduce((s,t)=>s+t.amt,0);
  document.getElementById('k-rec').textContent=fBRL(recConf);
  let subR=document.getElementById('k-rec-sub');
  if(!subR){const p=document.createElement('p');p.id='k-rec-sub';p.className='text-[11px] text-slate-500 mt-1';document.getElementById('k-rec').parentElement.appendChild(p);subR=p;}
  subR.textContent=recPend>0?'+ '+fBRL(recPend)+' pendente':'Entradas confirmadas';
  const desEl=document.getElementById('k-desp');
  if(desEl){desEl.textContent=(despConf>0?'- ':'')+fBRL(despConf);desEl.className='text-xl font-bold mt-1 text-rose-600';}
  document.getElementById('k-fat').textContent='Cartão: '+fBRL(fatConf)+(despPend>0?' · Pendente: '+fBRL(despPend):'');
  const atEl=document.getElementById('k-atual');
  if(atEl){
    const ini=Number(localStorage.getItem('finauto_saldo_ini')||0);
    const allConf=state.tx.filter(t=>!t.pend && t.d.slice(0,7)<=m);
    const recAll=allConf.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
    const despAll=allConf.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
    const acum=ini+recAll-despAll;
    atEl.textContent=fBRL(saldoConf);
    atEl.className='text-xl font-bold mt-1 '+(saldoConf>=0?'text-emerald-600':'text-rose-600');
    const sub=document.getElementById('k-atual-sub');
    if(sub){
      if(ini!==0||Math.abs(acum-saldoConf)>0.005) sub.innerHTML='Acumulado: <b>'+fBRL(acum)+'</b>'+(ini?' (inicial '+fBRL(ini)+')':'');
      else sub.textContent='Confirmado no mês';
    }
  }
  const ks=document.getElementById('k-sal');
  ks.textContent=fBRL(saldoPrev);
  ks.className='text-xl font-bold mt-1 '+(saldoPrev>=0?'text-emerald-600':'text-rose-600');
  document.getElementById('k-taxa').textContent='Poupança: '+taxa+'%';
  document.getElementById('k-sob').textContent=sob+' meses';
  const pc={}; txAll.filter(t=>t.tp==='despesa').forEach(t=>pc[t.cat]=(pc[t.cat]||0)+t.amt);
  let msg='Saldo previsto em '+fML(m)+': '+fBRL(saldoPrev)+'.';
  if(txPend.length)msg+=' Há '+txPend.length+' pendente'+(txPend.length>1?'s':'')+' ('+fBRL(recPend+despPend)+').';
  const est=Object.entries(state.metas||{}).filter(([c,l])=>l>0&&(pc[c]||0)>=l);
  if(est.length)msg+=' Limite atingido em: '+est.map(e=>e[0]).join(', ')+'.';
  document.getElementById('alert').textContent=msg;
  renderPendBox(txPend);
  drawCharts(pc, m);
  renderSem(pc);
  renderTx();
  renderRec();
  renderMetas();
  renderRules();
  renderPat();
  const pn=document.getElementById('pname'); if(pn)pn.textContent=localStorage.getItem(PKEY)||'Sem nome';
  if(window.lucide)lucide.createIcons();
};
})();
