(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./model.js'):root.PanelModel;
const RULES=[
 {id:'first',name:'Primeiro passo',xp:20,frequency:'Uma vez',description:'Conclua sua primeira tarefa.'},
 {id:'urgent',name:'Tirou da frente',xp:30,frequency:'Uma vez',description:'Conclua uma tarefa urgente.'},
 {id:'task',name:'Tarefa concluída',xp:5,frequency:'Por tarefa',description:'Cada tarefa conta uma única vez, mesmo se for reaberta.'},
 {id:'day',name:'Dia resolvido',xp:30,frequency:'Por dia',description:'Conclua todas as tarefas com data de hoje, incluindo urgentes. Dias vazios não contam.'},
 {id:'half',name:'Na metade do caminho',xp:50,frequency:'Por meta',description:'Alcance 50% do objetivo. Perde os pontos se voltar abaixo de 50%.'},
 {id:'full',name:'Conquista real',xp:100,frequency:'Por meta',description:'Alcance 100% do objetivo. Perde os pontos se voltar abaixo de 100%.'},
 {id:'closing',name:'Mês sob controle',xp:50,frequency:'Por mês',description:'Registre o fechamento do mês atual ou de um mês anterior.'},
 {id:'champion',name:'Parabéns pelo mês campeão',xp:100,frequency:'Por mês',description:'Feche com saldo maior que o mês imediatamente anterior.'},
 {id:'decline',name:'Ajuste do mês',xp:-100,frequency:'Por mês em queda',description:'Saldo menor que o mês anterior desconta 100 XP. Uso planejado da reserva, empate ou falta de comparação não desconta.'}
];
const TITLES=[{level:1,name:'Arrumando a casa'},{level:5,name:'Saiu do quase'},{level:10,name:'Tá no esquema'},{level:15,name:'Faz acontecer'},{level:20,name:'Dono do próprio tempo'},{level:25,name:'Planos virando história'},{level:30,name:'O impossível negociou'},{level:35,name:'Já virou referência'},{level:40,name:'Patrimônio de disciplina'},{level:45,name:'Pode chamar de lenda'},{level:50,name:'O jogo virou'}];
const cost=level=>level<10?60:level<25?100:160;
function levelInfo(xp){
 let remaining=Math.max(0,Math.floor(xp)),level=1;
 if(remaining>=540){remaining-=540;level=10;if(remaining>=1500){remaining-=1500;level=25;const steps=Math.floor(remaining/160);level+=steps;remaining-=steps*160}else{const steps=Math.floor(remaining/100);level+=steps;remaining-=steps*100}}
 else{const steps=Math.floor(remaining/60);level+=steps;remaining-=steps*60}
 const title=[...TITLES].reverse().find(t=>level>=t.level),nextTitle=TITLES.find(t=>t.level>level)||null;
 return {level,title:title.name,nextTitle,inLevel:remaining,needed:cost(level),toNext:cost(level)-remaining};
}
function reconcile(previous,input,today){
 if(!M.date(today))throw Error('Data de conquistas inválida.');
 const next=M.validate(input),seen=new Set(next.profile.taskCompletions.map(r=>r.id));
 const newlyDone=next.tasks.filter(t=>t.done&&!previous.tasks.find(old=>old.id===t.id)?.done);
 for(const t of newlyDone)if(!seen.has(t.id)){next.profile.taskCompletions.push({id:t.id,name:t.name,date:today,urgent:t.priority==='Alta'});seen.add(t.id)}
 const scheduled=next.tasks.filter(t=>t.due===today);
 if(newlyDone.some(t=>t.due===today)&&scheduled.length&&scheduled.every(t=>t.done)&&!next.profile.daysResolved.includes(today))next.profile.daysResolved.push(today);
 for(const g of [...previous.goals,...next.goals]){
  if(g.current<g.target*.5)continue;
  let milestone=next.profile.goalMilestones.find(r=>r.id===g.id);
  if(!milestone){milestone={id:g.id,name:g.name,half:true,full:false};next.profile.goalMilestones.push(milestone)}
  milestone.name=g.name;milestone.half=true;if(g.current>=g.target)milestone.full=true;
 }
 return M.validate(next);
}
function calculate(input,today){
 const data=M.validate(input);if(!M.date(today))throw Error('Data inválida.');const period=today.slice(0,7),entries=[];
 const award=(rule,key,label,date='',active=true)=>{const r=RULES.find(r=>r.id===rule);entries.push({key,rule,name:r.name,xp:active?r.xp:0,originalXp:r.xp,label,date,active})};
 const completed=data.profile.taskCompletions.filter(t=>!t.date||t.date<=today);
 if(completed.length)award('first','first','Primeira tarefa concluída',completed[0].date);
 const urgent=completed.find(t=>t.urgent);if(urgent)award('urgent','urgent','Primeira urgente concluída',urgent.date);
 for(const t of completed)award('task','task:'+t.id,t.name,t.date);
 for(const day of data.profile.daysResolved.filter(d=>d<=today)){
  const scheduled=data.tasks.filter(t=>t.due===day);
  const active=day<today||(scheduled.length>0&&scheduled.every(t=>t.done));
  award('day','day:'+day,day,day,Boolean(active));
 }
 const ids=new Set([...data.goals.map(g=>g.id),...data.profile.goalMilestones.map(g=>g.id)]);
 for(const id of ids){const g=data.goals.find(g=>g.id===id),history=data.profile.goalMilestones.find(g=>g.id===id);const half=Boolean(g&&g.current>=g.target*.5),full=Boolean(g&&g.current>=g.target);
  if(half||history?.half)award('half','half:'+id,g?.name||history.name,'',half);
  if(full||history?.full)award('full','full:'+id,g?.name||history.name,'',full);
 }
 for(const c of data.closings.filter(c=>c.month<=period).sort((a,b)=>a.month.localeCompare(b.month))){
  award('closing','closing:'+c.month,c.month,c.month);
  const {difference}=M.closingSummary(data,c.month);
  if(difference>0)award('champion','month-result:'+c.month,c.month,c.month);
  if(difference<0&&c.context!=='planned')award('decline','month-result:'+c.month,c.month,c.month);
 }
 const earned=entries.reduce((sum,e)=>sum+Math.max(0,e.xp),0),penalties=entries.reduce((sum,e)=>sum+Math.max(0,-e.xp),0),xp=Math.max(0,earned-penalties);
 return {xp,earned,penalties,entries,...levelInfo(xp)};
}
const api={RULES,TITLES,cost,levelInfo,reconcile,calculate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PanelProgression=api;
})(typeof globalThis!=='undefined'?globalThis:this);
