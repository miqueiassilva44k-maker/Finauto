(function(){
const clean=s=>String(s||'').replace(/\s+pendente$/i,'');
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const FMT_BRL='"R$" #,##0.00;[Red]-"R$" #,##0.00';
const FMT_PCT='0.0%';
const C={indigo:'FF4F46E5',indigo2:'FF6366F1',dark:'FF312E81',soft:'FFEEF2FF',slate:'FFF8FAFC',slate2:'FFF1F5F9',border:'FFE2E8F0',txt:'FF1E293B',mut:'FF64748B',green:'FF059669',red:'FFE11D48',amberBg:'FFFEF3C7',amberTxt:'FF92400E',white:'FFFFFFFF'};
const THIN={style:'thin',color:{argb:C.border}};
const SIDE={top:THIN,bottom:THIN,left:THIN,right:THIN};
const BD={top:THIN,bottom:THIN,left:THIN,right:THIN};

function mcell(ws,r1,c1,r2,c2,val,opt){
  opt=opt||{};
  const sides=opt.sides||'tblr';
  for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++){
    const cell=ws.getCell(r,c);
    if(opt.fill)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:opt.fill}};
    if(opt.border!==false){
      const b=cell.border||{};
      if(r===r1&&sides.includes('t'))b.top=SIDE.top;
      if(r===r2&&sides.includes('b'))b.bottom=SIDE.bottom;
      if(c===c1&&sides.includes('l'))b.left=SIDE.left;
      if(c===c2&&sides.includes('r'))b.right=SIDE.right;
      cell.border=b;
    }
  }
  if(r1!==r2||c1!==c2)ws.mergeCells(r1,c1,r2,c2);
  const master=ws.getCell(r1,c1);
  if(val!==undefined)master.value=val;
  if(opt.font)master.font=opt.font;
  if(opt.align)master.alignment=opt.align;
  if(opt.numFmt)master.numFmt=opt.numFmt;
  return master;
}
function title(ws,text,sub,cols){
  mcell(ws,1,1,1,cols,text,{fill:C.indigo,font:{bold:true,size:15,color:{argb:C.white}},align:{vertical:'middle',horizontal:'left',indent:1}});
  ws.getRow(1).height=32;
  if(sub){
    mcell(ws,2,1,2,cols,sub,{fill:C.indigo2,font:{size:9,italic:true,color:{argb:C.white}},align:{vertical:'middle',horizontal:'left',indent:1}});
    ws.getRow(2).height=20;
  }
}
function section(ws,row,text,cols){
  mcell(ws,row,1,row,cols,text,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{vertical:'middle',horizontal:'left',indent:1}});
  ws.getRow(row).height=22;
}
function headerRow(ws,row,vals,aligns){
  vals.forEach((v,i)=>{
    const al=(aligns&&aligns[i])||'left';
    const cell=ws.getCell(row,i+1);
    cell.value=v;
    cell.font={bold:true,size:9,color:{argb:C.white}};
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.indigo}};
    cell.alignment={vertical:'middle',horizontal:al,indent:al==='left'?1:0};
    cell.border=BD;
  });
  ws.getRow(row).height=22;
}
function styleRow(ws,row,count,zebraIdx,opt){
  const rw=ws.getRow(row);
  for(let c=1;c<=count;c++){
    const cell=rw.getCell(c);
    cell.border=BD;
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:zebraIdx%2?C.white:C.slate2}};
    if(!cell.font)cell.font={size:10,color:{argb:C.txt}};
  }
  rw.height=(opt&&opt.height)||19;
}
function doughnut(porCat){
  try{
    const entries=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);
    if(!entries.length)return null;
    const W=420,H=220;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#1e293b';ctx.fillRect(0,0,W,H);
    const cx=110,cy=110,R=82,rad=46;
    const cols=['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#64748b'];
    const tot=entries.reduce((s,e)=>s+e[1],0);
    let ang=-Math.PI/2;
    entries.forEach((e,i)=>{
      const end=ang+(e[1]/tot)*Math.PI*2;
      ctx.beginPath();
      ctx.moveTo(cx+Math.cos(ang)*R,cy+Math.sin(ang)*R);
      ctx.arc(cx,cy,R,ang,end);
      ctx.arc(cx,cy,rad,end,ang,true);
      ctx.closePath();
      ctx.fillStyle=cols[i%cols.length];
      ctx.fill();
      ang=end;
    });
    ctx.font='600 11px system-ui,sans-serif';
    let ly=40;
    entries.slice(0,7).forEach((e,i)=>{
      ctx.fillStyle=cols[i%cols.length];
      ctx.fillRect(200,ly-8,10,10);
      ctx.fillStyle='#cbd5e1';
      const pct=Math.round((e[1]/tot)*100);
      ctx.fillText(String(e[0]).slice(0,16)+'  '+pct+'%',218,ly+1);
      ly+=20;
    });
    return cv.toDataURL('image/png');
  }catch(e){return null}
}

