(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./model.js'):root.PanelModel;
function shift(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function monday(day){return shift(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7))}
function materialize(input,today){
 const next=M.validate(input),until=shift(today,35),ids=new Set(next.tasks.map(t=>t.id));
 for(const r of next.routines){
  if(r.paused)continue;
  let day=shift(r.cursor,1);if(day<r.start)day=r.start;
  // A long absence should not generate unbounded records in the browser.
  if(day<shift(today,-365))day=shift(today,-365);
  const end=r.end&&r.end<until?r.end:until;
  for(;day<=end;day=shift(day,1)){
   const d=new Date(day+'T12:00:00Z'),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
   const match=r.frequency==='daily'||(r.frequency==='weekly'&&r.days.includes(d.getUTCDay()))||(r.frequency==='monthly'&&d.getUTCDate()===(r.monthDay===0?last:Math.min(r.monthDay,last)));
   const id=r.id+':'+day;
   if(match&&!ids.has(id)){next.tasks.push({id,name:r.name,area:r.area,priority:r.priority,due:day,done:false,routineId:r.id});ids.add(id)}
   r.cursor=day;
  }
 }
 return M.validate(next);
}
function pause(input,id,today){const next=M.validate(input),r=next.routines.find(r=>r.id===id);if(!r)throw Error('Rotina não encontrada.');r.paused=!r.paused;r.cursor=shift(today,-1);if(r.paused)next.tasks=next.tasks.filter(t=>t.routineId!==id||t.done||t.due<today);return materialize(next,today)}
function removeRoutine(input,id,today){const next=M.remove(input,'routines',id);next.tasks=next.tasks.filter(t=>t.routineId!==id||t.done||t.due<today);return next}
function goalPlan(g,today){
 const remaining=Math.max(0,g.target-g.current);if(!remaining)return {remaining,months:0,monthly:0,status:'done'};
 if(!g.due)return {remaining,status:'undated'};
 if(g.due<today)return {remaining,status:'overdue'};
 const [y,m]=today.split('-').map(Number),[dy,dm]=g.due.split('-').map(Number),months=Math.max(1,(dy-y)*12+dm-m+1);
 return {remaining,months,monthly:Math.ceil(remaining/months*100)/100,status:'active'};
}
function backupDiff(current,incoming){return ['tasks','goals','transactions','closings','categories','routines','weekReviews','openings','investments'].map(type=>{const a=current[type]||[],b=incoming[type]||[];return {type,current:a.length,incoming:b.length,added:b.filter(r=>!a.some(x=>x.id===r.id)).length,removed:a.filter(r=>!b.some(x=>x.id===r.id)).length,changed:b.filter(r=>a.some(x=>x.id===r.id&&JSON.stringify(x)!==JSON.stringify(r))).length}})}
const api={shift,monday,materialize,pause,removeRoutine,goalPlan,backupDiff};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LifeModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
