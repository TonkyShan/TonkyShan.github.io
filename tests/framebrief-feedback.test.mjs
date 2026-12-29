import test from 'node:test';
import assert from 'node:assert/strict';
import {count} from '../src/framebrief/feedback.js';

test('counts are opt-in, category-only, deduplicated and retryable after a failed request',async t=>{
 const calls=[];
 let saved=null;
 const oldFetch=globalThis.fetch,prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 t.after(()=>{
  globalThis.fetch=oldFetch;
  if(prior)Object.defineProperty(globalThis,'localStorage',prior);
  else delete globalThis.localStorage
 });
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>saved,setItem:(_,value)=>saved=value
 }});
 globalThis.fetch=async (url,options)=>{
  calls.push({url,...options});
  return {status:calls.length===1?503:204}
 };
 await count('import');
 assert.equal(calls.length,0);
 saved=JSON.stringify({since:'2026-12-28'});
 await count('import');
 assert.equal(JSON.parse(saved).import,undefined);
 await Promise.all([count('import'),count('import')]);
 await count('import');
 await count('export');
 saved=null;
 await count('return');
 assert.deepEqual(calls.map(x=>x.body),['import','import','export']);
 for(const call of calls){
  assert.equal(call.method,'POST');
  assert.equal(call.credentials,'omit');
  assert.equal(call.referrerPolicy,'no-referrer');
  assert.equal(call.redirect,'error');
  assert.equal(new URL(call.url).search,'')
 }
});
