let ch1=null, ch2=null;

function renderAll(){
  const m=getM();
  const tx=state.tx.filter(t=>t.d.startsWith(m));
  const rec=tx.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
  const desp=tx.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
  const fat=tx.filter(t=>t.tp==='despesa'&&t.pg==='Crédito').reduce((s,t)=>s+t.amt,0);
  const sal=rec-desp;
  const taxa=rec>0?((sal/rec)*100).toFixed(0):0;
  const pat=state.ativos.reduce((s,a)=>s+a.val,0);
  const sob=(pat/(desp||2500)).toFixed(1);

  document.getElementById('k-rec').textContent=fBRL(rec);
  document.getElementById('k-desp').textContent=fBRL(desp);
  document.getElementById('k-fat').textContent='Cartão: '+fBRL(fat);
  const ks=document.getElementById('k-sal');
  ks.textContent=fBRL(sal);
  ks.className='text-xl font-bold mt-1 '+(sal>=0?'text-emerald-600':'text-rose-600');
  document.getElementById('k-taxa').textContent='Poupança: '+taxa+'%';
  document.getElementById('k-sob').textContent=sob+' meses';

  const pc={};
  tx.filter(t=>t.tp==='despesa').forEach(t=>pc[t.cat]=(pc[t.cat]||0)+t.amt);

  let msg='Saldo previsto em '+fML(m)+': '+fBRL(sal);
  const est=Object.entries(state.metas).filter(([c,l])=>(pc[c]||0)>=l);
  if(est.length)msg='Limite atingido em: '+est.map(e=>e[0]).join(', ')+'.';
  else if(sal>0)msg='Ótimo! Você está poupando '+taxa+'% este mês.';
  document.getElementById('alert').textContent=msg;

  drawCharts(pc,m);
  renderSem(pc);
  renderTx();
  renderRec();
  renderMetas();
  renderRules();
  renderPat();
  document.getElementById('pname').textContent=localStorage.getItem(PKEY)||'Sem nome';
  if(window.lucide)lucide.createIcons();
}

function drawCharts(pc,m){
  const l=Object.keys(pc),d=Object.values(pc);
  if(ch1)ch1.destroy();
  ch1=new Chart(document.getElementById('c1'),{
    type:'doughnut',
    data:{labels:l.length?l:['Sem despesas'],datasets:[{data:d.length?d:[1],backgroundColor:['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899'],borderWidth:0}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{boxWidth:10,font:{size:10}}}}}
  });

  const pl=[],pv=[];
  const fr=state.rec.filter(r=>r.tp==='receita').reduce((s,r)=>s+r.amt,0);
  const fd=state.rec.filter(r=>r.tp==='despesa').reduce((s,r)=>s+r.amt,0);
  let ac=0;
  for(let i=0;i<6;i++){
    const mk=addM(m,i); pl.push(fML(mk));
    const tm=state.tx.filter(t=>t.d.startsWith(mk));
    let r=tm.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
    let dp=tm.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
    if(i>0&&r===0)r=fr;
    if(i>0&&dp<fd)dp+=fd;
    ac+=(r-dp); pv.push(Number(ac.toFixed(2)));
  }
  if(ch2)ch2.destroy();
  ch2=new Chart(document.getElementById('c2'),{
    type:'line',
    data:{labels:pl,datasets:[{data:pv,borderColor:'#4f46e5',backgroundColor:'rgba(99,102,241,0.12)',fill:true,tension:0.35,pointRadius:3}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{callback:v=>'R$ '+v.toLocaleString('pt-BR'),font:{size:9}}}}}
  });
}

function renderSem(pc){
  document.getElementById('sem').innerHTML=Object.entries(state.metas).map(([c,l])=>{
    const g=pc[c]||0, rp=l>0?Math.round((g/l)*100):0, p=Math.min(rp,100);
    let bc='bg-emerald-500', bd='text-emerald-700 bg-emerald-50';
    if(rp>=100){bc='bg-rose-500';bd='text-rose-700 bg-rose-50'}
    else if(rp>=80){bc='bg-amber-500';bd='text-amber-700 bg-amber-50'}
    return '<div class="p-3 rounded-xl bg-slate-50 border"><div class="flex justify-between mb-1"><span class="text-xs font-semibold">'+esc(c)+'</span><span class="text-[11px] font-bold px-2 rounded-full '+bd+'">'+rp+'%</span></div><div class="h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full '+bc+'" style="width:'+p+'%"></div></div><div class="flex justify-between text-[11px] text-slate-500 mt-1"><span>'+fBRL(g)+'</span><span>Meta: '+fBRL(l)+'</span></div></div>';
  }).join('');
}

function renderTx(){
  const m=getM();
  const q=(document.getElementById('q').value||'').toLowerCase();
  const ft=document.getElementById('ft').value;
  const list=state.tx
    .filter(t=>t.d.startsWith(m))
    .filter(t=>ft==='todos'||t.tp===ft)
    .filter(t=>t.desc.toLowerCase().includes(q)||t.cat.toLowerCase().includes(q))
    .sort((a,b)=>b.d.localeCompare(a.d));
  const tb=document.getElementById('tb');
  if(!list.length){
    tb.innerHTML='<tr><td colspan="6" class="text-center py-6 text-slate-400 text-xs">Nenhum lançamento neste mês.</td></tr>';
    return;
  }
  tb.innerHTML=list.map(t=>'<tr class="border-b"><td class="py-2 text-xs text-slate-500">'+t.d.split('-').reverse().join('/')+'</td><td class="text-sm">'+esc(t.desc)+'</td><td><span class="text-[11px] px-2 py-0.5 rounded-full bg-slate-100">'+esc(t.cat)+'</span></td><td class="text-xs">'+esc(t.pg)+'</td><td class="text-right text-sm font-semibold '+(t.tp==='receita'?'text-emerald-600':'text-rose-600')+'">'+(t.tp==='receita'?'+':'-')+' '+fBRL(t.amt)+'</td><td class="text-center"><button onclick="delTx(\''+t.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs">✕</button></td></tr>').join('');
}

function delTx(id){state.tx=state.tx.filter(t=>t.id!==id);save();renderAll();toast('Lançamento removido')}