window.exportCSV=async function(){
  if(!window.ExcelJS){ if(typeof toast==='function')toast('Biblioteca Excel não carregou'); return; }
  if(typeof toast==='function')toast('Gerando Excel completo...');
  const m=(typeof getM==='function'?getM():'')||'';
  const mLbl=(typeof fML==='function'?fML(m):m);
  const prof=localStorage.getItem(typeof PKEY!=='undefined'?PKEY:'finauto_nm')||'Meu perfil';
  const tx=[...(state.tx||[])].sort((a,b)=>a.d.localeCompare(b.d));
  const txf=tx.filter(t=>t.d.startsWith(m));
  const rec=txf.filter(t=>t.tp==='receita'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const desp=txf.filter(t=>t.tp==='despesa'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const recP=txf.filter(t=>t.tp==='receita'&&t.pend).reduce((s,t)=>s+t.amt,0);
  const despP=txf.filter(t=>t.tp==='despesa'&&t.pend).reduce((s,t)=>s+t.amt,0);
  const salConf=rec-desp, salPrev=(rec+recP)-(desp+despP);
  const pat=(state.ativos||[]).reduce((s,a)=>s+(Number(a.atual!=null?a.atual:a.val)||0),0);
  const totalDesp=desp+despP, sob=totalDesp>0?(pat/totalDesp).toFixed(1):'0.0';

  const wb=new ExcelJS.Workbook();
  wb.creator='FinAuto'; wb.title='FinAuto — Relatório Financeiro'; wb.created=new Date();

  /* ===== RESUMO ===== */
  const wsR=wb.addWorksheet('Resumo');
  wsR.properties.tabColor={argb:C.indigo};
  wsR.columns=[{width:16},{width:16},{width:16},{width:16},{width:16},{width:16}];
  title(wsR,'FinAuto — Relatório Financeiro',mLbl+'  •  Perfil: '+prof,6);
  const card=(row,c1,label,value,color)=>{
    mcell(wsR,row,c1,row,c1+1,label,{sides:'tlr',fill:C.slate,font:{size:8,bold:true,color:{argb:C.mut}},align:{vertical:'middle',horizontal:'left',indent:1}});
    mcell(wsR,row+1,c1,row+1,c1+1,value,{sides:'blr',fill:C.slate,font:{size:14,bold:true,color:{argb:color}},align:{vertical:'middle',horizontal:'left',indent:1}});
    wsR.getRow(row).height=16; wsR.getRow(row+1).height=28;
  };
  wsR.getRow(3).height=8;
  card(4,1,'RECEITAS CONFIRMADAS',rec,C.green);
  card(4,3,'DESPESAS CONFIRMADAS',-desp,C.red);
  card(4,5,'SALDO ATUAL',salConf,salConf>=0?C.green:C.red);
  wsR.getRow(6).height=8;
  card(7,1,'SALDO PREVISTO',salPrev,salPrev>=0?C.green:C.red);
  card(7,3,'PATRIMÔNIO ATUAL',pat,C.indigo);
  card(7,5,'SOBREVIVÊNCIA',Number(sob)+' meses',C.dark);
  wsR.getRow(9).height=8;

  let row=10;
  section(wsR,row,'GASTOS POR CATEGORIA NO MÊS',6); row++;
  headerRow(wsR,row,['Categoria','Valor gasto','% do total'],['left','right','right']); row++;
  const porCat={}; txf.filter(t=>t.tp==='despesa').forEach(t=>porCat[t.cat]=(porCat[t.cat]||0)+t.amt);
  const cats=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);
  const totalCat=cats.reduce((s,e)=>s+e[1],0);
  if(!cats.length){
    mcell(wsR,row,1,row,3,'Sem despesas neste mês.',{font:{italic:true,color:{argb:C.mut}},align:{indent:1}}); row+=2;
  }else{
    let z=0;
    cats.forEach(([cat,val])=>{
      const rw=wsR.getRow(row);
      rw.getCell(1).value=cat;
      rw.getCell(2).value=Number(val); rw.getCell(2).numFmt=FMT_BRL; rw.getCell(2).alignment={horizontal:'right'};
      rw.getCell(3).value=totalCat>0?val/totalCat:0; rw.getCell(3).numFmt=FMT_PCT; rw.getCell(3).alignment={horizontal:'right'};
      styleRow(wsR,row,3,z); z++; row++;
    });
    try{
      wsR.addConditionalFormatting({ref:'B'+(row-cats.length)+':B'+(row-1),rules:[{type:'dataBar',gradient:false,color:{argb:C.indigo2},cfvo:[{type:'min'},{type:'max'}]}]});
    }catch(e){}
  }
  row++;
  section(wsR,row,'FLUXO DOS ÚLTIMOS 6 MESES',6); row++;
  headerRow(wsR,row,['Mês','Receitas','Despesas','Saldo','Poupança %'],['left','right','right','right','right']); row++;
  const months=[]; for(let i=-5;i<=0;i++) months.push(typeof addM==='function'?addM(m,i):m);
  let zf=0;
  months.forEach(mk=>{
    const txs=(state.tx||[]).filter(t=>t.d.startsWith(mk));
    const r1=txs.filter(t=>t.tp==='receita').reduce((s,t)=>s+t.amt,0);
    const d1=txs.filter(t=>t.tp==='despesa').reduce((s,t)=>s+t.amt,0);
    const s1=r1-d1;
    const rw=wsR.getRow(row);
    rw.getCell(1).value=(typeof fML==='function'?fML(mk):mk);
    rw.getCell(2).value=Number(r1); rw.getCell(2).numFmt=FMT_BRL; rw.getCell(2).alignment={horizontal:'right'};
    rw.getCell(3).value=-Number(d1); rw.getCell(3).numFmt=FMT_BRL; rw.getCell(3).alignment={horizontal:'right'};
    rw.getCell(4).value=Number(s1); rw.getCell(4).numFmt=FMT_BRL; rw.getCell(4).alignment={horizontal:'right'};
    rw.getCell(5).value=r1>0?s1/r1:0; rw.getCell(5).numFmt=FMT_PCT; rw.getCell(5).alignment={horizontal:'right'};
    styleRow(wsR,row,5,zf); zf++; row++;
  });
  row++;
  section(wsR,row,'DISTRIBUIÇÃO DAS DESPESAS',6); row++;
  const img=doughnut(porCat);
  if(img){
    const id=wb.addImage({base64:img.split(',')[1],extension:'png'});
    wsR.addImage(id,{tl:{col:0,row:row-1},ext:{width:420,height:220}});
    row+=11;
  }else{
    mcell(wsR,row,1,row,6,'Sem despesas para exibir gráfico.',{font:{italic:true,color:{argb:C.mut}},align:{indent:1}}); row++;
  }

  /* ===== LANÇAMENTOS ===== */
  const wsL=wb.addWorksheet('Lançamentos',{views:[{state:'frozen',ySplit:3}]});
  wsL.properties.tabColor={argb:'FF10B981'};
  wsL.columns=[{width:12},{width:30},{width:15},{width:10},{width:10},{width:12},{width:16}];
  title(wsL,'Lançamentos',tx.length+' lançamentos  •  '+prof,7);
  headerRow(wsL,3,['Data','Descrição','Categoria','Tipo','Pagamento','Status','Valor (R$)'],['left','left','left','left','left','left','right']);
  let rL=4, al=0;
  tx.forEach(t=>{
    const rw=wsL.getRow(rL++);
    rw.values=[t.d.split('-').reverse().join('/'),clean(t.desc),t.cat||'Outros',t.tp==='receita'?'Receita':'Despesa',t.pg||'—',t.pend?'Pendente':'Confirmado',t.tp==='receita'?Number(t.amt):-Number(t.amt)];
    rw.height=20;
    for(let c=1;c<=7;c++){
      const cell=rw.getCell(c);
      cell.border=BD;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:al%2?C.white:C.slate2}};
      cell.font={size:10,color:{argb:C.txt}};
      if(c===7){cell.numFmt=FMT_BRL;cell.font={size:10,bold:true,color:{argb:t.tp==='receita'?C.green:C.red}};cell.alignment={horizontal:'right'};}
      if(c===6){
        if(t.pend){cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.amberBg}};cell.font={size:10,bold:true,color:{argb:C.amberTxt}};}
        else cell.font={size:10,bold:true,color:{argb:C.green}};
      }
    }
    al++;
  });
  if(tx.length)wsL.autoFilter={from:'A3',to:'G'+(rL-1)};
  const sumVal=tx.reduce((s,t)=>s+(t.tp==='receita'?t.amt:-t.amt),0);
  mcell(wsL,rL,1,rL,6,'TOTAL LÍQUIDO',{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right',indent:1}});
  mcell(wsL,rL,7,rL,7,sumVal,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right'},numFmt:FMT_BRL});
  wsL.getRow(rL).height=22;

  /* ===== RECORRENTES ===== */
  const wsC=wb.addWorksheet('Recorrentes');
  wsC.properties.tabColor={argb:'FFF59E0B'};
  wsC.columns=[{width:28},{width:15},{width:10},{width:42},{width:15}];
  title(wsC,'Lançamentos Recorrentes (Fixos)','Dias e valores independentes por mês',5);
  headerRow(wsC,3,['Descrição','Categoria','Tipo','Dias e valores','Total (R$)'],['left','left','left','left','right']);
  let rC=4, ac=0, sumRec=0;
  (state.rec||[]).forEach(r0=>{
    let det='';
    try{const ps=(typeof getParts==='function'?getParts(r0):[{dia:r0.dia||0,val:r0.amt}]);det=ps.map(p=>(p.dia>0?'Dia '+p.dia:'Sem dia')+': '+money(p.val)).join(' + ');}catch(e){}
    const rw=wsC.getRow(rC++);
    rw.values=[r0.desc,r0.cat||'Outros',r0.tp==='receita'?'Receita':'Despesa',det,Number(r0.amt)];
    rw.height=20;
    for(let c=1;c<=5;c++){
      const cell=rw.getCell(c);
      cell.border=BD;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:ac%2?C.white:C.slate2}};
      cell.font={size:10,color:{argb:c===3?(r0.tp==='receita'?C.green:C.red):C.txt}};
      if(c===5){cell.numFmt=FMT_BRL;cell.font={size:10,bold:true,color:{argb:r0.tp==='receita'?C.green:C.red}};cell.alignment={horizontal:'right'};}
    }
    sumRec+=r0.tp==='receita'?r0.amt:-r0.amt;
    ac++;
  });
  if(!(state.rec||[]).length){
    mcell(wsC,4,1,4,5,'Nenhum recorrente cadastrado.',{font:{italic:true,color:{argb:C.mut}},align:{indent:1}});
  }else{
    mcell(wsC,rC,1,rC,4,'TOTAL RECORRENTES (líquido)',{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right',indent:1}});
    mcell(wsC,rC,5,rC,5,sumRec,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right'},numFmt:FMT_BRL});
    wsC.getRow(rC).height=22;
  }

  /* ===== PATRIMÔNIO ===== */
  const wsP=wb.addWorksheet('Patrimônio');
  wsP.properties.tabColor={argb:'FF8B5CF6'};
  wsP.columns=[{width:28},{width:14},{width:16},{width:15},{width:15},{width:15},{width:10},{width:9}];
  title(wsP,'Carteira de Investimentos e Patrimônio','Perfil: '+prof,8);
  headerRow(wsP,3,['Ativo','Classe','Instituição','Investido (R$)','Atual (R$)','Rendimento (R$)','Rend. %','Reserva'],['left','left','left','right','right','right','right','center']);
  let rP=4,totInv=0,totAt=0,ap=0;
  (state.ativos||[]).forEach(a=>{
    const inv=Number(a.inv!=null?a.inv:a.val||0),at=Number(a.atual!=null?a.atual:a.val||0);
    totInv+=inv; totAt+=at;
    const rw=wsP.getRow(rP++);
    rw.values=[a.nome,a.classe||'Outro',a.inst||'—',inv,at,at-inv,inv>0?(at-inv)/inv:0,a.reserva?'Sim':'Não'];
    rw.height=20;
    for(let c=1;c<=8;c++){
      const cell=rw.getCell(c);
      cell.border=BD;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:ap%2?C.white:C.slate2}};
      cell.font={size:10,color:{argb:C.txt}};
      if(c>=4&&c<=6){cell.numFmt=FMT_BRL;cell.alignment={horizontal:'right'};if(c===6)cell.font={size:10,bold:true,color:{argb:(at-inv)>=0?C.green:C.red}};}
      if(c===7){cell.numFmt=FMT_PCT;cell.alignment={horizontal:'right'};cell.font={size:10,bold:true,color:{argb:(at-inv)>=0?C.green:C.red}};}
      if(c===8)cell.alignment={horizontal:'center'};
    }
    ap++;
  });
  if(!(state.ativos||[]).length){
    mcell(wsP,4,1,4,8,'Nenhum investimento cadastrado.',{font:{italic:true,color:{argb:C.mut}},align:{indent:1}});
  }else{
    mcell(wsP,rP,1,rP,3,'TOTAL',{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{indent:1}});
    mcell(wsP,rP,4,rP,4,totInv,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right'},numFmt:FMT_BRL});
    mcell(wsP,rP,5,rP,5,totAt,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right'},numFmt:FMT_BRL});
    mcell(wsP,rP,6,rP,6,totAt-totInv,{fill:C.soft,font:{bold:true,size:10,color:{argb:(totAt-totInv)>=0?C.green:C.red}},align:{horizontal:'right'},numFmt:FMT_BRL});
    mcell(wsP,rP,7,rP,7,totInv>0?(totAt-totInv)/totInv:0,{fill:C.soft,font:{bold:true,size:10,color:{argb:C.dark}},align:{horizontal:'right'},numFmt:FMT_PCT});
    mcell(wsP,rP,8,rP,8,'',{fill:C.soft});
    wsP.getRow(rP).height=22;
  }

  /* ===== METAS E REGRAS ===== */
  const wsM=wb.addWorksheet('Metas e Regras');
  wsM.properties.tabColor={argb:'FF64748B'};
  wsM.columns=[{width:26},{width:18},{width:18},{width:26},{width:18}];
  title(wsM,'Metas Mensais e Regras de Categorização','Perfil: '+prof,5);
  let rM=4;
  section(wsM,rM,'METAS MENSAIS POR CATEGORIA',5); rM++;
  headerRow(wsM,rM,['Categoria','Meta (R$)']); rM++;
  let am=0;
  Object.entries(state.metas||{}).forEach(([k,v])=>{
    const rw=wsM.getRow(rM++);
    rw.values=[k,Number(v||0)]; rw.height=19;
    for(let c=1;c<=2;c++){
      const cell=rw.getCell(c);
      cell.border=BD;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:am%2?C.white:C.slate2}};
      cell.font={size:10,color:{argb:C.txt}};
      if(c===2){cell.numFmt=FMT_BRL;cell.alignment={horizontal:'right'};}
    }
    am++;
  });
  rM++;
  section(wsM,rM,'REGRAS DE CATEGORIZAÇÃO (DE → PARA)',5); rM++;
  headerRow(wsM,rM,['Palavra-chave','Categoria']); rM++;
  let ar=0;
  (state.regras||[]).forEach(rg=>{
    const rw=wsM.getRow(rM++);
    rw.values=[rg.k,rg.c]; rw.height=19;
    for(let c=1;c<=2;c++){
      const cell=rw.getCell(c);
      cell.border=BD;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:ar%2?C.white:C.slate2}};
      cell.font={size:10,color:{argb:C.txt}};
    }
    ar++;
  });

  const buf=await wb.xlsx.writeBuffer();
  const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='FinAuto_'+(m||'relatorio')+'.xlsx'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  if(typeof toast==='function')toast('Excel completo exportado!');
};
})();
