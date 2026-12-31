(function(){
const clean=s=>String(s||'').replace(/\s+pendente$/i,'');
const BRL='"R$" #,##0.00;[Red]-"R$" #,##0.00';
const C={indigo:'FF4F46E5',soft:'FFEEF2FF',dark:'FF312E81',slate:'FFF8FAFC',border:'FFE2E8F0',txt:'FF1E293B',mut:'FF64748B',green:'FF059669',red:'FFE11D48',amberBg:'FFFEF3C7',amberTxt:'FF92400E'};
const B={top:{style:'thin',color:{argb:C.border}},bottom:{style:'thin',color:{argb:C.border}},left:{style:'thin',color:{argb:C.border}},right:{style:'thin',color:{argb:C.border}}};

function styleTitle(ws,text,sub,cols){
  ws.mergeCells(1,1,1,cols);
  const t=ws.getCell(1,1);
  t.value=text; t.font={bold:true,size:15,color:{argb:'FFFFFFFF'}};
  t.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.indigo}};
  t.alignment={vertical:'middle',horizontal:'left',indent:1};
  ws.getRow(1).height=30;
  if(sub){
    ws.mergeCells(2,1,2,cols);
    const s=ws.getCell(2,1);
    s.value=sub; s.font={size:10,color:{argb:'FFFFFFFF'},italic:true};
    s.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF6366F1'}};
    s.alignment={vertical:'middle',horizontal:'left',indent:1};
    ws.getRow(2).height=20;
  }
}
function styleHeader(ws,row,cols){
  const r=ws.getRow(row); r.height=22;
  for(let c=1;c<=cols;c++){
    const cell=r.getCell(c);
    cell.font={bold:true,color:{argb:'FFFFFFFF'},size:10};
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.indigo}};
    cell.alignment={vertical:'middle',horizontal:c>=5?'right':'left'};
    cell.border=B;
  }
}
window.exportCSV=async function(){
  if(typeof toast==='function')toast('Gerando Excel estilizado...');
  const m=typeof getM==='function'?getM():'';
  const mLabel=typeof fML==='function'?fML(m):m;
  const prof=localStorage.getItem(typeof PKEY!=='undefined'?PKEY:'finauto_nm')||'Meu perfil';
  const wb=new ExcelJS.Workbook();
  wb.creator='FinAuto'; wb.created=new Date();

  const tx=[...(state.tx||[])].sort((a,b)=>a.d.localeCompare(b.d));
  const txf=tx.filter(t=>t.d.startsWith(m));
  const rec=txf.filter(t=>t.tp==='receita'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const desp=txf.filter(t=>t.tp==='despesa'&&!t.pend).reduce((s,t)=>s+t.amt,0);
  const recP=txf.filter(t=>t.tp==='receita'&&t.pend).reduce((s,t)=>s+t.amt,0);
  const despP=txf.filter(t=>t.tp==='despesa'&&t.pend).reduce((s,t)=>s+t.amt,0);
  const pat=(state.ativos||[]).reduce((s,a)=>s+a.val,0);
  const totalDesp=desp+despP;
  const sob=totalDesp>0?(pat/totalDesp).toFixed(1):'0.0';

  // ===== ABA RESUMO =====
  const wsR=wb.addWorksheet('Resumo');
  wsR.columns=[{width:28},{width:20},{width:4},{width:28},{width:20}];
  styleTitle(wsR,'FinAuto — Relatório Financeiro',mLabel+'  •  Perfil: '+prof,5);
  const kpis=[
    ['RECEITAS CONFIRMADAS',rec,C.green],
    ['DESPESAS CONFIRMADAS',-desp,C.red],
    ['SALDO ATUAL (CONFIRMADO)',rec-desp,(rec-desp)>=0?C.green:C.red],
    ['SALDO PREVISTO',(rec+recP)-(desp+despP),((rec+recP)-(desp+despP))>=0?C.green:C.red],
    ['PATRIMÔNIO TOTAL',pat,C.indigo],
    ['ÍNDICE DE SOBREVIVÊNCIA',Number(sob)+' meses',C.dark]
  ];
  let r=4;
  for(let i=0;i<kpis.length;i+=2){
    for(let j=0;j<2;j++){
      const k=kpis[i+j]; if(!k)continue;
      const c1=(j===0)?1:4, c2=(j===0)?2:5;
      wsR.mergeCells(r,c1,r,c2);
      const cell=wsR.getCell(r,c1);
      cell.value=k[0]+'\n'+k[1];
      cell.font={bold:true,size:11,color:{argb:k[2]}};
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.slate}};
      cell.alignment={vertical:'middle',horizontal:'left',wrapText:true,indent:1};
      cell.border=B;
    }
    wsR.getRow(r).height=40;
    r++;
  }
  r+=1;
  wsR.mergeCells(r,1,r,5);
  const brTitle=wsR.getCell(r,1);
  brTitle.value='GASTOS POR CATEGORIA NO MÊS';
  brTitle.font={bold:true,size:10,color:{argb:C.dark}};
  brTitle.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.soft}};
  r++;
  wsR.getRow(r).values=['Categoria','Valor gasto','','% do total',''];
  styleHeader(wsR,r,5);
  r++;
  const porCat={}; txf.filter(t=>t.tp==='despesa').forEach(t=>porCat[t.cat]=(porCat[t.cat]||0)+t.amt);
  const cats=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);
  cats.forEach(([c,v],idx)=>{
    const row=wsR.getRow(r);
    row.values=[c,v,'',totalDesp>0?(v/totalDesp):0,''];
    row.getCell(2).numFmt=BRL;
    row.getCell(4).numFmt='0.0%';
    [1,2,4].forEach(ci=>{row.getCell(ci).border=B;row.getCell(ci).fill={type:'pattern',pattern:'solid',fgColor:{argb:idx%2?'FFFFFFFF':C.slate}};});
    r++;
  });

  // ===== ABA LANÇAMENTOS =====
  const wsL=wb.addWorksheet('Lançamentos',{views:[{state:'frozen',ySplit:1}]});
  wsL.columns=[{width:12},{width:28},{width:15},{width:11},{width:11},{width:12},{width:16}];
  wsL.getRow(1).values=['Data','Descrição','Categoria','Tipo','Pagamento','Status','Valor (R$)'];
  styleHeader(wsL,1,7);
  tx.forEach((t,i)=>{
    const row=wsL.addRow([
      t.d.split('-').reverse().join('/'),
      clean(t.desc),
      t.cat||'Outros',
      t.tp==='receita'?'Receita':'Despesa',
      t.pg||'',
      t.pend?'Pendente':'Confirmado',
      t.tp==='receita'?Number(t.amt):-Number(t.amt)
    ]);
    row.height=20;
    row.eachCell((cell,c)=>{
      cell.border=B;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:i%2?'FFFFFFFF':C.slate}};
      cell.font={size:10,color:{argb:C.txt}};
      if(c===7){cell.numFmt=BRL;cell.font={size:10,bold:true,color:{argb:t.tp==='receita'?C.green:C.red}};}
      if(c===6&&t.pend){cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.amberBg}};cell.font={size:10,bold:true,color:{argb:C.amberTxt}};}
      if(c===6&&!t.pend){cell.font={size:10,bold:true,color:{argb:C.green}};}
    });
  });
  if(tx.length) wsL.autoFilter={from:'A1',to:'G'+(tx.length+1)};

  // ===== ABA RECORRENTES =====
  const wsC=wb.addWorksheet('Recorrentes');
  wsC.columns=[{width:26},{width:15},{width:11},{width:36},{width:15}];
  styleTitle(wsC,'Lançamentos Recorrentes (Fixos)','',5);
  wsC.getRow(3).values=['Descrição','Categoria','Tipo','Dias e valores','Total (R$)'];
  styleHeader(wsC,3,5);
  let rc=4;
  (state.rec||[]).forEach((r0,idx)=>{
    let det='';
    try{const ps=typeof getParts==='function'?getParts(r0):[{dia:r0.dia||0,val:r0.amt}];det=ps.map(p=>(p.dia>0?'Dia '+p.dia:'Sem dia')+': '+Number(p.val).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})).join(' + ');}catch(e){}
    const row=wsC.getRow(rc++);
    row.values=[r0.desc,r0.cat||'Outros',r0.tp==='receita'?'Receita':'Despesa',det,Number(r0.amt)];
    row.height=20;
    row.eachCell((cell,c)=>{
      cell.border=B;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:idx%2?'FFFFFFFF':C.slate}};
      cell.font={size:10,color:{argb:c===3?(r0.tp==='receita'?C.green:C.red):C.txt},bold:c===5};
      if(c===5)cell.numFmt=BRL;
    });
  });

  // ===== ABA PATRIMÔNIO =====
  const wsP=wb.addWorksheet('Patrimônio');
  wsP.columns=[{width:28},{width:14},{width:16},{width:15},{width:15},{width:15},{width:9}];
  styleTitle(wsP,'Carteira de Investimentos e Patrimônio','',7);
  wsP.getRow(3).values=['Ativo','Classe','Instituição','Investido (R$)','Atual (R$)','Rendimento (R$)','Reserva'];
  styleHeader(wsP,3,7);
  let rp=4, totInv=0, totAt=0;
  (state.ativos||[]).forEach((a,idx)=>{
    const inv=Number(a.inv!=null?a.inv:a.val||0), at=Number(a.atual!=null?a.atual:a.val||0);
    totInv+=inv; totAt+=at;
    const row=wsP.getRow(rp++);
    row.values=[a.nome,a.classe||'Outro',a.inst||'',inv,at,at-inv,a.reserva?'Sim':'Não'];
    row.height=20;
    row.eachCell((cell,c)=>{
      cell.border=B;
      cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:idx%2?'FFFFFFFF':C.slate}};
      cell.font={size:10,color:{argb:C.txt}};
      if(c>=4&&c<=6){cell.numFmt=BRL;if(c===6)cell.font={size:10,bold:true,color:{argb:(at-inv)>=0?C.green:C.red}};}
      if(c===7&&a.reserva)cell.font={size:10,bold:true,color:{argb:C.green}};
    });
  });
  const totRow=wsP.getRow(rp);
  totRow.values=['TOTAL','','',totInv,totAt,totAt-totInv,''];
  totRow.height=22;
  totRow.eachCell((cell,c)=>{
    cell.border={top:{style:'medium',color:{argb:C.indigo}},bottom:B,left:B,right:B};
    cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:C.soft}};
    cell.font={bold:true,size:10,color:{argb:C.dark}};
    if(c>=4&&c<=6)cell.numFmt=BRL;
  });

  const buf=await wb.xlsx.writeBuffer();
  const blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='FinAuto_'+(m||'relatorio')+'.xlsx'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
  if(typeof toast==='function')toast('Excel (.xlsx) estilizado exportado!');
};
})();
