(function(){
const CK='finauto_cdi',DEF=10.65;
let cdiVal=parseFloat(localStorage.getItem(CK))||DEF;
let cdiSrc=localStorage.getItem(CK+'_src')||'padrão 10,65%';
const today=()=>new Date().toISOString().slice(0,10);
const g=id=>document.getElementById(id);

function bdays(a,b){
  const d1=new Date(a+'T00:00:00'),d2=new Date(b+'T00:00:00');
  if(isNaN(d1)||isNaN(d2)||d2<=d1)return 0;
  let n=0,c=new Date(d1);
  while(c<d2){c.setDate(c.getDate()+1);const w=c.getDay();if(w!==0&&w!==6)n++;}
  return n;
}
function annualOf(a){
  const r=Number(a.yrate);
  if(!isFinite(r)||r<=0)return 0;
  if((a.ytyp||'cdi')==='pre')return r;
  return (r/100)*(Number(a.ycdi)||cdiVal);
}
function recalcOne(a){
  if(!a.auto){a.estimado=false;return}
  const inv=Number(a.inv||0);
  const n=bdays(a.ystart||today(),today());
  const yr=annualOf(a);
  const daily=yr>0?Math.pow(1+yr/100,1/252)-1:0;
  const cur=inv*(n>0?Math.pow(1+daily,n):1);
  a.atual=Number(cur.toFixed(2));
  a.val=a.atual;
  a.estimado=true;
  a.yinfo={
    dias:n,
    taxaAno:Number(yr.toFixed(2)),
    porDia:Number((cur*daily).toFixed(2)),
    acum:Number((cur-inv).toFixed(2))
  };
}
function addCSS(){
  if(g('yi-css'))return;
  const st=document.createElement('style');st.id='yi-css';
  st.textContent=`
  .fa-inv3d{position:relative;transition:transform .22s ease,box-shadow .22s ease;perspective:900px;transform-style:preserve-3d}
  .fa-inv3d:hover{transform:translateY(-2px) rotateX(1.2deg) rotateY(-.8deg);box-shadow:0 14px 26px -12px rgba(79,70,229,.45),0 4px 12px -4px rgba(0,0,0,.3)}
  .fa-inv3d:after{content:"";position:absolute;inset:0;border-radius:16px;pointer-events:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -10px 20px rgba(15,23,42,.05)}
  .dark .fa-inv3d:after{box-shadow:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -12px 24px rgba(0,0,0,.35)}
  .fa-yinfo{display:flex;align-items:center;gap:4px;margin-top:4px;font-size:10px;font-weight:700;color:#4f46e5}
  .dark .fa-yinfo{color:#a5b4fc}
  .fa-yinfo svg{width:12px;height:12px;stroke-width:2.5}
  `;
  document.head.appendChild(st);
}
function injectForm(){
  const f=g('inv-form'); if(!f||f._yi)return;
  f._yi=true;
  const box=document.createElement('div');
  box.id='yi-fields';
  box.className='grid grid-cols-2 gap-2 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600';
  box.innerHTML=
    '<label class="col-span-2 flex items-center gap-2 text-xs font-medium"><input id="yi-auto" type="checkbox" class="rounded"> Rendimento automático (CDB / pré-fixado)</label>'+
    '<select id="yi-type" class="text-sm px-2 py-1.5 border rounded-lg"><option value="cdi">% do CDI</option><option value="pre">Pré-fixado (% a.a.)</option></select>'+
    '<input id="yi-rate" type="number" step="0.01" value="100" placeholder="Taxa (100 = 100% CDI)" class="text-sm px-2 py-1.5 border rounded-lg">'+
    '<input id="yi-date" type="date" value="'+today()+'" title="Data do aporte" class="text-sm px-2 py-1.5 border rounded-lg">'+
    '<input id="yi-cdi" type="number" step="0.01" value="'+cdiVal.toFixed(2)+'" title="CDI anual (%)" class="text-sm px-2 py-1.5 border rounded-lg">'+
    '<div id="yi-cdi-badge" class="col-span-2 text-[10px] text-slate-500"></div>';
  const resLab=f.querySelector('#inv-reserva');
  const anchor=resLab?resLab.closest('label'):null;
  if(anchor)f.insertBefore(box,anchor);else f.appendChild(box);
  const chk=g('yi-auto');
  const upd=()=>{box.style.opacity=chk.checked?'1':'.55';};
  chk.addEventListener('change',upd);upd();
  g('yi-cdi').addEventListener('input',()=>{g('yi-cdi').dataset.touched='1';cdiVal=parseFloat(g('yi-cdi').value)||cdiVal;});
  g('yi-type').addEventListener('change',()=>{
    const r=g('yi-rate');
    if(g('yi-type').value==='pre'&&parseFloat(r.value)>30)r.value='12';
    if(g('yi-type').value==='cdi'&&parseFloat(r.value)<50)r.value='100';
  });
  updateBadge();
}
function updateBadge(){
  const b=g('yi-cdi-badge');
  if(b)b.textContent='CDI referência: '+cdiVal.toFixed(2)+'% a.a. • '+cdiSrc;
}
function enhance(){
  const list=g('inv-list');if(!list)return;
  Array.from(list.children).forEach(el=>{
    const btn=el.querySelector('button[onclick*="editInv"]');
    if(!btn)return;
    const m=btn.getAttribute('onclick').match(/editInv\('([^']+)'\)/);
    const a=m&&(state.ativos||[]).find(x=>x.id===m[1]);
    if(!a)return;
    el.classList.add('fa-inv3d');
    if(a.auto&&a.yinfo){
      let box=el.querySelector('.fa-yinfo');
      if(!box){
        box=document.createElement('div');box.className='fa-yinfo';
        const target=el.firstElementChild;
        if(target)target.appendChild(box);else el.appendChild(box);
      }
      box.innerHTML='<i data-lucide="zap"></i> '+fBRL(a.yinfo.porDia)+'/dia útil • '+a.yinfo.dias+' dias úteis • '+a.yinfo.taxaAno+'% a.a. • acum. '+(a.yinfo.acum>=0?'+':'-')+' '+fBRL(Math.abs(a.yinfo.acum));
    }
  });
  if(window.lucide)lucide.createIcons();
}
const origRI=window.renderInv;
window.renderInv=function(){
  let ch=false;
  (state.ativos||[]).forEach(a=>{
    if(a.auto){
      const old=a.atual;
      recalcOne(a);
      if(a.atual!==old)ch=true;
    }else a.estimado=false;
  });
  if(ch&&typeof save==='function')save();
  origRI.apply(this,arguments);
  injectForm();
  enhance();
};
const origAdd=window.addInv;
window.addInv=function(e){
  const edId=window._editInv;
  const nome=g('inv-nome')?g('inv-nome').value.trim():'';
  const invV=g('inv-investido')?parseFloat(g('inv-investido').value):NaN;
  if(!nome||!isFinite(invV)||invV<0)return origAdd.apply(this,arguments);
  const prevLen=(state.ativos||[]).length;
  const auto=g('yi-auto')?g('yi-auto').checked:false;
  const ytyp=g('yi-type')?g('yi-type').value:'cdi';
  const yrate=g('yi-rate')?parseFloat(g('yi-rate').value)||0:0;
  const ystart=g('yi-date')?g('yi-date').value||today():today();
  const ycdi=g('yi-cdi')?parseFloat(g('yi-cdi').value)||cdiVal:cdiVal;
  const res=origAdd.apply(this,arguments);
  let a=edId?(state.ativos||[]).find(x=>x.id===edId):((state.ativos||[]).length>prevLen?state.ativos[state.ativos.length-1]:null);
  if(a){
    a.auto=!!auto;a.ytyp=ytyp;a.yrate=yrate;a.ystart=ystart;a.ycdi=ycdi;
    if(auto)recalcOne(a);else a.estimado=false;
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
  }
  return res;
};
const origEdit=window.editInv;
window.editInv=function(id){
  origEdit(id);
  const a=(state.ativos||[]).find(x=>x.id===id);
  if(!a)return;
  injectForm();
  const chk=g('yi-auto');if(chk)chk.checked=!!a.auto;
  const typ=g('yi-type');if(typ)typ.value=a.ytyp||'cdi';
  const rate=g('yi-rate');if(rate)rate.value=a.yrate!=null?a.yrate:(a.ytyp==='pre'?12:100);
  const dt=g('yi-date');if(dt)dt.value=a.ystart||today();
  const cdiIn=g('yi-cdi');if(cdiIn)cdiIn.value=a.ycdi||cdiVal;
  if(chk&&chk.dispatchEvent)chk.dispatchEvent(new Event('change'));
};
async function fetchCDI(){
  try{
    const r=await fetch('https://brasilapi.com.br/api/taxas/v1');
    if(!r.ok)throw 0;
    const arr=await r.json();
    const it=arr.find(x=>/CDI/i.test(x.nome||''));
    if(it&&isFinite(it.valor)){
      cdiVal=Number(it.valor);
      cdiSrc='BrasilAPI ('+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+')';
      localStorage.setItem(CK,String(cdiVal));
      localStorage.setItem(CK+'_src',cdiSrc);
      const inp=g('yi-cdi');
      if(inp&&!inp.dataset.touched)inp.value=cdiVal.toFixed(2);
      updateBadge();
    }
  }catch(e){
    cdiSrc='offline/padrão';
    updateBadge();
  }
}
function boot(){
  addCSS();
  injectForm();
  if(typeof window.renderAll==='function')window.renderAll();
  fetchCDI().then(()=>{if(typeof window.renderAll==='function')window.renderAll();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
