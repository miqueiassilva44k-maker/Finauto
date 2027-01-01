(function(){
const CK='finauto_quotes',TK='finauto_brapi_token',FRESH=15*60*1000;
const g=id=>document.getElementById(id);
const now=()=>Date.now();
const norm=t=>String(t||'').trim().toUpperCase().replace(/\.SA$/,'');
const STOCK_CLASSES=['Ações','Ação','FII','ETF','Cripto'];
const CRYPTO={BTC:'bitcoin',ETH:'ethereum',SOL:'solana',XRP:'ripple',ADA:'cardano',DOGE:'dogecoin',BNB:'binancecoin',USDT:'tether',USDC:'usd-coin',LTC:'litecoin',DOT:'polkadot',AVAX:'avalanche-2',MATIC:'matic-network',LINK:'chainlink'};

let cache={};try{cache=JSON.parse(localStorage.getItem(CK)||'{}')}catch(e){cache={}}
const saveCache=()=>localStorage.setItem(CK,JSON.stringify(cache));
const getToken=()=>localStorage.getItem(TK)||'';
const setToken=v=>{if(v)localStorage.setItem(TK,v);else localStorage.removeItem(TK)};
const isStockLike=a=>STOCK_CLASSES.includes(a.classe||'')&&/^[A-Z0-9]{3,12}$/.test(norm(a.nome||''));

function inferQty(a){
  if(a.qt&&a.qt.qty)return Number(a.qt.qty)||1;
  const inv=Number(a.inv||0), at=Number(a.atual||0);
  if(inv>0&&at>0){
    const r=inv/at;
    if(r>=1.5&&Math.abs(r-Math.round(r))<0.25)return Math.round(r);
  }
  return 1;
}
function addCSS(){
  if(g('qt-css'))return;
  const st=document.createElement('style');st.id='qt-css';
  st.textContent=`
  .fa-qinfo{display:flex;align-items:center;gap:4px;margin-top:4px;font-size:10px;font-weight:700;color:#0891b2}
  .dark .fa-qinfo{color:#67e8f9}
  .fa-qinfo svg{width:12px;height:12px;stroke-width:2.5}
  .fa-qbtn{margin-left:6px;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#0891b2;color:#fff;border:0;cursor:pointer}
  .dark .fa-qbtn{background:#22d3ee;color:#083344}
  `;
  document.head.appendChild(st);
}
function injectForm(){
  const f=g('inv-form');if(!f||f._qt)return;f._qt=true;
  const box=document.createElement('div');box.id='qt-fields';
  box.className='grid grid-cols-2 gap-2 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600';
  box.innerHTML='<label class="col-span-2 flex items-center gap-2 text-xs font-medium"><input id="qt-auto" type="checkbox" class="rounded"> Cotação automática (Ações, FII, ETF, Cripto)</label>'+
    '<input id="qt-ticker" placeholder="Ticker (ITUB4, GARE11, BTC)" class="text-sm px-2 py-1.5 border rounded-lg uppercase">'+
    '<input id="qt-qty" type="number" step="0.0001" value="1" placeholder="Quantidade" class="text-sm px-2 py-1.5 border rounded-lg">'+
    '<div class="col-span-2 flex items-center gap-2">'+
      '<input id="qt-token" type="password" placeholder="Token brapi (opcional, ajuda em FIIs)" class="flex-1 text-xs px-2 py-1.5 border rounded-lg">'+
      '<button type="button" id="qt-token-save" class="px-2 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-[10px] font-bold">Salvar token</button>'+
    '</div>'+
    '<div id="qt-badge" class="col-span-2 text-[10px] text-slate-500">Fonte: brapi / Yahoo Finance / CoinGecko • cache de 15 min</div>';
  const res=f.querySelector('#inv-reserva');const anchor=res?res.closest('label'):null;
  if(anchor)f.insertBefore(box,anchor);else f.appendChild(box);
  const chk=g('qt-auto'),yi=g('yi-auto');
  const sync=()=>{
    box.style.opacity=chk.checked?'1':'.55';
    const cur=g('inv-atual');if(cur)cur.disabled=chk.checked;
    if(chk.checked&&yi&&yi.checked){yi.checked=false;yi.dispatchEvent(new Event('change'));}
  };
  chk.addEventListener('change',sync);
  if(yi)yi.addEventListener('change',()=>{if(yi.checked&&chk.checked){chk.checked=false;box.style.opacity='.55';const cur=g('inv-atual');if(cur)cur.disabled=false;}});
  box.style.opacity='.55';
  const tk=g('qt-token');if(tk)tk.value=getToken();
  const ts=g('qt-token-save');if(ts)ts.onclick=()=>{setToken((g('qt-token').value||'').trim());if(typeof toast==='function')toast('Token salvo');};
}
async function fetchBrapi(t,token){
  const url='https://brapi.dev/api/quote/'+encodeURIComponent(t)+(token?'?token='+encodeURIComponent(token):'');
  const r=await fetch(url,{cache:'no-store'});
  if(!r.ok)throw new Error('brapi '+r.status);
  const j=await r.json();
  const it=(j.results&&j.results[0])||(j.quotes&&j.quotes[0]);
  if(!it||!isFinite(it.regularMarketPrice))throw new Error('brapi sem preço');
  return{price:Number(it.regularMarketPrice),ts:now(),src:'brapi',name:it.shortName||it.longName||t};
}
async function fetchYahoo(t){
  const base='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(t+'.SA')+'?interval=1d&range=1d';
  const urls=[
    base,
    'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(base),
    'https://api.allorigins.win/raw?url='+encodeURIComponent(base),
    'https://corsproxy.io/?'+encodeURIComponent(base)
  ];
  for(const u of urls){
    try{
      const r=await fetch(u,{cache:'no-store'});
      if(!r.ok)continue;
      const j=await r.json();
      const res=j&&j.chart&&j.chart.result&&j.chart.result[0];
      const p=res&&res.meta&&(res.meta.regularMarketPrice||res.meta.chartPreviousClose||res.meta.previousClose);
      if(isFinite(p))return{price:Number(p),ts:now(),src:'yahoo',name:(res.meta.shortName||t)};
    }catch(e){}
  }
  throw new Error('yahoo falhou');
}
async function fetchCrypto(t){
  const id=CRYPTO[t];if(!id)throw new Error('cripto desconhecida');
  const r=await fetch('https://api.coingecko.com/api/v3/simple/price?ids='+encodeURIComponent(id)+'&vs_currencies=brl',{cache:'no-store'});
  if(!r.ok)throw new Error('coingecko '+r.status);
  const j=await r.json();const p=j[id]&&j[id].brl;
  if(!isFinite(p))throw new Error('coingecko sem preço');
  return{price:Number(p),ts:now(),src:'coingecko',name:t};
}
async function fetchTicker(t){
  t=norm(t);if(!t)throw new Error('vazio');
  if(CRYPTO[t])return fetchCrypto(t);
  const token=getToken();
  try{return await fetchBrapi(t,token)}catch(e1){}
  try{return await fetchBrapi(t,'')}catch(e2){}
  return await fetchYahoo(t);
}
function apply(a,q){
  const qty=Number((a.qt&&a.qt.qty)||inferQty(a))||1;
  const price=Number(q.price||0);
  if(!isFinite(price)||price<=0)return;
  a.qt.price=price;a.qt.ts=q.ts;a.qt.src=q.src;a.qt.name=q.name||a.qt.name;
  a.atual=Number((qty*price).toFixed(2));a.val=a.atual;a.auto=false;a.estimado=true;
}
function autoMigrateLegacy(){
  let changed=false;
  (state.ativos||[]).forEach(a=>{
    if(a.qt)return;
    if(!isStockLike(a))return;
    const ticker=norm(a.nome);
    const qty=inferQty(a);
    a.qt={auto:true,ticker,qty};
    const unit=(a.atual>0&&qty>1)?Number(a.atual):(a.inv>0&&qty>0?Number((a.inv/qty).toFixed(2)):Number(a.atual||0));
    if(unit>0){
      a.qt.price=unit;a.qt.ts=now();a.qt.src='estimado';
      a.atual=Number((qty*unit).toFixed(2));a.val=a.atual;a.estimado=true;
    }
    a.auto=false;changed=true;
  });
  if(changed&&typeof save==='function')save();
}
async function refresh(force,silent){
  autoMigrateLegacy();
  const at=(state.ativos||[]).filter(a=>a.qt&&a.qt.auto);
  if(!at.length){if(!silent&&typeof toast==='function')toast('Nenhum ativo com cotação automática');return}
  if(!silent&&typeof toast==='function')toast('Atualizando cotações...');
  let up=0,fail=0;
  await Promise.all(at.map(async a=>{
    const t=norm(a.qt.ticker);if(!t)return;
    const c=cache[t];
    if(!force&&c&&now()-c.ts<FRESH){apply(a,c);return}
    try{const q=await fetchTicker(t);cache[t]=q;saveCache();apply(a,q);up++}
    catch(e){
      if(c)apply(a,c);
      else{a.qt.src='falhou';a.qt.ts=now();}
      fail++;
    }
  }));
  if(up||fail){
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
    if(!silent&&typeof toast==='function'){
      if(up)toast('Cotações atualizadas ('+up+')');
      if(fail)toast('Falha em '+fail+' cotação(ões)');
    }
  }
}
window.faFetchQuoteNow=async function(id){
  const a=(state.ativos||[]).find(x=>x.id===id);if(!a||!a.qt)return;
  const t=norm(a.qt.ticker);
  try{
    if(typeof toast==='function')toast('Buscando '+t+'...');
    const q=await fetchTicker(t);
    cache[t]=q;saveCache();apply(a,q);
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
    if(typeof toast==='function')toast(t+': '+fBRL(q.price));
  }catch(e){
    if(typeof toast==='function')toast('Não foi possível buscar '+t);
  }
};
function ensureBtn(){
  const h=Array.from(document.querySelectorAll('#tab-pat h3')).find(x=>/Minha carteira/i.test(x.textContent||''));
  if(!h)return;const p=h.parentElement;if(!p||p.querySelector('#qt-refresh-all'))return;
  const b=document.createElement('button');b.id='qt-refresh-all';b.type='button';
  b.className='fa-tool fa-primary';b.title='Atualizar cotações automáticas';
  b.innerHTML='<i data-lucide="refresh-cw"></i><span>Cotações</span>';
  b.onclick=()=>refresh(true,false);
  const sel=p.querySelector('#inv-filter');if(sel)p.insertBefore(b,sel);else p.appendChild(b);
}
function enhance(){
  const list=g('inv-list');if(!list)return;
  Array.from(list.children).forEach(el=>{
    const btn=el.querySelector('button[onclick*="editInv"]');if(!btn)return;
    const m=btn.getAttribute('onclick').match(/editInv\('([^']+)'\)/);
    const a=m&&(state.ativos||[]).find(x=>x.id===m[1]);
    if(!a||!a.qt||!a.qt.auto)return;
    let box=el.querySelector('.fa-qinfo');
    if(!box){box=document.createElement('div');box.className='fa-qinfo';const t=el.firstElementChild;if(t)t.appendChild(box);else el.appendChild(box);}
    const pr=a.qt.price?fBRL(a.qt.price):'—';
    const up=a.qt.ts?new Date(a.qt.ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—';
    const src=a.qt.src==='falhou'?'falhou':(a.qt.src||'pendente');
    box.innerHTML='<i data-lucide="line-chart"></i> '+a.qt.ticker+' • '+a.qt.qty+' un • '+pr+' • '+src+' '+up+
      ' <button type="button" class="fa-qbtn" onclick="faFetchQuoteNow(\''+a.id+'\')">Buscar</button>';
  });
  ensureBtn();
  if(window.lucide)lucide.createIcons();
}
const origRI=window.renderInv;
window.renderInv=function(){
  autoMigrateLegacy();
  (state.ativos||[]).forEach(a=>{
    if(a.qt&&a.qt.auto&&a.qt.price){
      const q=Number(a.qt.qty||inferQty(a)||1);
      a.atual=Number((q*a.qt.price).toFixed(2));a.val=a.atual;
    }
  });
  const res=origRI.apply(this,arguments);
  injectForm();enhance();
  return res;
};
const origAdd=window.addInv;
window.addInv=function(e){
  const edId=window._editInv;
  const nome=g('inv-nome')?g('inv-nome').value.trim():'';
  const invV=g('inv-investido')?parseFloat(g('inv-investido').value):NaN;
  if(!nome||!isFinite(invV)||invV<0)return origAdd.apply(this,arguments);
  const prev=(state.ativos||[]).length;
  let auto=g('qt-auto')?g('qt-auto').checked:false;
  let ticker=g('qt-ticker')?norm(g('qt-ticker').value):'';
  if(!ticker&&/^[A-Z0-9]{3,12}$/.test(norm(nome)))ticker=norm(nome);
  const qtyRaw=g('qt-qty')?parseFloat(g('qt-qty').value):1;
  const qty=isFinite(qtyRaw)&&qtyRaw>0?qtyRaw:1;
  if(!auto&&ticker&&qty>1)auto=true;
  if(auto&&!ticker){if(typeof toast==='function')toast('Informe o ticker');return false}
  if(auto){const yi=g('yi-auto');if(yi&&yi.checked){yi.checked=false;yi.dispatchEvent(new Event('change'));}}
  const oldAt=(edId&&(state.ativos||[]).find(x=>x.id===edId))?state.ativos.find(x=>x.id===edId).atual:null;
  const res=origAdd.apply(this,arguments);
  let a=edId?(state.ativos||[]).find(x=>x.id===edId):((state.ativos||[]).length>prev?state.ativos[state.ativos.length-1]:null);
  if(a){
    if(auto){
      const prevQt=a.qt?{...a.qt}:null;
      a.qt={auto:true,ticker,qty,price:prevQt&&prevQt.ticker===ticker?prevQt.price:undefined,ts:prevQt&&prevQt.ticker===ticker?prevQt.ts:0,src:prevQt?prevQt.src:'pendente'};
      a.auto=false;
      const c=cache[ticker];
      if(c)apply(a,c);
      else{
        const unit=(oldAt&&oldAt>0&&oldAt<invV/1.5)?oldAt:(invV>0?Number((invV/qty).toFixed(2)):0);
        if(unit>0){a.qt.price=unit;a.qt.ts=now();a.qt.src='estimado';a.atual=Number((qty*unit).toFixed(2));a.val=a.atual;}
        fetchTicker(ticker).then(q=>{
          cache[ticker]=q;saveCache();apply(a,q);
          if(typeof save==='function')save();
          if(typeof renderAll==='function')renderAll();
        }).catch(()=>{
          a.qt.src='falhou';
          if(typeof save==='function')save();
          if(typeof renderAll==='function')renderAll();
        });
      }
    }else if(a.qt){a.qt.auto=false}
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
  }
  return res;
};
const origEdit=window.editInv;
window.editInv=function(id){
  origEdit(id);
  const a=(state.ativos||[]).find(x=>x.id===id);if(!a)return;
  injectForm();
  const chk=g('qt-auto');if(chk)chk.checked=!!(a.qt&&a.qt.auto);
  const tk=g('qt-ticker');if(tk)tk.value=(a.qt&&a.qt.ticker)||(/^[A-Z0-9]{3,12}$/.test(norm(a.nome))?norm(a.nome):'');
  const q=g('qt-qty');if(q)q.value=(a.qt&&a.qt.qty)||inferQty(a);
  const tok=g('qt-token');if(tok)tok.value=getToken();
  if(chk&&chk.dispatchEvent)chk.dispatchEvent(new Event('change'));
};
function boot(){
  addCSS();autoMigrateLegacy();injectForm();ensureBtn();
  if(typeof renderAll==='function')renderAll();
  if(navigator.onLine)setTimeout(()=>refresh(false,true),900);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
