function renderRec(){
  document.getElementById('rlist').innerHTML=state.rec.map(r=>'<div class="p-3 rounded-xl border bg-slate-50 flex justify-between items-center"><div><p class="text-sm font-semibold">'+esc(r.desc)+'</p><p class="text-xs text-slate-500">'+esc(r.cat)+' • Dia '+(r.dia||1)+' • '+fBRL(r.amt)+'</p></div><button onclick="delRec(\''+r.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs">✕</button></div>').join('')||'<p class="text-xs text-slate-400">Nenhum recorrente.</p>';
}
function addRec(e){
  e.preventDefault();
  const d=document.getElementById('rdesc').value.trim();
  const a=parseFloat(document.getElementById('rval').value);
  const t=document.getElementById('rtipo').value;
  const dia=Math.min(31,Math.max(1,parseInt(document.getElementById('rday').value)||1));
state.rec.push({id:'r_'+Date.now(),desc:d,cat:catRule(d),tp:t,amt:a,dia});
  save(); e.target.reset(); renderAll(); toast('Recorrente adicionado');
}
function delRec(id){state.rec=state.rec.filter(r=>r.id!==id);save();renderAll();toast('Recorrente removido')}
function applyRec(){
  const m=getM(); let c=0;
  state.rec.forEach(r=>{
    if(!state.tx.some(t=>t.d.startsWith(m)&&t.desc===r.desc&&t.pg==='Auto')){
      state.tx.push({id:'tr_'+Date.now()+'_'+c,d:safeD(m,r.dia||1),desc:r.desc,cat:r.cat,tp:r.tp,pg:'Auto',amt:r.amt});
      c++;
    }
  });
  save(); renderAll(); toast(c>0?c+' fixos aplicados em '+fML(m):'Fixos já lançados');
}

function renderMetas(){
  document.getElementById('mlist').innerHTML=Object.entries(state.metas).map(([c,v])=>'<div class="p-2.5 rounded-xl border flex justify-between items-center"><span class="text-xs font-medium">'+esc(c)+'</span><input type="number" value="'+v+'" onchange="upMeta(\''+esc(c)+'\',this.value)" class="w-20 text-xs text-right px-2 py-1 bg-slate-50 border rounded-lg"></div>').join('');
}
function upMeta(c,v){state.metas[c]=Math.max(0,parseFloat(v)||0);save();renderAll();toast('Meta atualizada')}

function renderRules(){
  document.getElementById('rulist').innerHTML=state.regras.map((r,i)=>'<span class="px-2.5 py-1 rounded-full text-[11px] bg-slate-100 border inline-flex items-center gap-1"><b class="text-brand-700">'+esc(r.k)+'</b> → '+esc(r.c)+' <button onclick="delRule('+i+')" class="text-slate-400 hover:text-rose-600">×</button></span>').join('');
}
function addRule(e){
  e.preventDefault();
  const k=document.getElementById('rk').value.trim().toUpperCase();
  const c=document.getElementById('rc').value;
  state.regras.push({k,c});
  save(); e.target.reset(); renderAll(); toast('Regra adicionada');
}
function delRule(i){state.regras.splice(i,1);save();renderAll()}

function renderPat(){
  document.getElementById('ptot').textContent=fBRL(state.ativos.reduce((s,a)=>s+a.val,0));
  document.getElementById('alist').innerHTML=state.ativos.map(a=>'<div class="p-3 rounded-xl border bg-slate-50 flex justify-between items-center"><div><p class="text-xs font-semibold">'+esc(a.nome)+'</p><p class="text-base font-bold text-emerald-600">'+fBRL(a.val)+'</p></div><button onclick="delPat(\''+a.id+'\')" class="text-slate-400 hover:text-rose-600 text-xs">✕</button></div>').join('');
}
function addPat(e){
  e.preventDefault();
  const n=document.getElementById('anome').value.trim();
  const v=parseFloat(document.getElementById('aval').value);
  state.ativos.push({id:'a_'+Date.now(),nome:n,val:v});
  save(); e.target.reset(); renderAll(); toast('Ativo adicionado');
}
function delPat(id){state.ativos=state.ativos.filter(a=>a.id!==id);save();renderAll();toast('Ativo removido')}

document.addEventListener('DOMContentLoaded',()=>{initMonths();renderAll()});
