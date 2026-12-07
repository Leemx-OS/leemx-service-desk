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
 if(path.startsWith('/api/staff/')&&!workspaceOpen)throw Error('Open your sample workspace first.');
 const action=ACTIONS[path];if(!action)throw Error('Unknown showcase operation');
 const clean={...(body||{})};delete clean.alias;delete clean.password;
 const response=await fetch(CLOUD_ORIGIN+'/rest/v1/rpc/leemx_showcase_action',{method:'POST',headers:{apikey:PUBLIC_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_app:APP,p_token:workspaceToken(),p_action:action,p_body:clean}),cache:'no-store'});
 let data;try{data=await response.json();}catch{throw Error('Cloud service temporarily unavailable.');}
 if(!response.ok){if(data?.message?.includes('Workspace slot unavailable'))throw Error('Sample workspace capacity or slot collision. Try another browser profile.');throw Error('The sample operation could not be completed. Check the inputs and try again.');}
 return data;
}
function values(form){return Object.fromEntries(new FormData(form));}
function act(label,fn,secondary=false){const b=el('button',label,secondary?'secondary':undefined);b.type='button';b.onclick=async()=>{try{await fn();}catch(e){msg(e.message);}};return b;}
function bind(id,fn){$(id).onsubmit=async e=>{e.preventDefault();try{await fn(values(e.currentTarget));}catch(err){msg(err.message);}};}
function selectOptions(node,options){node.replaceChildren(...options.map(([v,l])=>{const o=el('option',l);o.value=v;return o;}));}
function currency(c,unit='USD'){return new Intl.NumberFormat('en-US',{style:'currency',currency:unit}).format(c/100);}
function visual(kind){const n=el('div',undefined,'product-art');const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 200 140');svg.setAttribute('aria-hidden','true');const shapes={lamp:[['path',{d:'M65 65 85 18h30l20 47z',fill:'#b9a27b'}],['path',{d:'M100 65v52m-31 0h62',stroke:'#3c4e42','stroke-width':'5',fill:'none'}]],vase:[['path',{d:'M83 22h34v24c0 15 27 24 27 51 0 20-16 28-44 28s-44-8-44-28c0-27 27-36 27-51z',fill:'#ac795c'}]],desk:[['rect',{x:'25',y:'42',width:'150',height:'12',rx:'3',fill:'#9e7757'}],['path',{d:'M43 54v73m114-73v73',stroke:'#3c4e42','stroke-width':'8'}]],clock:[['circle',{cx:'100',cy:'70',r:'49',fill:'#dfd1ac',stroke:'#4b5947','stroke-width':'4'}],['path',{d:'M100 35v35l28 16',stroke:'#3c4e42','stroke-width':'4',fill:'none'}]],plant:[['path',{d:'M76 82h48l-7 47H83z',fill:'#b88b71'}],['path',{d:'M100 83Q65 45 50 25Q102 26 100 83M100 83Q135 30 150 22Q152 74 100 83M100 83Q80 8 105 12Q130 55 100 83',fill:'#648369'}]],chair:[['path',{d:'M72 18h56v67H72z',fill:'#b7a487'}],['path',{d:'M57 84h86v11H57z',fill:'#8d6b50'}],['path',{d:'M64 95v35m72-35v35',stroke:'#3c4e42','stroke-width':'6'}]]};for(const [tag,attrs] of shapes[kind]||shapes.desk){const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);}n.append(svg);return n;}

let services=[];const form=$('request-form');
function estimate(){const s=services.find(s=>s.id===form.elements.service.value);$('estimate').textContent=s?currency(Math.round(s.base*Number(form.elements.size.value)*(form.elements.urgent.checked?1.25:1)),'GBP')+' estimated':'';}
async function slots(){const date=$('date').value;if(!date){selectOptions($('slots'),[['','No visit selected']]);return;}const list=await request('/api/availability',{date});selectOptions($('slots'),list.length?[['','Choose time'],...list.map(t=>[t,t])]:[['','No available slots']]);}
form.onchange=estimate;$('date').onchange=()=>slots().catch(e=>msg(e.message));
async function load(){services=await request('/api/services');selectOptions($('service-select'),services.map(s=>[s.id,s.name]));for(const s of services){const n=el('article',undefined,'card');n.append(el('p','PROPERTY CARE','kicker'),el('h3',s.name),el('p',s.description),el('p','From '+currency(s.base,'GBP'),'price'),act('Request quote',()=>{form.elements.service.value=s.id;estimate();location.hash='quote';}));$('service-list').append(n);}estimate();}
bind('request-form',async v=>{if(v.date&&!v.time)throw Error('Select a time or clear the visit date');const r=await request('/api/request',{...v,size:Number(v.size),urgent:form.elements.urgent.checked,date:v.date||null,time:v.time||null});$('receipt').textContent='Reference: '+r.id+'\nPrivate code: '+r.access+'\nEstimate: '+currency(r.estimate,'GBP');$('tracking').elements.id.value=r.id;$('tracking').elements.access.value=r.access;await slots();msg('Sample request saved.');});
bind('tracking',async v=>{const r=await request('/api/track',v);$('tracking-result').textContent='Status: '+r.status+'\nVisit: '+(r.date?r.date+' '+r.time:'Not scheduled')+'\nEstimate: '+currency(r.estimate,'GBP')+(r.quote?'\nQuote including VAT: '+currency(r.quote.total,'GBP')+'\n'+r.quote.items.map(i=>i.description+' × '+i.qty).join('\n'):'');});
const transitions={new:['contacted','cancelled'],contacted:['quoted','lost','cancelled'],quoted:['won','lost','cancelled'],won:['completed','cancelled']};
async function admin(){const rows=await request('/api/staff/jobs');$('admin').replaceChildren(el('h3','Pipeline · '+rows.length+' requests'));const counts=el('p',Object.keys(transitions).map(s=>s+': '+rows.filter(r=>r.status===s).length).join(' | '));$('admin').append(counts);for(const r of rows){const n=el('article',undefined,'card line');n.append(el('strong',r.alias+' · '+r.id),el('p',r.service+' · '+r.status+' · '+currency(r.estimate,'GBP')),el('p',r.date?r.date+' '+r.time:'No visit booked'));if(r.quote){const q=JSON.parse(r.quote);n.append(el('p','Quoted: '+currency(q.total,'GBP')));}for(const status of (transitions[r.status]||[])){if(status==='quoted'){const f=el('form');const desc=el('input');desc.placeholder='Line item description';desc.required=true;desc.setAttribute('aria-label','Description');const qty=el('input');qty.type='number';qty.min='1';qty.value='1';qty.setAttribute('aria-label','Quantity');const unit=el('input');unit.type='number';unit.min='0';unit.value=String(r.estimate);unit.setAttribute('aria-label','Price in pence');const b=el('button','Issue quote');f.append(desc,qty,unit,b);f.onsubmit=async e=>{e.preventDefault();try{await request('/api/staff/job',{id:r.id,status,items:[{description:desc.value,qty:Number(qty.value),unit:Number(unit.value)}]});await admin();msg('Quote saved');}catch(e){msg(e.message);}};n.append(f);}else n.append(act(status,async()=>{await request('/api/staff/job',{id:r.id,status});await admin();msg('Request updated');},true));}$('admin').append(n);}}
bind('login',async v=>{await request('/api/login',v);$('login').reset();await admin();msg('Your private sample workspace is open');});$('refresh').onclick=()=>admin().catch(e=>msg(e.message));$('logout').onclick=async()=>{try{await request('/api/logout',{});$('admin').replaceChildren();msg('Sample workspace closed');}catch(e){msg(e.message);}};load().catch(e=>msg(e.message));
