(function(root){
 'use strict';
 function canonical(data){
  function order(v){if(Array.isArray(v))return v.map(order);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,order(v[k])]));return v}
  const copy={...data};delete copy.updatedAt;delete copy.exportedAt;return JSON.stringify(order(copy));
 }
 function heads(files){
  const parents=new Set();
  for(const file of files){let meta;try{meta=JSON.parse(file.description)}catch{throw Error('Histórico do Drive inválido. Nada foi substituído.')}
   if(meta.format!==1||!Array.isArray(meta.parents)||meta.parents.some(id=>typeof id!=='string'))throw Error('Formato do histórico do Drive não reconhecido.');
   meta.parents.forEach(id=>parents.add(id));
  }
  const result=files.filter(file=>!parents.has(file.id));
  if(files.length&&!result.length)throw Error('Não foi possível determinar a versão atual no Drive.');
  return result;
 }
 function decision(local,remote,base,ids){
  if(!remote.length)return 'push';
  if(remote.every(r=>r===local))return remote.length===1?'equal':'merge';
  if(remote.length>1)return 'conflict';
  if(base&&base.hash===local&&base.ids.some(id=>ids.includes(id)))return 'pull';
  if(base&&base.hash===local)return 'pull';
  if(base&&base.ids.length===ids.length&&base.ids.every(id=>ids.includes(id)))return 'push';
  return 'conflict';
 }
 const api={canonical,heads,decision};if(typeof module!=='undefined')module.exports=api;else root.OryndisDriveCore=api;
})(typeof globalThis==='undefined'?this:globalThis);
