'use strict';
const M=PanelModel;
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const num=n=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(n);
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dateLabel=d=>d?new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(d+'T12:00:00')):'Sem prazo';
let state=M.empty(),storageBlocked=false,month=localToday().slice(0,7),editContext=null,returnFocus=null;
try{state=M.load(localStorage)}catch{storageBlocked=true}
const icons={tasks:'check',goals:'target',finance:'wallet'};
const icon=(name,color)=>`<span class="icon ${color}"><svg aria-hidden="true"><use href="#${name}"/></svg></span>`;
const blank=(title,description)=>`<div class="empty"><strong>${title}</strong>${description}</div>`;
const actionButtons=(type,id)=>`<div class="actions"><button class="edit" data-action="edit" data-type="${type}" data-id="${esc(id)}">Editar</button><button class="secondary danger" data-action="delete" data-type="${type}" data-id="${esc(id)}">Excluir</button></div>`;
const names={overview:'Visão geral',tasks:'Tarefas',goals:'Metas',finance:'Finanças',profile:'Perfil e conquistas'};
$('.badge').textContent='Oryndis · Local';
$('.sidefoot').lastChild.textContent='Salvamento neste navegador';
$('.demo').outerHTML=`<footer class="storage-note">Seus dados ficam neste navegador e neste computador. Use sempre o mesmo navegador e mantenha esta pasta no mesmo lugar. Limpar os dados do navegador pode apagar os registros. Exporte um backup regularmente.<div class="backupbar"><button class="secondary" data-action="export">Exportar backup</button><button class="secondary" data-action="import">Restaurar backup</button></div><div id="status" class="status" role="status" aria-live="polite"></div></footer>`;
$('main').insertAdjacentHTML('afterbegin','<div id="storage-warning" class="notice" role="alert"></div>');
document.body.insertAdjacentHTML('beforeend',`<dialog id="editor" aria-labelledby="editor-title"><form id="edit-form" class="modal-body"><div class="modalhead"><h2 id="editor-title"></h2><button type="button" class="close" aria-label="Fechar" data-action="close">×</button></div><div id="fields" class="fields"></div><p id="form-error" class="form-error" role="alert"></p><div class="modalfoot"><button type="button" class="secondary" data-action="close">Cancelar</button><button class="primary" type="submit">Salvar</button></div></form></dialog><dialog id="confirm" aria-labelledby="confirm-title"><div class="modal-body"><h2 id="confirm-title"></h2><p id="confirm-text" class="sectionnote" style="margin-top:18px"></p><div class="modalfoot"><button id="cancel-confirm" class="secondary">Cancelar</button><button id="accept-confirm" class="primary">Confirmar</button></div></div></dialog><input id="import-file" type="file" accept="application/json,.json" hidden>`);
if(storageBlocked)warn('Não foi possível ler os dados salvos. Para proteger seus registros, novas gravações estão bloqueadas. Exporte o backup existente ou restaure um backup válido.');
function warn(message){$('#storage-warning').textContent=message;$('#storage-warning').classList.add('visible')}
function notify(message){$('#status').textContent=message}
function commit(next,restoring=false){
 if(storageBlocked&&!restoring){warn('Salvamento bloqueado para proteger dados que não puderam ser lidos. Restaure um backup válido antes de continuar.');return false}
 try{const before=PanelProgression.calculate(state,localToday());const expanded=LifeModel.materialize(next,localToday());const prepared=restoring?expanded:PanelProgression.reconcile(state,expanded,localToday());prepared.updatedAt=new Date().toISOString();const saved=M.save(localStorage,prepared);state=saved;storageBlocked=false;if(restoring)FeatureUI.restored();$('#storage-warning').classList.remove('visible');render();Achievements.changed(before,restoring);notify('Salvo neste navegador às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.');window.dispatchEvent(new Event('oryndis-saved'));return true}
 catch{warn('Não foi possível salvar. A alteração não foi aplicada. Verifique se o navegador permite armazenamento local e exporte um backup dos registros atuais.');return false}
}
function navigate(page,focus=true){if(!Object.hasOwn(names,page))page='overview';document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==page);document.querySelectorAll('nav button').forEach(b=>{const active=b.dataset.page===page;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('#breadcrumb').textContent=names[page];if(focus)$('#'+page+' h1').focus({preventScroll:true})}
function heading(id,title,subtitle,control=''){return `<div class="heading"><div><h1 id="${id}-title" tabindex="-1">${title}</h1><p class="subtitle">${subtitle}</p></div>${control}</div>`}
const newButton=(type,label)=>`<button class="primary" data-action="new" data-type="${type}">+ ${label}</button>`;
function taskRows(list,full){return list.length?list.map(t=>`<div class="task"><input type="checkbox" aria-label="Concluir: ${esc(t.name)}" data-toggle="${esc(t.id)}" ${t.done?'checked':''}><div class="tasktext"><div class="taskname">${esc(t.name)}</div><div class="meta">${esc(t.area||'Pessoal')} · ${dateLabel(t.due)}${t.routineId?' · ↻ Rotina':''}</div></div>${t.priority==='Alta'?'<span class="tag urgent-task-tag">Urgente</span>':''}${full?actionButtons('tasks',t.id):''}</div>`).join(''):blank('Tudo em dia.','Adicione uma tarefa para organizar seus próximos passos.')}
function goalProgress(g){return Math.min(100,Math.round(g.current/g.target*100))}
function goalAmount(g,value){return g.unit==='R$'?money(Math.round(value*100)):num(value)+' '+esc(g.unit)}
function progress(g){return `<div class="track" role="progressbar" aria-label="${esc(g.name)}" aria-valuenow="${goalProgress(g)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${goalProgress(g)}%"></span></div>`}
function goalGallery(g){return g.images?.length?`<div class="goal-gallery" aria-label="Imagens de inspiração">${g.images.map((image,index)=>`<button class="inspiration-thumb" data-view-goal="${esc(g.id)}" data-image-index="${index}" aria-label="Ampliar imagem ${index+1} de ${esc(g.name)}"><img src="${esc(image.data)}" alt="${esc(image.name)}" loading="lazy"></button>`).join('')}</div>`:''}
function render(){
 if(window.WorkUI)window.WorkUI.render();
 const today=localToday(),currentMonth=today.slice(0,7),totals=M.totals(state,month),homeTotals=M.totals(state,currentMonth);
 const pending=state.tasks.filter(t=>!t.done),focus=pending.filter(t=>!t.due||t.due<=today).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const active=state.goals.filter(g=>g.current<g.target);
 const upcoming=state.transactions.filter(t=>t.status==='pending'&&t.type==='expense').sort((a,b)=>a.date.localeCompare(b.date))[0];
 $('#overview').innerHTML=heading('overview','Tudo no seu ritmo.','Um olhar para o dia. Um passo para os seus planos.',`<span class="date">${dateLabel(today)}</span>`)+`<div class="cards"><button class="card summary" data-page="tasks"><div class="cardtop">${icon('check','blue')}<svg class="arrow"><use href="#arrow"/></svg></div><div class="eyebrow">Tarefas pendentes</div><div class="value">${pending.length} <small>para organizar</small></div><div class="detail">${focus.length} sem prazo, para hoje ou atrasadas</div></button><button class="card summary" data-page="goals"><div class="cardtop">${icon('target','purple')}<svg class="arrow"><use href="#arrow"/></svg></div><div class="eyebrow">Metas em andamento</div><div class="value">${active.length} <small>planos em movimento</small></div><div class="detail">${state.goals.length-active.length} concluídas</div></button><button class="card summary" data-page="finance"><div class="cardtop">${icon('wallet','green')}<svg class="arrow"><use href="#arrow"/></svg></div><div class="eyebrow">Saldo do mês atual</div><div class="value">${money(homeTotals.balance)}</div><div class="detail">Somente entradas e saídas realizadas</div></button></div><div class="grid"><article class="card panel"><div class="panelhead"><h2>Seu foco de hoje</h2><button class="link" data-page="tasks">Ver tarefas</button></div>${taskRows(focus.slice(0,4),false)}</article><article class="card panel"><div class="panelhead"><h2>Cada vez mais perto</h2><button class="link" data-page="goals">Ver metas</button></div>${state.goals.length?state.goals.slice(0,1).map(g=>`<div class="goal"><div class="goalhead"><span>${esc(g.name)}</span><span>${goalProgress(g)}%</span></div>${progress(g)}<div class="goalnote">${goalAmount(g,g.current)} de ${goalAmount(g,g.target)}</div></div>`).join(''):blank('Qual é seu próximo plano?','Crie uma meta e acompanhe seu progresso.')}</article></div><article class="card bottom"><div><h2>No seu radar</h2><p>${upcoming?`${esc(upcoming.name)} · ${money(upcoming.cents)} · ${dateLabel(upcoming.date)}${upcoming.date<today?' · vencida':''}`:'Nenhuma conta pendente cadastrada.'}</p></div><button class="link" data-page="finance">Ver finanças</button></article>`;
 $('#tasks').innerHTML=heading('tasks','Menos pendências.<br>Mais espaço.','Organize o que importa, uma tarefa de cada vez.',newButton('tasks','Nova tarefa'))+`<article class="card panel"><div class="panelhead"><h2>Minhas tarefas</h2><span class="pill">${state.tasks.filter(t=>t.done).length} de ${state.tasks.length} concluídas</span></div>${taskRows(state.tasks,true)}</article>`;
 $('#goals').innerHTML=heading('goals','Planos que ganham forma.','Acompanhe o caminho, além da chegada.',newButton('goals','Nova meta'))+`<div class="goaltiles">${state.goals.length?state.goals.map(g=>`<article class="card goalcard">${icon(GoalTemplates.iconFor(g),'purple')}<h2>${esc(g.name)}</h2>${g.vehicleModel?`<div class="goal-vehicle-model">${esc(g.vehicleModel)}</div>`:''}<p>${esc(g.description)}</p>${goalGallery(g)}<div class="goalnumber">${goalAmount(g,g.current)} <small>/ ${goalAmount(g,g.target)}</small></div>${progress(g)}<div class="goalnote">${goalProgress(g)}% concluído · ${dateLabel(g.due)}</div>${actionButtons('goals',g.id)}</article>`).join(''):blank('Comece com uma meta.','Uma reserva, uma viagem, um hábito. Você escolhe.')}</div>`;
 const records=state.transactions.filter(r=>r.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 $('#finance').innerHTML=heading('finance','Seu dinheiro, com clareza.','Registre o que entra, o que sai e o que está pendente.',newButton('transactions','Novo lançamento'))+`<div class="toolbar" style="margin-bottom:22px"><label class="filter">Mês de referência <input class="month-picker" id="month" type="month" value="${month}" required></label></div><div class="cards financecards">${[['Entradas realizadas',totals.income],['Saídas realizadas',totals.expense],['Saldo do mês',totals.balance]].map(([label,value])=>`<article class="card summary"><div class="eyebrow">${label}</div><div class="value">${money(value)}</div><div class="detail">${label==='Saldo do mês'?'Entradas menos saídas':'Lançamentos pendentes não incluídos'}</div></article>`).join('')}</div><article class="card panel"><div class="panelhead"><h2>Movimentações</h2><span class="pill">${records.length} registros</span></div>${records.length?`<div class="table-scroll"><table class="transactions"><thead><tr><th>Descrição</th><th class="category">Categoria</th><th>Data</th><th class="amount">Valor</th><th>Ações</th></tr></thead><tbody>${records.map(r=>`<tr><td class="transaction-name">${esc(r.name)}${r.status==='pending'?'<br><span class="pending-tag">Pendente</span>':''}</td><td class="category">${esc(r.category||'Outros')}</td><td class="nowrap">${dateLabel(r.date)}</td><td class="amount ${r.type==='income'?'positive':''}">${r.type==='income'?'+':'−'} ${money(r.cents)}</td><td>${actionButtons('transactions',r.id)}</td></tr>`).join('')}</tbody></table></div>`:blank('Nenhum lançamento neste mês.','Cadastre uma entrada, uma despesa ou uma conta a pagar.')}</article>`;
 navigate(location.hash.slice(1),false);
 FeatureUI.render();
 Achievements.render();
}
function field(label,name,value='',type='text',extra=''){return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`}
function select(label,name,value,options){return `<label>${label}<select name="${name}">${options.map(([v,label])=>`<option value="${v}" ${v===value?'selected':''}>${label}</option>`).join('')}</select></label>`}
function openEditor(type,id,preset=null){
 if(type==='goals'&&!id&&preset===null){GoalTemplates.open();return;}
 if(Investments.openEditor(type,id))return;
 if(DailyFinance.openEditor(type,id))return;
 if(FeatureUI.openEditor(type,id))return;
 if(!['tasks','goals','transactions'].includes(type))return;
 const r=id?state[type].find(r=>r.id===id):null;if(id&&!r)return;
 returnFocus=document.activeElement;editContext={type,id,images:(r?.images||[]).map(image=>({...image})),busy:false};$('#form-error').textContent='';
 if(type==='goals')editContext.templateId=GoalTemplates.typeOf(r||{templateId:preset?.id});
 $('#editor-title').textContent=(r?'Editar ':'Criar ')+({tasks:'tarefa',goals:'meta',transactions:'lançamento'}[type]);
 let html=field(type==='transactions'?'Descrição':'Título','name',r?.name,'text','required maxlength="160"');
 if(type==='goals'&&(preset?.id==='vehicle'||(r&&Object.hasOwn(r,'vehicleModel'))||r?.name.trim().toLocaleLowerCase('pt-BR')==='fundo veicular'))html+=field('Marca e modelo (opcional)','vehicleModel',r?.vehicleModel||'','text','maxlength="120" placeholder="Ex.: Audi Q3"');
 if(type==='tasks')html+=field('Área','area',r?.area||'Pessoal','text','maxlength="80"')+`<div class="fieldpair">${field('Prazo (opcional)','due',r?.due,'date')}${select('Prioridade','priority',r?.priority||'Normal',[['Normal','Normal'],['Alta','Alta']])}</div>`;
 if(type==='goals')html+=`<label>Descrição (opcional)<textarea name="description" maxlength="1000">${esc(r?.description)}</textarea></label>`+field('Unidade (ex.: R$, livros, dias)','unit',r?.unit||'R$','text','required maxlength="40"')+`<div class="fieldpair">${field('Quanto já tenho','current',r?.current??0,'number','required min="0" max="1000000000000" step="0.01"')}${field('Quanto quero alcançar','target',r?.target??'','number','required min="0.01" max="1000000000000" step="0.01"')}</div><div class="goal-live" id="goal-live" role="status" aria-live="polite"></div>`+field('Prazo (opcional)','due',r?.due,'date')+'<span class="hint">Informe os valores na unidade escolhida. A porcentagem é calculada automaticamente; esta meta não altera o saldo financeiro.</span>';
 if(type==='transactions')html+=`<div class="fieldpair">${select('Tipo','type',r?.type||'expense',[['expense','Saída / despesa'],['income','Entrada / receita']])}${field('Valor (R$)','value',r?num(r.cents/100):'','text','required inputmode="decimal" placeholder="0,00" maxlength="22"')}</div>`+field('Categoria','category',r?.category||'Outros','text','maxlength="80"')+`<div class="fieldpair">${field('Data / vencimento','date',r?.date||localToday(),'date','required')}${select('Situação','status',r?.status||'paid',[['paid','Realizado (pago / recebido)'],['pending','Pendente']])}</div>`+'<span class="hint">Somente valores realizados entram no saldo. Para quitar uma conta, edite e altere a situação para Realizado.</span>';
 if(type==='goals')html+=`<section class="inspiration-editor" aria-labelledby="inspiration-label"><h3 id="inspiration-label">Minha inspiração</h3><p class="hint">Adicione até 4 imagens para visualizar o que você quer alcançar. JPG, PNG ou WebP; até 10 MB por arquivo.</p><label class="image-upload">+ Adicionar imagens<input id="goal-images" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><div id="image-drafts" class="image-drafts"></div><p id="image-status" class="hint" role="status"></p><span class="hint">As imagens são reduzidas para ocupar menos espaço e só são guardadas ao salvar a meta.</span></section>`;
 $('#fields').innerHTML=html;FeatureUI.enhanceEditor(type,r);$('#edit-form button[type="submit"]').disabled=false;if(type==='goals'){if(!id&&preset)GoalTemplates.apply(preset);renderImageDrafts();updateGoalPreview();}$('#editor').showModal();$('#fields input').focus();
}
function closeEditor(){$('#editor').close();if(returnFocus?.isConnected)returnFocus.focus();else $(`#${Object.hasOwn(names,location.hash.slice(1))?location.hash.slice(1):'overview'} h1`).focus({preventScroll:true})}
function updateGoalPreview(){
 const output=$('#goal-live');if(!output)return;
 const currentInput=$('#fields [name="current"]'),targetInput=$('#fields [name="target"]');
 if(!currentInput.value||!targetInput.value||!currentInput.validity.valid||!targetInput.validity.valid){output.innerHTML='<span class="hint">Preencha quanto já tem e quanto quer alcançar para ver o progresso.</span>';return}
 const g={current:currentInput.valueAsNumber,target:targetInput.valueAsNumber,unit:$('#fields [name="unit"]').value.trim(),name:'Progresso da meta'};
 output.innerHTML=`<div class="goalhead"><span>Seu progresso</span><strong>${goalProgress(g)}%</strong></div>${progress(g)}<div class="goalnote">${goalAmount(g,g.current)} de ${goalAmount(g,g.target)} · ${g.current>=g.target?'Meta alcançada!':'Faltam '+goalAmount(g,g.target-g.current)}</div>`;
}
$('#fields').addEventListener('input',event=>{if(['current','target','unit'].includes(event.target.name))updateGoalPreview()});
$('#edit-form').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;const values=Object.fromEntries(new FormData(form));const {type,id}=editContext;try{if(Investments.submit(type,values,id))return;if(DailyFinance.submit(type,values,id))return;if(FeatureUI.submit(type,values,id))return;const old=id?state[type].find(r=>r.id===id):null;const r={id:id||(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)),name:values.name.trim()};
 if(!r.name)throw Error('Informe um título ou uma descrição.');
 if(type==='tasks'&&old?.routineId)r.routineId=old.routineId;
 if(type==='tasks')Object.assign(r,{area:values.area.trim(),due:values.due,priority:values.priority,done:old?.done??false});
 if(type==='goals'){if(editContext.busy)throw Error('Aguarde o processamento das imagens.');if(!values.unit.trim())throw Error('Informe a unidade da meta.');Object.assign(r,{description:values.description.trim(),unit:values.unit.trim(),current:Number(values.current),target:Number(values.target),due:values.due,images:editContext.images.map(image=>({...image}))})}
 if(type==='transactions')Object.assign(r,{type:values.type,cents:M.amount(values.value),category:values.category.trim(),date:values.date,status:values.status});
 if(type==='goals'&&typeof values.vehicleModel==='string')r.vehicleModel=values.vehicleModel.trim();
 if(type==='goals'&&editContext.templateId)r.templateId=editContext.templateId;
 if(commit(M.upsert(state,type,r))){if(type==='transactions'&&r.date.slice(0,7)!==month){month=r.date.slice(0,7);render()}closeEditor()}else $('#form-error').textContent='Não foi possível salvar. O espaço do navegador pode estar cheio. Remova algumas imagens e tente novamente. Seus dados anteriores foram mantidos.';
 }catch(error){$('#form-error').textContent=error.message}
});
function confirmAction(title,description){return new Promise(resolve=>{const dialog=$('#confirm');$('#confirm-title').textContent=title;$('#confirm-text').textContent=description;let accepted=false;$('#accept-confirm').onclick=()=>{accepted=true;dialog.close()};$('#cancel-confirm').onclick=()=>dialog.close();dialog.addEventListener('close',()=>resolve(accepted),{once:true});dialog.showModal();$('#cancel-confirm').focus()})}
function download(content,name){const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
document.addEventListener('click',async event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.page){if(location.hash.slice(1)===b.dataset.page)navigate(b.dataset.page);else location.hash=b.dataset.page;return}const {action,type,id}=b.dataset;
 if(action==='new'||action==='edit')openEditor(type,id);
 if(action==='close')closeEditor();
 if(action==='delete'){const r=state[type]?.find(r=>r.id===id);if(r&&await confirmAction('Excluir este registro?',`“${r.name}” será removido. Você poderá desfazer enquanto esta página estiver aberta.`)){try{if(commit(M.remove(state,type,id)))FeatureUI.deleted(type,r)}catch(error){warn(error.message)}}}
 if(action==='export'){try{const raw=storageBlocked?localStorage.getItem(M.KEY):JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2);if(!raw)throw Error();download(raw,`oryndis-backup-${localToday()}.json`);FeatureUI.backupExported();notify('Backup preparado para download. Confira o arquivo na pasta Downloads e guarde uma cópia em outro local.')}catch{warn('Não foi possível exportar o backup. O navegador não permitiu acessar os dados.')}}
 if(action==='import')$('#import-file').click();
});
document.addEventListener('change',event=>{const input=event.target;if(input.dataset.toggle){const r=state.tasks.find(t=>t.id===input.dataset.toggle);if(r){const parent=input.closest('section').id,id=r.id;if(!commit(M.upsert(state,'tasks',{...r,done:input.checked})))input.checked=r.done;else{const replacement=document.querySelector(`#${parent} [data-toggle="${CSS.escape(id)}"]`);(replacement||$(`#${parent} h1`)).focus({preventScroll:true})}}}if(input.id==='month'){if(/^\d{4}-\d{2}$/.test(input.value)){month=input.value;render();$('#month').focus()}else input.value=month}});
$('#import-file').addEventListener('change',async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw Error('O backup deve ter até 10 MB.');const next=M.validate(JSON.parse(await file.text()));if(await confirmAction('Restaurar este backup?',LifeUI.backupSummary(next))){commit(next,true)}}catch(error){warn('Backup não restaurado. '+error.message)}});
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));
window.addEventListener('storage',event=>{if(event.key===M.KEY||event.key===null){try{state=M.load(localStorage);storageBlocked=false;render();notify('Dados atualizados a partir de outra janela.')}catch{storageBlocked=true;warn('Os dados foram alterados em outra janela, mas não puderam ser lidos. Recarregue ou restaure um backup.')}}});
FeatureUI.init();Achievements.init();GoalTemplates.init();LifeUI.init();DailyFinance.init();Organization.init();
if(!storageBlocked){try{const expanded=LifeModel.materialize(state,localToday());if(JSON.stringify(expanded)!==JSON.stringify(state)){expanded.updatedAt=new Date().toISOString();state=M.save(localStorage,expanded)}}catch{warn('Não foi possível atualizar as rotinas. Seus dados anteriores foram mantidos.')}}
render();
let routineDay=localToday();setInterval(()=>{const today=localToday();if(today!==routineDay){routineDay=today;if(state.routines.length)commit(state);else render()}},60000);
// Keep image changes in the draft until the goal is saved.
function renderImageDrafts(){const target=$('#image-drafts');if(!target||!editContext)return;target.innerHTML=editContext.images.map((image,index)=>`<div class="image-draft"><img src="${esc(image.data)}" alt="${esc(image.name)}"><button type="button" class="secondary danger" data-remove-image="${index}" ${editContext.busy?'disabled':''} aria-label="Remover imagem ${index+1}">Remover</button></div>`).join('');}
async function prepareGoalImage(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Escolha uma imagem JPG, PNG ou WebP.');
 if(file.size>10*1024*1024)throw Error('Cada imagem deve ter até 10 MB.');
 const url=URL.createObjectURL(file);const image=new Image();
 try{
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Não foi possível ler esta imagem. Escolha outro arquivo.'));image.src=url});
  if(!image.naturalWidth||!image.naturalHeight)throw Error('Imagem inválida.');
  const canvas=document.createElement('canvas');const context=canvas.getContext('2d');if(!context)throw Error('Este navegador não conseguiu preparar a imagem.');
  let size=960,data='';
  for(let attempt=0;attempt<5;attempt++){
   const scale=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/jpeg',0.78);if(data.length<=220000)break;size=Math.floor(size*0.75);
  }
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>220000)throw Error('A imagem é muito grande. Escolha uma versão menor.');
  return {name:file.name.slice(0,160),data};
 }finally{URL.revokeObjectURL(url)}
}
$('#editor').addEventListener('close',()=>{editContext=null});
document.addEventListener('change',async event=>{
 if(event.target.id!=='goal-images'||!editContext||editContext.busy)return;
 const files=Array.from(event.target.files),draft=editContext;event.target.value='';if(!files.length)return;
 const imageLimit=draft.type==='categories'?1:4;if(files.length+draft.images.length>imageLimit){$('#form-error').textContent=`Você pode adicionar até ${imageLimit} imagem(ns). Remova uma imagem para escolher outra.`;return}
 draft.busy=true;event.target.disabled=true;$('#edit-form button[type="submit"]').disabled=true;$('#form-error').textContent='';$('#image-status').textContent='Preparando suas imagens…';renderImageDrafts();
 try{
  const added=[];for(const file of files){added.push(await prepareGoalImage(file));if(editContext!==draft||!$('#editor').open)return}
  draft.images.push(...added);$('#image-status').textContent='Imagens prontas. Clique em Salvar para guardar.';
 }catch(error){if(editContext===draft&&$('#editor').open){$('#form-error').textContent=error.message;$('#image-status').textContent='Nenhuma imagem deste lote foi adicionada.'}}
 finally{draft.busy=false;if(editContext===draft&&$('#editor').open){$('#goal-images').disabled=false;$('#edit-form button[type="submit"]').disabled=false;renderImageDrafts()}}
});
document.body.insertAdjacentHTML('beforeend',`<dialog id="image-viewer" aria-labelledby="image-viewer-title"><div class="modal-body"><div class="modalhead"><h2 id="image-viewer-title">Minha inspiração</h2><button type="button" class="close" id="close-image-viewer" aria-label="Fechar imagem">×</button></div><img id="full-goal-image" alt=""></div></dialog>`);
$('#close-image-viewer').addEventListener('click',()=>$('#image-viewer').close());
$('#image-viewer').addEventListener('close',()=>$('#full-goal-image').removeAttribute('src'));
document.addEventListener('click',event=>{
 const remove=event.target.closest('[data-remove-image]');
 if(remove&&editContext&&!editContext.busy){editContext.images.splice(Number(remove.dataset.removeImage),1);renderImageDrafts();$('#image-status').textContent='Imagem removida da edição. Salve para confirmar.';$('#goal-images').focus()}
 const view=event.target.closest('[data-view-goal]');if(view){const goal=state.goals.find(g=>g.id===view.dataset.viewGoal),image=goal?.images?.[Number(view.dataset.imageIndex)];if(image){$('#image-viewer-title').textContent=goal.name;$('#full-goal-image').src=image.data;$('#full-goal-image').alt=image.name;$('#image-viewer').showModal()}}
});
if(document.modelContext?.registerTool){try{Promise.resolve(document.modelContext.registerTool({name:'start_panel_entry',description:'Abre o formulário para o usuário criar uma tarefa, meta ou lançamento; não salva dados.',inputSchema:{type:'object',properties:{type:{type:'string',enum:['tasks','goals','transactions']}},required:['type'],additionalProperties:false},annotations:{readOnlyHint:false},execute(input){if(!input||!['tasks','goals','transactions'].includes(input.type))throw Error('Tipo inválido');openEditor(input.type);return {opened:true}}})).catch(()=>{})}catch{}}



