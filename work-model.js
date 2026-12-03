(function(root){
'use strict';
const empty=()=>({tasks:[],goals:[],events:[],notes:[],hidden:{}});
function validate(w){
 if(!w||typeof w!=='object'||Array.isArray(w))throw Error('Ambiente WORK inválido.');
 const date=s=>s===''||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s);
 for(const type of ['tasks','goals','events','notes']){
  if(!Array.isArray(w[type])||w[type].length>10000)throw Error('Lista WORK inválida.');
  const ids=new Set();for(const r of w[type]){if(!r||typeof r.id!=='string'||!r.id||r.id.length>100||ids.has(r.id)||typeof r.name!=='string'||!r.name.trim()||r.name.length>160||typeof r.notes!=='string'||r.notes.length>2000||typeof r.due!=='string'||!date(r.due)||![0,1,2,3].includes(r.priority)||typeof r.done!=='boolean')throw Error('Registro WORK inválido.');ids.add(r.id);
   if(type==='events'&&(!r.due||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)))throw Error('Horário inválido.');
   if(type==='goals'&&(!Number.isFinite(r.current)||r.current<0||!Number.isFinite(r.target)||r.target<=0||r.current>1e12||r.target>1e12||typeof r.unit!=='string'||r.unit.length>40))throw Error('Progresso WORK inválido.');
  }
 }
 if(!w.hidden||typeof w.hidden!=='object'||Array.isArray(w.hidden)||Object.keys(w.hidden).length>20000||Object.entries(w.hidden).some(([k,v])=>k.length>250||typeof v!=='string'||(v!=='dismissed'&&!date(v))))throw Error('Avisos WORK inválidos.');
 return w;
}
function alerts(w,today){
 const soon=new Date(today+'T12:00:00');soon.setDate(soon.getDate()+3);const end=soon.toISOString().slice(0,10),out=[];
 for(const type of ['tasks','goals','events','notes'])for(const r of w[type]){
  if(r.done||(type==='goals'&&r.current>=r.target))continue;
  if(type==='notes'&&r.due>today)continue;
  if(type!=='notes'&&r.priority>0&&(!r.due||r.due>end))continue;
  const priority=r.due&&r.due<today?0:r.due===today?Math.min(r.priority,1):r.priority;
  const id=[type,r.id,r.due,r.time||'',r.priority].join(':');
  if(w.hidden[id]==='dismissed'||w.hidden[id]>today)continue;
  out.push({id,type,r,priority,reason:r.due&&r.due<today?'Prazo ultrapassado':r.due===today?'Programado para hoje':type==='notes'?'Aviso fixado':r.priority===0?'Marcado como crítico':'Prazo nos próximos dias'});
 }
 return out.sort((a,b)=>a.priority-b.priority||(a.r.due||'9999').localeCompare(b.r.due||'9999'));
}
const api={empty,validate,alerts};if(typeof module!=='undefined')module.exports=api;else root.WorkModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
