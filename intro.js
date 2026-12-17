(()=>{
 const root=document.documentElement,el=document.getElementById('intro')
 if(!el||!root.classList.contains('intro-on'))return
 const tag=el.querySelector('.i-tag')
 tag.innerHTML=[...tag.textContent].map((c,i)=>`<span style="animation-delay:${1.05+i*.028}s">${c===' '?'&nbsp;':c}</span>`).join('')
 const num=el.querySelector('.i-num'),lab=el.querySelector('.i-lab'),t0=performance.now(),dur=2100
 let done=false
 function tick(t){const k=Math.min(1,(t-t0)/dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,v=Math.round(100*e)
  num.textContent=String(v).padStart(3,'0');if(v>=100)lab.textContent='Ao topo'
  if(k<1&&!done)requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
 function finish(){if(done)return;done=true;num.textContent='100';lab.textContent='Ao topo'
  try{sessionStorage.setItem('dzt-intro','1')}catch(e){}
  el.classList.add('out');root.classList.remove('intro-on')
  setTimeout(()=>el.remove(),900)}
 setTimeout(finish,2700)
 el.addEventListener('click',finish)
 addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' ')finish()},{once:true})
})()
