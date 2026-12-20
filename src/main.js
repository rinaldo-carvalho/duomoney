import './style.css';
import { categories, uid, monthOffset, currentMonth, money, parseMoney, totals, seed, suggestCategory } from './domain.js';
import { readStatement } from './pdf.js';

const KEY = 'money-manager-v2';
async function loadStartingData() {
  try {
    const saved=localStorage.getItem(KEY);
    if(saved)return JSON.parse(saved);
    const response=await fetch('/initial-data.json',{cache:'no-store'});
    if(response.ok){
      const imported=await response.json();
      if(imported.version===1&&Array.isArray(imported.invoices)&&Array.isArray(imported.budget)&&Array.isArray(imported.refunds)){
        localStorage.setItem(KEY,JSON.stringify(imported));
        return imported;
      }
    }
  } catch { /* First run can proceed with the built-in preview data. */ }
  return seed();
}
let data=await loadStartingData();
const latestMonth=[...data.invoices.map(i=>i.month),...data.budget.map(b=>b.month),...data.refunds.map(r=>r.month)].sort().at(-1);
let month=latestMonth||currentMonth(), page='overview';
const app = document.querySelector('#app'), dialog = document.querySelector('#dialog');
const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); render(); };
const icons = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  invoices: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
  budget: '<path d="M4 7a3 3 0 0 1 3-3h12v4H7a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h13V9H7a3 3 0 0 1-3-2z"/><path d="M16 14h4"/>',
  refunds: '<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
  settings: '<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  up: '<path d="m5 16 6-6 4 4 5-8M15 6h5v5"/>',
  down: '<path d="m5 8 6 6 4-4 5 8M15 18h5v-5"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M15 12h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const nav = [['overview','Visão geral'],['invoices','Faturas'],['budget','Orçamento'],['refunds','Reembolsos']];
