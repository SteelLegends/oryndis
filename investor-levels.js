(function(root){
'use strict';
const titles=[[1,'Peixe-palhaço'],[5,'Cavalo-marinho'],[10,'Arraia'],[15,'Barracuda'],[20,'Peixe-espada'],[25,'Marlim'],[30,'Orca'],[35,'Tubarão-martelo'],[40,'Tubarão-branco'],[45,'Kraken'],[50,'Leviatã']];
function calculate(state,today){const days=(state.investorDays||[]).filter(d=>d<=today).length,started=days>0||(state.investments||[]).length>0;const bonus=(days>=7?40:0)+(days>=30?100:0)+(days>=90?200:0),xp=(started?40:0)+days*20+bonus,level=1+Math.floor(xp/100);return {days,xp,level,inLevel:xp%100,toNext:100-xp%100,title:[...titles].reverse().find(t=>level>=t[0])[1],nextTitle:titles.find(t=>t[0]>level)||null,bonus}}
function record(state,today){if(!/^\d{4}-\d{2}-\d{2}$/.test(today)||Number.isNaN(Date.parse(today+'T12:00:00Z'))||new Date(today+'T12:00:00Z').toISOString().slice(0,10)!==today)throw Error('Data inválida.');const days=state.investorDays||[];return {...state,investorDays:days.includes(today)?[...days]:[...days,today].sort()}}
const api={calculate,record,titles};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InvestorLevels=api;
})(typeof globalThis!=='undefined'?globalThis:this);
