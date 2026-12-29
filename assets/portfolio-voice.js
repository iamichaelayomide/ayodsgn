/* Explicit opt-in microphone recording; transcript stays editable and is never sent automatically. */
(function(){
 'use strict';
 const composer=document.querySelector('[data-message-composer]');
 if(!composer||composer.querySelector('[data-voice-record]'))return;
 const input=composer.querySelector('input'),send=composer.querySelector('.composer-send');
 if(!input||!send)return;
 const LIMIT=45,SAMPLE_RATE=16000,IDLE='Record a voice message';
 const button=document.createElement('button');
 button.type='button';button.className='composer-voice';button.dataset.voiceRecord='';button.dataset.state='idle';button.setAttribute('aria-label',IDLE);button.title=IDLE;
 const mic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6"/></svg>';
 const square='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
 button.innerHTML=mic;composer.insertBefore(button,send);
 const panel=document.createElement('div');panel.className='composer-voice-panel';panel.dataset.voicePanel='';
 const status=document.createElement('span');status.dataset.voiceStatus='';status.className='composer-voice-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const timer=document.createElement('span');timer.className='composer-voice-timer';timer.setAttribute('aria-hidden','true');timer.hidden=true;
 const cancel=document.createElement('button');cancel.type='button';cancel.className='composer-voice-text';cancel.dataset.voiceCancel='';cancel.textContent='Cancel';cancel.hidden=true;
 const retry=document.createElement('button');retry.type='button';retry.className='composer-voice-text';retry.dataset.voiceRetry='';retry.textContent='Retry';retry.hidden=true;
 panel.append(status,timer,retry,cancel);composer.after(panel);
 const idleText='Audio goes to Google Gemini for transcription. Review before sending.';
 const Context=window.AudioContext||window.webkitAudioContext;
 let state='idle',stream=null,ctx=null,processor=null,source=null,silence=null,chunks=[],total=0,peak=0,started=0,tick=0,requestId=0,audio=null,controller=null;
 input.maxLength=Math.max(input.maxLength,4000);
 const setStatus=(message,error=false)=>{status.textContent=message;panel.classList.toggle('is-error',error)};
 function setState(next){
  state=next;button.dataset.state=next;button.disabled=next==='requesting'||next==='transcribing';
  const recording=next==='recording',busy=next==='transcribing'||next==='requesting';
  button.innerHTML=recording?square:busy?'<span class="composer-voice-spinner" aria-hidden="true"></span>':mic;
  button.setAttribute('aria-label',recording?'Stop recording and transcribe':busy?'Processing voice message':IDLE);
  button.title=recording?'Stop and transcribe':busy?'Please wait':IDLE;
  button.setAttribute('aria-pressed',String(recording));timer.hidden=!recording;
  cancel.hidden=!(recording||next==='requesting'||(next==='idle'&&audio));cancel.textContent=recording||next==='requesting'?'Cancel':'Discard';
  retry.hidden=!(next==='idle'&&audio);
 }
 function closeMenu(){const menu=composer.querySelector('.composer-menu');if(menu)menu.hidden=true;send.setAttribute('aria-expanded','false')}
 function release(){
  clearInterval(tick);tick=0;
  if(processor){processor.onaudioprocess=null;try{processor.disconnect()}catch{}}
  try{source?.disconnect()}catch{}try{silence?.disconnect()}catch{}
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  const old=ctx;ctx=null;processor=source=silence=null;if(old&&old.state!=='closed')old.close().catch(()=>{});
 }
 function elapsed(){const seconds=Math.min(LIMIT,Math.floor(total/(ctx?.sampleRate||SAMPLE_RATE)));timer.textContent='0:'+String(seconds).padStart(2,'0')+' / 0:45'}
 function wav(sourceChunks,n,rate){
  const samples=new Float32Array(n);let offset=0;for(const x of sourceChunks){samples.set(x,offset);offset+=x.length}
  const count=Math.min(LIMIT*SAMPLE_RATE,Math.floor(n*SAMPLE_RATE/rate));const buffer=new ArrayBuffer(44+2*count),view=new DataView(buffer);
  const text=(o,str)=>{for(let i=0;i<str.length;i++)view.setUint8(o+i,str.charCodeAt(i))};
  text(0,'RIFF');view.setUint32(4,36+2*count,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,SAMPLE_RATE,true);view.setUint32(28,2*SAMPLE_RATE,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,2*count,true);
  const ratio=rate/SAMPLE_RATE;for(let i=0;i<count;i++){const a=Math.min(n-1,Math.floor(i*ratio)),b=Math.min(n,Math.max(a+1,Math.floor((i+1)*ratio)));let sum=0;for(let j=a;j<b;j++)sum+=samples[j];const v=Math.max(-1,Math.min(1,sum/(b-a)));view.setInt16(44+2*i,v<0?v*32768:v*32767,true)}
  return new Blob([buffer],{type:'audio/wav'});
 }
 async function begin(){
  if(!Context||!navigator.mediaDevices?.getUserMedia){setStatus('Microphone recording is unavailable here. You can still type your message.',true);return}
  audio=null;chunks=[];total=0;peak=0;closeMenu();let token=++requestId;setState('requesting');setStatus('Allow microphone access to record. Audio is processed by Google Gemini.');
  try{
   ctx=new Context();const activeCtx=ctx;const resumed=activeCtx.resume().catch(()=>{});
   const activeStream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
   if(token!==requestId){activeStream.getTracks().forEach(t=>t.stop());return}
   stream=activeStream;await resumed;
   if(token!==requestId)return;
   source=ctx.createMediaStreamSource(stream);processor=ctx.createScriptProcessor(4096,1,1);silence=ctx.createGain();silence.gain.value=0;
   processor.onaudioprocess=e=>{
    if(state!=='recording')return;const pcm=e.inputBuffer.getChannelData(0),space=Math.max(0,Math.floor(ctx.sampleRate*LIMIT)-total);
    const copy=new Float32Array(pcm.subarray(0,Math.min(space,pcm.length)));if(copy.length){chunks.push(copy);total+=copy.length;for(let i=0;i<copy.length;i++)peak=Math.max(peak,Math.abs(copy[i]));}
    if(total>=ctx.sampleRate*LIMIT)stop();
   };
   source.connect(processor);processor.connect(silence);silence.connect(ctx.destination);started=performance.now();setState('recording');setStatus('Recording… stop to turn your voice into text.');elapsed();
   tick=setInterval(()=>{elapsed();if(performance.now()-started>=LIMIT*1000+1000)stop()},200);
  }catch(e){if(token!==requestId)return;release();chunks=[];setState('idle');setStatus(e?.name==='NotAllowedError'?'Microphone access was denied. You can still type.':'Could not start your microphone. You can still type.',true)}
 }
 async function stop(){
  if(state!=='recording'||!ctx)return;
  const rate=ctx.sampleRate,n=total,recorded=chunks;release();chunks=[];total=0;
  if(n<rate*.5||peak<.003){audio=null;setState('idle');setStatus('No clear speech was recorded. Try speaking again.',true);return}
  audio=wav(recorded,n,rate);await transcribe();
 }
 async function transcribe(){
  if(!audio||state==='transcribing')return;
  setState('transcribing');setStatus('Transcribing your message…');controller=new AbortController();
  const timeout=setTimeout(()=>controller?.abort(),40000);
  try{
   const response=await fetch('/api/portfolio/transcribe.php',{method:'POST',headers:{'Content-Type':'audio/wav'},body:audio,credentials:'same-origin',cache:'no-store',signal:controller.signal});
   const result=await response.json().catch(()=>null);
   if(!response.ok||!result?.text?.trim())throw new Error(result?.error||'Could not transcribe the recording. Please try again.');
   const spoken=result.text.trim().replace(/\s+/g,' ');const draft=input.value.trim(),combined=draft?draft+' '+spoken:spoken;
   input.maxLength=Math.max(input.maxLength,combined.length);input.value=combined;input.dispatchEvent(new Event('input',{bubbles:true}));audio=null;setState('idle');setStatus('Transcript ready. Edit it or choose how to send.');
   input.focus({preventScroll:true});input.setSelectionRange(input.value.length,input.value.length);
  }catch(e){if(state!=='transcribing')return;setState('idle');setStatus(e?.name==='AbortError'?'Transcription timed out. Your recording is still here to retry.':(e?.message||'Transcription failed. You can retry or type instead.'),true)}
  finally{clearTimeout(timeout);controller=null}
 }
 function discard(){++requestId;release();chunks=[];total=0;audio=null;setState('idle');setStatus(idleText)}
 button.addEventListener('click',()=>state==='recording'?stop():state==='idle'?begin():null);
 cancel.addEventListener('click',discard);retry.addEventListener('click',transcribe);
 window.addEventListener('pagehide',()=>{++requestId;release();controller?.abort();audio=null;chunks=[];total=0});
 setState('idle');setStatus(idleText);
})();
