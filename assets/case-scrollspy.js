(function(){
 const nav=document.querySelector('.case-nav');if(!nav)return;
 const links=[...nav.querySelectorAll('a[href^="#"]')],pairs=links.map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(x=>x[1]);if(!pairs.length)return;
 let selected=-1,raf=0,lock=0;function activate(i){if(i===selected)return;selected=i;pairs.forEach(([a],n)=>{a.classList.toggle('is-current-section',n===i);a.classList.toggle('is-active',n===i);if(n===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});let a=pairs[i][0];if(nav.scrollWidth>nav.clientWidth){let b=a.getBoundingClientRect(),n=nav.getBoundingClientRect();if(b.left<n.left||b.right>n.right)nav.scrollTo({left:nav.scrollLeft+b.left-n.left-(n.width-b.width)/2,behavior:'smooth'})}}
 function update(){raf=0;if(Date.now()<lock)return;let current=0,threshold=Math.min(220,innerHeight*.28);for(let i=0;i<pairs.length;i++){if(pairs[i][1].getBoundingClientRect().top<=threshold)current=i;else break}activate(current)}
 function schedule(){if(!raf)raf=requestAnimationFrame(update)}
 pairs.forEach(([a],i)=>a.addEventListener('click',()=>{lock=Date.now()+650;activate(i);setTimeout(schedule,660)}));window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);const h=links.findIndex(a=>a.hash===location.hash);activate(h<0?0:h);schedule();
})();
