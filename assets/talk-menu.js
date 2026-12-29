(function(){
 const triggers=[...document.querySelectorAll('[data-talk-trigger]')];if(!triggers.length)return;
 const popup=document.createElement('div');popup.className='talk-popover';popup.id='shared-talk-menu';popup.setAttribute('role','menu');popup.hidden=true;
 popup.innerHTML='<a role="menuitem" href="https://wa.me/2347032891651" target="_blank" rel="noopener noreferrer"><span class="talk-icon" aria-hidden="true"><img src="/assets/contact-icons/whatsapp.svg" alt=""></span><span><strong>WhatsApp</strong><small>Start a conversation</small></span></a><a role="menuitem" href="mailto:iamichaelayomide@gmail.com"><span class="talk-icon mail" aria-hidden="true"><img src="/assets/contact-icons/email.svg" alt=""></span><span><strong>Email</strong><small>Send an email to Ayo</small></span></a>';
 document.body.append(popup);let active=null;
 function close(focus=false){const prev=active;if(prev)prev.setAttribute('aria-expanded','false');popup.hidden=true;active=null;if(focus)prev?.focus()}
 function position(){if(!active)return;const r=active.getBoundingClientRect();const width=popup.offsetWidth,height=popup.offsetHeight;const left=Math.max(12,Math.min(innerWidth-width-12,r.right-width));let top=r.bottom+9,above=top+height>innerHeight-12;if(above)top=Math.max(12,r.top-height-9);popup.style.left=left+'px';popup.style.top=top+'px';popup.style.setProperty('--popover-origin',(above?'bottom':'top')+' right')}
 function show(t,keyboard){if(active===t){close(keyboard);return}close();active=t;t.setAttribute('aria-expanded','true');popup.hidden=false;position();if(keyboard)popup.querySelector('a').focus()}
 triggers.forEach(t=>{t.setAttribute('aria-controls',popup.id);t.addEventListener('click',e=>{e.preventDefault();show(t,e.detail===0)});t.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();show(t,true)}})});
 document.addEventListener('pointerdown',e=>{if(active&&!popup.contains(e.target)&&!active.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.preventDefault();close(true)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const links=[...popup.querySelectorAll('a')],i=links.indexOf(document.activeElement);links[(i+(e.key==='ArrowDown'?1:links.length-1)+links.length)%links.length].focus()}});
 popup.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>close()));window.addEventListener('scroll',()=>close(),{passive:true});window.addEventListener('resize',()=>close());
})();
