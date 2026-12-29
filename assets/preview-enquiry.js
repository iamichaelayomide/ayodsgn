(function(){const params=new URLSearchParams(location.search);
const form=document.getElementById('brief-form');
if(form){
const error=document.getElementById('form-error'),success=document.getElementById('form-success'),receipt=document.getElementById('receipt'),button=form.querySelector('[type=submit]'),service=form.elements.service,desc=form.elements.description;
const initialService=params.get('service');if([...service.options].some(o=>o.value===initialService))service.value=initialService;
const scope=params.get('scope');if(scope&&scope.length<120)desc.placeholder='Tell me about your '+scope.toLowerCase()+' project.';
const sample=document.getElementById('sample');
sample.addEventListener('click',()=>{if(!service.value)service.value='website-design';form.elements.name.value='Alex Example';form.elements.email.value='alex@example.com';desc.value='We want to clarify our professional services, show credible work, and give prospective clients an easy way to enquire.';form.elements.timeline.value='Within a month';form.elements.budget.value='Not sure yet';form.elements.website.value='https://example.com';desc.focus()});
form.addEventListener('submit',async e=>{
e.preventDefault();if(button.disabled||!form.reportValidity())return;
error.hidden=true;button.disabled=true;button.textContent='Checking your brief…';
let data=Object.fromEntries(new FormData(form));for(let k of ['utm_source','utm_medium','utm_campaign','project','scope']){let v=params.get(k);if(v&&v.length<=160)data[k]=v}
try{
const response=await fetch('/api/test-enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.message||'Preview validation failed. Your entries are still here.');
form.hidden=true;success.hidden=false;receipt.textContent='Test reference: '+result.reference;success.setAttribute('tabindex','-1');success.focus();form.reset();
}catch(e){error.textContent=(e.message||'Network error. Please retry.')+' No real message was sent.';error.hidden=false;error.focus()}
finally{button.disabled=false;button.textContent='Send test project brief'}
});
document.getElementById('reset').addEventListener('click',()=>{success.hidden=true;form.hidden=false;if(initialService&&[...service.options].some(o=>o.value===initialService))service.value=initialService;service.focus()})
}

})();