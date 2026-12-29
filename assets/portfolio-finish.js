/* User-initiated message composer. It opens a prefilled message; never sends automatically. */
(function(){
 const composer=document.querySelector('[data-message-composer]');if(!composer)return;
 const input=composer.querySelector('input'),send=composer.querySelector('.composer-send'),menu=composer.querySelector('.composer-menu'),keyboard=document.querySelector('[data-footer-keyboard]');
 const whatsapp=composer.querySelector('[data-send-whatsapp]'),gmail=composer.querySelector('[data-send-gmail]');
 const close=()=>{menu.hidden=true;send.setAttribute('aria-expanded','false')};
 function sync(){const value=input.value.trim();send.disabled=!value;if(!value)close();whatsapp.href='https://wa.me/2347032891651?text='+encodeURIComponent(value);gmail.href='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent('iamichaelayomide@gmail.com')+'&su='+encodeURIComponent('Portfolio enquiry')+'&body='+encodeURIComponent(value);gmail.target='_blank';gmail.rel='noopener noreferrer'}
 function open(){if(send.disabled)return;menu.hidden=!menu.hidden;send.setAttribute('aria-expanded',String(!menu.hidden))}
 input.addEventListener('input',sync);send.addEventListener('click',open);input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();open()}if(e.key==='Escape')close()});
 document.addEventListener('pointerdown',e=>{if(!composer.contains(e.target))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 const rows=[['1','2','3','4','5','6','7','8','9','0','-','=','Backspace'],['Tab','q','w','e','r','t','y','u','i','o','p','[',']'],['CapsLock','a','s','d','f','g','h','j','k','l',';',"'","Enter"],['Shift','z','x','c','v','b','n','m',',','.','/','Shift'],['Home','SelectAll','←',' ','→','End']];
 const labels={Backspace:'delete',CapsLock:'caps lock',Enter:'return',Shift:'shift',Tab:'tab',SelectAll:'select all',Home:'home',End:'end',' ':'space','←':'←','→':'→'};
 const shifted={'1':'!','2':'@','3':'#','4':'$','5':'%','6':'^','7':'&','8':'*','9':'(','0':')','-':'_','=':'+' ,'[':'{',']':'}',';':':',"'":'"',',':'<','.':'>','/':'?'};
 let caps=false,shift=false;const keys=new Map(),buttons=[];
 const keyboardLabel=k=>labels[k]??(shift&&shifted[k]?shifted[k]:/^[a-z]$/.test(k)?k.toUpperCase():k);
 function updateKeys(){for(const [k,b] of buttons){b.textContent=keyboardLabel(k);if(k==='Shift'||k==='CapsLock'){let active=k==='Shift'?shift:caps;b.classList.toggle('is-latched',active);b.setAttribute('aria-pressed',String(active))}}}
 function focus(){input.focus({preventScroll:true})}
 function clickKey(k){focus();let start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
  if(k==='Shift'){shift=!shift;updateKeys();return}
  if(k==='CapsLock'){caps=!caps;updateKeys();return}
  if(k==='Tab'){send.focus({preventScroll:true});return}
  if(k==='Enter'){open();return}
  if(k==='SelectAll'){input.select();return}
  if(k==='Home'||k==='End'){let n=k==='Home'?0:input.value.length;input.setSelectionRange(n,n);return}
  if(k==='Backspace'){if(start!==end||start>0)input.setRangeText('',start===end?Array.from(input.value.slice(0,start)).slice(0,-1).join('').length:start,end,'end')}
  else if(k==='←'||k==='→'){let n=start!==end?(k==='←'?start:end):Math.max(0,Math.min(input.value.length,start+(k==='←'?-1:1)));input.setSelectionRange(n,n)}
  else if(k.length===1){let value=/^[a-z]$/.test(k)?(caps!==shift?k.toUpperCase():k):shift?shifted[k]??k:k;if(input.value.length-(end-start)+value.length<=input.maxLength)input.setRangeText(value,start,end,'end')}
  if(shift){shift=false;updateKeys()}sync();input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 if(keyboard){keyboard.removeAttribute('aria-hidden');keyboard.setAttribute('role','group');keyboard.setAttribute('aria-label','On-screen keyboard');keyboard.replaceChildren();rows.forEach((row,i)=>{const div=document.createElement('div');div.className='keyboard-row row-'+(i+1);row.forEach(k=>{const button=document.createElement('button');button.type='button';button.tabIndex=-1;button.className='keyboard-key';button.dataset.key=k;button.setAttribute('aria-label',labels[k]??k.toUpperCase());if(k==='Shift'||k==='CapsLock')button.setAttribute('aria-pressed','false');div.append(button);buttons.push([k,button]);if(!keys.has(k))keys.set(k,[]);keys.get(k).push(button);button.addEventListener('pointerdown',e=>e.preventDefault());button.addEventListener('click',()=>clickKey(k));});keyboard.append(div)});updateKeys()}
 const physical=k=>k==='ArrowLeft'?'←':k==='ArrowRight'?'→':k===' ' ? ' ':Object.keys(shifted).find(x=>shifted[x]===k)??k.toLowerCase();
 function highlight(e,on){let k=['Shift','CapsLock','Backspace','Enter','Tab','Home','End'].includes(e.key)?e.key:physical(e.key);keys.get(k)?.forEach(b=>b.classList.toggle('is-down',on))}
 input.addEventListener('keydown',e=>highlight(e,true));document.addEventListener('keyup',e=>highlight(e,false));
 const release=()=>keyboard?.querySelectorAll('.is-down').forEach(b=>b.classList.remove('is-down'));input.addEventListener('blur',release);window.addEventListener('blur',release);sync();
 document.querySelector('[data-copy-email]')?.addEventListener('click',async e=>{try{await navigator.clipboard.writeText('iamichaelayomide@gmail.com');e.target.textContent='Copied!';setTimeout(()=>e.target.textContent='Copy email',1600)}catch{e.target.textContent='Email: iamichaelayomide@gmail.com'}});
 const badge=document.querySelector('[data-hire-badge]');if(badge){let drag=null;badge.addEventListener('pointerdown',e=>{if(e.target.closest('a'))return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};badge.setPointerCapture(e.pointerId);badge.classList.add('is-dragging')});badge.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;let x=Math.max(-46,Math.min(46,e.clientX-drag.x)),y=Math.max(-25,Math.min(45,e.clientY-drag.y));badge.style.transform='translate('+x+'px,'+y+'px) rotate('+(4+x/4)+'deg)'});const stop=()=>{if(!drag)return;drag=null;badge.classList.remove('is-dragging');badge.style.transform='rotate(4deg)'};badge.addEventListener('pointerup',stop);badge.addEventListener('pointercancel',stop);badge.addEventListener('lostpointercapture',stop)}
})();

