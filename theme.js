(function(){
  const TKEY='finauto_theme';
  function apply(t){
    document.documentElement.classList.toggle('dark', t==='dark');
    const b=document.getElementById('theme-btn');
    if(b) b.textContent = t==='dark' ? '☀️' : '🌙';
    if(window.Chart){
      Chart.defaults.color = t==='dark' ? '#94a3b8' : '#475569';
      Chart.defaults.borderColor = t==='dark' ? '#334155' : 'rgba(0,0,0,0.06)';
    }
    if(typeof renderAll==='function') setTimeout(renderAll, 60);
  }
  window.toggleTheme=function(){
    const cur=localStorage.getItem(TKEY)==='dark'?'light':'dark';
    localStorage.setItem(TKEY,cur);
    apply(cur);
  };
  document.addEventListener('DOMContentLoaded',()=>{
    apply(localStorage.getItem(TKEY)||'light');
  });
})();