const monthLabel = m => {
  const [y, n] = m.split('-').map(Number);
  const label = new Intl.DateTimeFormat('pt-BR', {month:'long',year:'numeric'}).format(new Date(y,n-1,1));
  return label.charAt(0).toUpperCase() + label.slice(1);
};
const shortMonth = m => {
  const [y,n] = m.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR',{month:'short'}).format(new Date(y,n-1,1)).replace('.','');
};
const colors = ['#533afd','#665efd','#ea2261','#9b6829'];
const button = (label, action, cls = 'primary', extra = '') => `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
function shell(content) {
  return `<aside class="sidebar">
    <div class="brand"><img src="/icon.svg" alt=""/><div>Money<span>Manager</span><small>FINANÇAS A DOIS</small></div></div>
    <div class="nav-caption">ESPAÇO DE TRABALHO</div>
    <nav aria-label="Navegação principal">${nav.map(([id,label]) => `<button data-page="${id}" aria-label="${label}" title="${label}" class="nav-link ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${icon(id)}<span>${label}</span></button>`).join('')}</nav>
    <div class="sidebar-bottom"><button class="nav-link ${page==='settings'?'active':''}" data-page="settings" aria-label="Dados e preferências" title="Dados e preferências">${icon('settings')}<span>Dados e preferências</span></button>
    <div class="profile"><div class="avatars"><span>R</span><span>E</span></div><div><strong>Rinaldo e Eri</strong><small>Espaço do casal</small></div></div></div>
    </aside>
    <main><header class="topbar"><div class="breadcrumb">Money Manager <span>/</span> <strong>${nav.find(n=>n[0]===page)?.[1] || 'Dados e preferências'}</strong></div>
    <div class="month-picker"><button data-action="prev" aria-label="Mês anterior">${icon('left')}</button><span>${icon('calendar')} ${monthLabel(month)}</span><button data-action="next" aria-label="Próximo mês">${icon('right')}</button></div></header>
    <div class="content">${content}</div></main>`;
}
function heading(title, subtitle, action = '') {
  return `<div class="heading"><div><div class="eyebrow"><i></i> FINANÇAS DO CASAL</div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
}
function chart() {
  const rows = Array.from({length:6},(_,i) => {const m=monthOffset(month,i-5);return {m,...totals(data,m)};});
  const max = Math.max(100, ...rows.flatMap(r=>[r.income,r.fixed+r.variable]));
  const step = Math.ceil(max / 4 / 10000) * 10000;
  const ceiling = step*4;
  const tick = n => n >= 100000 ? `R$ ${(n/100000).toLocaleString('pt-BR',{maximumFractionDigits:1})} mil` : money(n);
  return `<section class="panel chart-panel"><div class="panel-head"><div><div class="section-kicker">EVOLUÇÃO MENSAL</div><h2>Fluxo de caixa</h2></div><div class="legend"><span><i class="income"></i>Entradas</span><span><i class="expense"></i>Saídas</span></div></div>
    <div class="chart"><div class="ticks">${[4,3,2,1,0].map(n=>`<span>${tick(n*step)}</span>`).join('')}</div>
    <div class="plot"><div class="gridlines">${Array(5).fill('<i></i>').join('')}</div><div class="bars">${rows.map(r=>`<div class="bar-group ${r.m===month?'selected':''}" title="${monthLabel(r.m)} · Entradas ${money(r.income)} · Saídas ${money(r.fixed+r.variable)}"><div class="bar-pair"><i class="income" style="height:${r.income/ceiling*100}%"></i><i class="expense" style="height:${Math.max(0,r.fixed+r.variable)/ceiling*100}%"></i></div><span>${shortMonth(r.m)}</span></div>`).join('')}</div></div></div></section>`;
}
function allocation(t) {
  const positive = categories.map(c=>Math.max(0,t.split[c]));
  const sum = positive.reduce((a,b)=>a+b,0);
  let offset=0;
  const stops=positive.map((v,i)=>{const start=offset;offset+=sum?v/sum*100:0;return `${colors[i]} ${start}% ${offset}%`;});
  return `<section class="panel allocation"><div class="section-kicker">DISTRIBUIÇÃO</div><h2>Gastos por pessoa</h2>
    <div class="allocation-body"><div class="donut" style="background:${sum?`conic-gradient(${stops.join(',')})`:'#e4e8df'}"><div><small>Faturas</small><strong>${money(t.variable)}</strong></div></div>
    <div class="split-list">${categories.map((c,i)=>`<div><span><i style="background:${colors[i]}"></i>${c}</span><strong>${sum?Math.round(positive[i]/sum*100):0}%</strong></div>`).join('')}</div></div></section>`;
}
function overview() {
  const t=totals(data,month);
  const hasBudget=data.budget.some(b=>b.month===month);
  const hasRefunds=data.refunds.some(r=>r.month===month);
  const recent=data.invoices.filter(i=>i.month===month&&i.confirmed).flatMap(i=>i.items.map(x=>({...x,card:i.card}))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  return heading('Visão geral','Acompanhe o mês e os movimentos do casal.',button(icon('plus')+' Novo lançamento','new-entry'))+
    `<section class="hero"><div class="hero-pattern"></div><div class="hero-main"><div class="hero-label">${icon('wallet')} ${hasBudget?'Saldo livre do mês':'Saldo parcial do mês'}</div><div class="hero-value">${money(t.balance)}</div><div class="hero-note">${hasBudget?'Entradas menos despesas confirmadas':'Entradas e despesas fixas não foram importadas'}</div></div>
    <div class="hero-stats"><div><span>${icon('up')} Entradas</span><strong>${money(t.income)}</strong></div><div><span>${icon('down')} Despesas</span><strong>${money(t.fixed+t.variable)}</strong></div><div><span>${icon('refunds')} ${hasRefunds?'A receber':'Reembolsos · sem dados'}</span><strong>${hasRefunds?money(t.pending):'—'}</strong></div></div></section>
    <div class="insights">${chart()}${allocation(t)}</div>
    <section class="panel recent"><div class="panel-head"><div><div class="section-kicker">MOVIMENTAÇÕES</div><h2>Lançamentos recentes</h2></div>${button('Ver faturas '+icon('right'),'go-invoices','text-button')}</div>
    ${recent.length?itemTable(recent):'<p class="empty">Nenhum lançamento confirmado neste mês.</p>'}</section>`;
}
function itemTable(items, invoiceId='') {
  return `<div class="table-wrap"><table><thead><tr><th>Descrição</th><th>Data</th><th>Categoria</th><th class="number">Valor</th>${invoiceId?'<th></th>':''}</tr></thead><tbody>
    ${items.map(x=>`<tr><td><strong>${escape(x.description)}</strong></td><td>${escape(x.date.split('-').reverse().join('/'))}</td><td><span class="badge">${escape(x.category || 'Revisar')}</span></td><td class="number">${money(x.amount)}</td>${invoiceId?`<td>${button('Editar','edit-item','small-button',`data-id="${x.id}" data-invoice="${invoiceId}"`)}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
function invoicesPage() {
  const rows=data.invoices.filter(i=>i.month===month);
  return heading('Faturas','Importe, revise e confirme os lançamentos do mês.',button(icon('plus')+' Nova fatura','new-invoice'))+
    `<div class="toolbar">${button('Importar PDF','import-pdf','secondary')}${button('Adicionar lançamento','new-item','secondary')}</div>
    ${rows.length?rows.map(i=>{const sum=i.items.reduce((s,x)=>s+x.amount,0),diff=i.total==null?null:i.total-sum;return `<section class="panel list-panel"><div class="panel-head"><div><div class="section-kicker">${i.confirmed?'CONFIRMADA':'EM REVISÃO'}</div><h2>${escape(i.card)}</h2><p>Soma dos itens · ${money(sum)} ${i.total==null?'· Total da fatura não informado':`· Total da fatura ${money(i.total)} · Diferença ${money(diff)}`}</p>${!i.confirmed?`<button class="text-button" data-action="edit-total" data-id="${i.id}" type="button">Editar total informado</button>`:''}</div><div class="toolbar">${button('Adicionar item','add-item','small-button',`data-id="${i.id}"`)}${button(i.confirmed?'Reabrir':'Confirmar','toggle-invoice','small-button',`data-id="${i.id}"`)}</div></div>
    ${i.items.length?itemTable(i.items,i.id):'<p class="empty">Adicione itens para revisar a fatura.</p>'}</section>`;}).join(''):'<section class="panel empty">Nenhuma fatura neste mês.</section>'}`;
}
function budgetPage() {
  const t=totals(data,month), rows=data.budget.filter(b=>b.month===month);
  return heading('Orçamento','Registre entradas e despesas fixas do mês.',button(icon('plus')+' Novo registro','new-budget'))+
    `<div class="mini-stats"><div class="panel"><small>Entradas</small><strong>${money(t.income)}</strong></div><div class="panel"><small>Despesas fixas</small><strong>${money(t.fixed)}</strong></div><div class="panel"><small>Variáveis confirmadas</small><strong>${money(t.variable)}</strong></div></div>
    <section class="panel list-panel"><h2>Registros do mês</h2>${rows.length?`<div class="table-wrap"><table><thead><tr><th>Descrição</th><th>Tipo</th><th class="number">Valor</th><th></th></tr></thead><tbody>${rows.map(b=>`<tr><td><strong>${escape(b.description)}</strong></td><td>${b.type}</td><td class="number">${money(b.amount)}</td><td>${button('Editar','edit-budget','small-button',`data-id="${b.id}"`)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Nenhum registro neste mês.</p>'}</section>`;
}
function refundsPage() {
  return heading('Reembolsos','Acompanhe valores esperados e recebimentos parciais.',button(icon('plus')+' Novo reembolso','new-refund'))+
    `<section class="panel list-panel"><div class="section-kicker">ACOMPANHAMENTO</div><h2>Valores a receber</h2>
    ${data.refunds.length?data.refunds.map(r=>`<div class="refund-row"><div><strong>${escape(r.description)}</strong><small>Previsto · ${monthLabel(r.month)}</small></div><div><small>Recebido</small><strong>${money(r.received)}</strong></div><div><small>Saldo</small><strong>${money(r.expected-r.received)}</strong></div>${button('Editar','edit-refund','small-button',`data-id="${r.id}"`)}</div>`).join(''):'<p class="empty">Nenhum reembolso registrado.</p>'}</section>`;
}
function settingsPage() {
  return heading('Dados e preferências','Gerencie a cópia local usada nesta demonstração.')+
    `<section class="panel list-panel"><h2>Exportação e restauração</h2><p>Os dados ficam neste navegador. Exporte uma cópia antes de trocar de dispositivo.</p><div class="toolbar">${button('Exportar JSON','export','primary')}${button('Restaurar arquivo','restore','secondary')}${button('Reiniciar demonstração','reset','secondary')}</div></section>`;
}
function render() {
  app.innerHTML=shell(({overview,invoices:invoicesPage,budget:budgetPage,refunds:refundsPage,settings:settingsPage}[page])());
}
function toast(message) {
  const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),3000);
}
function openDialog(title, body, onSubmit, deleteAction) {
  dialog.innerHTML=`<form><div class="dialog-head"><h2>${title}</h2><button type="button" class="close" aria-label="Fechar">×</button></div>
    <div class="fields">${body}</div><p class="form-error" role="alert"></p><div class="dialog-actions">${deleteAction?'<button type="button" class="danger">Excluir</button>':''}<button type="button" class="secondary cancel">Cancelar</button><button class="primary" type="submit">Salvar</button></div></form>`;
  dialog.querySelector('.close').onclick=dialog.querySelector('.cancel').onclick=()=>dialog.close();
  if(deleteAction) dialog.querySelector('.danger').onclick=()=>{if(confirm('Excluir este registro?')){deleteAction();dialog.close();save();toast('Registro excluído.');}};
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    try {onSubmit(Object.fromEntries(new FormData(e.currentTarget)));dialog.close();save();toast('Alterações salvas.');}
    catch(err){dialog.querySelector('.form-error').textContent=err.message;}
  };
  if(!dialog.open) dialog.showModal();
}
const field = (label,name,value='',type='text',extra='') => `<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" required ${extra}/></label>`;
const select = (label,name,options,value) => `<label>${label}<select name="${name}">${options.map(o=>`<option ${o===value?'selected':''}>${escape(o)}</option>`).join('')}</select></label>`;
const decimal = n => (n/100).toFixed(2).replace('.',',');
function positive(v) {const n=parseMoney(v);if(n<=0)throw new Error('Informe um valor maior que zero.');return n;}
function budgetForm(id) {
  const b=data.budget.find(x=>x.id===id) || {month,type:'Entrada',description:'',amount:0};
  openDialog(id?'Editar registro':'Novo registro',field('Descrição','description',b.description)+select('Tipo','type',['Entrada','Despesa fixa'],b.type)+field('Mês','month',b.month,'month')+field('Valor em R$','amount',id?decimal(b.amount):''),
    f=>{const v={...b,...f,amount:positive(f.amount)};if(id) Object.assign(b,v);else data.budget.push({...v,id:uid()});},
    id?()=>{data.budget=data.budget.filter(x=>x.id!==id);}:null);
}
function invoiceForm() {
  openDialog('Nova fatura',field('Cartão e final','card')+field('Mês da fatura','month',month,'month')+field('Total informado na fatura (opcional)','total'),
    f=>data.invoices.push({card:f.card,month:f.month,total:f.total?positive(f.total):null,id:uid(),confirmed:false,items:[]}));
}
function itemForm(invoiceId,id) {
  const available=data.invoices.filter(i=>i.month===month&&!i.confirmed);
  const inv=data.invoices.find(i=>i.id===invoiceId);
  if(!inv&&!available.length){toast('Crie ou reabra uma fatura primeiro.');page='invoices';render();return;}
  if(inv?.confirmed){toast('Reabra a fatura antes de editar.');return;}
  const item=inv?.items.find(x=>x.id===id) || {description:'',date:month+'-01',amount:0,category:'Compartilhados',note:''};
  const choices=available.map(i=>`<option value="${i.id}" ${i.id===invoiceId?'selected':''}>${escape(i.card)}</option>`).join('');
  openDialog(id?'Editar lançamento':'Novo lançamento',`<label>Fatura<select name="invoice" ${id?'disabled':''}>${choices}</select></label>`+
    field('Descrição','description',item.description)+field('Data','date',item.date,'date')+field('Valor em R$ (créditos negativos)','amount',id?decimal(item.amount):'')+
    select('Categoria','category',categories,item.category)+field('Observação (opcional)','note',item.note,'text',''),
    f=>{const amount=parseMoney(f.amount);if(!amount)throw new Error('O valor deve ser diferente de zero.');
      const target=inv || data.invoices.find(i=>i.id===f.invoice);
      const record={description:f.description,date:f.date,amount,category:f.category,note:f.note};
      if(id)Object.assign(item,record);else target.items.push({...record,id:uid()});},
    id?()=>{inv.items=inv.items.filter(x=>x.id!==id);}:null);
  const note=dialog.querySelector('[name="note"]');note.required=false;
  if(!id){
    const desc=dialog.querySelector('[name="description"]'), card=dialog.querySelector('[name="invoice"]');
    desc.onblur=()=>{const suggestion=suggestCategory(desc.value,data.invoices.find(i=>i.id===card.value)?.card,data.invoices);
      if(suggestion){dialog.querySelector('[name="category"]').value=suggestion;toast('Categoria sugerida pelo histórico.');}};
  }
}
function refundForm(id) {
  const r=data.refunds.find(x=>x.id===id) || {description:'',month,expected:0,received:0};
  openDialog(id?'Editar reembolso':'Novo reembolso',field('Descrição','description',r.description)+field('Mês previsto','month',r.month,'month')+
    field('Valor esperado em R$','expected',id?decimal(r.expected):'')+field('Recebido em R$','received',decimal(r.received)),
    f=>{const expected=positive(f.expected),received=parseMoney(f.received);if(received<0||received>expected)throw new Error('O recebido deve ficar entre zero e o esperado.');
      const v={...f,expected,received};if(id)Object.assign(r,v);else data.refunds.push({...v,id:uid()});},
    id?()=>{data.refunds=data.refunds.filter(x=>x.id!==id);}:null);
}
function download(name,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function filePicker(accept,callback) {
  const input=document.createElement('input');input.type='file';input.accept=accept;
  input.onchange=async()=>{if(input.files[0])try{await callback(input.files[0]);}catch(err){toast(err.message);}};
  input.click();
}
async function importPdf(file) {
  toast('Lendo PDF…');
  const rows=await readStatement(file);
  if(!rows.length)throw new Error('Nenhum lançamento reconhecido. Use a entrada manual.');
  openDialog('Revisar importação',field('Cartão e final','card',file.name.replace(/\.pdf$/i,''))+field('Mês da fatura','month',month,'month')+
    `<p>Confira cada linha antes de salvar. Valores em R$.</p><div class="import-rows">${rows.map((r,i)=>`<div class="import-row">${field('Descrição',`desc${i}`,r.description)}${field('Data',`date${i}`,r.date || month+'-01','date')}${field('Valor',`amount${i}`,decimal(r.amount))}${select('Categoria',`cat${i}`,categories,'Outros')}</div>`).join('')}</div>`,
    f=>{const items=rows.map((_,i)=>({id:uid(),description:f[`desc${i}`],date:f[`date${i}`],amount:parseMoney(f[`amount${i}`]),category:f[`cat${i}`],note:''}));
      if(data.invoices.some(i=>i.month===f.month&&i.card===f.card))throw new Error('Já existe uma fatura com este cartão e mês. Confira o cartão.');
      data.invoices.push({id:uid(),card:f.card,month:f.month,total:null,confirmed:false,items});month=f.month;page='invoices';});
}
app.addEventListener('click',e=>{
  const navButton=e.target.closest('[data-page]');
  if(navButton){page=navButton.dataset.page;render();return;}
  const el=e.target.closest('[data-action]');if(!el)return;
  const a=el.dataset.action,id=el.dataset.id;
  switch(a){
    case 'prev': month=monthOffset(month,-1);render();break;
    case 'next': month=monthOffset(month,1);render();break;
    case 'go-invoices': page='invoices';render();break;
    case 'new-entry': case 'new-budget': budgetForm();break;
    case 'edit-budget': budgetForm(id);break;
    case 'new-invoice': invoiceForm();break;
    case 'new-item': itemForm();break;
    case 'add-item': itemForm(id);break;
    case 'edit-item': itemForm(el.dataset.invoice,id);break;
    case 'edit-total': {
      const invoice=data.invoices.find(i=>i.id===id);
      openDialog('Total da fatura',field('Total informado em R$','total',invoice.total==null?'':decimal(invoice.total)),
        f=>{invoice.total=positive(f.total);});
      break;
    }
    case 'toggle-invoice': {
      const i=data.invoices.find(x=>x.id===id);
      if(!i.confirmed&&(!i.items.length||i.items.some(x=>!categories.includes(x.category)))){toast('Revise os itens antes de confirmar.');break;}
      if(!i.confirmed&&i.total!=null&&i.total!==i.items.reduce((s,x)=>s+x.amount,0)){toast('A soma dos itens difere do total informado. Ajuste antes de confirmar.');break;}
      i.confirmed=!i.confirmed;save();toast(i.confirmed?'Fatura confirmada.':'Fatura reaberta.');break;
    }
    case 'new-refund': refundForm();break;
    case 'edit-refund': refundForm(id);break;
    case 'import-pdf': filePicker('.pdf,application/pdf',importPdf);break;
    case 'export': download('money-manager.json',JSON.stringify(data,null,2),'application/json');break;
    case 'restore': filePicker('.json,application/json',async file=>{
      const d=JSON.parse(await file.text());
      if(d.version!==1||!Array.isArray(d.invoices)||!Array.isArray(d.budget)||!Array.isArray(d.refunds))throw new Error('Arquivo incompatível.');
      if(confirm('Substituir os dados locais pela cópia?')){data=d;save();toast('Cópia restaurada.');}
    });break;
    case 'reset': if(confirm('Substituir todos os dados locais pela demonstração?')){data=seed(month);save();toast('Demonstração reiniciada.');}break;
  }
});
render();
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(()=>{});
