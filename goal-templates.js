'use strict';
const GoalTemplates=(()=>{
 let launcher=null;
 const presets=[
  {id:'vehicle',name:'Fundo veicular',description:'Guardar dinheiro para meu veículo.',unit:'R$',icon:'goal-car'},
  {id:'travel',name:'Viagem',description:'Reservar dinheiro para a minha próxima viagem.',unit:'R$',icon:'goal-plane'},
  {id:'reserve',name:'Reserva de emergência',description:'Construir uma reserva para imprevistos.',unit:'R$',icon:'goal-shield'},
  {id:'housing',name:'Fundo moradia',description:'Guardar dinheiro para os meus planos de moradia.',unit:'R$',icon:'goal-house'},
  {id:'exercise',name:'Exercícios',description:'Acompanhar meu progresso nos exercícios.',unit:'',icon:'goal-dumbbell'}
 ];
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 function typeOf(goal){return presets.find(p=>p.id===goal?.templateId)?.id||(goal&&Object.hasOwn(goal,'vehicleModel')?'vehicle':presets.find(p=>normalize(p.name)===normalize(goal?.name))?.id)||'';}
 function iconFor(goal){return presets.find(p=>p.id===typeOf(goal))?.icon||'target';}
 function apply(preset){
  for(const key of ['name','description','unit'])if(typeof preset[key]==='string')$('#fields [name="'+key+'"]').value=preset[key];
  const unit=$('#fields [name="unit"]');
  if(preset.unit==='R$'){
   unit.readOnly=true;unit.parentElement.firstChild.textContent='Unidade';
   $('#fields [name="current"]').parentElement.firstChild.textContent='Quanto já tenho (R$)';
   $('#fields [name="target"]').parentElement.firstChild.textContent='Quanto quero alcançar (R$)';
  }else if(preset.id==='exercise'){
   unit.placeholder='Ex.: treinos, dias, horas ou km';
   unit.parentElement.firstChild.textContent='Como você quer medir?';
   $('#fields [name="current"]').parentElement.firstChild.textContent='Quantidade já realizada';
   $('#fields [name="target"]').parentElement.firstChild.textContent='Quantidade que quero alcançar';
  }
 }
 function open(){
  launcher=document.activeElement;
  $('#goal-template-dialog').showModal();
  $('#goal-template-dialog [data-goal-template]').focus();
 }
 function init(){
  document.body.insertAdjacentHTML('beforeend',`<dialog id="goal-template-dialog" aria-labelledby="goal-template-title"><div class="modal-body"><div class="modalhead"><h2 id="goal-template-title">Qual é seu próximo plano?</h2><button type="button" class="close" data-goal-template-close aria-label="Fechar">×</button></div><p class="sectionnote">Escolha um ponto de partida. Depois, personalize o nome, o objetivo e o prazo.</p><div class="goal-template-grid">${presets.map(p=>`<button type="button" class="goal-template-choice" data-goal-template="${p.id}"><span class="icon"><svg aria-hidden="true"><use href="#${p.icon}"/></svg></span><span><strong>${esc(p.name)}</strong><small>${p.unit==='R$'?'Valores em reais':'Você escolhe a unidade e a quantidade'}</small></span><span class="template-arrow" aria-hidden="true">›</span></button>`).join('')}</div><button type="button" class="goal-template-manual" data-goal-template="manual"><span>+ Criar meta personalizada</span><small>Comece do zero, do seu jeito.</small></button></div></dialog>`);
  document.addEventListener('click',event=>{
   if(event.target.closest('[data-goal-template-close]')){$('#goal-template-dialog').close();return}
   const button=event.target.closest('[data-goal-template]');if(!button)return;
   const preset=button.dataset.goalTemplate==='manual'?{}:presets.find(p=>p.id===button.dataset.goalTemplate);if(!preset)return;
   $('#goal-template-dialog').close();openEditor('goals',undefined,{...preset});returnFocus=launcher;
  });
 }
 return {init,open,apply,typeOf,iconFor};
})();
