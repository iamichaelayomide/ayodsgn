/* One GPU-accelerated optical field. Real project covers are cached textures;
   the fragment shader samples each texture once per pixel, no CPU strip
   drawing, no extra RAF loop, no effect outside the gallery viewport. */
(function(){
  'use strict';
  window.createPortfolioLens=function(cards,onReady){
    const fallback={enabled:false,begin(){},paint(){},end(){}};
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return fallback;
    const stage=cards[0]?.parentElement;if(!stage)return fallback;
    const canvas=document.createElement('canvas');
    canvas.className='gallery-lens-gpu';
    canvas.dataset.backend='webgl';
    canvas.setAttribute('aria-hidden','true');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl)return fallback;
    const vertexSource='attribute vec2 a_uv; uniform vec4 u_box; uniform vec2 u_view; varying vec2 v_uv; void main(){v_uv=a_uv;vec2 p=u_box.xy+a_uv*u_box.zw;gl_Position=vec4(p.x/u_view.x*2.0-1.0,1.0-p.y/u_view.y*2.0,0.0,1.0);}';
    const fragmentSource='precision highp float; varying vec2 v_uv; uniform vec4 u_box; uniform vec2 u_view; uniform vec2 u_art; uniform vec4 u_crop; uniform float u_rim; uniform float u_dead; uniform float u_radius; uniform float u_opacity; uniform sampler2D u_image; void main(){float sx=u_box.x+v_uv.x*u_box.z;float edge=clamp((abs(sx-u_view.x*.5)/(u_view.x*.5)-u_dead)/(1.0-u_dead),0.0,1.0);float magnify=1.0+u_rim*pow(edge,2.05);float y=(v_uv.y-.5)*u_box.w/u_art.y/magnify+.5;vec2 uv=vec2(v_uv.x,y);vec2 q=abs((uv-.5)*u_art)-(u_art*.5-vec2(u_radius));float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-u_radius;float mask=(1.0-smoothstep(-.6,.6,d))*u_opacity;if(mask<=.001)discard;vec4 c=texture2D(u_image,u_crop.xy+clamp(uv,0.0,1.0)*u_crop.zw);float a=c.a*mask;gl_FragColor=vec4(c.rgb*a,a);}';
    function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);return null}return sh}
    const vs=shader(gl.VERTEX_SHADER,vertexSource),fs=shader(gl.FRAGMENT_SHADER,fragmentSource);
    if(!vs||!fs)return fallback;
    const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return fallback;
    gl.deleteShader(vs);gl.deleteShader(fs);gl.useProgram(program);
    const names=['u_box','u_view','u_art','u_crop','u_rim','u_dead','u_radius','u_opacity','u_image'];
    const u=Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(program,name)]));
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,'a_uv');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);gl.uniform1i(u.u_image,0);
    stage.prepend(canvas);
    let enabled=true,visible=false,started=false,frame=null,scheduled=false,draws=0,maxStrength=0;
    let currentW=0,currentH=0;
    const entries=cards.map(card=>({host:card.querySelector('.home-proj-card-img'),img:card.querySelector('.home-proj-card-img img'),tex:null}));
    const refresh=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(enabled)onReady()})}};
    for(const entry of entries)entry.img?.addEventListener('load',()=>{if(visible)refresh()},{passive:true});
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)refresh()},{rootMargin:'150px'});
      observer.observe(stage);
    }else visible=true;
    function disable(){enabled=false;started=false;canvas.remove();stage.classList.remove('has-glass-lens');entries.forEach(e=>e.host?.classList.remove('glass-ready'));requestAnimationFrame(onReady)}
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disable()},{once:true});
    function upload(e){
      if(e.tex)return true;
      if(!e.img?.complete||!e.img.naturalWidth)return false;
      const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,e.img)}catch{gl.deleteTexture(tex);return false}
      e.tex=tex;return true;
    }
    function begin(w,h,cardWidth,cardHeight,artHeight){
      started=enabled&&visible&&w>0&&h>0&&artHeight>0;
      if(!started)return;
      const dpr=Math.min(window.devicePixelRatio||1,w<600?1.5:1.25);
      const pw=Math.ceil(w*dpr),ph=Math.ceil(h*dpr);
      if(pw!==currentW||ph!==currentH){canvas.width=pw;canvas.height=ph;currentW=pw;currentH=ph;gl.viewport(0,0,pw,ph)}
      gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(u.u_view,w,h);
      frame={w,h,cardWidth,cardHeight,artHeight};draws=0;maxStrength=0;
    }
    function paint(index,state,distance){
      const e=entries[index];if(!started||!e||Math.abs(distance)>1.6)return;
      const {w,h,cardWidth,cardHeight,artHeight}=frame;
      const iw=cardWidth*state.scale,ih=artHeight*state.scale,cx=w/2+state.x,cy=h/2+(artHeight-cardHeight)/2*state.scale;
      if(cx+iw/2<-1||cx-iw/2>w+1){e.host?.classList.remove('glass-ready');return}
      if(!upload(e)){e.host?.classList.remove('glass-ready');return}
      const maxWarp=w<600?.29:.38,dead=w<600?.84:.55;
      const left=cx-iw/2,far=Math.max(Math.abs(left-w/2),Math.abs(left+iw-w/2));
      const edge=Math.max(0,Math.min(1,(far/(w/2)-dead)/(1-dead)));
      const strength=maxWarp*Math.pow(edge,2.05);
      // Preserve the full unmodified native artwork when centred, avoiding
      // unnecessary fragment work and retaining pixel-perfect text clarity.
      if(strength<.022&&!e.host?.classList.contains('glass-ready'))return;
      if(strength<.022){e.host?.classList.remove('glass-ready');return}
      const padded=ih*(1+maxWarp+.025);
      const ratio=Math.max(cardWidth/e.img.naturalWidth,artHeight/e.img.naturalHeight);
      const sw=cardWidth/ratio,sh=artHeight/ratio,sx=(e.img.naturalWidth-sw)/2,sy=(e.img.naturalHeight-sh)/2;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,e.tex);
      gl.uniform4f(u.u_box,left,cy-padded/2,iw,padded);gl.uniform2f(u.u_art,iw,ih);
      gl.uniform4f(u.u_crop,sx/e.img.naturalWidth,sy/e.img.naturalHeight,sw/e.img.naturalWidth,sh/e.img.naturalHeight);
      gl.uniform1f(u.u_rim,maxWarp);gl.uniform1f(u.u_dead,dead);gl.uniform1f(u.u_radius,Math.min(25,Math.max(14,cardWidth*.027))*state.scale);gl.uniform1f(u.u_opacity,state.opacity);
      gl.drawArrays(gl.TRIANGLES,0,6);draws++;maxStrength=Math.max(maxStrength,strength);
      e.host?.classList.add('glass-ready');
    }
    function end(){if(!started)return;canvas.dataset.lensStrength=maxStrength.toFixed(3);canvas.dataset.drawCalls=String(draws);started=false}
    return {get enabled(){return enabled},begin,paint,end};
  };
})();
