import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange} from '../src/framebrief/parser.js';
import {setLanguage} from '../src/framebrief/i18n.js';
import {versionRequest,editPhrase,splitEdits} from '../src/framebrief/edits.js';
import zh from '../src/framebrief/examples.json' with {type:'json'};
import en from '../src/framebrief/examples.en.json' with {type:'json'};

test('film instructions select framing and color independently',()=>{
 for(const phrase of ['还是第一版，颜色用第三版','第一版构图，第三版颜色。','Go back to version one. Keep the color from V03.','Use V01 framing and V03 color','Use the first version, color from the third version']){
  assert.deepEqual(splitEdits(phrase).map(versionRequest),[{index:0,color:false},{index:2,color:true}]);
  setLanguage('en');
  const [row]=arrange('','KAI_023 '+phrase);
  assert.equal(row.state,'ready',phrase);
  assert.match(row.limit,/V01.*V03/);
  assert.deepEqual(row.source,['KAI_023 '+phrase])
 }
});
test('example IDs, states and revision counts agree in both languages',()=>{
 const parse=(group,lang)=>{
  setLanguage(lang);
  return group.map(([,files,chat])=>arrange(files,chat).map(r=>[r.id,r.state,r.changes.length]))
 };
 assert.deepEqual(parse(en,'en'),parse(zh,'zh'))
});
test('words, negations and ambiguous requests are distinct',()=>{
 setLanguage('en');
 const parse=text=>arrange('','DSC_003 '+text)[0];
 assert.equal(parse('Please make it a little brighter and warmer.').job,'Brighten; Warmer');
 assert.equal(parse('Do not crop').limit,'Keep original framing');
 assert.equal(parse('Go back to version one.\nKeep the color from V03.').state,'ready');
 for(const s of ['Do not brighten','Square or landscape?', 'Do not use V03', 'Try something new']){
  assert.equal(parse(s).state,'hold',s);
  assert.equal(versionRequest(s),null)
 }
 assert.deepEqual(splitEdits('Crop square and make it cooler.').map(editPhrase),['裁成正方形','冷一点']);
 assert.equal(editPhrase('Black and white'),'转成黑白');
 assert.equal(parse('No edits').state,'off');
 assert.equal(arrange('A/0017 B/0017','0017 Brighter.').filter(r=>r.state==='hold').length,2);
 setLanguage('zh');
 assert.equal(parse('不要提亮').limit,'保持原曝光不变');
 assert.equal(parse('先发预览').state,'ready')
});