;(function(){
 const block=document.querySelector('.work-flow-panel'),steps=block?[...block.querySelectorAll('.work-flow-step')]:[],orbit=document.querySelector('.tools-orbit'),icons=orbit?[...orbit.querySelectorAll('.orbit-tool')]:[],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;


 if(!orbit||!icons.length)return;
 const ns='http://www.w3.org/2000/svg',paths=document.createElementNS(ns,'svg');paths.classList.add('orbit-paths');paths.setAttribute('aria-hidden','true');
 const outer=document.createElementNS(ns,'ellipse'),inner=document.createElementNS(ns,'ellipse');paths.append(outer,inner);orbit.prepend(paths);
 const note=document.createElement('div');note.className='orbit-note';note.setAttribute('aria-hidden','true');note.hidden=true;orbit.append(note);
 const hint=document.createElement('div');hint.className='galaxy-hint';hint.textContent='Grab a tool and give the galaxy a spin';orbit.append(hint);
 const phrases=['I make ideas tangible in Figma.','I turn designs into code.','I get people in the same room.','My thinking partner for the tricky bits.','A second brain for building.','Where the moodboards begin.','Where good work meets good people.','My window to the internet.'];
 const mq=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,raf=0,w=0,h=0,phase=0,last=performance.now(),rings=[],hovered=null,focused=null,holding=null,velocity=Math.PI*2/39000,typed=0,noteTimeout=0,hideTimeout=0,rect;
 const base=Math.PI*2/39000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function size(){w=orbit.clientWidth;h=orbit.clientHeight;let mobile=w<600;paths.setAttribute('viewBox','0 0 '+w+' '+h);rings=mobile?[[w*.415,h*.37],[w*.29,h*.225]]:[[Math.min(w*.42,445),h*.37],[Math.min(w*.29,307),h*.255]];[outer,inner].forEach((p,i)=>{p.setAttribute('cx',w/2);p.setAttribute('cy',h/2);p.setAttribute('rx',rings[i][0]);p.setAttribute('ry',rings[i][1])});draw()}
 function draw(){if(!rings.length)return;icons.forEach((el,i)=>{let group=i%2,slot=Math.floor(i/2)*Math.PI/2+(group?Math.PI/4:0),t=phase+slot-.58,[rx,ry]=rings[group],depth=Math.sin(t);el.style.setProperty('--orbit-x',(w/2+rx*Math.cos(t)).toFixed(2)+'px');el.style.setProperty('--orbit-y',(h/2+ry*depth).toFixed(2)+'px');el.style.setProperty('--orbit-scale',(.88+.10*(depth+1)).toFixed(3));el.style.setProperty('--orbit-z',depth<0?'1':'3')});orbit.classList.add('is-orbiting')}
 function frame(now){raf=0;if(!visible||document.hidden||mq.matches)return;let dt=Math.min(50,now-last);last=now;
  if(holding){if(now-holding.lastMove>115){velocity+=(base*4-velocity)*(1-Math.exp(-dt/220));phase+=velocity*dt;draw()}}
  else if(!hovered&&!focused){velocity+=(base-velocity)*(1-Math.exp(-dt/920));phase+=velocity*dt;draw()}
  raf=requestAnimationFrame(frame)
 }
 function position(x,y){rect=orbit.getBoundingClientRect();let nw=Math.min(300,Math.max(120,note.offsetWidth));let nx=clamp(x-rect.left+15,9,Math.max(9,w-nw-10)),ny=clamp(y-rect.top+20,9,h-58);note.style.setProperty('--note-x',nx+'px');note.style.setProperty('--note-y',ny+'px')}
 function show(i,x,y){clearTimeout(hideTimeout);clearInterval(noteTimeout);note.hidden=false;typed=0;let phrase=phrases[i];note.textContent=mq.matches?phrase:'';position(x,y);if(!mq.matches){note.textContent=phrase.slice(0,1);noteTimeout=setInterval(()=>{typed+=2;note.textContent=phrase.slice(0,typed+1);position(x,y);if(typed>=phrase.length)clearInterval(noteTimeout)},22)}}
 function hide(){clearInterval(noteTimeout);clearTimeout(hideTimeout);note.hidden=true;note.textContent=''}
 function currentAngle(x,y,index){let r=orbit.getBoundingClientRect(),[rx,ry]=rings[index%2];return Math.atan2((y-r.top-h/2)/ry,(x-r.left-w/2)/rx)}
 function stop(e){if(!holding||e.pointerId!==holding.id)return;let was=holding;holding=null;orbit.classList.remove('is-spinning');if(was.el.hasPointerCapture(e.pointerId))was.el.releasePointerCapture(e.pointerId);hovered=null;focused=null;velocity=clamp(was.moved?velocity:base*3,-.003,.003);if(e.pointerType==='touch'){show(was.i,e.clientX,e.clientY);hideTimeout=setTimeout(hide,1800)}else hide()}
 size();new ResizeObserver(size).observe(orbit);
 let obs=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&!raf&&!mq.matches){last=performance.now();raf=requestAnimationFrame(frame)}else if(!visible&&raf){cancelAnimationFrame(raf);raf=0;hide()}},{threshold:.07});obs.observe(orbit);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&!raf&&!mq.matches){last=performance.now();raf=requestAnimationFrame(frame)}else if(document.hidden)hide()});
 mq.addEventListener('change',()=>{if(mq.matches){cancelAnimationFrame(raf);raf=0;holding=null;orbit.classList.remove('is-spinning');hide();draw()}else if(visible&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}});
 icons.forEach((icon,i)=>{
  icon.setAttribute('aria-label',icon.getAttribute('aria-label')+' — '+phrases[i]);
  icon.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||holding)return;if(Math.abs(velocity)>base*1.9)return;hovered=icon;show(i,e.clientX,e.clientY)});
  icon.addEventListener('pointerleave',e=>{if(holding)return;if(hovered===icon){hovered=null;hide()}});
  icon.addEventListener('focus',()=>{if(holding)return;focused=icon;let r=icon.getBoundingClientRect();show(i,r.right,r.bottom)});
  icon.addEventListener('blur',()=>{focused=null;if(!holding)hide()});
  icon.addEventListener('pointerdown',e=>{if(e.button!==0||holding||mq.matches)return;let now=performance.now();holding={el:icon,i,id:e.pointerId,angle:currentAngle(e.clientX,e.clientY,i),lastMove:now,moved:false};hovered=null;focused=null;hide();orbit.classList.add('is-spinning');icon.setPointerCapture(e.pointerId);e.preventDefault();velocity=base*1.8});
  icon.addEventListener('pointermove',e=>{if(!holding){if(hovered===icon&&!note.hidden)position(e.clientX,e.clientY);return}if(holding.id!==e.pointerId)return;let now=performance.now(),a=currentAngle(e.clientX,e.clientY,i),delta=a-holding.angle;while(delta>Math.PI)delta-=2*Math.PI;while(delta<-Math.PI)delta+=2*Math.PI;if(Math.abs(delta)>.007){phase+=delta;velocity=clamp(delta/Math.max(12,now-holding.lastMove),-.003,.003);holding.moved=true;holding.lastMove=now;holding.angle=a;draw()}});
  icon.addEventListener('pointerup',stop);icon.addEventListener('pointercancel',stop);icon.addEventListener('lostpointercapture',stop);
  icon.addEventListener('click',e=>{if(e.pointerType==='touch'&&mq.matches){show(i,e.clientX,e.clientY);hideTimeout=setTimeout(hide,1800)}});
 });

})();

