'use strict';
(()=>{
 const CLIENT='621756779884-rgmham4n4fit1lt8seg10f1hupic6skq.apps.googleusercontent.com';
 const SCOPE='https://www.googleapis.com/auth/drive.appdata',TAG='oryndis-snapshot-v1';
 const API='https://www.googleapis.com/drive/v3/files',UPLOAD='https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';
 const KEY='oryndis-drive-base-v1',C=OryndisDriveCore;
 let token='',expires=0,busy=false,timer,client,base=null,epoch=0;
 try{base=JSON.parse(localStorage.getItem(KEY)||'null');if(!base||typeof base.hash!=='string'||!Array.isArray(base.ids))base=null}catch{base=null}
 const section=document.createElement('section');section.className='drive-panel';section.setAttribute('aria-label','Sincronização com Google Drive');
 section.innerHTML='<div><strong>Seu Oryndis, onde você estiver</strong><p>Conecte a mesma conta Google em cada computador. Seus registros e imagens ficam na área privada do Oryndis no Drive.</p><p class="drive-status" role="status" aria-live="polite">Desconectado · dados salvos apenas neste navegador.</p></div><div class="drive-actions"><button type="button" class="primary" data-drive="connect">Conectar Google Drive</button><button type="button" class="secondary" data-drive="sync" hidden>Sincronizar agora</button><button type="button" class="secondary" data-drive="disconnect" hidden>Desconectar</button></div>';
 document.querySelector('.storage-note').append(section);
 const dialog=document.createElement('dialog');dialog.className='drive-dialog';dialog.setAttribute('aria-labelledby','drive-title');document.body.append(dialog);
 const status=section.querySelector('.drive-status');
 const stealth=()=>document.documentElement.dataset.stealth==='on';
 function message(text){status.textContent=text}
 function controls(){const connected=!!token&&Date.now()<expires;section.querySelector('[data-drive=connect]').hidden=connected;section.querySelector('[data-drive=sync]').hidden=!connected;section.querySelector('[data-drive=disconnect]').hidden=!connected;section.querySelectorAll('button').forEach(b=>b.disabled=busy);document.querySelector('.badge').textContent=connected?'Oryndis · Drive conectado':'Oryndis · Local'}
 async function digest(data){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(C.canonical(data)));return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')}
 function current(){if(storageBlocked)throw Error('Resolva o aviso de armazenamento antes de sincronizar.');return M.validate(M.load(localStorage))}
 function remember(hash,ids){base={hash,ids};localStorage.setItem(KEY,JSON.stringify(base))}
 async function request(url,options={}){
  if(!token||Date.now()>=expires){token='';controls();throw Error('Sua sessão Google expirou. Conecte novamente; os dados locais continuam salvos.')}
  const response=await fetch(url,{...options,headers:{...options.headers,Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000),cache:'no-store'});
  if(response.status===401){token='';controls();throw Error('Conecte novamente ao Google para continuar.')}
  if(!response.ok)throw Error(response.status===403?'O Google recusou o acesso. Confira a conta autorizada e a permissão do Oryndis.':'O Drive não respondeu como esperado. Seus dados locais foram preservados.');
  return response;
 }
 async function list(){
  const files=[];let page='';
  do{const params=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and appProperties has { key='oryndis' and value='"+TAG+"' }",fields:'nextPageToken,files(id,description,createdTime)',pageSize:'1000'});if(page)params.set('pageToken',page);
   const result=await(await request(API+'?'+params)).json();files.push(...(result.files||[]));page=result.nextPageToken||'';if(files.length>20000)throw Error('Seu histórico precisa de manutenção antes de continuar.');
  }while(page);
  return {heads:C.heads(files),knownBase:!!base&&base.ids.some(id=>files.some(f=>f.id===id))};
 }
 async function read(file){
  const response=await request(API+'/'+encodeURIComponent(file.id)+'?alt=media');
  const raw=await response.text();if(raw.length>14*1024*1024)throw Error('A cópia do Drive é grande demais para abrir com segurança.');
  const envelope=JSON.parse(raw);if(envelope.format!==1)throw Error('Cópia do Drive incompatível.');
  return {file,data:M.validate(envelope.data)};
 }
 async function write(data,parents){
  if(parents.length>100)throw Error('Há muitas versões divergentes. Exporte um backup antes de continuar.');
  const boundary='oryndis_'+crypto.randomUUID().replaceAll('-','');
  const meta={name:'oryndis-'+new Date().toISOString().replaceAll(':','-')+'.json',mimeType:'application/json',parents:['appDataFolder'],appProperties:{oryndis:TAG},description:JSON.stringify({format:1,parents})};
  const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify({format:1,data})+'\r\n--'+boundary+'--';
  const result=await(await request(UPLOAD,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})).json();
  if(!result.id)throw Error('O Drive não confirmou o salvamento. Tente sincronizar novamente.');return result.id;
 }
 function summary(data){return data.tasks.length+' tarefas · '+data.goals.length+' metas · '+data.transactions.length+' lançamentos'}
 function choose(versions){return new Promise(resolve=>{
  let chosen=null;dialog.innerHTML='<div class="modal-body"><h2 id="drive-title">Qual versão você quer usar?</h2><p>Há registros diferentes neste navegador e no Drive. Escolha a cópia que deve ficar ativa. As versões anteriores do Drive serão preservadas.</p><div class="drive-choice"></div><button type="button" class="secondary" data-cancel>Cancelar</button></div>';
  const options=dialog.querySelector('.drive-choice');
  versions.forEach((version,index)=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=version.label;const small=document.createElement('small');small.className='personal-detail';small.textContent=summary(version.data);b.append(small);b.onclick=()=>{if(stealth())return;chosen=index;dialog.close()};options.append(b)});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>resolve(chosen),{once:true});dialog.showModal();dialog.querySelector('[data-cancel]').focus();
 })}
 async function apply(data,expected){
  if(await digest(current())!==expected)throw Error('Os dados locais mudaram durante a sincronização. Clique em sincronizar novamente.');
  // Keep the exact cloud state: no timestamp or achievement mutation during restoration.
  state=M.save(localStorage,data);storageBlocked=false;render();
 }
 async function sync(interactive=false){
  if(busy||!token||stealth())return;
  busy=true;controls();message('Sincronizando…');const session=epoch;
  try{
   const local=current(),localHash=await digest(local),listing=await list(),files=listing.heads;
   const versions=await Promise.all(files.map(read)),hashes=await Promise.all(versions.map(v=>digest(v.data)));
   if(session!==epoch)return;
   const ids=files.map(f=>f.id);let action=C.decision(localHash,hashes,listing.knownBase?base:null,ids),selected=local;
   if(action==='conflict'&&localHash===await digest(M.empty())&&versions.length===1)action='pull';
   if(action==='conflict'){
    if(!interactive){message('Há versões diferentes. Clique em “Sincronizar agora” para escolher.');return}
    const choice=await choose([{label:'Usar dados deste navegador',data:local},...versions.map(v=>({label:'Usar Drive · '+new Date(v.file.createdTime).toLocaleString('pt-BR'),data:v.data}))]);
    if(choice===null){message('Sincronização pausada. Nenhuma versão foi substituída.');return}
    if(session!==epoch||stealth())return;
    selected=choice===0?local:versions[choice-1].data;action='merge';
   }
   if(await digest(current())!==localHash)throw Error('Você editou dados durante a sincronização. Clique em sincronizar novamente.');
   if(action==='pull'){await apply(versions[0].data,localHash);remember(hashes[0],ids)}
   else if(action==='equal')remember(localHash,ids);
   else{
    // Immutable snapshots avoid overwriting a concurrent save from another computer.
    // Before a chosen cloud version replaces local records, archive those records too.
    const chosenHash=await digest(selected);
    if(chosenHash!==localHash)ids.push(await write(local,ids.slice()));
    const id=await write(selected,ids);if(session!==epoch)return;
    if(chosenHash!==localHash)await apply(selected,localHash);
    remember(chosenHash,[id]);
   }
   const changed=await digest(current())!==base.hash;
   message(changed?'Novas alterações locais aguardando sincronização.':'Sincronizado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.');
   if(changed)schedule();
  }catch(error){message(error.name==='TimeoutError'||error.name==='TypeError'?'Sem conexão com o Drive. Os dados continuam salvos neste navegador.':error.message)}
  finally{busy=false;controls()}
 }
 function schedule(){clearTimeout(timer);if(!token)return;message('Salvo neste navegador · aguardando envio ao Drive.');timer=setTimeout(()=>sync(false),15000)}
 function connect(){
  if(stealth()){message('Desative o Stealth para conectar sua conta.');return}
  if(location.origin!=='https://steellegends.github.io'){message('A conexão está disponível no Oryndis online: steellegends.github.io/oryndis/. Exporte seu backup local para levar seus dados.');return}
  if(!window.google?.accounts?.oauth2){message('A conexão Google ainda está carregando. Tente novamente em alguns segundos ou confira sua conexão.');return}
  client=google.accounts.oauth2.initTokenClient({client_id:CLIENT,scope:SCOPE,include_granted_scopes:false,callback:response=>{
   if(response.error||!response.access_token){message('Conexão não autorizada. Seus dados locais foram mantidos.');return}
   if(!google.accounts.oauth2.hasGrantedAllScopes(response,SCOPE)){message('É necessário permitir a área de dados do Oryndis no Drive.');return}
   token=response.access_token;expires=Date.now()+Number(response.expires_in||3600)*1000-30000;epoch++;controls();sync(true);
  },error_callback:()=>message('A janela de conexão foi fechada ou bloqueada. Tente novamente.')});
  client.requestAccessToken({prompt:'select_account'});
 }
 section.addEventListener('click',event=>{const b=event.target.closest('[data-drive]');if(!b||busy)return;if(stealth()){message('Desative o Stealth para usar a conexão.');return}if(b.dataset.drive==='connect')connect();if(b.dataset.drive==='sync')sync(true);if(b.dataset.drive==='disconnect'){epoch++;token='';expires=0;clearTimeout(timer);controls();message('Desconectado neste navegador. Os registros locais e as cópias no Drive foram mantidos.')}});
 window.addEventListener('oryndis-saved',schedule);
 window.addEventListener('online',()=>sync(false));
 window.addEventListener('storage',event=>{if(event.key===M.KEY)schedule()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(false)});
 new MutationObserver(()=>{if(stealth()&&dialog.open)dialog.close()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-stealth']});
 setInterval(()=>{if(token&&Date.now()>=expires){token='';controls();message('Sessão Google expirada. Conecte novamente para sincronizar.')}else if(token&&!document.hidden)sync(false)},60000);
 if(location.origin==='https://steellegends.github.io'){const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onerror=()=>message('Não foi possível carregar a conexão Google. Seus dados seguem salvos localmente.');document.head.append(script)}
 controls();
})();
