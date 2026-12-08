import {parseQuote,quoteTotals,summarize,filterRows,exportRows,pence} from './workspace.mjs';
const $=id=>document.getElementById(id);
function el(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);if(cls)n.className=cls;return n;}
function msg(s){$('status').textContent=s;}
const CLOUD_ORIGIN="https://ardqptusheriswgmbrma.supabase.co", PUBLIC_API_KEY="sb_publishable_ef38tZRo3GEcb0htI29P7w_V25pgnym", APP='service';
const ACTIONS={"/api/services":"services","/api/availability":"availability","/api/request":"request","/api/track":"track","/api/staff/jobs":"staff_records","/api/staff/job":"update_job"};
let workspaceOpen=false;
function workspaceToken(){
 const storageKey='leemx-cloud-workspace-'+APP;
 let token=localStorage.getItem(storageKey);
 if(!/^[a-f0-9]{64}$/.test(token||'')){
  token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(storageKey,token);
 }
 return token;
}
async function request(path,body){
 if(path==='/api/login'){workspaceOpen=true;return {ok:true};}
 if(path==='/api/logout'){workspaceOpen=false;return {ok:true};}
 if(path.startsWith('/api/staff/')&&!workspaceOpen)throw Error('Open your workspace first.');
 const action=ACTIONS[path];if(!action)throw Error('Unknown showcase operation');
 const clean={...(body||{})};delete clean.alias;delete clean.password;
 const response=await fetch(CLOUD_ORIGIN+'/rest/v1/rpc/leemx_showcase_action',{method:'POST',headers:{apikey:PUBLIC_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_app:APP,p_token:workspaceToken(),p_action:action,p_body:clean}),cache:'no-store'});
 let data;try{data=await response.json();}catch{throw Error('Cloud service temporarily unavailable.');}
 if(!response.ok){if(data?.message?.includes('Workspace slot unavailable'))throw Error('Sample workspace capacity or slot collision. Try another browser profile.');throw Error('The operation could not be completed. Check the inputs and try again.');}
 return data;
}
function values(form){return Object.fromEntries(new FormData(form));}
function act(label,fn,secondary=false){const b=el('button',label,secondary?'secondary':undefined);b.type='button';b.onclick=async()=>{try{await fn();}catch(e){msg(e.message);}};return b;}
function bind(id,fn){$(id).onsubmit=async e=>{e.preventDefault();try{await fn(values(e.currentTarget));}catch(err){msg(err.message);}};}
function selectOptions(node,options){node.replaceChildren(...options.map(([v,l])=>{const o=el('option',l);o.value=v;return o;}));}
function currency(c,unit='USD'){return new Intl.NumberFormat('en-US',{style:'currency',currency:unit}).format(c/100);}

