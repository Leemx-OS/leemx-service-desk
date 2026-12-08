export function parseQuote(value){
 if(value==null)return null;
 let q=value;if(typeof q==='string'){try{q=JSON.parse(q);}catch{return null;}}
 if(!q||typeof q!=='object'||!Array.isArray(q.items)||!Number.isSafeInteger(q.total)||q.total<0)return null;
 return q;
}
export function quoteTotals(items){
 if(!Array.isArray(items)||items.length<1||items.length>10)throw Error('Add 1 to 10 quote items.');
 const clean=items.map(x=>{const description=String(x.description??'').trim(),qty=Number(x.qty),unit=Number(x.unit);
 if(!description||description.length>160||!Number.isInteger(qty)||qty<1||qty>99||!Number.isSafeInteger(unit)||unit<0||unit>9999999)throw Error('Enter a description, whole quantity 1–99 and a valid unit price.');
 return {description,qty,unit};});
 const net=clean.reduce((s,x)=>s+x.qty*x.unit,0),tax=Math.round(net*0.2);return {items:clean,net,tax,total:net+tax};
}
export function summarize(rows){
 const open=rows.filter(r=>['new','contacted','quoted','won'].includes(r.status)).length;
 const sum=states=>rows.filter(r=>states.includes(r.status)).reduce((s,r)=>s+(parseQuote(r.quote)?.total??0),0);
 return {total:rows.length,open,quoted:sum(['quoted']),won:sum(['won','completed']),booked:rows.filter(r=>r.date&&!['cancelled','lost','completed'].includes(r.status)).length};
}
export function filterRows(rows,query,status){
 const q=String(query??'').trim().toLowerCase();
 return rows.filter(r=>(!status||r.status===status)&&(!q||[r.id,r.alias,r.service,r.status,r.date].some(x=>String(x??'').toLowerCase().includes(q))));
}
export function csvCell(v){let s=String(v??'');if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
export function exportRows(rows){return ['Reference,Service,Status,Date,Time,Estimate pence,Quote pence',...rows.map(r=>[r.id,r.service,r.status,r.date,r.time,r.estimate,parseQuote(r.quote)?.total??''].map(csvCell).join(','))].join('\r\n')+'\r\n';}
export function pence(value){if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(String(value).trim()))throw Error('Enter a price in pounds, with up to two decimal places.');return Math.round(Number(value)*100);}
