// FinAuto v2 - complemento: abas, gráficos, recorrentes, regras, patrimônio
(function(){
  const $ = id => document.getElementById(id);
  const fmt = v => Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

  // Cria a barra de abas e o container de seções extras
  const main = document.querySelector('main');
  const nav = document.createElement('div');
  nav.id = 'v2tabs';
  nav.className = 'flex gap-1 mb-4 overflow-x-auto text-sm';
  nav.innerHTML = ['Dashboard','Lançamentos','Recorrentes','Regras','Patrimônio']
    .map((n,i)=>`<button data-i="${i}" class="tab2 px-3 py-2 border-b-2 ${i===0?'border-indigo-600 text-indigo-600 font-semibold':'border-transparent text-slate-600'}">${n}</button>`).join('');
  main.prepend(nav);

  // Guarda as seções já existentes (cards, form, tabela)
  const orig = [...main.children].filter(el => el !== nav);
  const wrap = document.createElement('div');
  orig.forEach(el => wrap.appendChild(el));
  main.appendChild(wrap);

  // Cria as 4 abas extras vazias
  const secs = ['rec','reg','pat'].map(id => {
    const s = document.createElement('div');
    s.id = 'v2-'+id;
    s.className = 'hidden space-y-4';
    main.appendChild(s);
    return s;
  });

  // Troca de aba
  nav.addEventListener('click', e => {
    const b = e.target.closest('.tab2'); if(!b) return;
    const i = +b.dataset.i;
    nav.querySelectorAll('.tab2').forEach(x=>{
      x.classList.toggle('border-indigo-600', x===b);
      x.classList.toggle('text-indigo-600', x===b);
      x.classList.toggle('font-semibold', x===b);
      x.classList.toggle('border-transparent', x!==b);
      x.classList.toggle('text-slate-600', x!==b);
    });
    wrap.classList.toggle('hidden', i !== 0);
    secs.forEach((s,idx)=> s.classList.toggle('hidden', idx !== i-1));
    if(i===1) buildRec();
    if(i===2) buildReg();
    if(i===3) buildPat();
  });

  // Conteúdo das abas extras
  function buildRec(){
    secs[0].innerHTML = `
      <div class="bg-white p-4 rounded-xl border">
        <h2 class="font-semibold mb-2">Recorrentes</h2>
        <form id="v2rec" class="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-3">
          <input id="v2rdesc" required placeholder="Descrição" class="sm:col-span-2 px-2 py-2 border rounded-lg text-sm">
          <input id="v2rval" required type="number" step="0.01" placeholder="Valor" class="px-2 py-2 border rounded-lg text-sm">
          <button class="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm">Adicionar</button>
        </form>
        <div id="v2rlist" class="space-y-2"></div>
      </div>`;
    $('v2rec').onsubmit = e => {
      e.preventDefault();
      const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      st.rec = st.rec || [];
      st.rec.push({id:'r_'+Date.now(),desc:$('v2rdesc').value,amt:+$('v2rval').value});
      localStorage.setItem('finauto_v2', JSON.stringify(st));
      e.target.reset(); renderRecList();
    };
    renderRecList();
  }
  function renderRecList(){
    const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
    const rec = st.rec||[];
    $('v2rlist').innerHTML = rec.length ? rec.map(r=>`
      <div class="p-3 rounded-lg border bg-slate-50 flex justify-between items-center">
        <span class="text-sm">${r.desc} • ${fmt(r.amt)}</span>
        <button data-id="${r.id}" class="delR text-rose-500 text-xs">✕</button>
      </div>`).join('') : '<p class="text-xs text-slate-400">Nenhum recorrente ainda.</p>';
    document.querySelectorAll('.delR').forEach(b=>b.onclick=()=>{
      const s = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      s.rec = (s.rec||[]).filter(r=>r.id!==b.dataset.id);
      localStorage.setItem('finauto_v2', JSON.stringify(s));
      renderRecList();
    });
  }

  function buildReg(){
    secs[1].innerHTML = `
      <div class="bg-white p-4 rounded-xl border">
        <h2 class="font-semibold mb-2">Regras de categorização</h2>
        <form id="v2reg" class="flex gap-2 mb-3">
          <input id="v2rk" required placeholder="Palavra-chave" class="flex-1 px-2 py-2 border rounded-lg text-sm">
          <select id="v2rc" class="px-2 py-2 border rounded-lg text-sm">
            <option>Alimentação</option><option>Transporte</option><option>Moradia</option>
            <option>Lazer</option><option>Saúde</option><option>Assinaturas</option>
            <option>Compras</option><option>Salário</option><option>Outros</option>
          </select>
          <button class="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm">Adicionar</button>
        </form>
        <div id="v2rlist2" class="flex flex-wrap gap-2"></div>
      </div>`;
    $('v2reg').onsubmit = e => {
      e.preventDefault();
      const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      st.regras = st.regras||[];
      st.regras.push({k:$('v2rk').value.toUpperCase(),c:$('v2rc').value});
      localStorage.setItem('finauto_v2', JSON.stringify(st));
      e.target.reset(); renderRulesList();
    };
    renderRulesList();
  }
  function renderRulesList(){
    const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
    const rs = st.regras||[];
    $('v2rlist2').innerHTML = rs.length ? rs.map((r,i)=>`
      <span class="px-3 py-1 rounded-full text-xs bg-slate-100 border">${r.k} → ${r.c} <button data-i="${i}" class="delRu text-rose-500 ml-1">×</button></span>`).join('')
      : '<p class="text-xs text-slate-400">Nenhuma regra ainda.</p>';
    document.querySelectorAll('.delRu').forEach(b=>b.onclick=()=>{
      const s = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      s.regras.splice(+b.dataset.i,1);
      localStorage.setItem('finauto_v2', JSON.stringify(s));
      renderRulesList();
    });
  }

  function buildPat(){
    secs[2].innerHTML = `
      <div class="bg-white p-4 rounded-xl border">
        <h2 class="font-semibold mb-2">Patrimônio</h2>
        <form id="v2pat" class="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
          <input id="v2pnome" required placeholder="Ativo" class="sm:col-span-2 px-2 py-2 border rounded-lg text-sm">
          <input id="v2pval" required type="number" step="0.01" placeholder="Valor" class="px-2 py-2 border rounded-lg text-sm">
          <button class="sm:col-span-3 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm">Salvar ativo</button>
        </form>
        <div id="v2plist" class="space-y-2"></div>
      </div>`;
    $('v2pat').onsubmit = e => {
      e.preventDefault();
      const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      st.ativos = st.ativos||[];
      st.ativos.push({id:'a_'+Date.now(),nome:$('v2pnome').value,val:+$('v2pval').value});
      localStorage.setItem('finauto_v2', JSON.stringify(st));
      e.target.reset(); renderPatList();
    };
    renderPatList();
  }
  function renderPatList(){
    const st = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
    const at = st.ativos||[];
    $('v2plist').innerHTML = at.length ? at.map(a=>`
      <div class="p-3 rounded-lg border bg-slate-50 flex justify-between items-center">
        <span class="text-sm">${a.nome} • <b class="text-emerald-600">${fmt(a.val)}</b></span>
        <button data-id="${a.id}" class="delA text-rose-500 text-xs">✕</button>
      </div>`).join('') : '<p class="text-xs text-slate-400">Nenhum ativo ainda.</p>';
    document.querySelectorAll('.delA').forEach(b=>b.onclick=()=>{
      const s = JSON.parse(localStorage.getItem('finauto_v2')||'{}');
      s.ativos = (s.ativos||[]).filter(a=>a.id!==b.dataset.id);
      localStorage.setItem('finauto_v2', JSON.stringify(s));
      renderPatList();
    });
  }
})();
