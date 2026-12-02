'use strict';
const Organization=(()=>{
 let popup=null,trigger=null;
 function close(focus=false){if(!popup)return;popup.hidden=true;if(trigger){trigger.setAttribute('aria-expanded','false');if(focus&&trigger.isConnected)trigger.focus()}trigger=null;}
 function decorate(){
  const radar=document.querySelector('#overview > .bottom');if(radar){const details=document.createElement('details');details.className='overview-secondary';details.innerHTML='<summary>No seu radar</summary>';radar.before(details);details.append(radar)}

  document.querySelectorAll('.actions').forEach(actions=>{if(actions.querySelector('.action-trigger'))return;const button=document.createElement('button');button.type='button';button.className='action-trigger';button.textContent='•••';button.setAttribute('aria-label','Mais ações deste registro');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','record-actions-popup');actions.append(button)});
  document.querySelectorAll('#goals .goalcard').forEach(card=>{
   let details=card.querySelector('.goal-details');if(!details){details=document.createElement('details');details.className='goal-details';details.innerHTML='<summary>Detalhes da meta</summary>';card.append(details)}
   for(const node of card.querySelectorAll(':scope > p,:scope > .goal-plan'))details.append(node);
  });
 }
 function init(){
  popup=document.createElement('div');popup.id='record-actions-popup';popup.className='record-actions-popup';popup.hidden=true;popup.setAttribute('role','group');popup.setAttribute('aria-label','Ações do registro');document.body.append(popup);
  document.addEventListener('click',event=>{
   const button=event.target.closest('.action-trigger');
   if(button){const wasOpen=trigger===button&&!popup.hidden;close();if(wasOpen)return;trigger=button;popup.replaceChildren();for(const action of button.parentElement.querySelectorAll(':scope > button:not(.action-trigger)'))popup.append(action.cloneNode(true));if(!popup.children.length)return;
    popup.hidden=false;button.setAttribute('aria-expanded','true');const box=button.getBoundingClientRect();popup.style.left=Math.max(8,Math.min(window.innerWidth-popup.offsetWidth-8,box.right-popup.offsetWidth))+'px';popup.style.top=Math.max(8,Math.min(window.innerHeight-popup.offsetHeight-8,box.bottom+7))+'px';popup.querySelector('button')?.focus();return;
   }
   close();
  });
  document.addEventListener('keydown',event=>{if(popup.hidden)return;if(event.key==='Escape'){event.preventDefault();close(true)}if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){const buttons=[...popup.querySelectorAll('button')],at=buttons.indexOf(document.activeElement);event.preventDefault();buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(at+(event.key==='ArrowDown'?1:buttons.length-1))%buttons.length]?.focus()}});
  document.addEventListener('focusin',event=>{if(!popup.hidden&&!popup.contains(event.target)&&event.target!==trigger)close()});
  window.addEventListener('resize',()=>close());window.addEventListener('scroll',()=>close(),true);window.addEventListener('hashchange',()=>close());
 }
 return {init,decorate};
})();
