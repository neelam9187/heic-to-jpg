(function(){
  const API="http://127.0.0.1:5000/convert"; // adjust if backend runs elsewhere
  const uploader=document.getElementById('uploader');
  const input=document.getElementById('file-input');
  const queue=document.getElementById('queue');

  function addItem(file){
    const el=document.createElement('div');
    el.className='item';
    el.innerHTML=`<div class="name">${file.name}</div><div class="status">Queued</div><button class="btn" data-dl hidden>Download</button>`;
    queue.appendChild(el);
    return el;
  }

  async function convertFile(file, el){
    const status=el.querySelector('.status');
    const btn=el.querySelector('[data-dl]');
    status.textContent='Uploading…';
    const form=new FormData();
    form.append('file', file, file.name);
    try{
      const r=await fetch(API,{method:'POST',body:form});
      if(!r.ok){
        const msg=await r.text();
        throw new Error(msg||`HTTP ${r.status}`);
      }
      status.textContent='Converting…';
      const blob=await r.blob();
      const url=URL.createObjectURL(blob);
      const name=(file.name.replace(/\.(heic|heif)$/i,'')||'converted')+'.jpg';
      btn.hidden=false;btn.onclick=()=>{const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();};
      status.textContent='Ready';
    }catch(err){
      status.textContent='Error';
      console.error(err);
    }
  }

  function handleFiles(files){
    const arr=[...files].slice(0,10).filter(f=>/\.(heic|heif)$/i.test(f.name));
    arr.forEach(file=>{
      const el=addItem(file);
      convertFile(file, el);
    });
  }

  uploader.addEventListener('click',()=>input.click());
  uploader.addEventListener('keydown',(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click();}});
  input.addEventListener('change',()=>{if(input.files)handleFiles(input.files);input.value='';});

  ['dragenter','dragover'].forEach(t=>uploader.addEventListener(t,(e)=>{e.preventDefault();e.stopPropagation();uploader.classList.add('drag');}));
  ['dragleave','drop'].forEach(t=>uploader.addEventListener(t,(e)=>{e.preventDefault();e.stopPropagation();uploader.classList.remove('drag');}));
  uploader.addEventListener('drop',(e)=>{const dt=e.dataTransfer;if(dt&&dt.files)handleFiles(dt.files);});
})();
