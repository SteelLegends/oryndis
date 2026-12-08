'use strict';
(()=>{
 const key='meu-painel-appearance-v1',root=document.body;
 const styles={minimal:['Minimalista','Superfícies sólidas e poucos contrastes.'],senior:['Sênior','A assinatura Oryndis, com presença e sobriedade.'],modern:['Modernista','Geometria, preto e tons minerais.']};
 const palettes={minimal:{light:[['sky','Gelo','#e9eef1'],['coast','Creme','#eee5d6'],['sunset','Pérola','#ece7ec']],dark:[['sky','Grafite','#303234'],['coast','Café','#42382e'],['sunset','Ardósia','#3a3943']]},senior:{light:[['sky','Azul aço','#50758c'],['coast','Âmbar','#a86016'],['sunset','Ameixa','#865b82'],['forest','Verde oliva','#506b58']],dark:[['sky','Dourado','#b89a68'],['coast','Cobre','#e0a04c'],['sunset','Ameixa','#c49abd'],['forest','Verde musgo','#96b19b']]},modern:{light:[['sky','Calcário','#dfdcd5'],['coast','Areia','#d9c7ac'],['sunset','Concreto','#c8c6c2']],dark:[['sky','Obsidiana','#252525'],['coast','Ébano','#39332c'],['sunset','Basalto','#343637']]}};
 palettes.minimal.medium=[["sky","Cinza névoa","#b5bfc3"],["coast","Linho","#c3b7a5"],["sunset","Lavanda mineral","#bbb3bf"]];
 palettes.senior.medium=[["sky","Bronze suave","#b8aa91"],["coast","Âmbar mineral","#c1a581"],["sunset","Ameixa suave","#b8a4b5"],["forest","Sálvia","#a5b5a4"]];
 palettes.modern.medium=[["sky","Pedra","#aaa79e"],["coast","Argila","#baa58b"],["sunset","Cimento","#a7abad"]];
 let preferences={style:'senior',palette:'sky',mode:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'};
 try{const s=JSON.parse(localStorage.getItem(key));if(s){if(styles[s.style])preferences.style=s.style;if(['sky','coast','sunset','forest'].includes(s.palette))preferences.palette=s.palette;if(['light','medium','dark'].includes(s.mode))preferences.mode=s.mode}}catch{}
 const toolbar=document.createElement('div');toolbar.className='appearance-controls';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Aparência do painel');
 toolbar.innerHTML='<button class="appearance-open" aria-haspopup="dialog" aria-label="Personalizar aparência"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="16" cy="17" r="3"/></svg><span>Aparência</span></button>';
 document.querySelector('.topbar').append(toolbar);
 const dialog=document.createElement('dialog');dialog.className='appearance-dialog';dialog.setAttribute('aria-labelledby','appearance-title');
 dialog.innerHTML='<div class="appearance-head"><div><h2 id="appearance-title">Sua interface</h2><p>Escolha como o Oryndis se apresenta.</p></div><button class="appearance-close" aria-label="Fechar aparência">×</button></div><div class="interface-styles" role="group" aria-label="Estilo da interface">'+Object.entries(styles).map(([id,[name,description]])=>'<button data-interface="'+id+'"><span class="style-preview preview-'+id+'" aria-hidden="true"><i></i><i></i><i></i></span><strong>'+name+'</strong><small>'+description+'</small></button>').join('')+'</div><div class="appearance-tone" role="group" aria-label="Luminosidade"><button data-tone="light">Claro</button><button data-tone="medium">Médio</button><button data-tone="dark">Escuro</button></div><h3>Paleta de cores</h3><div class="appearance-palettes" role="group" aria-label="Paleta de cores"></div><p class="appearance-local">Aparência salva neste navegador.</p><details class="appearance-data"><summary>Dados e recuperação</summary><p>Guarde uma cópia dos seus registros ou restaure um arquivo existente.</p><button class="secondary" data-action="export">Baixar cópia dos dados</button><button class="secondary" data-action="import">Restaurar arquivo</button></details>';
 document.body.append(dialog);
 const open=toolbar.querySelector('button');open.onclick=()=>dialog.showModal();dialog.querySelector('.appearance-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>open.focus());
 function apply(){if(!palettes[preferences.style][preferences.mode].some(p=>p[0]===preferences.palette))preferences.palette='sky';root.dataset.interface=preferences.style;root.dataset.mode=preferences.mode;root.dataset.palette=preferences.palette;
 dialog.querySelectorAll('[data-interface]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.interface===preferences.style)));dialog.querySelectorAll('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===preferences.mode)));
 dialog.querySelector('.appearance-palettes').innerHTML=palettes[preferences.style][preferences.mode].map(([id,name,color])=>'<button data-color="'+id+'" aria-pressed="'+(preferences.palette===id)+'"><i style="background:'+color+'" aria-hidden="true"></i>'+name+'</button>').join('');
 }
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.action){dialog.close();return}if(b.dataset.interface)preferences.style=b.dataset.interface;else if(b.dataset.tone)preferences.mode=b.dataset.tone;else if(b.dataset.color)preferences.palette=b.dataset.color;else return;apply();try{localStorage.setItem(key,JSON.stringify(preferences))}catch{}});apply();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clickable='button,a[href],summary,[role="button"],[role="tab"],label.image-upload';
 let frame=0,active=null;
 function clearGlow(){if(frame)cancelAnimationFrame(frame);frame=0;if(active){active.classList.remove('pointer-lit');active.style.removeProperty('--pointer-x');active.style.removeProperty('--pointer-y')}active=null}
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse')return;
  const target=event.target.closest(clickable);
  if(!target||target.matches(':disabled,[aria-disabled="true"]')||target.closest('[inert]')){clearGlow();return}
  if(active!==target){clearGlow();active=target;if(!target.querySelector(':scope > .interaction-glow')){if(getComputedStyle(target).position==='static')target.style.position='relative';const glow=document.createElement('span');glow.className='interaction-glow';glow.setAttribute('aria-hidden','true');target.append(glow)}target.classList.add('pointer-lit')}
  if(frame)cancelAnimationFrame(frame);const x=event.clientX,y=event.clientY;frame=requestAnimationFrame(()=>{if(active!==target)return;const box=target.getBoundingClientRect();target.style.setProperty('--pointer-x',reduce.matches?'50%':(x-box.left)+'px');target.style.setProperty('--pointer-y',reduce.matches?'50%':(y-box.top)+'px');frame=0});
 },{passive:true});
 document.addEventListener('pointerout',event=>{if(active&&!active.contains(event.relatedTarget))clearGlow()},{passive:true});
 window.addEventListener('blur',clearGlow);
})();