let services=[],rows=[],submitting=false,slotSequence=0,slotsLoading=false,loaded=false;
const form=$('request-form');
const names=()=>Object.fromEntries(services.map(s=>[s.id,s.name]));
function estimate(){const s=services.find(s=>s.id===form.elements.service.value);$('estimate').textContent=s?currency(Math.round(s.base*Number(form.elements.size.value)*(form.elements.urgent.checked?1.25:1)),'GBP')+' estimated':'Loading services…';}
function ready(){ $('request-submit').disabled=!loaded||submitting||slotsLoading; $('request-submit').textContent=submitting?'Saving request…':'Submit test request'; }
async function slots(){const seq=++slotSequence,date=$('date').value;slotsLoading=!!date;ready();if(!date){selectOptions($('slots'),[['','No visit selected']]);return;}selectOptions($('slots'),[['','Checking availability…']]);try{const list=await request('/api/availability',{date});if(seq!==slotSequence)return;selectOptions($('slots'),list.length?[['','Choose time'],...list.map(t=>[t,t])]:[['','No available slots']]);}catch(e){if(seq===slotSequence){selectOptions($('slots'),[['','Availability unavailable']]);msg(e.message);}}finally{if(seq===slotSequence){slotsLoading=false;ready();}}}
form.onchange=estimate;$('date').onchange=slots;
async function load(){services=await request('/api/services');selectOptions($('service-select'),services.map(s=>[s.id,s.name]));$('service-list').replaceChildren();for(const [i,s] of services.entries()){const n=el('article',undefined,'card service');n.append(el('span','0'+(i+1),'service-number'),el('p','PROPERTY CARE','kicker'),el('h3',s.name),el('p',s.description),el('p','From '+currency(s.base,'GBP'),'price'),act('Plan this service →',()=>{form.elements.service.value=s.id;estimate();location.hash='quote';}));$('service-list').append(n);}const min=new Date(),max=new Date();min.setUTCDate(min.getUTCDate()+1);max.setUTCDate(max.getUTCDate()+21);$('date').min=min.toISOString().slice(0,10);$('date').max=max.toISOString().slice(0,10);loaded=true;estimate();ready();}
form.onsubmit=async e=>{e.preventDefault();if(submitting||!loaded||slotsLoading)return;const v=values(form);if(v.date&&!v.time){msg('Select a time or clear the visit date');return;}submitting=true;ready();try{const r=await request('/api/request',{...v,size:Number(v.size),urgent:form.elements.urgent.checked,date:v.date||null,time:v.time||null});$('receipt').textContent='Request confirmed\nReference: '+r.id+'\nEstimate: '+currency(r.estimate,'GBP');$('private-code').textContent=r.access;$('receipt-code').hidden=false;$('receipt-code').open=false;$('tracking').elements.id.value=r.id;$('tracking').elements.access.value=r.access;msg('Test request saved. Keep your private access code confidential.');await slots();}catch(err){msg(err.message);}finally{submitting=false;ready();}};
bind('tracking',async v=>{const r=await request('/api/track',v),q=parseQuote(r.quote);$('tracking-result').textContent='Status: '+r.status+'\nVisit: '+(r.date?r.date+' '+r.time:'Not scheduled')+'\nEstimate: '+currency(r.estimate,'GBP')+(q?'\n\nQuote including VAT: '+currency(q.total,'GBP')+'\n'+q.items.map(i=>i.description+' × '+i.qty+' · '+currency(i.qty*i.unit,'GBP')).join('\n'):'');});
const transitions={new:['contacted','cancelled'],contacted:['quoted','lost','cancelled'],quoted:['won','lost','cancelled'],won:['completed','cancelled']};
const statusNames={new:'New',contacted:'Contacted',quoted:'Quoted',won:'Won',completed:'Completed',lost:'Lost',cancelled:'Cancelled'};
function metric(label,value){const n=el('div',undefined,'metric');n.append(el('span',label),el('strong',value));return n;}
function renderMetrics(){const s=summarize(rows);$('metrics').replaceChildren(metric('Total requests',s.total),metric('Open pipeline',s.open),metric('Booked visits',s.booked),metric('Quoted value',currency(s.quoted,'GBP')),metric('Won value',currency(s.won,'GBP')));}
function quoteEditor(r){const f=el('form',undefined,'quote-editor'),lines=el('div'),preview=el('p','','quote-preview'),submit=el('button','Issue quotation');let busy=false;
 function read(){return quoteTotals([...lines.children].map(n=>({description:n.querySelector('[name=description]').value,qty:n.querySelector('[name=qty]').value,unit:pence(n.querySelector('[name=unit]').value)})));}
 function update(){try{const q=read();preview.textContent='Subtotal '+currency(q.net,'GBP')+' · VAT '+currency(q.tax,'GBP')+' · Total '+currency(q.total,'GBP');submit.disabled=busy;}catch{preview.textContent='Complete every line to calculate your quote.';submit.disabled=true;}}
 function add(description='',unit='0'){if(lines.children.length>=10)return;const line=el('div',undefined,'quote-line');const d=el('input');d.name='description';d.placeholder='Line item description';d.required=true;d.maxLength=160;d.value=description;d.setAttribute('aria-label','Line item description');const q=el('input');q.name='qty';q.type='number';q.min='1';q.max='99';q.step='1';q.value='1';q.setAttribute('aria-label','Quantity');const u=el('input');u.name='unit';u.type='text';u.inputMode='decimal';u.value=unit;u.setAttribute('aria-label','Unit price in pounds');const del=act('Remove',()=>{if(lines.children.length>1){line.remove();update();}},true);line.append(d,q,u,del);lines.append(line);update();}
 f.append(el('h3','Prepare quotation'),lines,act('Add line item',()=>add(),true),preview,submit);add(names()[r.service]||'Service',(r.estimate/100).toFixed(2));f.oninput=update;
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;try{const q=read();busy=true;update();await request('/api/staff/job',{id:r.id,status:'quoted',items:q.items});await admin();msg('Quotation saved.');}catch(e){msg(e.message);}finally{busy=false;update();}};return f;}
function renderRows(){const selected=filterRows(rows,$('job-search').value,$('job-status').value);$('admin').replaceChildren();$('result-count').textContent=selected.length+' of '+rows.length+' requests';if(!selected.length){$('admin').append(el('p','No matching requests. Submit a request above to begin.','card'));return;}for(const r of selected){const n=el('article',undefined,'card job'),top=el('div',undefined,'row'),title=el('div');title.append(el('p',r.id,'small'),el('h3',names()[r.service]||r.service));top.append(title,el('span',statusNames[r.status]||r.status,'stage'));n.append(top,el('p',(r.date?r.date+' · '+r.time:'Quote only')+' · Estimate '+currency(r.estimate,'GBP')));const q=parseQuote(r.quote);if(q)n.append(el('p','Quotation: '+currency(q.total,'GBP'),'price'));const actions=el('div',undefined,'row job-actions');for(const status of (transitions[r.status]||[])){if(status==='quoted'){n.append(quoteEditor(r));continue;}const b=act(statusNames[status]||status,async()=>{b.disabled=true;try{await request('/api/staff/job',{id:r.id,status});await admin();msg('Request updated.');}finally{b.disabled=false;}},true);actions.append(b);}n.append(actions);$('admin').append(n);}}
async function admin(){rows=await request('/api/staff/jobs');$('dashboard').hidden=false;renderMetrics();renderRows();}
$('job-search').oninput=renderRows;$('job-status').onchange=renderRows;
$('export').onclick=()=>{if(!workspaceOpen)return;const blob=new Blob([exportRows(filterRows(rows,$('job-search').value,$('job-status').value))],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='fieldwork-sample-requests.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
bind('login',async v=>{await request('/api/login',v);await admin();msg('Your private workspace is open.');});$('refresh').onclick=()=>admin().catch(e=>msg(e.message));$('logout').onclick=async()=>{try{await request('/api/logout',{});rows=[];$('dashboard').hidden=true;$('admin').replaceChildren();msg('Workspace closed.');}catch(e){msg(e.message);}};
const image=$('hero-image');image.onerror=()=>{image.hidden=true;$('hero-fallback').hidden=false;};if(image.complete&&!image.naturalWidth)image.onerror();
load().catch(e=>msg(e.message));
