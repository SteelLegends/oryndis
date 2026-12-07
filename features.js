'use strict';
const FeatureUI=(()=>{
 let selectedDay='',taskView='day',financeTab='closing',categoryId='',lastDeleted=null,balanceVisible=false,chartRange='six';
 const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
 const monthName=m=>new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(new Date(m+'-01T12:00:00'));
 const shortMonth=m=>new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit'}).format(new Date(m+'-01T12:00:00'));
 const shiftDay=(day,n)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const weekDays=day=>{const d=new Date(day+'T12:00:00');const start=shiftDay(day,-((d.getDay()+6)%7));return Array.from({length:7},(_,i)=>shiftDay(start,i))};
 const amountText=n=>(n>0?'+ ':'')+money(n);
 const differenceLabel=s=>s.difference===null?'Cadastre o fechamento deste mês e do mês anterior para comparar.':`${amountText(s.difference)} em relação a ${shortMonth(s.previous.month)}`;
 const featureButton=(action,label,extra='',className='secondary')=>`<button class="${className}" data-feature="${action}" ${extra}>${label}</button>`;
 const categoryName=id=>[...state.categories,...M.incomeCategories()].find(c=>c.id===id)?.name||'Outros';
 function categoryIcon(category){
  const name=category.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const shapes={
   carro:'<path d="m5 10 2-5h10l2 5M4 17v3m16-3v3M7 14h1m8 0h1"/><rect x="3" y="10" width="18" height="7" rx="2"/>',
   alimentacao:'<path d="M5 3v6m3-6v6M2 3v6a3 3 0 0 0 6 0M5 12v9M20 21V3c-4 2-5 5-5 9h5"/>',
   cartao:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
   'compras online':'<path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
   'compras fisicas':'<path d="m5 7 1-4h12l1 4M4 7h16l-1 14H5L4 7Z"/><path d="M8 10a4 4 0 0 0 8 0"/>',
   outros:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 17.5h7m-3.5-3.5v7"/>'
  };
  return `<span class="category-placeholder category-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${shapes[name]||shapes.outros}</svg></span>`;
 }
 function dailyTasks(){
  const agenda=M.taskAgenda(state,selectedDay),today=localToday();
  const days=weekDays(selectedDay),pending=agenda.day.filter(t=>!t.done).length;
  const overdue=M.taskAgenda(state,today).overdue.filter(t=>taskView==='day'?t.due!==selectedDay:!days.includes(t.due));
  const selector=`<div class="agenda-toolbar"><div class="segmented" role="group" aria-label="Visualização das tarefas">${featureButton('task-view','Dia',`data-view="day" aria-pressed="${taskView==='day'}"`)}${featureButton('task-view','Semana',`data-view="week" aria-pressed="${taskView==='week'}"`)}</div><div class="toolbar">${featureButton('today','Hoje')}<label class="filter">Data <input id="agenda-date" class="month-picker" type="date" value="${selectedDay}" required></label></div></div>`;
  const weekBar=`<div class="week-navigation">${featureButton('week-step','‹', 'data-step="-7" aria-label="Semana anterior"')}<span>${dateLabel(days[0])} — ${dateLabel(days[6])}</span>${featureButton('week-step','›','data-step="7" aria-label="Próxima semana"')}</div><div class="day-strip">${days.map(day=>{const list=M.taskAgenda(state,day).day;const weekday=new Intl.DateTimeFormat('pt-BR',{weekday:'short'}).format(new Date(day+'T12:00:00'));return featureButton('day',`<span>${weekday}</span><strong>${Number(day.slice(-2))}</strong><small>${list.filter(t=>!t.done).length} pend.</small>`,`data-day="${day}" aria-pressed="${day===selectedDay}" aria-label="${esc(weekday)}, ${dateLabel(day)}"`,'day-chip'+(day===today?' is-today':''))}).join('')}</div>`;
  const dayContent=taskView==='day'?`<div class="day-heading"><div><span class="eyebrow">${new Intl.DateTimeFormat('pt-BR',{weekday:'long'}).format(new Date(selectedDay+'T12:00:00'))}</span><h2>${dateLabel(selectedDay)}</h2></div><span class="pill">${pending} pendentes</span></div><div class="daily-list">${agenda.day.length?taskRows([...agenda.day].sort((a,b)=>Number(a.done)-Number(b.done)),true):blank('Seu dia tem espaço.','Adicione uma tarefa para esta data.')}</div>`:`<div class="week-board">${days.map(day=>{const list=M.taskAgenda(state,day).day;return `<article class="week-column"><button class="link" data-feature="day" data-day="${day}">${new Intl.DateTimeFormat('pt-BR',{weekday:'short',day:'numeric'}).format(new Date(day+'T12:00:00'))}</button>${list.length?taskRows(list,true):'<p class="hint">Sem tarefas</p>'}</article>`}).join('')}</div>`;
  $('#tasks').innerHTML=heading('tasks','Tarefas','',newButton('tasks','Nova tarefa'))+selector+`<div class="task-workspace"><article class="card panel agenda-panel">${weekBar}${dayContent}${overdue.length?`<details class="task-extra" open><summary>Atrasadas · ${overdue.length}</summary>${taskRows(overdue,true)}</details>`:''}<details class="task-extra" ${agenda.unscheduled.length?'open':''}><summary>Sem data · ${agenda.unscheduled.length}</summary>${taskRows(agenda.unscheduled,true)}</details></article><article class="card panel urgent-panel"><div class="panelhead"><div><span class="urgent-label">PRIORIDADE</span><h2>Urgentes</h2></div><span class="urgent-count">${agenda.urgent.length}</span></div><p class="sectionnote">Todas as urgentes pendentes, independentemente do dia selecionado.</p>${featureButton('new-urgent','+ Nova urgente','','primary urgent-button')}${agenda.urgent.length?taskRows([...agenda.urgent].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')),true):blank('Nenhuma urgência.','As tarefas marcadas como urgentes aparecem aqui.')}${agenda.doneUrgent.length?`<details class="task-extra"><summary>Urgentes concluídas · ${agenda.doneUrgent.length}</summary>${taskRows(agenda.doneUrgent,true)}</details>`:''}</article></div>`;
 }
 function transactionTable(records,emptyMessage='Nenhum gasto registrado neste período.'){
  if(!records.length)return blank(emptyMessage,'Registre somente o que você quiser acompanhar.');
  return `<div class="table-scroll"><table class="transactions"><thead><tr><th>Descrição</th><th>Categoria</th><th>Data</th><th class="amount">Valor</th><th>Ações</th></tr></thead><tbody>${[...records].sort((a,b)=>b.date.localeCompare(a.date)).map(r=>`<tr><td class="transaction-name">${esc(r.name)}<br><span class="${r.status==='pending'?'pending-tag':'hint'}">${r.status==='pending'?'Pendente':r.type==='income'?'Recebido':'Pago'}</span></td><td>${esc(categoryName(r.categoryId))}</td><td class="nowrap">${dateLabel(r.date)}</td><td class="amount ${r.type==='income'?'positive':''}">${r.type==='income'?'+':'−'} ${money(r.cents)}</td><td>${actionButtons('transactions',r.id)}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function balanceChart(){
  const months=chartRange==='year'?Array.from({length:12},(_,i)=>month.slice(0,4)+'-'+String(i+1).padStart(2,'0')):[month];
  if(chartRange==='six')for(let i=0;i<5;i++)months.unshift(M.previousMonth(months[0]));
  const points=months.map(m=>state.closings.find(c=>c.month===m)||null),known=points.filter(Boolean);
  if(!known.length)return blank('Sua evolução começa no primeiro fechamento.','Informe quanto você tinha ao terminar o mês.');
  const low=Math.min(0,...known.map(c=>c.cents)),high=Math.max(0,...known.map(c=>c.cents)),span=high-low||100;
  const width=chartRange==='year'?1840:1000;
  const x=i=>100+i*(width-200)/(months.length-1),y=c=>320-(c-low)/span*250;
  const segments=[];points.forEach((p,i)=>{if(i&&p&&points[i-1])segments.push(`M${x(i-1)},${y(points[i-1].cents)} L${x(i)},${y(p.cents)}`)});
  return `<svg class="balance-chart" style="--chart-min-width:${width*.9}px;--chart-ratio:${width}/420" viewBox="0 0 ${width} 420" role="img" aria-label="Evolução dos saldos ${chartRange==='year'?'de janeiro a dezembro de '+month.slice(0,4):'dos últimos seis meses'}. Valores detalhados na aba Histórico."><line x1="65" x2="${width-50}" y1="${y(0)}" y2="${y(0)}" class="chart-baseline"/><text x="12" y="${y(0)-10}" class="chart-axis">R$ 0</text><path d="${segments.join(' ')}" class="chart-line"/>${points.map((p,i)=>p?`<circle cx="${x(i)}" cy="${y(p.cents)}" r="7" class="chart-dot"><title>${monthName(p.month)}: ${money(p.cents)}</title></circle><text x="${x(i)}" y="${y(p.cents)-22}" text-anchor="middle" class="chart-amount">${esc(money(p.cents))}</text>`:'').join('')}${months.map((m,i)=>`<text x="${x(i)}" y="390" text-anchor="middle" class="chart-axis">${shortMonth(m)}</text>`).join('')}</svg><p class="hint">${chartRange==='year'?'Janeiro a dezembro de '+month.slice(0,4)+'. ':''}Meses sem fechamento ficam sem ponto. Esta linha usa os fechamentos informados, não a projeção diária.</p>`;
 }
 function closingPanel(){
  const s=M.closingSummary(state,month),paid=state.transactions.filter(r=>r.type==='expense'&&r.status==='paid'&&r.date.startsWith(month)).reduce((n,r)=>n+r.cents,0);
  const edit=`<button class="primary" data-action="${s.current?'edit':'new'}" data-type="closings" ${s.current?`data-id="${s.current.id}"`:''}>${s.current?'Editar saldo':'Informar saldo'}</button>`;
  return `<details class="monthly-reconcile" open><summary>Fechamento mensal<small>Atualizar seu saldo real e comparar os meses</small></summary><article class="finance-statement"><div class="statement-top"><span class="statement-kicker">FECHAMENTO DO MÊS</span><span>${s.current?dateLabel(M.closingDate(s.current)):monthName(month)}</span></div><div class="statement-main"><div><span class="statement-label">Seu saldo informado</span><div class="statement-value">${s.current?money(s.current.cents):'Ainda em aberto'}</div></div>${edit}</div><div class="statement-comparison"><span>${s.difference===null?'Comparação pendente':amountText(s.difference)}</span><p>${s.difference===null?(s.current?'Informe o saldo de '+shortMonth(M.previousMonth(month))+' para comparar.':'A comparação aparece depois de informar os dois meses.'):'em relação a '+monthName(s.previous.month)}</p></div></article><div class="finance-context"><span>Gastos pagos registrados: <strong>${money(paid)}</strong></span><button class="link" data-feature="finance-tab" data-tab="categories">Consultar gastos →</button></div><p class="finance-caption">Este saldo é a referência do painel. Movimentos realizados depois da data informada atualizam o valor; os anteriores continuam no histórico sem serem contados novamente.</p></details><article class="finance-trend"><div class="panelhead"><h2>Seu saldo ao longo do tempo</h2><div class="segmented chart-range" role="group" aria-label="Período do gráfico"><button data-feature="chart-range" data-range="six" aria-pressed="${chartRange==='six'}">Últimos 6 meses</button><button data-feature="chart-range" data-range="year" aria-pressed="${chartRange==='year'}">Neste ano</button></div></div><div class="trend-scroll">${balanceChart()}</div></article>${typeof LifeUI!=='undefined'?LifeUI.closingContext(s.current):''}${s.current?.notes?`<div class="finance-note"><span class="eyebrow">Anotação do mês</span><p>${esc(s.current.notes)}</p></div>`:''}`;
 }
 function closingHistory(){
  const records=[...state.closings].sort((a,b)=>b.month.localeCompare(a.month));
  return records.length?`<div class="table-scroll"><table class="transactions"><thead><tr><th>Mês</th><th class="amount">Saldo final</th><th class="amount">Variação mensal</th><th>Ações</th></tr></thead><tbody>${records.map(r=>{const s=M.closingSummary(state,r.month);return `<tr><td><button class="link" data-feature="history-month" data-month="${r.month}">${monthName(r.month)}</button><br><span class="hint">Saldo em ${dateLabel(M.closingDate(r))}</span></td><td class="amount">${money(r.cents)}</td><td class="amount">${s.difference===null?'Sem mês anterior':amountText(s.difference)}</td><td>${actionButtons('closings',r.id)}</td></tr>`}).join('')}</tbody></table></div>`:blank('Nenhum fechamento ainda.','Você pode começar pelo mês atual ou preencher os anteriores.');
 }
 function categoryPanel(){
  if(categoryId&&!state.categories.some(c=>c.id===categoryId))categoryId='';
  const selected=state.categories.find(c=>c.id===categoryId);
  const expenses=state.transactions.filter(r=>r.type==='expense'&&r.date.startsWith(month));
  if(selected){
   const sums=M.categoryTotals(state,month,selected.id);
   return `<div class="category-detail-head"><button class="link" data-feature="category" data-id="">← Todas as categorias</button><button class="secondary" data-action="edit" data-type="categories" data-id="${esc(selected.id)}">Editar nome / foto</button></div><div class="category-detail-title">${selected.images?.[0]?`<img class="category-photo" src="${esc(selected.images[0].data)}" alt="">`:categoryIcon(selected)}<div><h2>${esc(selected.name)}</h2><p>${money(sums.paid)} pagos · ${money(sums.pending)} pendentes</p></div></div><article class="finance-list">${transactionTable(expenses.filter(r=>r.categoryId===selected.id))}</article>`;
  }
  const cards=state.categories.map(c=>{const sums=M.categoryTotals(state,month,c.id);return `<button class="category-tile" data-feature="category" data-id="${esc(c.id)}">${c.images?.[0]?`<img class="category-photo" src="${esc(c.images[0].data)}" alt="">`:categoryIcon(c)}<span class="category-info"><strong>${esc(c.name)}</strong><small>${sums.count} registros${sums.pending?' · '+money(sums.pending)+' pendentes':''}</small></span><span class="category-tile-amount">${money(sums.paid)}<small>pagos</small></span><span class="category-chevron" aria-hidden="true">›</span></button>`}).join('');
  return `<div class="panelhead"><p class="sectionnote">Escolha uma categoria para consultar ou editar.</p><button class="secondary" data-action="new" data-type="categories">+ Categoria</button></div><div class="category-collection">${cards||blank('Crie sua primeira categoria.','Escolha um nome e uma foto.')}</div><details class="finance-disclosure"><summary>Ver todos os gastos deste mês <span>${expenses.length}</span></summary>${transactionTable(expenses)}</details><p class="finance-caption">Registre cada gasto uma vez. Compras já incluídas em uma fatura não precisam de um segundo lançamento.</p>`;
 }
 function finance(){
  const content=financeTab==='vehicles'?VehicleUI.view():financeTab==='investments'?Investments.view():financeTab==='closing'?'':financeTab==='categories'?categoryPanel():closingPanel()+`<details class="finance-history-block"><summary>Fechamentos anteriores</summary><article class="finance-list"><div class="panelhead"><h2>Fechamentos anteriores</h2><span class="eyebrow">${state.closings.length} meses</span></div>${closingHistory()}</article></details><details class="finance-disclosure"><summary>Lançamentos de ${shortMonth(month)}</summary><p class="sectionnote">Inclui entradas e pendências que você já registrou.</p>${transactionTable(state.transactions.filter(r=>r.date.startsWith(month)),'Nenhum lançamento neste mês.')}</details>`;
  $('#finance').innerHTML=heading('finance','Finanças','',`<label class="filter finance-month-label">Período <input id="month" class="month-picker" type="month" value="${month}" required></label>`)+`<div class="finance-toolbar"><div class="finance-tabs" role="tablist" aria-label="Áreas de finanças">${[['closing','Dia a dia','wallet'],['categories','Categorias','home'],['investments','Investimentos','target'],['records','Fechamentos','calendar'],['vehicles','Veículos','goal-car']].map(([id,label,symbol])=>`<button role="tab" id="finance-tab-${id}" data-feature="finance-tab" data-tab="${id}" aria-selected="${financeTab===id}" tabindex="${financeTab===id?'0':'-1'}" aria-controls="finance-subpanel"><span class="finance-app-icon" aria-hidden="true"><svg><use href="#${symbol}"/></svg></span><span>${label}</span></button>`).join('')}</div>${financeTab==='categories'?newButton('transactions','Registrar gasto'):''}</div><div id="finance-subpanel" role="tabpanel" aria-labelledby="finance-tab-${financeTab}">${content}</div>`;
  if(typeof DailyFinance!=='undefined')DailyFinance.render(financeTab);if(typeof Organization!=='undefined')Organization.decorate();
 }
 function overview(){
  const today=localToday(),agenda=M.taskAgenda(state,today),latest=[...state.closings].sort((a,b)=>b.month.localeCompare(a.month))[0];
  $('#overview .cards > [data-page="goals"]')?.remove();
  const homeFinance=$('#overview .cards > [data-page="finance"]')||$('#home-balance');
  if(homeFinance)homeFinance.outerHTML=privateBalanceCard(latest);
  $('#overview .cards')?.classList.add('overview-summary');
  document.querySelectorAll('#overview .goalnote').forEach((note,i)=>{const g=state.goals[i];if(g)note.textContent=balanceVisible?`${goalAmountPlain(g,g.current)} de ${goalAmountPlain(g,g.target)}`:`${goalProgress(g)}% do objetivo concluído`});
  const radar=$('#overview .bottom p'),upcoming=state.transactions.filter(t=>t.status==='pending'&&t.type==='expense').sort((a,b)=>a.date.localeCompare(b.date))[0];
  if(radar&&upcoming)radar.textContent=upcoming.name+' · '+dateLabel(upcoming.date)+(balanceVisible?' · '+money(upcoming.cents):'');
  const homeTasks=$('#overview .grid > article:first-child');
  if(homeTasks)homeTasks.innerHTML=`<div class="panelhead"><h2>Seu dia · ${dateLabel(today)}</h2><button class="link" data-page="tasks">Abrir agenda</button></div>${agenda.urgent.length?`<div class="overview-urgent"><strong>Urgentes · ${agenda.urgent.length}</strong>${taskRows(agenda.urgent.slice(0,3),false)}${agenda.urgent.length>3?'<button class="link" data-page="tasks">Ver todas as urgentes</button>':''}</div>`:''}<h3 class="agenda-subtitle">Programadas para hoje</h3>${agenda.day.length?taskRows(agenda.day,false):blank('Nenhuma tarefa marcada para hoje.','Escolha uma data ao criar suas tarefas.')}${agenda.overdue.length?`<button class="link" data-page="tasks">${agenda.overdue.length} tarefa(s) atrasada(s) na agenda</button>`:''}${agenda.unscheduled.filter(t=>!t.done).length?`<p class="hint">${agenda.unscheduled.filter(t=>!t.done).length} tarefa(s) aguardando uma data.</p>`:''}`;
  const taskDetail=$('#overview button[data-page="tasks"] .detail');if(taskDetail)taskDetail.textContent=`${agenda.day.filter(t=>!t.done).length} para hoje · ${agenda.urgent.length} urgentes`;
 }
 function goalAmountPlain(g,value){return g.unit==='R$'?money(Math.round(value*100)):num(value)+' '+g.unit}
 function privateBalanceCard(latest){
  const today=localToday(),balance=M.dailySummary(state,today.slice(0,7),today);
  const records=state.closings.filter(c=>M.closingDate(c)<=localToday()).sort((a,b)=>a.month.localeCompare(b.month)).slice(-6);
  let chart='<p class="balance-empty">A evolução aparece quando você informar seus fechamentos.</p>';
  if(records.length){const min=Math.min(...records.map(r=>r.cents)),max=Math.max(...records.map(r=>r.cents)),range=max-min||1;
   const pts=records.map((r,i)=>({x:records.length===1?150:12+i*276/(records.length-1),y:max===min?40:66-(r.cents-min)/range*52}));
   chart=`<svg class="private-sparkline" viewBox="0 0 300 80" role="img" aria-label="Tendência dos últimos fechamentos, sem valores ou escala monetária"><path d="${pts.map((p,i)=>(i?'L':'M')+p.x+','+p.y).join(' ')}"/>${pts.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="3"/>`).join('')}</svg>`;
  }
  return `<article id="home-balance" class="card private-balance"><div class="private-balance-heading"><span class="eyebrow">Saldo da conta</span><button class="secondary" data-feature="toggle-balance" aria-pressed="${balanceVisible}" aria-label="${balanceVisible?'Ocultar valores na visão geral':'Mostrar valores na visão geral'}">${balanceVisible?'Ocultar':'Mostrar saldo'}</button></div><div class="private-balance-body"><div><div class="private-balance-value" aria-live="polite">${balanceVisible?(balance.current!==null?money(balance.current):'Não informado'):'••••••'}</div><p class="detail">${balance.referenceDate?'Saldo de referência · '+dateLabel(balance.referenceDate)+(balance.latestMovement>balance.referenceDate?' · movimentos até '+dateLabel(balance.latestMovement):''):'Informe seu saldo nas finanças'}</p></div>${chart}</div><div class="private-balance-footer"><span>${records.length>1?'Evolução dos fechamentos':balanceVisible?'Mesmo saldo das finanças':'Valores ocultos'}</span><button class="link" data-page="finance">Abrir finanças →</button></div></article>`;
 }
 function goalActions(){if(typeof VehicleUI!=='undefined')VehicleUI.decorate();document.querySelectorAll('#goals .goalcard').forEach((card,i)=>{const goal=state.goals[i];if(goal&&!card.querySelector('[data-type="goaladd"]'))card.querySelector('.actions').insertAdjacentHTML('afterbegin',`<button class="edit" data-action="new" data-type="goaladd" data-id="${esc(goal.id)}">+ Adicionar valor</button>`)})}
 function render(){dailyTasks();finance();overview();goalActions();renderUndo();if(typeof LifeUI!=='undefined')LifeUI.render();if(typeof Organization!=='undefined')Organization.decorate()}
 function renderUndo(){const target=$('#undo-area');if(target)target.innerHTML=lastDeleted?`<span>“${esc(lastDeleted.record.name)}” foi excluído.</span> ${featureButton('undo','Desfazer última exclusão')}`:''}
 function deleted(type,record){lastDeleted={type,record:JSON.parse(JSON.stringify(record))};renderUndo()}
 function backupExported(){try{localStorage.setItem('meu-painel-backup-requested',localToday());localStorage.setItem('meu-painel-backup-exported-at',new Date().toISOString())}catch{}backupReminder()}
 function backupReminder(){let last='',time='';try{last=localStorage.getItem('meu-painel-backup-requested')||'';time=localStorage.getItem('meu-painel-backup-exported-at')||''}catch{}const label=$('#backup-reminder');if(label)label.textContent=last?'Última exportação solicitada: '+(time&&Number.isFinite(Date.parse(time))?new Date(time).toLocaleString('pt-BR'):dateLabel(last))+'. Confira se o arquivo foi baixado.':'Proteja suas fotos e registros: exporte um backup após mudanças importantes.'}
 function imageEditor(label,limit){return `<section class="inspiration-editor"><h3>${label}</h3><p class="hint">${limit} foto. JPG, PNG ou WebP; até 10 MB. A imagem fica incluída no backup.</p><label class="image-upload">+ Escolher foto<input id="goal-images" type="file" accept="image/jpeg,image/png,image/webp"></label><div id="image-drafts" class="image-drafts"></div><p id="image-status" class="hint" role="status"></p></section>`}
 function openEditor(type,id){
  if(!['closings','categories','goaladd'].includes(type))return false;
  const r=type==='goaladd'?state.goals.find(g=>g.id===id):type==='closings'?state.closings.find(c=>c.id===(id||month)):state.categories.find(c=>c.id===id);
  if(id&&!r)return true;
  returnFocus=document.activeElement;editContext={type,id:r?.id||null,month:type==='closings'?(r?.month||month):undefined,images:(r?.images||[]).map(i=>({...i})),busy:false};
  let html='';
  if(type==='closings'){
   $('#editor-title').textContent='Informar saldo · '+monthName(editContext.month);
   html=field('Saldo real da conta (R$)','value',r?num(r.cents/100):'','text','required inputmode="decimal" placeholder="0,00" maxlength="23"')+field('Saldo ao final de qual dia?','asOf',r?M.closingDate(r):(editContext.month===localToday().slice(0,7)?localToday():M.monthEnd(editContext.month)),'date',`required min="${editContext.month}-01" max="${M.monthEnd(editContext.month)<localToday()?M.monthEnd(editContext.month):localToday()}"`)+`<p class="hint">Informe o valor real que sobrou, mesmo sem registrar todos os gastos. Ele já inclui os movimentos até o final desse dia; somente movimentos realizados nos dias seguintes serão somados ou descontados. Pendências continuam previstas até você dar baixa. Use sempre as mesmas contas.</p><label>Observações (opcional)<textarea name="notes" maxlength="1000">${esc(r?.notes)}</textarea></label>`;
  html+=LifeUI.closingField(r);
  }else if(type==='categories'){
   $('#editor-title').textContent=r?'Editar categoria':'Nova categoria';html=field('Nome da categoria','name',r?.name,'text','required maxlength="80"')+imageEditor('Foto da categoria',1);
   if(r)html+=`<p class="hint">Renomear mantém todos os gastos associados.</p><button type="button" class="secondary danger" data-feature="delete-category" data-id="${esc(r.id)}">Excluir categoria</button>`;
  }else{
   $('#editor-title').textContent='Adicionar à meta';html=`<p class="sectionnote">${esc(r.name)} · atual: ${goalAmount(r,r.current)}</p>`+field(`Quanto adicionar (${esc(r.unit)})`,'addition','','number','required min="0.01" max="1000000000000" step="0.01"')+'<p class="hint">O valor será somado ao progresso. Seu saldo financeiro não será alterado.</p>';
  }
  $('#fields').innerHTML=html;$('#form-error').textContent='';$('#edit-form button[type="submit"]').disabled=false;if(type==='categories')renderImageDrafts();$('#editor').showModal();$('#fields input').focus();return true;
 }
 function enhanceEditor(type,r){
  if(type==='tasks'){
   const due=$('#fields [name="due"]');if(!r)due.value=selectedDay;
   due.parentElement.firstChild.textContent='Dia de realização (opcional)';
   const priority=$('#fields [name="priority"]');priority.options[0].text='Normal · na agenda';priority.options[1].text='Urgente · em destaque';
  }
  if(type==='transactions'){
   const input=$('#fields [name="category"]'),typeInput=$('#fields [name="type"]');
   input.outerHTML='<select name="category" required></select>';
   const remembered={};if(r)remembered[r.type]=r.category;else remembered.expense=state.categories.find(c=>c.id===categoryId)?.name||'Outros';
   let lastType=typeInput.value;
   const refresh=()=>{const select=$('#fields [name="category"]');if(select.value)remembered[lastType]=select.value;const kind=typeInput.value;let options=kind==='income'?M.incomeCategories():state.categories;
    if(r&&r.type===kind&&!options.some(c=>c.name===r.category))options=[...options,{name:r.category,legacy:true}];
    select.innerHTML=options.map(c=>'<option value="'+esc(c.name)+'">'+esc(c.name)+(c.legacy?' (categoria anterior)':'')+'</option>').join('');if(options.some(c=>c.name===remembered[kind]))select.value=remembered[kind];lastType=kind;
   };typeInput.addEventListener('change',refresh);refresh();
   $('#fields > .hint').textContent='Entradas e saídas atualizam o acompanhamento diário. O saldo informado inclui movimentos realizados até a sua data; novos movimentos posteriores atualizam esse saldo. Use uma única categoria por lançamento; ao marcar Realizado, informe a data em que recebeu ou pagou.';
   if(!r)$('#fields [name="date"]').value=month===localToday().slice(0,7)?localToday():month+'-01';
  }
 }
 function submit(type,values,id){
  if(!['closings','categories','goaladd'].includes(type))return false;
  if(editContext.busy)throw Error('Aguarde o processamento da foto.');
  let next;
  if(type==='closings'){if(!M.date(values.asOf)||values.asOf>localToday())throw Error('Informe uma data de saldo até hoje.');const m=editContext.month;next=M.upsert(state,'closings',{id:m,month:m,name:'Fechamento de '+monthName(m),asOf:values.asOf,cents:M.amount(values.value,{signed:true,zero:true}),notes:values.notes.trim(),context:values.context||'normal'})}
  if(type==='categories'){if(!values.name.trim())throw Error('Informe um nome para a categoria.');next=M.upsert(state,'categories',{id:id||uid(),name:values.name.trim(),images:editContext.images.map(i=>({...i}))})}
  if(type==='goaladd')next=M.addGoalValue(state,id,Number(values.addition));
  if(commit(next))closeEditor();else $('#form-error').textContent='Não foi possível salvar. Os dados anteriores foram mantidos. Se houver muitas fotos, tente remover algumas.';
  return true;
 }
 function init(){
  selectedDay=localToday();
  window.addEventListener('hashchange',()=>{balanceVisible=false;overview()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){balanceVisible=false;overview()}});
  $('.storage-note').insertAdjacentHTML('afterbegin','<div id="undo-area" class="undo-area" role="status"></div>');backupReminder();
  document.addEventListener('click',async event=>{
   const b=event.target.closest('[data-feature]');if(!b)return;const action=b.dataset.feature;
   if(action==='chart-range'){chartRange=b.dataset.range==='year'?'year':'six';finance();$('#finance [data-range="'+chartRange+'"]').focus({preventScroll:true})}
   if(action==='toggle-balance'){balanceVisible=!balanceVisible;overview();$('#home-balance [data-feature="toggle-balance"]').focus({preventScroll:true})}
   if(action==='day'){selectedDay=b.dataset.day;taskView='day';render()}
   if(action==='task-view'){taskView=b.dataset.view;render()}
   if(action==='today'){selectedDay=localToday();render()}
   if(action==='week-step'){selectedDay=shiftDay(selectedDay,Number(b.dataset.step));render()}
   if(action==='new-urgent'){openEditorBase('tasks');$('#fields [name="priority"]').value='Alta'}
   if(action==='finance-tab'){financeTab=b.dataset.tab;render();$('#finance-tab-'+financeTab).focus({preventScroll:true})}
   if(action==='history-month'){month=b.dataset.month;financeTab='records';render()}
   if(action==='category'){categoryId=b.dataset.id;render()}
   if(action==='category-expense'){categoryId=b.dataset.id;openEditorBase('transactions')}
   if(action==='delete-category'){
    const r=state.categories.find(c=>c.id===b.dataset.id);if(!r)return;
    if(state.transactions.some(t=>t.categoryId===r.id)){$('#form-error').textContent='Esta categoria tem lançamentos. Reclassifique esses registros antes de excluir.';return}
    if(await confirmAction('Excluir categoria?',`A categoria “${r.name}” será removida.`)){try{if(commit(M.remove(state,'categories',r.id))){deleted('categories',r);closeEditor()}}catch(error){$('#form-error').textContent=error.message}}
   }
   if(action==='undo'&&lastDeleted){try{const {type,record}=lastDeleted;if(state[type].some(r=>r.id===record.id))throw Error('Já existe um registro com o mesmo identificador. Nada foi sobrescrito.');if(commit(M.upsert(state,type,record))){lastDeleted=null;renderUndo();notify('Registro recuperado.')}}catch(error){warn(error.message)}}
  });
  document.addEventListener('change',event=>{if(event.target.id==='agenda-date'){if(M.date(event.target.value)){selectedDay=event.target.value;render();$('#agenda-date').focus()}else event.target.value=selectedDay}});
  document.addEventListener('keydown',event=>{const b=event.target.closest('#finance [role="tab"][data-tab]');if(!b||!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const tabs=['closing','categories','investments','records','vehicles'],index=tabs.indexOf(financeTab);financeTab=event.key==='Home'?tabs[0]:event.key==='End'?tabs[tabs.length-1]:tabs[(index+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length];render();$('#finance-tab-'+financeTab).focus()});
 }
 // Resolve the app's editor at call time; avoid shadowing this module's hook.
 const openEditorBase=(...args)=>globalThis.openEditor(...args);
 function restored(){lastDeleted=null;categoryId='';renderUndo()}
 function openVehicle(){financeTab='vehicles';render();navigate('finance');}
 return {openVehicle,init,render,openEditor,enhanceEditor,submit,deleted,backupExported,restored};
})();




