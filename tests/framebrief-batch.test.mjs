import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange} from '../src/framebrief/parser.js';
import {setLanguage} from '../src/framebrief/i18n.js';
import {photoKeys,linkFiles,photoPlan,jpgName} from '../src/framebrief/batch.js';
import {cropArea} from '../src/framebrief/photo.js';

function plan(names,chat,lang='zh'){
 setLanguage(lang);
 const photos=names.map(name=>({file:{name}}));
 const rows=arrange(photoKeys(photos),chat);
 linkFiles(rows,photos);
 return rows.map(row=>({...photoPlan(row),row}))
}

test('approved edits follow the filename, not the input order',()=>{
 const inputs=['雪 山.jpg','DSC_021.JPG','Beach.png'];
 const zh=plan(inputs,'DSC_021 提亮，冷一点\n雪 山 裁成正方形\nBeach 暖一点');
 const en=plan(inputs,'dsc_021.jpg Brighter and cooler\n雪 山 Crop square\nBeach Warmer','en');
 assert.ok(zh.every(r=>r.exportable)&&en.every(r=>r.exportable));
 assert.deepEqual(zh.map(r=>r.edit),en.map(r=>r.edit));
 assert.deepEqual(cropArea(zh[0].edit,3840,2366),[737,0,2366,2366]);
 assert.deepEqual(cropArea(zh[0].edit,1300,1800),[0,250,1300,1300]);
 assert.equal(zh[1].edit.temp,-1);
 assert.equal(zh[1].edit.brightness,1);
 assert.equal(zh[2].edit.temp,1);
 assert.equal(jpgName(zh[1].row),'DSC_021-FrameBrief.jpg')
});
test('ambiguous and unknown files never receive another edit',()=>{
 const duplicates=['IMG_010.jpg','IMG_010.png'];
 for(const rows of [
  plan(duplicates,'IMG_010 提亮'),
  plan(['a.jpg','a.jpg'],'a.jpg 暖一点'),
  plan(['IMG_010.png'],'IMG_010.jpg 提亮'),
  plan(['DSC_021.jpg'],'DSC_022 暖一点'),
  plan(['photo.jpg'],'')
 ])assert.ok(rows.every(r=>!r.exportable));
 assert.deepEqual(plan(duplicates,'IMG_010.JPG Brighter','en').map(r=>r.exportable),[true,false])
});
test('only supported, confirmed edits can be exported',()=>{
 const names=Array.from({length:8},(_,i)=>'P0'+i+'.jpg');
 const rows=plan(names,['提亮一点','暖一点，先发预览','转黑白，还是保留彩色','裁方形还是保留横版？','不用修了','去掉右侧路人','用第一版，颜色用第三版','精修'].map((s,i)=>'P0'+i+' '+s).join('\n'));
 assert.equal(rows.length,8);
 assert.deepEqual(rows.map(x=>x.exportable),[true,false,false,false,false,false,false,false]);
 assert.equal(rows[1].edit.temp,1);
 assert.equal(rows[2].edit.mode,'color');
 assert.equal(rows[3].row.state,'hold');
 assert.equal(rows[4].row.state,'off');
 assert.match(rows[6].reason,/版本/);
 for(const request of ['Remove the runner on the right','Preview only','No edits','Use V03','Square or landscape?','Make it brighter, preview only']){
  assert.equal(plan(['P01.jpg'],'P01 '+request,'en')[0].exportable,false,request)
 }
});
test('the last confirmed decision wins and group edits respect opt-outs',()=>{
 const names=['A001.jpg','A002.jpg','A003.jpg'];
 const rows=plan(names,'全部提亮\nA001 转黑白\nA001 还是保留彩色\nA002 改为调暗\nA003 取消精修');
 assert.equal(rows[0].edit.mode,'color');
 assert.equal(rows[0].edit.brightness,1);
 assert.equal(rows[1].edit.brightness,-1);
 assert.equal(rows[2].exportable,false);
 assert.ok(plan(names,'All photos brighter','en').every(r=>r.exportable))
});
