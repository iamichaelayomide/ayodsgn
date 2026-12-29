(function(){
const body=document.body,buttons=[...document.querySelectorAll('[data-hero-theme]')];
if(!buttons.length)return;
function setMode(mode){
  body.dataset.heroMode=mode;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.heroTheme===mode)));
  try{localStorage.setItem('ayo-hero-mode-v3',mode)}catch{}
}
let current='dark';try{current=localStorage.getItem('ayo-hero-mode-v3')||'dark'}catch{}
setMode(current==='light'?'light':'dark');
buttons.forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.heroTheme)));
})();
