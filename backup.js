(function(){
const clean=s=>String(s||'').replace(/\s+pendente$/i,'');
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fB=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

function buildCleanState(){
  const cp=JSON.parse(JSON.stringify(state));
  let i=1;
  (cp.tx||[]).forEach(t=>{t.id='t'+(i++)});
  (cp.rec||[]).forEach((r,k)=>{r.id='r'+(k+1)});
  (cp.ativos||[]).forEach((a,k)=>{a.id='a'+(k+1)});
  return cp;
}

window.exportBkp=function(){
  const prof=localStorage.getItem('finauto_nm')||'Sem nome';
  const now=new Date();
  const dt=now.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const dateFile=now.toISOString().slice(0,10);
  const cleanState=buildCleanState();
  const payload={app:'FinAuto',schemaVersion:2,exportedAt:now.toISOString(),profileName:prof,state:cleanState};
  const jsonSafe=JSON.stringify(payload).replace(/</g,'\\u003c');

  const tx=cleanState.tx||[];
  const rec=(tx.filter(t=>t.tp==='receita'&&!t.pend).reduce((s,t)=>s+t.amt,0));
  const desp=(tx.filter(t=>t.tp==='despesa'&&!t.pend).reduce((s,t)=>s+t.amt,0));
  const pend=(tx.filter(t=>t.pend).reduce((s,t)=>s+t.amt,0));
  const pat=(cleanState.ativos||[]).reduce((s,a)=>s+(Number(a.atual!=null?a.atual:a.val)||0),0);

  const txRows=[...tx].sort((a,b)=>b.d.localeCompare(a.d)).map(t=>{
    const isRec=t.tp==='receita';
    const pendT=t.pend?'<span class="badge pend">Pendente</span>':'';
    return `<tr class="${t.pend?'row-pend':''}">
      <td>${escH(t.d.split('-').reverse().join('/'))}</td>
      <td><b>${escH(clean(t.desc))}</b> ${pendT}</td>
      <td><span class="tag">${escH(t.cat||'Outros')}</span></td>
      <td>${escH(t.pg||'—')}</td>
      <td class="right ${isRec?'val-rec':'val-desp'}">${isRec?'+':'-'} ${fB(t.amt)}</td>
    </tr>`;
  }).join('')||'<tr><td colspan="5" class="empty">Nenhum lançamento cadastrado.</td></tr>';

  const recRows=(cleanState.rec||[]).map(r=>{
    let det='';
    try{
      const ps=(r.parts&&r.parts.length)?r.parts:[{dia:r.dia||0,val:r.amt}];
      det=ps.map(p=>(p.dia>0?'Dia '+p.dia:'Sem dia')+': '+fB(p.val)).join(' + ');
    }catch(e){det='';}
    return `<tr><td><b>${escH(r.desc)}</b></td><td><span class="tag">${escH(r.cat||'Outros')}</span></td><td>${r.tp==='receita'?'Receita':'Despesa'}</td><td>${escH(det)}</td><td class="right"><b>${fB(r.amt)}</b></td></tr>`;
  }).join('')||'<tr><td colspan="5" class="empty">Nenhum recorrente.</td></tr>';

  const atRows=(cleanState.ativos||[]).map(a=>{
    const inv=Number(a.inv!=null?a.inv:a.val||0), at=Number(a.atual!=null?a.atual:a.val||0);
    const rend=at-inv;
    return `<tr><td><b>${escH(a.nome)}</b>${a.reserva?' <span class="badge res">Reserva</span>':''}</td><td><span class="tag">${escH(a.classe||'Outro')}</span></td><td>${escH(a.inst||'—')}</td><td class="right">${fB(inv)}</td><td class="right"><b>${fB(at)}</b></td><td class="right ${rend>=0?'val-rec':'val-desp'}">${rend>=0?'+':'-'} ${fB(Math.abs(rend))}</td></tr>`;
  }).join('')||'<tr><td colspan="6" class="empty">Nenhum investimento cadastrado.</td></tr>';

  const metasRows=Object.entries(cleanState.metas||{}).filter(([,v])=>Number(v)>0)
    .map(([k,v])=>`<div class="pill">${escH(k)}: <b>${fB(v)}</b></div>`).join('')||'<span class="empty">Sem metas definidas.</span>';
  const regrasRows=(cleanState.regras||[]).map(r=>`<span class="pill">${escH(r.k)} → ${escH(r.c)}</span>`).join('')||'<span class="empty">Sem regras.</span>';

  const html=`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Backup FinAuto — ${dateFile}</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f172a;color:#f1f5f9;padding:16px}
.wrap{max-width:860px;margin:0 auto}
.hdr{background:linear-gradient(135deg,#4f46e5,#3730a3);border-radius:18px;padding:18px 20px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.hdr h1{margin:0;font-size:20px}
.hdr p{margin:4px 0 0;font-size:12px;opacity:.85}
.badge-rest{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);padding:6px 10px;border-radius:999px;font-size:11px;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px}
@media(min-width:640px){.grid{grid-template-columns:repeat(4,1fr)}}
.card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:12px}
.card small{display:block;font-size:10px;text-transform:uppercase;color:#94a3b8;font-weight:700;letter-spacing:.04em}
.card b{display:block;font-size:17px;margin-top:4px}
.rec{color:#34d399}.desp{color:#fb7185}.amb{color:#fbbf24}.ind{color:#a5b4fc}
.sec{background:#1e293b;border:1px solid #334155;border-radius:16px;padding:14px;margin-bottom:14px}
.sec h2{margin:0 0 10px;font-size:14px;color:#c7d2fe;display:flex;align-items:center;gap:6px}
table{width:100%;border-collapse:collapse;font-size:12px}
th{text-align:left;font-size:10px;text-transform:uppercase;color:#94a3b8;padding:6px 4px;border-bottom:1px solid #334155}
td{padding:8px 4px;border-bottom:1px solid #243044;vertical-align:middle}
td.right,th.right{text-align:right;white-space:nowrap}
tr.row-pend td{background:rgba(245,158,11,.08)}
tr.row-pend td:first-child{border-left:3px solid #f59e0b}
.val-rec{color:#34d399;font-weight:700}.val-desp{color:#fb7185;font-weight:700}
.tag{background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 7px;font-size:10px;color:#cbd5e1}
.badge{display:inline-block;border-radius:999px;padding:1px 7px;font-size:10px;font-weight:700}
.badge.pend{background:rgba(245,158,11,.2);color:#fbbf24}
.badge.res{background:rgba(16,185,129,.2);color:#34d399}
.pill{display:inline-block;background:#0f172a;border:1px solid #334155;border-radius:999px;padding:4px 9px;font-size:11px;margin:3px 4px 0 0}
.empty{color:#64748b;text-align:center;padding:12px;font-size:12px}
.note{margin-top:12px;font-size:11px;color:#94a3b8;line-height:1.5;background:#111c31;border:1px dashed #334155;border-radius:12px;padding:10px}
@media print{body{background:#fff;color:#000}.card,.sec{border-color:#ccc;background:#fff;color:#000}.hdr{background:#4338ca!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<div class="wrap">
  <div class="hdr">
    <div>
      <h1>FinAuto — Backup Financeiro</h1>
      <p>Perfil: <b>${escH(prof)}</b> • Gerado em ${escH(dt)}</p>
    </div>
    <span class="badge-rest">Restaurável no app</span>
  </div>

  <div class="grid">
    <div class="card"><small>Receitas confirmadas</small><b class="rec">${fB(rec)}</b></div>
    <div class="card"><small>Despesas confirmadas</small><b class="desp">- ${fB(desp)}</b></div>
    <div class="card"><small>Pendentes</small><b class="amb">${fB(pend)}</b></div>
    <div class="card"><small>Patrimônio atual</small><b class="ind">${fB(pat)}</b></div>
  </div>

  <div class="sec">
    <h2>Lançamentos (${tx.length})</h2>
    <table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Pgto</th><th class="right">Valor</th></tr></thead>
    <tbody>${txRows}</tbody></table>
  </div>

  <div class="sec">
    <h2>Recorrentes (${(cleanState.rec||[]).length})</h2>
    <table><thead><tr><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Dias/Valores</th><th class="right">Total</th></tr></thead>
    <tbody>${recRows}</tbody></table>
  </div>

  <div class="sec">
    <h2>Investimentos e Patrimônio (${(cleanState.ativos||[]).length})</h2>
    <table><thead><tr><th>Ativo</th><th>Classe</th><th>Instituição</th><th class="right">Investido</th><th class="right">Atual</th><th class="right">Rendimento</th></tr></thead>
    <tbody>${atRows}</tbody></table>
  </div>

  <div class="sec">
    <h2>Metas mensais</h2>
    <div>${metasRows}</div>
    <h2 style="margin-top:12px">Regras de categorização</h2>
    <div>${regrasRows}</div>
  </div>

  <div class="note">
    <b>Como restaurar:</b> abra o FinAuto e toque em <b>Importar</b>, selecionando este mesmo arquivo. Todos os lançamentos, recorrentes, metas, regras e investimentos voltam na hora.<br>
    <b>Arquivo autossuficiente:</b> você pode guardá-lo no WhatsApp, Drive ou e-mail. Ao abrir, verá este relatório; ao importar no app, ele lê os dados embutidos.
  </div>
</div>
<script id="finauto-backup-data" type="application/json">${jsonSafe}</script>
</body>
</html>`;

  const blob=new Blob([html],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='finauto_backup_'+dateFile+'.html'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  try{localStorage.setItem('finauto_last_backup',now.toISOString())}catch(e){}
  if(typeof toast==='function')toast('Backup visual (.html) exportado!');
};

window.importBkp=function(){
  const i=document.createElement('input');
  i.type='file';
  i.accept='.html,.json,application/json,text/html';
  i.onchange=()=>{
    const file=i.files&&i.files[0]; if(!file)return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const raw=String(r.result||'');
        let payload=null;
        const m=raw.match(/<script[^>]*id=["']finauto-backup-data["'][^>]*>([\s\S]*?)<\/script>/i);
        if(m) payload=JSON.parse(m[1]);
        else payload=JSON.parse(raw);
        const s=payload.state||payload;
        if(!s||!Array.isArray(s.tx)){ if(typeof toast==='function')toast('Backup inválido'); return; }
        if(!confirm('Importar backup com '+s.tx.length+' lançamentos? Isso substituirá seus dados atuais.'))return;
        if(typeof pushUndo==='function')pushUndo(state,'importação de backup');
        const base=typeof defState==='function'?defState():{tx:[],rec:[],metas:{},regras:[],ativos:[]};
        state={...base,...s,_version:2};
        if(typeof save==='function')save();
        if(payload.profileName){
          const pk=(typeof PKEY!=='undefined'?PKEY:'finauto_nm');
          localStorage.setItem(pk,payload.profileName);
        }
        if(typeof renderAll==='function')renderAll();
        if(typeof toast==='function')toast('Backup importado ('+s.tx.length+' lançamentos)!');
      }catch(e){
        if(typeof toast==='function')toast('Não foi possível ler o backup.');
      }
    };
    r.readAsText(file);
  };
  i.click();
};
})();
