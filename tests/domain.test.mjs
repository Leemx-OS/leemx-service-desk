import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {configure,estimate,validSlot,quoteTotal} from '../src/domain.mjs';
function use(fn){const db=new DatabaseSync(':memory:');try{fn(configure(db));}finally{db.close();}}
const body={alias:'Sample owner',service:'repair',size:1,urgent:false};
function weekday(){let d=new Date();do{d.setUTCDate(d.getUTCDate()+1);}while([0,6].includes(d.getUTCDay()));return d.toISOString().slice(0,10);}
test('estimate urgent and size',()=>assert.equal(estimate('repair',2,true),21250));
test('invalid service rejected',()=>assert.throws(()=>estimate('unknown',1,false)));
test('invalid slot rejected',()=>{assert.equal(validSlot('2026-02-30','09:00',new Date('2026-02-20')),false);assert.equal(validSlot('2026-12-12','09:00',new Date('2026-12-07')),false);});
test('quote includes VAT',()=>assert.deepEqual(quoteTotal([{qty:2,unit:5000}]),{net:10000,tax:2000,total:12000}));
test('quote-only enquiry persists and private access',()=>use(a=>{const r=a.submit(body);assert.equal(a.track(r).status,'new');assert.throws(()=>a.track({...r,access:'wrong'}),/not found/);}));
test('conflicting booking rejected',()=>use(a=>{const date=weekday(),r=a.submit({...body,date,time:'09:00'});assert.ok(!a.available(date).includes('09:00'));assert.throws(()=>a.submit({...body,date,time:'09:00'}),/booked/);a.update({id:r.id,status:'cancelled'});assert.ok(a.available(date).includes('09:00'));}));
test('quote cannot skip workflow',()=>use(a=>{const r=a.submit(body);assert.throws(()=>a.update({id:r.id,status:'won'}));a.update({id:r.id,status:'contacted'});assert.throws(()=>a.update({id:r.id,status:'quoted',items:[]}));}));
test('quote available to owner',()=>use(a=>{const r=a.submit(body);a.update({id:r.id,status:'contacted'});a.update({id:r.id,status:'quoted',items:[{description:'Repair',qty:1,unit:8500}]});assert.equal(a.track(r).quote.total,10200);}));