/* A short, interruptible title decode and individual 3D-object gesture. */
;(function(){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
 const rows=[...document.querySelectorAll('.how-work .process-step')];
 if(!rows.length)return;
 const glyphs='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
 const motions={
 discover:['translateY(-3px) rotate(13deg) scale(1.06)','translateY(-1px) rotate(-4deg) scale(1.02)'],
 define:['translateY(-3px) rotate(-8deg) scale(1.07)','translateY(-1px) rotate(3deg) scale(1.02)'],
 design:['translateY(-4px) rotate(-10deg) scale(1.08)','translateY(-1px) rotate(4deg) scale(1.02)'],
 review:['translateY(-2px) rotate(8deg) scale(1.07)','translateY(-1px) rotate(-4deg) scale(1.02)'],
 deliver:['translate(2px,-5px) rotate(6deg) scale(1.07)','translateY(-1px) rotate(-2deg) scale(1.02)']
 };
 for(const row of rows){
  const heading=row.querySelector('h3'),icon=row.querySelector('.glass-process-icon img');
  if(!heading||!icon)continue;
  const word=heading.textContent.trim(),original=document.createElement('span'),scramble=document.createElement('span');
  original.className='process-title-original';original.textContent=word;scramble.className='process-title-scramble';scramble.setAttribute('aria-hidden','true');heading.replaceChildren(original,scramble);
  let timer=0,animation=null,active=false;
  const finish=()=>{clearInterval(timer);timer=0;row.classList.remove('is-scrambling');scramble.textContent=''};
  const start=()=>{
   if(reduce.matches||!fine.matches||active)return;active=true;finish();let frame=0;
   function draw(){const progress=frame/5;let revealed=Math.floor(word.length*progress);scramble.textContent=[...word].map((c,i)=>i<revealed||c===' '?c:glyphs[Math.floor(Math.random()*glyphs.length)]).join('');row.classList.add('is-scrambling');if(++frame>5)finish()}
   draw();timer=setInterval(draw,45);
   let m=motions[Object.keys(motions).find(k=>row.classList.contains(k))]||motions.discover;
   animation?.cancel();animation=icon.animate([{transform:'none',offset:0},{transform:m[0],offset:.39},{transform:m[1],offset:.74},{transform:'none',offset:1}],{duration:285,easing:'cubic-bezier(.23,1,.32,1)'});
  };
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')start()});
  row.addEventListener('pointerleave',()=>{active=false;finish()});
  reduce.addEventListener('change',()=>{if(reduce.matches){finish();animation?.cancel();active=false}});
 }
})();

