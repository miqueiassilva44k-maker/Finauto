(function(){
const clean=s=>String(s||'').replace(/\s+pendente$/i,'');
function css(){
  if(document.getElementById('fa-ui-css'))return;
  const st=document.createElement('style'); st.id='fa-ui-css';
  st.textContent=`
  .fa-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
  .fa-tools select{height:36px;border-radius:12px;padding:0 10px;font-size:12px;font-weight:600}
  .fa-tool{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 11px;border-radius:12px;font-size:11px;font-weight:700;border:1px solid #e2e8f0;background:#f1f5f9;color:#334155;transition:.15s;cursor:pointer}
  .fa-tool:hover{background:#e2e8f0;transform:translateY(-1px)}
  .fa-tool svg{width:15px;height:15px}
  .fa-tool.fa-primary{background:#4f46e5;color:#fff;border-color:#4f46e5}
  .fa-tool.fa-primary:hover{background:#4338ca}
  .fa-tool.fa-danger:hover{background:#fee2e2;color:#e11d48;border-color:#fecdd3}
  .dark .fa-tool{background:#1e293b;border-color:#334155;color:#cbd5e1}
  .dark .fa-tool:hover{background:#334155;color:#fff}
  .dark .fa-tool.fa-primary{background:#4f46e5;color:#fff;border-color:#6366f1}
  .dark .fa-tool.fa-danger:hover{background:#4c0519;color:#fb7185;border-color:#881337}
  .dark .fa-tools select{background:#0f172a;border-color:#334155;color:#f1f5f9}
  .fa-tx-sum{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}
  @media(min-width:640px){.fa-tx-sum{grid-template-columns:repeat(4,1fr)}}
  .fa-sp{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:10px 12px}
  .dark .fa-sp{background:#1e293b;border-color:#334155}
  .fa-sp small{display:block;font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;letter-spacing:.03em}
  .fa-sp b{font-size:15px;font-weight:800}
  #tab-tx thead{display:none}
  .fa-tx-card{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border-radius:16px;background:#fff;border:1px solid #e2e8f0;margin-bottom:8px;transition:.15s}
  .fa-tx-card:hover{border-color:#cbd5e1;box-shadow:0 2px 8px rgba(0,0,0,.04)}
  .dark .fa-tx-card{background:#1e293b;border-color:#334155}
  .dark .fa-tx-card:hover{border-color:#475569}
  .fa-tx-card.fa-pend{background:rgba(245,158,11,.07);border-color:rgba(245,158,11,.35);border-left:4px solid #f59e0b}
  .dark .fa-tx-card.fa-pend{background:rgba(245,158,11,.10);border-color:rgba(245,158,11,.25);border-left:4px solid #fbbf24}
  .fa-tx-ico{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .fa-tx-ico svg{width:18px;height:18px}
  .fa-ico-rec{background:rgba(16,185,129,.14);color:#059669}
  .dark .fa-ico-rec{background:rgba(52,211,153,.15);color:#34d399}
  .fa-ico-desp{background:rgba(244,63,94,.12);color:#e11d48}
  .dark .fa-ico-desp{background:rgba(251,113,133,.15);color:#fb7185}
  .fa-tx-mid{flex:1;min-width:0}
  .fa-tx-desc{font-size:13px;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .fa-tx-meta{font-size:11px;color:#64748b;margin-top:3px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .fa-tag{padding:2px 7px;border-radius:999px;background:#f1f5f9;color:#475569;font-weight:600;font-size:10px}
  .dark .fa-tag{background:#0f172a;color:#94a3b8}
  .fa-tx-right{text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:6px}
  .fa-tx-val{font-size:14px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
  .fa-val-rec{color:#059669}.dark .fa-val-rec{color:#34d399}
  .fa-val-desp{color:#e11d48}.dark .fa-val-desp{color:#fb7185}
  .fa-tx-acts{display:flex;align-items:center;gap:6px}
  .fa-act-ok{display:inline-flex;align-items:center;gap:4px;background:#10b981;color:#fff;border-radius:9px;padding:5px 9px;font-size:11px;font-weight:700;border:0;cursor:pointer}
  .fa-act-ok:hover{background:#059669}
  .fa-act-del{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9px;border:1px solid #e2e8f0;background:transparent;color:#94a3b8;cursor:pointer}
  .fa-act-del:hover{color:#e11d48;border-color:#fecdd3;background:#fff1f2}
  .dark .fa-act-del{border-color:#334155}
  .dark .fa-act-del:hover{background:#4c0519;border-color:#881337;color:#fb7185}
  .fa-empty{text-align:center;padding:28px 12px;color:#94a3b8;font-size:12px}
  .fa-modal{position:fixed;inset:0;z-index:99;background:rgba(15,23,42,.65);display:flex;align-items:center;justify-content:center;padding:16px}
  .fa-modal-box{background:#fff;color:#0f172a;border-radius:20px;max-width:440px;width:100%;max-height:85vh;overflow:auto;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.35)}
  .dark .fa-modal-box{background:#1e293b;color:#f8fafc;border:1px solid #334155}
  .fa-modal-box h3{font-size:15px;font-weight:800;margin-bottom:10px}
  .fa-help-row{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:12px}
  .dark .fa-help-row{border-color:#334155}
  .fa-help-row b{min-width:76px;color:#4f46e5}
  .dark .fa-help-row b{color:#a5b4fc}
  `;
  document.head.appendChild(st);
}
function logo(){
  const box=document.querySelector('header .bg-brand-600');
  if(box&&box.textContent.trim()==='F'){
    box.innerHTML='<img src="icon.svg?v=2" alt="FinAuto" class="w-full h-full object-cover rounded-xl">';
    box.classList.add('p-0','overflow-hidden');
  }
}
window.faHelp=function(){
  if(document.getElementById('fa-help'))return;
  const m=document.createElement('div'); m.id='fa-help'; m.className='fa-modal';
  m.onclick=e=>{if(e.target===m)m.remove()};
  m.innerHTML=`<div class="fa-modal-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h3 style="margin:0">Guia dos botões</h3>
      <button onclick="document.getElementById('fa-help').remove()" style="font-size:18px;color:#94a3b8;background:none;border:0;cursor:pointer">✕</button>
    </div>
    <div class="fa-help-row"><b>Mês</b><span>Escolhe o mês de referência exibido no Dashboard, Lançamentos e relatórios.</span></div>
    <div class="fa-help-row"><b>Excel</b><span>Baixa um relatório .xlsx estilizado com abas de Resumo, Lançamentos e Patrimônio.</span></div>
    <div class="fa-help-row"><b>Tema</b><span>Alterna entre o modo claro e o modo escuro.</span></div>
    <div class="fa-help-row"><b>Backup</b><span>Salva um arquivo .json com todos os seus dados (lançamentos, metas, regras e investimentos).</span></div>
    <div class="fa-help-row"><b>Importar</b><span>Restaura um arquivo de backup .json para recuperar ou transferir seus dados.</span></div>
    <div class="fa-help-row" style="border:0"><b>Limpar</b><span>Apaga os dados deste aparelho e começa do zero (pede confirmação).</span></div>
    <button onclick="document.getElementById('fa-help').remove()" class="fa-tool fa-primary" style="width:100%;justify-content:center;margin-top:12px">Entendi</button>
  </div>`;
  document.body.appendChild(m);
};
function syncThemeBtn(){
  const b=document.getElementById('theme-btn'); if(!b)return;
  const dark=document.documentElement.classList.contains('dark');
  b.innerHTML='<i data-lucide="'+(dark?'sun':'moon')+'"></i><span>Tema</span>';
  if(window.lucide)lucide.createIcons();
}
window.toggleTheme=function(){
  const k='finauto_theme';
  const next=localStorage.getItem(k)==='dark'?'light':'dark';
  localStorage.setItem(k,next);
  document.documentElement.classList.toggle('dark',next==='dark');
  if(window.Chart){
    Chart.defaults.color=next==='dark'?'#94a3b8':'#475569';
    Chart.defaults.borderColor=next==='dark'?'#334155':'rgba(0,0,0,0.06)';
  }
  syncThemeBtn();
  if(typeof renderAll==='function')setTimeout(renderAll,60);
};
function toolbar(){
  const sel=document.getElementById('month'); if(!sel)return;
  const box=sel.parentElement; if(!box||box._faTool)return;
  box._faTool=true; box.className='fa-tools';
  box.innerHTML='';
  sel.className='';
  box.appendChild(sel);
  const add=(html,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className='fa-tool '+(cls||'');b.innerHTML=html;b.onclick=fn;box.appendChild(b);return b};
  const ex=add('<i data-lucide="file-spreadsheet"></i><span>Excel</span>',()=>exportCSV()); ex.title='Exportar relatório Excel (.xlsx) estilizado'; ex.setAttribute('aria-label','Exportar Excel');
  const th=add('<i data-lucide="sun"></i><span>Tema</span>',()=>toggleTheme()); th.id='theme-btn'; th.title='Alternar entre tema claro e escuro'; th.setAttribute('aria-label','Alternar tema');
  const bk=add('<i data-lucide="hard-drive-download"></i><span>Backup</span>',()=>exportBkp()); bk.title='Salvar backup completo em JSON'; bk.setAttribute('aria-label','Exportar backup');
  const im=add('<i data-lucide="upload"></i><span>Importar</span>',()=>importBkp()); im.title='Restaurar backup JSON'; im.setAttribute('aria-label','Importar backup');
  const rs=add('<i data-lucide="rotate-ccw"></i><span>Limpar</span>',()=>resetAll(),'fa-danger'); rs.title='Apagar todos os dados deste aparelho'; rs.setAttribute('aria-label','Limpar dados');
  const hp=add('<i data-lucide="help-circle"></i><span>Guia</span>',()=>faHelp(),'fa-primary'); hp.title='Ver o que cada botão faz'; hp.setAttribute('aria-label','Guia dos botões');
  syncThemeBtn();
}
function txSummary(){
  const sec=document.getElementById('tab-tx'); if(!sec)return;
  let el=document.getElementById('fa-tx-sum');
  if(!el){
    el=document.createElement('div'); el.id='fa-tx-sum'; el.className='fa-tx-sum';
    const card=sec.firstElementChild; if(card)sec.insertBefore(el,card);
  }
  const m=typeof getM==='function'?getM():'';
  const txf=(state.tx||[]).filter(t=>t.d.startsWith(m));
  const rec=txf.filter(t=>t.tp==='receita'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const desp=txf.filter(t=>t.tp==='despesa'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const pend=txf.filter(t=>t.pend).reduce((s,t)=>s+t.amt,0);
  el.innerHTML=
    '<div class="fa-sp"><small>Receitas confirmadas</small><b style="color:#10b981">'+fBRL(rec)+'</b></div>'+
    '<div class="fa-sp"><small>Despesas confirmadas</small><b style="color:#f43f5e">- '+fBRL(desp)+'</b></div>'+
    '<div class="fa-sp"><small>Pendentes</small><b style="color:#f59e0b">'+fBRL(pend)+'</b></div>'+
    '<div class="fa-sp"><small>Lançamentos no mês</small><b>'+txf.length+'</b></div>';
}
window.renderTx=function(){
  txSummary();
  const m=getM();
  const q=(document.getElementById('q').value||'').toLowerCase();
  const ftEl=document.getElementById('ft');
  if(ftEl&&!ftEl.querySelector('option[value="pendente"]')){
    ftEl.insertAdjacentHTML('beforeend','<option value="pendente">Pendentes</option><option value="confirmado">Confirmados</option>');
  }
  const ft=ftEl?ftEl.value:'todos';
  const list=(state.tx||[])
    .filter(t=>t.d.startsWith(m))
    .filter(t=>ft==='todos'||(ft==='pendente'?t.pend:(ft==='confirmado'?!t.pend:t.tp===ft)))
    .filter(t=>clean(t.desc).toLowerCase().includes(q)||String(t.cat||'').toLowerCase().includes(q))
    .sort((a,b)=>b.d.localeCompare(a.d));
  const tb=document.getElementById('tb'); if(!tb)return;
  if(!list.length){
    tb.innerHTML='<tr><td colspan="6" style="padding:0;border:0"><div class="fa-empty">Nenhum lançamento encontrado.<br>Use a barra inteligente acima para adicionar.</div></td></tr>';
    return;
  }
  tb.innerHTML=list.map(t=>{
    const isRec=t.tp==='receita';
    const val=(isRec?'+ ':'- ')+fBRL(t.amt);
    const dShort=t.d.split('-').reverse().join('/');
    const ok=t.pend?'<button type="button" class="fa-act-ok" onclick="confirmTx(\''+t.id+'\')" title="Confirmar">✓ OK</button>':'';
    const del='<button type="button" class="fa-act-del" onclick="delTx(\''+t.id+'\')" title="Excluir">✕</button>';
    return '<tr style="border:0"><td colspan="6" style="padding:0;border:0">'+
      '<div class="fa-tx-card '+(t.pend?'fa-pend':'')+'">'+
        '<div class="fa-tx-ico '+(isRec?'fa-ico-rec':'fa-ico-desp')+'"><i data-lucide="'+(isRec?'arrow-up-right':'arrow-down-left')+'"></i></div>'+
        '<div class="fa-tx-mid">'+
          '<div class="fa-tx-desc">'+esc(clean(t.desc))+(t.pend?' <span class="pend-badge">Pendente</span>':'')+'</div>'+
          '<div class="fa-tx-meta"><span>'+dShort+'</span><span class="fa-tag">'+esc(t.cat||'Outros')+'</span><span class="fa-tag">'+esc(t.pg||'—')+'</span></div>'+
        '</div>'+
        '<div class="fa-tx-right">'+
          '<div class="fa-tx-val '+(isRec?'fa-val-rec':'fa-val-desp')+'">'+val+'</div>'+
          '<div class="fa-tx-acts">'+ok+del+'</div>'+
        '</div>'+
      '</div>'+
    '</td></tr>';
  }).join('');
  if(window.lucide)lucide.createIcons();
};
function init(){
  css(); logo(); toolbar();
  if(typeof renderAll==='function')renderAll();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init); else init();
})();
