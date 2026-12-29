(function(){
const dialog=document.querySelector('.work-art-dialog');if(dialog){document.querySelectorAll('[data-work-image]').forEach(b=>b.addEventListener('click',()=>{let img=dialog.querySelector('[data-work-dialog-img]');img.src=b.dataset.workImage;img.alt=b.dataset.workTitle;dialog.querySelector('[data-work-dialog-title]').textContent=b.dataset.workTitle;dialog.showModal()}));dialog.querySelector('[data-close-art]').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})}
const list=document.querySelector('[data-writing-list]');if(list){
 const existing=new Map([...list.querySelectorAll('a')].map(a=>[a.href,a.querySelector('img')?.getAttribute('src')||'']));
 const validCover=u=>{try{return ['substackcdn.com','images.unsplash.com','substack-post-media.s3.amazonaws.com'].includes(new URL(u).hostname)&&new URL(u).protocol==='https:'}catch{return false}};
 fetch('/api/portfolio/substack-feed.php').then(r=>{if(!r.ok)throw Error();return r.json()}).then(({posts})=>{if(!Array.isArray(posts)||!posts.length)return;list.replaceChildren(...posts.slice(0,12).filter(p=>typeof p.url==='string'&&p.url.startsWith('https://michaelthestar.substack.com/')).map(p=>{
 const a=document.createElement('a');a.className='writing-row writing-essay';a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';
 const cover=existing.get(a.href)||(validCover(p.cover)?p.cover:'');if(cover){const im=new Image();im.src=cover;im.alt='';im.loading='lazy';im.decoding='async';im.className='writing-cover';im.onerror=()=>im.remove();a.append(im)}
 const note=document.createElement('div');note.className='writing-note';const meta=document.createElement('div');meta.className='writing-note-meta';const icon=document.createElement('span');icon.className='writing-substack-mark';icon.setAttribute('aria-hidden','true');icon.textContent='▤';const t=document.createElement('time');t.textContent=p.date;meta.append(icon,t);const h=document.createElement('h2');h.textContent=p.title;const desc=document.createElement('p');desc.textContent=p.description;const open=document.createElement('span');open.className='writing-open';open.textContent='Read on Substack';note.append(meta,h,desc,open);a.append(note);return a
 }))}).catch(()=>{})
}

})();
;(function(){
const tiles=[...document.querySelectorAll('.motion-reel,.motion-pan,.motion-video')], btn=document.querySelector('[data-motion-toggle]');
if(!tiles.length)return;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, visible=new Set();
const refresh=()=>tiles.forEach(t=>{const play=!paused&&!document.hidden&&visible.has(t);t.classList.toggle('is-playing',play);const v=t.querySelector('video');if(v){if(play)v.play().catch(()=>{});else v.pause()}});
const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}refresh()},{threshold:.45});
tiles.forEach(t=>observer.observe(t));document.addEventListener('visibilitychange',refresh);
btn?.addEventListener('click',()=>{paused=!paused;btn.setAttribute('aria-pressed',String(paused));btn.textContent=paused?'Play motion':'Pause motion';refresh()});
})();
;(function(){
 const buttons=[...document.querySelectorAll('[data-work-filter]')],groups=[...document.querySelectorAll('[data-work-category]')],count=document.querySelector('.work-filter-count');if(!buttons.length)return;
 function apply(category,scroll){let total=0;for(const g of groups){const show=category==='All'||g.dataset.workCategory===category;g.hidden=!show;if(show)total+=g.querySelectorAll('.case-work-tile').length;else g.querySelectorAll('video').forEach(v=>v.pause())}for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.workFilter===category));count.textContent=total+' '+(total===1?'project':'projects');if(scroll)window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});}
 buttons.forEach(b=>b.addEventListener('click',()=>apply(b.dataset.workFilter,true)));apply('All',false);
})();