/* Shared navigation and CTA hover decode. Text node only; links and icons remain intact. */
;(function(){
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');const selector='.unified-header .main-nav a,.unified-nav-actions .nav-contact,.typing-footer-bar nav a,.personal-cta,.personal-contact,a.button,.enquiry-next,.enquiry-back,.menu-toggle';const alphabet='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';const tasks=new WeakMap();
 function restore(el){let t=tasks.get(el);if(t){clearInterval(t.timer);t.wrap.replaceWith(document.createTextNode(t.original));tasks.delete(el)}}
 document.addEventListener('pointerover',e=>{if(!fine.matches||reduce.matches||e.pointerType==='touch')return;let el=e.target.closest(selector);if(!el||el.contains(e.relatedTarget)||el.matches(':disabled')||tasks.has(el))return;let node=[...el.childNodes].find(n=>n.nodeType===3&&/\p{L}/u.test(n.textContent));if(!node)return;let original=node.textContent,wrap=document.createElement('span'),actual=document.createElement('span'),overlay=document.createElement('span');wrap.className='cta-decode-wrap is-decoding';actual.className='cta-decode-actual';actual.textContent=original;overlay.className='cta-decode-overlay';overlay.setAttribute('aria-hidden','true');wrap.append(actual,overlay);node.replaceWith(wrap);let frame=0,task={wrap,original,timer:0};tasks.set(el,task);
  const draw=()=>{let n=Math.floor(original.length*frame/5);overlay.textContent=[...original].map((c,i)=>i<n||!/\p{L}/u.test(c)?c:alphabet[Math.floor(Math.random()*alphabet.length)]).join('');if(++frame>5)restore(el)};draw();task.timer=setInterval(draw,38);
 });
 document.addEventListener('pointerout',e=>{let el=e.target.closest(selector);if(el&&!el.contains(e.relatedTarget))restore(el)});
 // Restore immediately before clicks so the button's own handlers see the original label.
 document.addEventListener('pointerdown',e=>{let el=e.target.closest(selector);if(el)restore(el)},true);
})();
