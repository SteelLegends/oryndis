'use strict';
(()=>{
 const root=document.documentElement,key='meu-painel-stealth-v1';
 const button=document.createElement('button');
 button.type='button';button.className='stealth-toggle';
 button.innerHTML=`<svg viewBox="0 0 64 32" aria-hidden="true"><path d="M32 3 61 23 45 21 41 26 36 23 32 28 28 23 23 26 19 21 3 23Z"/><path class="stealth-spine" d="M32 7v13"/></svg><span>Stealth</span><i aria-hidden="true"></i>`;
 document.querySelector('.topbar').append(button);
 const overlay=document.createElement('div');overlay.className='stealth-intro';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');
 overlay.innerHTML=`<div class="stealth-sequence"><div class="stealth-eyes"><span><i></i></span><span><i></i></span></div><div class="stealth-goggles"><svg viewBox="0 0 240 170"><path class="goggle-frame" d="M120 26 50 127h140Z"/><path class="goggle-strap" d="M50 127H8m182 0h42"/><g class="lens lens-top"><circle cx="120" cy="36" r="28"/><circle class="lens-glass" cx="120" cy="36" r="19"/><path d="m111 29 9-4"/></g><g class="lens lens-left"><circle cx="53" cy="127" r="32"/><circle class="lens-glass" cx="53" cy="127" r="22"/><path d="m43 119 10-5"/></g><g class="lens lens-right"><circle cx="187" cy="127" r="32"/><circle class="lens-glass" cx="187" cy="127" r="22"/><path d="m177 119 10-5"/></g></svg></div><div class="stealth-intro-caption"><span>MODO FURTIVO</span><small>Informações pessoais ocultas</small></div></div>`;
 document.body.append(overlay);
 const status=document.createElement('div');status.className='stealth-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status);
 let timer=null,statusTimer=null;
 const active=()=>root.dataset.stealth==='on';
 function announce(message){clearTimeout(statusTimer);status.textContent=message;status.classList.add('visible');statusTimer=setTimeout(()=>status.classList.remove('visible'),3400)}
 function stopIntro(){clearTimeout(timer);overlay.hidden=true;overlay.classList.remove('playing')}
 function sync(){const favicon=document.querySelector('#oryndis-favicon');if(favicon)favicon.setAttribute('href',active()?'oryndis-icon-stealth.svg':'oryndis-icon.svg');button.setAttribute('aria-pressed',String(active()));button.setAttribute('aria-label',active()?'Desativar modo Stealth e revelar informações':'Ativar modo Stealth e ocultar informações');button.title=(active()?'Desativar':'Ativar')+' modo Stealth · Alt + S';document.querySelector('.appearance-controls').inert=active();}
 function toggle(){
  stopIntro();root.dataset.stealth=active()?'off':'on';sync();
  try{localStorage.setItem(key,active()?'on':'off')}catch{}
  if(active()){
   announce('Modo Stealth ativado. Informações pessoais ocultas.');
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){overlay.hidden=false;void overlay.offsetWidth;overlay.classList.add('playing');timer=setTimeout(stopIntro,2900)}
  }else announce('Modo Stealth desativado. Informações visíveis.');
 }
 button.addEventListener('click',toggle);
 overlay.addEventListener('click',stopIntro);
 document.addEventListener('keydown',event=>{
  if(event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.code==='KeyS'){event.preventDefault();toggle()}
  if(event.key==='Escape'&&!overlay.hidden){event.preventDefault();stopIntro()}
 });
 // Prevent revealing data in an editor, image viewer or exported file while masked.
 document.addEventListener('click',event=>{
  if(!active())return;
  const action=event.target.closest('[data-daily-new],[data-life],[data-routine-pause],[data-routine-remove],[data-replan],[data-action="new"],[data-action="edit"],[data-action="delete"],[data-action="export"],[data-action="import"],[data-toggle],[data-view-goal],[data-achievement="rename"],[data-feature="new-urgent"],[data-feature="toggle-balance"],[data-feature="undo"],#accept-confirm');
  if(action){event.preventDefault();event.stopImmediatePropagation();announce('Desative o Stealth para editar ou revelar informações. Use o B-2 ou Alt + S.');}
 },true);
 document.addEventListener('submit',event=>{if(active()){event.preventDefault();event.stopImmediatePropagation();announce('Desative o Stealth com Alt + S para salvar alterações.')}},true);
 sync();
})();
