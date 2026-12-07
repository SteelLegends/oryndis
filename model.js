(function(root){
'use strict';
const VM=typeof module!=='undefined'&&module.exports?require('./vehicle-model.js'):root.VehicleModel;
const KEY='meu-painel-v1'; // Preserve the storage location during upgrades.
const incomeCategories=()=>['Venda','Cashback','Dividendo','Rentabilidade','Salário'].map((name,i)=>({id:'income-category-'+i,name}));
const defaultCategories=()=>['Carro','Alimentação','Cartão','Compras online','Compras físicas','Outros'].map((name,i)=>({id:'category-'+i,name,images:[]}));
const emptyProfile=()=>({name:'Meu perfil',taskCompletions:[],daysResolved:[],goalMilestones:[]});
const empty=()=>({version:3,tasks:[],goals:[],transactions:[],categories:defaultCategories(),closings:[],profile:emptyProfile(),routines:[],weekReviews:[],openings:[],investments:[],investorDays:[]});
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const isMonth=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(v)&&date(v+'-01');
const text=(v,max=500)=>typeof v==='string'&&v.length<=max;
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e12;
const cents=v=>Number.isSafeInteger(v)&&Math.abs(v)<=1e14;
const validImages=(images,limit=4)=>images===undefined||(Array.isArray(images)&&images.length<=limit&&images.every(image=>image&&text(image.name,160)&&typeof image.data==='string'&&image.data.length<=220000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image.data)));
const normalized=name=>name.trim().toLocaleLowerCase('pt-BR');
function migrate(data){
 if(!data||![1,2,3].includes(data.version))throw Error('Formato de backup não reconhecido.');
 const next=JSON.parse(JSON.stringify(data));
 if(next.version===1){
  next.categories=defaultCategories();next.closings=[];
  if(!Array.isArray(next.transactions))throw Error('Lista de lançamentos inválida.');
  for(const r of next.transactions){
   if(!r||!text(r.category,80))throw Error('Categoria inválida.');
   const name=r.category.trim()||'Outros';let category=next.categories.find(c=>normalized(c.name)===normalized(name));
   if(!category){category={id:'legacy-category-'+next.categories.length,name,images:[]};next.categories.push(category)}
   r.categoryId=category.id;
  }
  next.version=2;
 }
 if(next.version===2){
  next.profile=emptyProfile();
  if(!Array.isArray(next.tasks))throw Error('Lista de tarefas inválida.');
  next.profile.taskCompletions=next.tasks.filter(t=>t&&t.done===true).map(t=>({id:t.id,name:t.name,date:'',urgent:t.priority==='Alta'}));
  next.version=3;
 }
 next.routines??=[];next.weekReviews??=[];next.openings??=[];next.investments??=[];next.investorDays??=[];
 return next;
}
function validate(input){
 const data=migrate(input);
 if(!Array.isArray(data.investorDays)||data.investorDays.length>50000||data.investorDays.some(d=>!date(d))||new Set(data.investorDays).size!==data.investorDays.length)throw Error('Histórico do investidor inválido.');
 for(const type of ['tasks','goals','transactions','categories','closings','routines','weekReviews','openings','investments']){
  if(!Array.isArray(data[type])||data[type].length>20000)throw Error('Lista inválida no backup.');
  const ids=new Set();
  for(const r of data[type]){
   if(!r||!text(r.id,100)||!r.id||ids.has(r.id)||!text(r.name,160)||!r.name.trim())throw Error('Registro inválido no backup.');
   ids.add(r.id);
   if(type==='investments'&&(!['Renda fixa','Ações','Fundos imobiliários','ETFs','Fundos de investimento','Criptoativos','Outros'].includes(r.kind)||!text(r.institution,100)||!cents(r.cost)||r.cost<0||!cents(r.value)||r.value<0||!date(r.asOf)||!text(r.notes,1000)))throw Error('Investimento inválido.');
   if(type==='openings'&&(!isMonth(r.id)||!cents(r.cents)))throw Error('Saldo inicial inválido.');
   if(type==='routines'&&(!text(r.id,60)||!date(r.start)||!date(r.cursor)||!['daily','weekly','monthly'].includes(r.frequency)||!Array.isArray(r.days)||r.days.some(d=>!Number.isInteger(d)||d<0||d>6)||new Set(r.days).size!==r.days.length||(r.frequency==='weekly'&&!r.days.length)||!Number.isInteger(r.monthDay)||r.monthDay<0||r.monthDay>31||typeof r.paused!=='boolean'||!text(r.area,80)||!['Normal','Alta'].includes(r.priority)||(r.end!==''&&(!date(r.end)||r.end<r.start))))throw Error('Rotina inválida.');
   if(type==='weekReviews'&&(!date(r.id)||!Array.isArray(r.priorities)||r.priorities.length!==3||r.priorities.some(p=>!text(p,160))||!text(r.notes,1000)||!Array.isArray(r.goalSnapshot)||r.goalSnapshot.some(g=>!g||!text(g.id,100)||!number(g.current)||!number(g.target))))throw Error('Revisão inválida.');
   if(type==='closings'&&r.asOf!==undefined&&(!date(r.asOf)||r.asOf.slice(0,7)!==r.month))throw Error('A data do saldo deve pertencer ao mês do fechamento.');
   if(type==='closings'&&r.context!==undefined&&!['normal','planned','unexpected','income','other'].includes(r.context))throw Error('Contexto inválido.');
   if(type==='tasks'&&r.routineId!==undefined&&!text(r.routineId,60))throw Error('Rotina da tarefa inválida.');
   if(type==='tasks'&&(!text(r.area,80)||!['Normal','Alta'].includes(r.priority)||typeof r.done!=='boolean'||(r.due!==''&&!date(r.due))))throw Error('Tarefa inválida.');
   if(type==='goals'&&(!text(r.description,1000)||!text(r.unit,40)||!number(r.current)||!number(r.target)||r.target<=0||(r.due!==''&&!date(r.due))))throw Error('Meta inválida.');
   if(type==='goals'&&r.vehiclePlan!==undefined){VM.validate(r.vehiclePlan);if(r.unit!=='R$'||Math.round(r.current*100)!==VM.balance(r.vehiclePlan))throw Error('Reserva veicular divergente da meta.');}
   if(type==='goals'&&!validImages(r.images))throw Error('Imagens da meta inválidas. Use até 4 imagens adicionadas pelo painel.');
   if(type==='goals'&&r.vehicleModel!==undefined&&!text(r.vehicleModel,120))throw Error('Marca e modelo inválidos. Use até 120 caracteres.');
   if(type==='goals'&&r.templateId!==undefined&&!['vehicle','travel','reserve','housing','exercise'].includes(r.templateId))throw Error('Modelo de meta inválido.');
   if(type==='transactions'&&(!['income','expense'].includes(r.type)||!['paid','pending'].includes(r.status)||!cents(r.cents)||r.cents<=0||!text(r.category,80)||!text(r.categoryId,100)||!date(r.date)))throw Error('Lançamento inválido.');
   if(type==='categories'&&(!text(r.name,80)||!validImages(r.images,1)))throw Error('Categoria inválida.');
   if(type==='closings'&&(!isMonth(r.month)||r.id!==r.month||!cents(r.cents)||!text(r.notes,1000)))throw Error('Fechamento inválido.');
  }
 }
 const categoryIds=new Set(data.categories.map(c=>c.id));const names=new Set();
 for(const c of data.categories){if(names.has(normalized(c.name)))throw Error('Já existe uma categoria com esse nome.');names.add(normalized(c.name))}
 if(data.transactions.some(r=>!categoryIds.has(r.categoryId)&&!(r.type==='income'&&incomeCategories().some(c=>c.id===r.categoryId))))throw Error('Categoria do lançamento não encontrada.');
 for(const key of ['updatedAt','exportedAt'])if(data[key]!==undefined&&(typeof data[key]!=='string'||!Number.isFinite(Date.parse(data[key]))))throw Error('Data do backup inválida.');
 const p=data.profile;
 if(!p||!text(p.name,60)||!p.name.trim())throw Error('Perfil inválido.');
 for(const key of ['taskCompletions','daysResolved','goalMilestones'])if(!Array.isArray(p[key])||p[key].length>50000)throw Error('Histórico de conquistas inválido.');
 const completionIds=new Set(),milestoneIds=new Set(),days=new Set();
 for(const r of p.taskCompletions){if(!r||!text(r.id,100)||!r.id||completionIds.has(r.id)||!text(r.name,160)||!r.name.trim()||typeof r.urgent!=='boolean'||(r.date!==''&&!date(r.date)))throw Error('Histórico de tarefas inválido.');completionIds.add(r.id)}
 for(const day of p.daysResolved){if(!date(day)||days.has(day))throw Error('Histórico de dias inválido.');days.add(day)}
 for(const r of p.goalMilestones){if(!r||!text(r.id,100)||!r.id||milestoneIds.has(r.id)||!text(r.name,160)||!r.name.trim()||typeof r.half!=='boolean'||typeof r.full!=='boolean'||(r.full&&!r.half))throw Error('Histórico de metas inválido.');milestoneIds.add(r.id)}
 const wm=typeof module!=='undefined'&&module.exports?require('./work-model.js'):root.WorkModel;
 if(wm){data.work=wm.validate(data.work??wm.empty())}else if(data.work)throw Error('Modelo WORK indisponível.');
 return data;
}
function amount(value,{signed=false,zero=false}={}){
 let raw=String(value).trim().replace(/^R\$\s*/,'');let sign=1;
 if(signed&&raw.startsWith('-')){sign=-1;raw=raw.slice(1)}
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw))throw Error('Use um valor como 150,00 ou 1.250,50.');
 const [whole,fraction='']=raw.replace(/\./g,'').split(',');
 const valueCents=sign*(Number(whole)*100+Number(fraction.padEnd(2,'0')));
 if(!cents(valueCents)||(!zero&&valueCents===0)||(!signed&&valueCents<0))throw Error('Informe um valor válido.');
 return valueCents;
}
function totals(data,month){return data.transactions.filter(r=>r.date.startsWith(month)&&r.status==='paid').reduce((s,r)=>{s[r.type]+=r.cents;s.balance=s.income-s.expense;return s},{income:0,expense:0,balance:0})}
function previousMonth(month){if(!isMonth(month))throw Error('Mês inválido.');const [y,m]=month.split('-').map(Number);return `${m===1?y-1:y}-${String(m===1?12:m-1).padStart(2,'0')}`}
function closingSummary(data,month){const current=data.closings.find(c=>c.month===month)||null,previous=data.closings.find(c=>c.month===previousMonth(month))||null;return {current,previous,difference:current&&previous?current.cents-previous.cents:null}}
function categoryTotals(data,month,id){return data.transactions.filter(r=>r.type==='expense'&&r.date.startsWith(month)&&r.categoryId===id).reduce((a,r)=>{a[r.status]+=r.cents;a.count++;return a},{paid:0,pending:0,count:0})}
function taskAgenda(data,day){return {day:data.tasks.filter(t=>t.due===day),urgent:data.tasks.filter(t=>t.priority==='Alta'&&!t.done),overdue:data.tasks.filter(t=>!t.done&&t.due&&t.due<day),unscheduled:data.tasks.filter(t=>!t.due),doneUrgent:data.tasks.filter(t=>t.priority==='Alta'&&t.done)}}
function upsert(data,type,record){
 if(!['tasks','goals','transactions','categories','closings','routines','weekReviews','openings','investments'].includes(type))throw Error('Tipo de registro inválido.');
 const next=validate(data);record=JSON.parse(JSON.stringify(record));
 if(type==='transactions'&&!record.categoryId){const c=(record.type==='income'?[...incomeCategories(),...next.categories]:next.categories).find(c=>normalized(c.name)===normalized(record.category||'Outros'));if(!c)throw Error('Selecione uma categoria.');record.categoryId=c.id}
 if(type==='categories')next.transactions.forEach(r=>{if(r.categoryId===record.id)r.category=record.name});
 if(type==='goals'){const previous=next.goals.find(g=>g.id===record.id);if(previous?.vehiclePlan&&!record.vehiclePlan){const delta=Math.round(record.current*100)-Math.round(previous.current*100);record.vehiclePlan=VM.plan(previous);if(delta){const d=new Date();const day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');record=VM.move(record,delta,day,'Ajuste pela edição da meta','adjust-'+Date.now()+'-'+Math.random().toString(36).slice(2));}}}
 const i=next[type].findIndex(r=>r.id===record.id);if(i<0)next[type].push(record);else next[type][i]=record;
 return validate(next);
}
function remove(data,type,id){const next=validate(data);if(!Array.isArray(next[type]))throw Error('Tipo inválido.');if(type==='categories'&&next.transactions.some(r=>r.categoryId===id))throw Error('Esta categoria possui lançamentos. Mude a categoria desses registros antes de excluir.');next[type]=next[type].filter(r=>r.id!==id);return next}
function addGoalValue(data,id,value){if(!number(value)||value<=0)throw Error('Informe um valor maior que zero.');const g=data.goals.find(g=>g.id===id);if(!g)throw Error('Meta não encontrada.');const updated={...g,current:Math.round((g.current+value)*100)/100};delete updated.vehiclePlan;return upsert(data,'goals',updated)}
function save(storage,data){const valid=validate(data);storage.setItem(KEY,JSON.stringify(valid));return valid}
function load(storage){const raw=storage.getItem(KEY);return raw===null?empty():validate(JSON.parse(raw))}
function monthEnd(month){const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)}
function closingDate(record){return record.asOf||monthEnd(record.month)}
function dailySummary(data,month,today){
 if(!isMonth(month)||!date(today))throw Error('Período inválido.');
 const end=monthEnd(month),cutoff=today<end?today:end;
 // A closing includes all realized movements through its reference day.
 // Legacy opening balances precede the movements on the first day of their month.
 const anchors=[...data.closings.map(c=>({cents:c.cents,date:closingDate(c),inclusive:true,source:'closing'})),...(data.openings||[]).map(o=>({cents:o.cents,date:o.id+'-01',inclusive:false,source:'manual'}))].filter(a=>a.date<=cutoff).sort((a,b)=>b.date.localeCompare(a.date)||Number(b.inclusive)-Number(a.inclusive));
 const anchor=anchors[0]||null,opening=anchor?.cents??null,source=anchor?.source||'missing',referenceDate=anchor?.date||null;
 const afterReference=t=>!anchor|| (anchor.inclusive?t.date>anchor.date:t.date>=anchor.date);
 const records=data.transactions.filter(t=>t.date.startsWith(month));
 const realized=data.transactions.filter(t=>t.status==='paid'&&t.date<=cutoff&&afterReference(t));
 const pendingRecords=data.transactions.filter(t=>t.status==='pending'&&t.type==='expense'&&t.date<=end);
 const future=data.transactions.filter(t=>t.date<=end&&(t.status==='pending'||(t.status==='paid'&&t.date>cutoff&&afterReference(t))));
 const sum=(list,type)=>list.filter(t=>t.type===type).reduce((n,t)=>n+t.cents,0);
 const income=sum(realized,'income'),expense=sum(realized,'expense'),forecastIncome=sum(future,'income'),forecastExpense=sum(future,'expense');
 const latestMovement=realized.reduce((latest,t)=>t.date>latest?t.date:latest,referenceDate||'');
 return {opening,source,referenceDate,latestMovement,cutoff,end,income,expense,current:opening===null?null:opening+income-expense,pending:sum(pendingRecords,'expense'),overdue:sum(pendingRecords.filter(t=>t.date<cutoff),'expense'),forecastIncome,forecastExpense,projected:opening===null?null:opening+income-expense+forecastIncome-forecastExpense,records,pendingRecords};
}
const api={monthEnd,closingDate,incomeCategories,dailySummary,KEY,empty,validate,migrate,amount,totals,upsert,remove,save,load,date,isMonth,previousMonth,closingSummary,categoryTotals,taskAgenda,addGoalValue};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PanelModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
