import test from 'node:test';
import assert from 'node:assert/strict';
import {base,adjustPart,describe} from '../src/framebrief/photo.js';
import {matchPatch} from '../src/framebrief/layers.js';
import {photoPlan} from '../src/framebrief/batch.js';
import {setLanguage} from '../src/framebrief/i18n.js';

test('local edits survive grading and a return to the original clears only the new version',()=>{
 const original={...base,layers:[{type:'heal'},{type:'light',ev:.5},{type:'background'}]};
 const edit={...original};
 adjustPart(edit,'提亮');
 assert.equal(edit.layers.length,3);
 setLanguage('en');
 assert.match(describe(edit),/Heal · Local exposure 0.5 EV · New background/);
 setLanguage('zh');
 assert.match(describe(edit),/消除 · 局部曝光 0.5 EV · 换背景/);
 adjustPart(edit,'原片');
 assert.deepEqual(edit,base);
 assert.equal(original.layers.length,3)
});

test('healing follows the horizon and declines a brush without a source patch',()=>{
 const width=100,height=80;
 const data=Uint8ClampedArray.from({length:width*height*4},(_,i)=>Math.floor(i/(width*4))*3);
 const canvas={width,height,getContext:()=>({getImageData:()=>({data})})};
 const [dx,dy]=matchPatch(canvas,{size:.1,points:[[.5,.4],[.5,.6]]});
 assert.equal(dy,0);
 assert.ok(Math.abs(dx)>=.08&&Math.abs(dx)<.45);
 assert.equal(matchPatch(canvas,{size:.1,points:[[0,0],[1,1]]}),undefined)
});

test('a manual request must have an explicit edited version before batch export',()=>{
 const row={state:'ready',photo:{},job:'去掉右侧路人',limit:''};
 assert.equal(photoPlan(row).exportable,false);
 assert.ok(photoPlan(row).refinable);
 assert.ok(!photoPlan({...row,limit:'仅发预览'}).refinable);
 const edit={...base,layers:[{type:'heal'}]};
 row.chosen={edit};
 assert.equal(photoPlan(row).edit,edit);
 assert.equal(photoPlan(row).exportable,true);
 for(const state of ['hold','off'])assert.equal(photoPlan({...row,state}).exportable,false)
});
