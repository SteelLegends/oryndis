'use strict';
(()=>{
 const key='meu-painel-appearance-v1';
 const root=document.body;
 let preferences={palette:'sky',mode:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'};
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&['sky','coast','sunset'].includes(saved.palette)&&['light','dark'].includes(saved.mode))preferences=saved}catch{}
 const toolbar=document.createElement('div');toolbar.className='appearance-controls';toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Aparência do painel');
 toolbar.innerHTML=`<button class="swatch" data-palette-choice="sky" style="--swatch:linear-gradient(135deg,#f3f6f8,#50758c)" aria-label="Cores: gelo e azul aço" title="Gelo e azul aço"></button><button class="swatch" data-palette-choice="coast" style="--swatch:linear-gradient(135deg,#faf6ee,#d88a27)" aria-label="Cores: creme e âmbar" title="Creme e âmbar"></button><button class="swatch" data-palette-choice="sunset" style="--swatch:linear-gradient(135deg,#f6f2f5,#865b82)" aria-label="Cores: pérola e ameixa" title="Pérola e ameixa"></button><button class="mode-toggle" aria-label="Modo escuro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z"/></svg></button>`;
 document.querySelector('.topbar').append(toolbar);
 function apply(){const first=toolbar.querySelector('[data-palette-choice="sky"]');first.title=preferences.mode==='dark'?'Dourado escuro':'Gelo e azul aço';first.setAttribute('aria-label','Cores: '+first.title);root.dataset.palette=preferences.palette;root.dataset.mode=preferences.mode;toolbar.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paletteChoice===preferences.palette)));const mode=toolbar.querySelector('.mode-toggle');mode.setAttribute('aria-pressed',String(preferences.mode==='dark'));mode.setAttribute('aria-label',preferences.mode==='dark'?'Ativar modo claro':'Ativar modo escuro');mode.title=mode.getAttribute('aria-label')}
 toolbar.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.paletteChoice)preferences.palette=b.dataset.paletteChoice;else preferences.mode=preferences.mode==='dark'?'light':'dark';apply();try{localStorage.setItem(key,JSON.stringify(preferences))}catch{}});
 apply();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // One update per animation frame, only for pointer-capable devices.
 let frame=0,lastCard=null;
 document.addEventListener('pointermove',event=>{if(reduce.matches||event.pointerType!=='mouse')return;const card=event.target.closest('button.summary');if(!card)return;if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const box=card.getBoundingClientRect();card.style.setProperty('--pointer-x',`${event.clientX-box.left}px`);card.style.setProperty('--pointer-y',`${event.clientY-box.top}px`);lastCard=card;frame=0})},{passive:true});
 document.addEventListener('pointerout',event=>{if(lastCard&&!lastCard.contains(event.relatedTarget)){lastCard.style.removeProperty('--pointer-x');lastCard.style.removeProperty('--pointer-y');lastCard=null}},{passive:true});
})();

