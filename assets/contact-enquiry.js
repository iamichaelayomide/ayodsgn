(function(){
 const form=document.getElementById('brief-form');if(!form)return;
 const params=new URLSearchParams(location.search),service=form.elements.service,desc=form.elements.description;
 const initial=params.get('service');if([...service.options].some(o=>o.value===initial))service.value=initial;
 const scope=params.get('scope');if(scope&&scope.length<120)desc.placeholder='Tell me about your '+scope.toLowerCase()+' project.';
 const success=document.getElementById('form-success'),receipt=document.getElementById('receipt');
 form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;
 const fields=new FormData(form),label=service.options[service.selectedIndex].text;
 const brief=['Name: '+fields.get('name'),'Email: '+fields.get('email'),'Service: '+label,'Timeline: '+fields.get('timeline'),'Budget: '+fields.get('budget'),'Website: '+(fields.get('website')||'Not provided'),'','Project details:',fields.get('description')].join('\n');
 const address='mailto:iamichaelayomide@gmail.com?subject='+encodeURIComponent('Project enquiry from '+fields.get('name'))+'&body='+encodeURIComponent(brief);
 receipt.href=address;form.hidden=true;success.hidden=false;success.setAttribute('tabindex','-1');success.focus();window.location.href=address;
 });
 document.getElementById('reset').addEventListener('click',()=>{success.hidden=true;form.hidden=false;service.focus()});
})();
