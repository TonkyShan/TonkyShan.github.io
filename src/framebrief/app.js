import {setupFeedback,count} from './feedback.js';
import {retouch} from './retouch.js';
import {projects} from './projects.js';
import {shareProof} from './share.js';
import { arrange } from './parser.js';
import {photoKeys,linkFiles,photoPlan} from './batch.js';
import {attachments,showProof,bundle} from './brief-photos.js';
import chinese from './examples.json';
import english from './examples.en.json';
import {en,t,setupLanguage} from './i18n.js';
import {versionRequest,splitEdits} from './edits.js';
import {base,cropArea,renderPhoto,describe,adjustPart} from './photo.js';

setupLanguage();
setupFeedback(copy);
let examples=en?english:chinese;
const originals=[chinese,english].map(set=>set.map(x=>x[2]));
const separator=()=>t('；','; ');
const changes=n=>t(n+' 次变更',n+(n===1?' change':' changes'));
const lineCount=n=>t(n+' 条',n+(n===1?' line':' lines'));

const $=id=>document.getElementById(id);
const number=i=>String(i+1).padStart(2,'0');
const stages=()=>({ready:t('可交接','Ready'),hold:t('待确认','Pending'),off:t('不修改','No edits')});
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let active=0,records=[],selected=0,tab='all',edited=false,example=true,editing=-1,token;
let chat='',files='',fresh=false,ratio='',draft=null,photos=[];
const imports=attachments(remember,()=>compose(draft?.create??example));
const briefIds=(list,photos)=>photos.length&&!list.trim()?photoKeys(photos):list;
function toast(t){
 (document.querySelector('dialog[open]')||document.body).append($('toast'));
 $('toast').textContent=t;$('toast').hidden=false;clearTimeout(token);token=setTimeout(()=>$('toast').hidden=true,2200)
}
const cropPrompt=()=>t('保留横版，还是裁成方形？','Landscape or square?');
const grading={
 'Brighten':['brightness(1.12) contrast(.99)','Brighter'],Darken:['brightness(.75)','Darker'],
 Warmer:['url(#warmer)','Warmer'],Cooler:['url(#cooler)','Cooler'],'Black and white':['grayscale(1)','B&W'],
 '适当提亮':['brightness(1.12) contrast(.99)','提亮'],
 '适当压暗':['brightness(.75)','压暗'],
 '色调偏暖':['url(#warmer)','暖调'],
 '色调偏冷':['url(#cooler)','冷调'],
 '转为黑白':['grayscale(1)','黑白']
};
const grouping=()=>records.filter(t=>tab==='all'||t.state===tab);
const pending=()=>records.filter(t=>t.state==='hold');
const stamp=s=>s?.match(/^\d\d?:\d\d/)?.[0]||'';
const message=s=>s.replace(/^\d\d?:\d\d\s*/,'');
const thumb=n=>'<span class="thumb" data-img="'+n+'"><span class="photo"></span></span>';
function quoteHTML(source){
 return source.map(s=>'<p><time>'+stamp(s)+'</time>'+esc(message(s))+'</p>').join('')||'<p>'+t('未找到对应的原话。','No matching messages.')+'</p>'
}
function linkPhotos(){
 if(!example)linkFiles(records,photos);
 if(example){
  const links=[[6,7,0,8],[1],[2],[null,null,3],[4],[5]][active];
  records.forEach((r,i)=>{
   r.image=links[i];
   if(r.image===0&&r.question===t('请确认「KAI_023 裁成方形还是保留横版？」是否为最终要求。','Please confirm “KAI_023 Square or landscape?”'))r.question=cropPrompt()
  })
 }
}
function load(list,text,isExample,result=arrange(list,text),attached=[]){
 photos=attached;
 files=list;chat=text;example=isExample;edited=false;tab='all';draft=null;
 records=result;linkPhotos();
 const firstPhoto=photos.length?records.findIndex(row=>photoPlan(row).exportable):-1;
 selected=firstPhoto>=0?firstPhoto:Math.max(0,records.findIndex(t=>t.state==='hold'));render()
}
function exampleLoad(){load(examples[active][1],examples[active][2],true)}
function discard(){return !(edited||!example||draft)||confirm(t('替换这份交接单？还没导出的修改会丢失。','Replace this brief? Unsaved changes will be lost.'))}
function galleries(){
$('strip').innerHTML=examples.map(([name],i)=>
 '<button class="sample" data-img="'+i+'" title="'+name+'" aria-label="'+t('查看','View ')+name+'"><span class="photo"></span></button>').join('');
$('cases').innerHTML=examples.map(([name],i)=>
 '<button data-case="'+i+'">'+thumb(i)+name+'</button>').join('');
}
galleries();
$('projects').onclick=()=>$('library').showModal();
$('cases').onclick=e=>{
 const b=e.target.closest('[data-case]');if(!b||!discard())return;
 active=+b.dataset.case;exampleLoad();$('library').close()
};
function countLines(text){return text.split('\n').filter(x=>x.trim()).length}
function compose(create){
 if(draft&&draft.create!==create){
  if(!confirm(t('切换输入会放弃未整理的草稿，继续吗？','Discard the unprocessed draft and switch?')))return;
  draft=null
 }
 fresh=create;
 $('inputTitle').textContent=create?t('新建交接单','New brief'):t('客户消息','Messages');
 $('chat').value=draft?.create===create?draft.chat:create?'':chat;
 $('files').value=draft?.create===create?draft.files:create?'':files;
 $('draftCount').textContent=lineCount(countLines($('chat').value));
 $('chat').dataset.example=example&&!create?chat:'';
 imports.reset(draft?.create===create?draft.photos:create?[]:photos);
 $('inputError').hidden=true;$('inputPanel').showModal();
 if(!create||!example)$('chat').focus();
 return true
}
$('newBrief').onclick=()=>compose(true);
$('fold').onclick=()=>compose(false);
function remember(){
 const text=$('chat').value,list=$('files').value;
 $('draftCount').textContent=lineCount(countLines(text));$('inputError').hidden=true;
 const chosen=imports.files(),same=chosen.length===photos.length&&chosen.every((p,i)=>p===photos[i]);
 draft=(fresh?!text&&!list&&!chosen.length:text===chat&&list===files&&same)?null:{create:fresh,chat:text,files:list,photos:chosen}
}
$('chat').oninput=$('files').oninput=remember;
$('reset').onclick=()=>{
 if(($('chat').value||$('files').value||imports.files().length)&&!confirm(t('清空本次选择和输入？已整理的清单不会改变。','Clear the selected photos and input? The current brief will remain intact.')))return;
 $('chat').value=$('files').value='';imports.reset([]);remember();$('chat').focus()
};
$('inputPanel').onclose=()=>{
 $('fold').classList.toggle('modified',draft?.create===false);
 $('newBrief').classList.toggle('modified',draft?.create===true)
};
$('go').onclick=()=>{
 const text=$('chat').value,list=$('files').value;
 const attached=imports.files();
 const result=arrange(briefIds(list,attached),text);
 if(!text.trim()&&!attached.length||!result.length){
  $('inputError').textContent=t('请填写客户消息，包含照片编号和修改要求。','Enter at least one message with a photo ID and an edit request.');$('inputError').hidden=false;$('chat').focus();return
 }
 if(!fresh&&text===chat&&list===files&&photos.length===attached.length&&photos.every((p,i)=>p===attached[i])){
  draft=null;$('inputPanel').close();return
 }
 if((edited||fresh&&!example)&&!confirm(t('整理后会替换当前清单及手动核对结果，继续吗？','Replace this brief and any manual reviews?')))return;
 load(list,text,!attached.length&&example&&!fresh&&text===examples[active][2]&&list===examples[active][1],result,attached);
 $('inputPanel').close();window.scrollTo(0,0)
};
function centerRow(){
 const rail=$('rows'),row=rail.querySelector('[aria-pressed=true]');
 if(row&&rail.clientWidth)rail.scrollLeft+=row.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-row.offsetWidth)/2
}
function cardStatus(row){
 if(row.state!=='ready'||!photos.length)return '<span class="tag '+row.state+'">'+stages()[row.state]+'</span>';
 const ready=photoPlan(row).exportable;
 return '<span class="tag '+(ready?'ready':'hold')+'">'+(ready?t('可出图','JPG ready'):t('仅清单','Notes only'))+'</span>'
}
function render(){
 const r=records[selected];ratio='';
 $('sheet-heading').textContent=example?examples[active][0]:t('修图交接单','Edit brief');
 $('sampleFlag').hidden=!example;
 $('importBatch').title=photos.length?t('管理已导入照片','Manage imported photos'):t('选择一张或多张照片','Choose one or more photos');
 $('linecount').textContent=countLines(chat);
 $('tabs').innerHTML=Object.entries({all:t('全部','All'),hold:t('待确认','Pending'),ready:t('可交接','Ready'),off:t('不修改','No edits')}).map(([key,name])=>{
  const n=key==='all'?records.length:records.filter(t=>t.state===key).length;
  if(key==='ready'&&photos.length)name=t('已明确','Clear');
  return '<button data-view="'+key+'" aria-pressed="'+(key===tab)+'" '+(!n?'disabled':'')+'>'+name+' <span>'+n+'</span></button>'
 }).join('');
 $('ask').hidden=pending().length<2;
 $('rows').innerHTML=grouping().map(t=>'<button class="card" data-no="'+records.indexOf(t)+'" aria-pressed="'+(t===r)+'">'+
  (t.photo?'<img class="thumb" alt="" src="'+t.photo.thumb+'">':t.image!=null?thumb(t.image):'<span class="fileNo">'+number(records.indexOf(t))+'</span>')+
  '<span class="fileMeta"><b>'+esc(t.id)+'</b>'+cardStatus(t)+'</span></button>').join('');
 centerRow();
 const hold=r.state==='hold',picture=r.image!=null||!!r.photo;
 const crop=hold&&r.image!=null&&r.question===cropPrompt();
 const filters=picture&&(!hold||crop)?r.job.split(separator()).map(j=>grading[j]?.[0]).filter(Boolean):[];
 $('sheet').style.setProperty('--workGrade',filters.join(' ')||'none');
 $('scene').hidden=r.image==null;$('transcript').hidden=picture;$('zoomProof').hidden=!picture;
 $('scene').dataset.img=picture?r.image:'';$('aspect').dataset.img=picture?r.image:'';
 $('scene').classList.toggle('cropped',!hold&&r.job.includes(t('裁成正方形','Square crop')));
 $('transcript').innerHTML='<h3>'+t('客户原话','Messages')+'</h3>'+quoteHTML(r.source);
 $('frameFile').textContent=r.photo?.file.name||r.id;$('imageState').textContent=picture?(filters.length||$('scene').classList.contains('cropped')?t('效果预览','Preview'):t('参考原片','Original')):'';
 showProof(r,!!photos.length,toast);
 $('stateFlag').className='tag '+r.state;$('stateFlag').textContent=(photos.length&&r.state==='ready'?(photoPlan(r).exportable?t('可出图','JPG ready'):t('仅清单','Notes only')):stages()[r.state])+(r.manual?t(' · 已核对',' · Reviewed'):'');
 $('stamp').textContent=stamp(r.source.at(-1));
 $('instruction').textContent=hold?r.question:r.job;
 $('constraint').textContent=crop?t('点选构图看效果，收到客户回复后再确认。','Preview both crops. Confirm after the client replies.'):hold?t('这张照片暂不处理。收到回复后，请核对要求。','On hold. Review the request after the client replies.'):r.limit;
 $('constraint').hidden=!$('constraint').textContent;
 $('aspect').hidden=!crop;$('accept').parentElement.hidden=!hold;
 for(const b of $('aspect').children)b.setAttribute('aria-pressed','false');
 $('accept').disabled=crop;$('accept').textContent=crop?t('确认构图','Confirm crop'):t('核对回复','Review reply');
 $('manual').hidden=hold&&!crop;
 $('sources').open=!hold&&picture&&r.source.length>0;
 $('sourceCount').textContent=picture?t('客户原话 ','Messages · ')+r.source.length:t('修改记录','History');
 $('diffCount').textContent=r.changes.length?changes(r.changes.length):'';
 $('sources').hidden=!picture&&!r.changes.length;
 $('history').innerHTML=(picture?quoteHTML(r.source):'')+(r.changes.length?'<div class="changes">'+t('历史变更，仅供核对','Change history')+'<br>'+r.changes.map(esc).join('<br>')+'</div>':'');
 $('publish').disabled=!records.length;
 for(const b of $('strip').children)b.setAttribute('aria-pressed',example&&+b.dataset.img===active)
}
$('tabs').onclick=e=>{
 const b=e.target.closest('[data-view]');if(!b)return;
 tab=b.dataset.view;if(!grouping().includes(records[selected]))selected=records.indexOf(grouping()[0]);render()
};
$('rows').onclick=e=>{
 const b=e.target.closest('.card');if(!b)return;
 selected=+b.dataset.no;render();$('rows').querySelector('[aria-pressed=true]').focus({preventScroll:true})
};
$('rows').onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();const row=$('rows').querySelector('[aria-pressed=true]');
 (e.key==='ArrowLeft'?row.previousElementSibling:row.nextElementSibling)?.click()
};
$('aspect').onclick=e=>{
 const b=e.target.closest('[data-ratio]');if(!b)return;
 ratio=b.dataset.ratio;
 for(const other of $('aspect').children)other.setAttribute('aria-pressed',b===other);
 const square=ratio==='square';
 $('scene').classList.toggle('cropped',square);
 $('imageState').textContent=square?t('方形预览','Square preview'):t('横版预览','Landscape preview');
 $('accept').disabled=false;$('accept').textContent=square?t('确认方形','Use square'):t('确认横版','Use landscape')
};
function enlarge(on){
 $('workImage').classList.toggle('enlarged',on);
 $('zoomProof').setAttribute('aria-label',on?t('退出放大','Close preview'):t('放大查看构图','Enlarge preview'));
 $('zoomProof').title=$('zoomProof').getAttribute('aria-label')
}
$('zoomProof').onclick=()=>enlarge(!$('workImage').classList.contains('enlarged'));
addEventListener('keydown',e=>{if(e.key==='Escape')enlarge(false)});
function checkRow(){
 editing=selected;const r=records[editing];
 $('phase').value=r.state;$('eid').value=r.id;$('ejob').value=/^(先暂停|Wait for confirmation)/.test(r.job)?'':r.job;$('elim').value=r.limit;$('eq').value=r.question;
 $('evidence').textContent=r.source.join('\n')||t('暂无对应原话','No matching messages');$('err').hidden=true;
 $('phase').onchange();$('edit').showModal()
}
$('manual').onclick=checkRow;
$('accept').onclick=()=>{
 if(!ratio){checkRow();return}
 const r=records[selected],square=ratio==='square';
 const job=[...r.job.split(separator()).filter(x=>!/^(先暂停|Wait for confirmation)/.test(x)&&x!==t('裁成正方形','Square crop')),square?t('裁成正方形','Square crop'):t('保留横版，不裁切','Keep landscape framing')].filter(Boolean).join(separator());
 saveReview(selected,{id:r.id,state:'ready',job,limit:r.limit.split(separator()).filter(t=>!/不裁切|original framing/.test(t)).join(separator()),question:''})
};
function saveReview(i,fields){
 const r=records[i];
 if(fields.id!==r.id||fields.job!==r.job||fields.limit!==r.limit||fields.state!==r.state)delete r.chosen;
 r.changes.push(t('人工核对 · ','Review · ')+r.id+' '+stages()[r.state]+' → '+fields.id+' '+stages()[fields.state]);
 Object.assign(r,fields,{manual:true});edited=true;
 if(photos.length)linkFiles(records,photos);
 if(tab!=='all'&&!grouping().length)tab='all';
 const next=grouping().find(t=>t.state==='hold'&&t!==r);
 selected=records.indexOf(next|| (grouping().includes(r)?r:grouping()[0]));
 render();toast(t('核对已保存','Review saved')+(next?t('，已切换到下一项','. Next photo selected.'):''))
}
$('about').onclick=()=>$('help').showModal();
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('publish').onclick=()=>{
 $('deliverText').textContent=output();
 $('warning').textContent=(draft?t('有未整理的输入，以下为上次整理的清单。','Unprocessed changes. Showing the last brief. '):'')+(pending().length?t(pending().length+' 张待确认，已单独列出，暂不执行。','On hold pending confirmation · '+pending().length):t('已包含全部分组，未附原话记录。','All groups included. Original messages excluded.'));
 bundle(records,photos);
 $('delivery').showModal()
};
$('query').onclick=()=>{const r=records[selected];copy(r.question===cropPrompt()?r.id+' '+r.question:r.question)};
$('phase').onchange=()=>{$('qbox').hidden=$('phase').value!=='hold';$('ejob').required=$('phase').value==='ready'};
$('cancel').onclick=()=>$('edit').close();
$('review').onsubmit=e=>{
 e.preventDefault();const r=records[editing],id=$('eid').value.trim(),job=$('ejob').value.trim(),limit=$('elim').value.trim(),state=$('phase').value,question=state==='hold'?$('eq').value.trim():'';
 const fail=t=>{$('err').textContent=t;$('err').hidden=false};
 if(!id||records.some((x,i)=>i!==editing&&x.id.toLowerCase()===id.toLowerCase()))return fail(t('请填写唯一的完整文件名。','Enter a unique filename.'));
 if(state==='ready'&&(/^(未定位|Unmatched )/.test(id)||!job||/暂停|不再修改|取消处理|Wait for confirmation|Leave unchanged/.test(job)))return fail(t('请先填写确定的文件名和实际执行要求。','Provide a confirmed filename and specific edit instructions.'));
 if(state==='hold'&&!question)return fail(t('请写明需要确认的内容。','Enter a question for the client.'));
 const actual=state==='off'?t('保持原样，不执行修改','Leave unchanged'):job;
 $('edit').close();saveReview(editing,{id,job:actual,limit,question,state})
};
function output(){
 let out=[t('摄影交接单','Photo brief')+(example?t(' · 虚构示例',' · Fictional example'):''),t('仅处理「可交接」组，修图前请核对原片和保留项。','Edit only files marked Ready. Check originals and constraints first.')];
 for(const key of ['ready','hold','off']){
  const group=records.filter(t=>t.state===key);if(!group.length)continue;
  out.push('',t('【'+stages()[key]+'】','['+stages()[key]+']')+(key==='hold'?t(' 以下文件先不处理',' Do not edit yet'):''));
  for(const r of group)out.push(r.id+t(' ｜ ',' / ')+(key==='hold'?r.question:r.job)+(r.limit?t(' ｜ ',' / ')+r.limit:'')+(r.manual?t(' ｜ 人工核对',' / Reviewed'):''))
 }
 return out.join('\n')
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast(t('已复制','Copied'))}catch{
 const el=document.createElement('textarea');(document.querySelector('dialog[open]')||document.body).append(el);el.value=text;el.select();let ok=false;
 try{ok=document.execCommand('copy')}catch{}el.remove();if(ok)toast(t('已复制','Copied'));else prompt(t('请手动复制以下内容','Copy this text'),text)
 }}
$('copy').onclick=()=>copy(output());
$('ask').onclick=()=>copy([...new Set(records.filter(t=>t.state==='hold').map(t=>t.question))].join('\n'));
$('save').onclick=()=>{const blob=new Blob(['\ufeff'+output()],{type:'text/plain;charset=utf-8'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=t('FrameBrief-摄影交接单.txt','FrameBrief-brief.txt');link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)};

function currentRow(){return records[selected]}
function focusRow(r){
 selected=records.indexOf(r);
 if(tab!=='all'&&tab!==r.state)tab='all';
 render()
}
exampleLoad();

const {layoutDesk,stopShow,replay,captureDesk,resumeDesk,compareDemo}=(()=>{
 const stage=$('stage'),home=$('home'),wall=$('wall'),plate=$('plate'),look=$('look'),still=$('still');
 const intro=stage.querySelector('.coverTitle'),panel=$('decisions'),rack=stage.querySelector('.rack');
 const reel=$('scrub'),curtain=$('curtain'),control=curtain.querySelector('input'),list=$('versions');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'), mobile=matchMedia('(max-width:780px),(max-aspect-ratio:9/11)');
 const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),mix=(a,b,t)=>a+(b-a)*t;
 const square={...base,square:true},cool={...square,temp:-1},bright={...cool,brightness:1},warm={...bright,temp:1};
 const makeDemo=()=>[
  {time:'07:32',title:t('原片','Original'),words:t('冈仁波齐，日出。','Sunrise over Mount Kailash.'),edit:base},
  {time:'07:36',title:t('方形','Square'),words:t('裁成方形。','Crop square.'),edit:square},
  {time:'07:41',title:t('冷调','Cooler'),words:t('冷一点。','Cooler.'),edit:cool},
  {time:'07:46',title:t('提亮','Brighter'),words:t('提亮。','Brighter.'),edit:bright},
  {time:'07:50',title:t('暖调','Warmer'),words:t('暖一点。','Warmer.'),edit:warm},
  {time:'07:52',title:t('压暗','Darker'),words:t('暗一点。','Darker.'),edit:{...warm,brightness:0}},
  {time:'07:55',title:t('组合版本','Mix'),words:t('第一版构图，第三版颜色。','V01 framing, V03 color.'),edit:{...base,temp:-1},parent:0,color:2}
 ];
 let demo=makeDemo();
 const mountainURL=still.src;
 const credit=()=>t('冈仁波齐 · Weichao Deng','Mount Kailash · Weichao Deng');
 let linked=null,savedCount=1,sourceFile=null;
 let versions=demo.slice(),current=0,opened='',fileURL='',timer=0,noticeTimer,zoom=false,panX=0,panY=0,focus=false,drag=null;
 let picking=false,comparison=false,ready=false,travel=0,interval=1,at=0,manual=false,prevY=-1,frame=0;
 let w=3840,h=2366,fit;
 const note=text=>{
  clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').hidden=false;
  noticeTimer=setTimeout(()=>$('notice').hidden=true,3200)
 };
 const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
 const selected=()=>versions[current];
 const crop=edit=>cropArea(edit,w,h);
 const render=(target,edit,full)=>renderPhoto(target,still,edit,full);
 function updateVersions(){
  list.replaceChildren(...versions.map((v,i)=>{
   const b=document.createElement('button'),time=document.createElement('time'),message=document.createElement('span'),dot=document.createElement('i');
   time.textContent='V'+number(i);message.textContent=v.words;
   if(v.color!=null)message.textContent=mixLabel(v.parent,v.color);
   if(!i&&opened)message.textContent=t('导入原片','Imported original');
   if(v.edit.mode==='spot')dot.style.setProperty('--sampleColor',hex(v.edit.rgb));
   b.title=v.time+' · '+(v.parent!=null?t('基于 V','Based on V')+number(v.parent)+' · ':'')+describe(v.edit);b.append(time,message,dot);b.onclick=()=>go(i);return b
  }));
  reel.max=Math.max(1,versions.length-1);reel.disabled=versions.length===1;
  $('roll').disabled=$('runShow').disabled=$('mixVersions').disabled=versions.length===1;
  $('film').disabled=en&&versions.length===1;
  const per=Math.max(2,Math.round(120/reel.max/2)*2);
  const ticks=document.createDocumentFragment();
  for(let i=0;i<=per*reel.max;i++){
   const tick=document.createElement('i');tick.className=i%per===0?'major':i%(per/2)===0?'minor':'';
   ticks.append(tick)
  }
  $('ticks').replaceChildren(ticks)
 }
 function display(i,force=false){
  if(i===current&&!force)return;
  const previous=selected();
  current=i;
  if(zoom)setZoom(false);
  setPicker(false);
  const v=selected(),[x,y,width,height]=crop(v.edit);
  reel.value=i;reel.setAttribute('aria-valuetext',number(i)+' '+v.title);
  $('frameNumber').innerHTML=number(i)+' <span>/ '+number(versions.length-1)+'</span>';
  $('frameName').textContent=v.title;
  $('pin').style.left=i*100/reel.max+'%';
  $('dimensions').textContent=width+' × '+height;
  $('undoCrop').hidden=!v.edit.square;
  $('negativeName').textContent=opened||credit();
  $('restoreShot').hidden=!opened||!!linked;
  $('useVersion').hidden=!linked;
  panel.querySelector('.import').hidden=!!linked;
  [...list.children].forEach((b,j)=>b.setAttribute('aria-current',j===i));
  const b=list.children[i];
  list.scrollTop+=b.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-b.offsetHeight)/2;
  if(ready){
   const transition=!reduce.matches&&at>=1&&!force&&!comparison;
   plate.querySelector('.fading')?.remove();
   if(transition&&!look.hidden&&previous?.edit.square===v.edit.square){
    const copy=document.createElement('canvas');
    copy.width=look.width;copy.height=look.height;copy.className='fading';
    copy.getContext('2d').drawImage(look,0,0);plate.append(copy);
    copy.animate([{opacity:1},{opacity:0}],{duration:350,easing:'ease-out'}).onfinish=()=>copy.remove()
   }else if(transition&&i)look.animate([{opacity:0},{opacity:1}],{duration:350,easing:'ease-out'});
   if(i)render(look,v.edit);
   look.hidden=!i
  }
  $('sideBySide').disabled=!i;
  if(!i)setCompare(false);
  $('compareVersion').textContent='V'+number(i);
  Object.assign(still.style,{width:w/width*100+'%',height:h/height*100+'%',marginLeft:-x/width*100+'%',position:'absolute',top:-y/height*100+'%'});
  measurePhoto()
 }
 function measurePhoto(){
  const [, ,width,height]=crop(selected().edit);
  const box=wall.getBoundingClientRect(),screen=stage.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const scale=zoom?1/devicePixelRatio:Math.min(box.width/width,box.height/height);
  const pw=width*scale,ph=height*scale,maxX=Math.max(0,(pw-box.width)/2),maxY=Math.max(0,(ph-box.height)/2);
  panX=clamp(panX,-maxX,maxX);panY=clamp(panY,-maxY,maxY);
  const left=(box.width-pw)*.5+panX,top=(box.height-ph)*.5+panY;
  const k=!opened;
  const s=Math.max(screen.width/pw,screen.height/ph)*(k&&!mobile.matches?1.16:1);
  fit={scale:s,x:(screen.width-pw*s)*(k?(mobile.matches ? .686:.24):(mobile.matches ? .75:.58))+screen.x-box.x-left,y:(screen.height-ph*s)*.36+screen.y-box.y-top};
  Object.assign(plate.style,{width:pw+'px',height:ph+'px',left:left+'px',top:top+'px'});
  project()
 }
 function project(){
  if(!fit)return;
  const f=1-at;
  plate.style.transform=f?'translate3d('+fit.x*f+'px,'+fit.y*f+'px,0) scale('+mix(1,fit.scale,f)+')':'none';
 }
 function paint(){
  frame=0;
  if(!document.body.classList.contains('overview')||focus)return;
  const y=Math.max(0,scrollY);
  const raw=clamp(y/travel,0,1);
  const t=reduce.matches?+(raw>.45):raw*raw*(3-2*raw);
  const entered=t>.995;
  if(at!==t||prevY<0){
   at=t;
   intro.style.opacity=clamp(1-2.7*t,0,1);
   intro.inert=t>.32;
   $('veil').style.opacity=1-t;
   stage.style.setProperty('--studio',clamp((t-.64)/.36,0,1));
   stage.classList.toggle('entered',entered);
   panel.inert=rack.inert=!entered;
   if(!entered){if(zoom)setZoom(false);if(comparison)setCompare(false);if(picking)setPicker(false)}
   project()
  }
  document.body.classList.toggle('cover',t<.65);
  if(!entered){
   manual=false;display(0)
  }else if(!manual&&y!==prevY){
   display(clamp(Math.round((y-travel)/interval),0,versions.length-1))
  }
  prevY=y;
 }
 function layoutDesk(){
  if(!document.body.classList.contains('overview'))return;
  const vh=stage.offsetHeight||innerHeight;
  travel=Math.max(1,Math.round(vh*(reduce.matches ? .36:.76)));
  interval=Math.round(vh*(reduce.matches ? .23:.44));
  home.style.setProperty('--travel',travel+(versions.length-1)*interval+Math.round(vh*.14)+'px');
  prevY=-1;measurePhoto();paint()
 }
 function jump(i){
  manual=true;
  if(!focus)scrollTo({top:travel+interval*i,behavior:'instant'});
  paint();display(i);manual=false
 }
 function go(i){
  stopShow();jump(i)
 }
 function stopShow(){
  clearInterval(timer);timer=0;
  $('roll').title=t('播放修改过程','Play edits');
  $('roll').setAttribute('aria-label',$('roll').title);
  $('roll').querySelector('path').setAttribute('d','M6 3v18l15-9z')
 }
 function play(){
  if(timer){stopShow();return}
  if(versions.length===1)return;
  if(at<1)enterDesk();else if(current===versions.length-1)jump(0);
  $('roll').title=t('暂停回放','Pause edits');$('roll').setAttribute('aria-label',$('roll').title);
  $('roll').querySelector('path').setAttribute('d','M5 3h5v18H5zM15 3h5v18H15z');
  timer=setInterval(()=>{
   jump(current+1);if(current===versions.length-1)stopShow()
  },2050)
 }
 $('runShow').onclick=$('roll').onclick=play;
 reel.oninput=()=>go(+reel.value);
 function enterDesk(){
  stopShow();manual=false;
  scrollTo({top:travel,behavior:reduce.matches?'instant':'smooth'})
 }
 document.querySelector('.descend').onclick=document.querySelector('.deskLink').onclick=enterDesk;
 function resume(){
  if(!focus){manual=false;stopShow()}
 }
 addEventListener('wheel',e=>{if(!list.contains(e.target)&&e.deltaY)resume()},{passive:true});
 addEventListener('touchstart',e=>{if(!e.target.closest('input,button,#versions'))resume()},{passive:true});
 addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(paint)},{passive:true});
 addEventListener('resize',layoutDesk);
 reduce.addEventListener('change',layoutDesk);

 function setCompare(on){
  comparison=on;curtain.hidden=!on;
  if(on)setPicker(false);
  $('sideBySide').setAttribute('aria-pressed',on);
  control.oninput()
 }
 control.oninput=()=>{
  plate.style.setProperty('--part',control.value+'%');
  look.style.clipPath=comparison?'inset(0 0 0 var(--part))':'none'
 };
 $('sideBySide').onclick=()=>{stopShow();setCompare(!comparison)};
 function setZoom(on){
  zoom=on;panX=panY=0;stage.classList.toggle('zoom',on);
  $('oneToOne').setAttribute('aria-pressed',on);
  if(ready&&current)render(look,selected().edit,on);
  measurePhoto()
 }
 $('oneToOne').onclick=()=>{stopShow();setZoom(!zoom)};
 function isolate(on){
  stopShow();
  focus=on;document.body.classList.toggle('focus',on);panel.inert=on;
  $('isolate').setAttribute('aria-pressed',on);
  $('isolate').title=on?t('退出全屏','Exit full screen'):t('全屏看图','Full screen');
  $('isolate').setAttribute('aria-label',$('isolate').title);
  $('isolate').querySelector('path').setAttribute('d',on?'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
  if(!on){const version=current;layoutDesk();jump(version)}
  measurePhoto()
 }
 $('isolate').onclick=()=>isolate(!focus);
 function setPicker(on){
  picking=on;stage.classList.toggle('picking',on);$('eye').setAttribute('aria-pressed',on);
  $('chip').hidden=true;
  if(on){setCompare(false);look.style.opacity=0;note(t('点选原片中想保留的颜色','Tap the color you want to keep'))}else look.style.opacity=''
 }
 $('eye').onclick=()=>{stopShow();setPicker(!picking)};
 const sampleCtx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 function samplePixel(e){
  const r=plate.getBoundingClientRect(),[x,y,width,height]=crop(selected().edit);
  const u=clamp((e.clientX-r.x)/r.width,0,.99999),v=clamp((e.clientY-r.y)/r.height,0,.99999);
  sampleCtx.drawImage(still,x+Math.floor(width*u),y+Math.floor(height*v),1,1,0,0,1,1);
  return Array.from(sampleCtx.getImageData(0,0,1,1).data.slice(0,3))
 }
 plate.onpointerdown=e=>{
  if(!zoom||comparison||picking||!e.isPrimary)return;
  drag=[e.clientX-panX,e.clientY-panY];plate.setPointerCapture(e.pointerId)
 };
 plate.onpointermove=e=>{
  if(drag){panX=e.clientX-drag[0];panY=e.clientY-drag[1];measurePhoto()}
  if(!picking||e.pointerType==='touch')return;
  $('chip').hidden=false;
  Object.assign($('chip').style,{background:hex(samplePixel(e)),top:e.clientY-40+'px',left:e.clientX+12+'px'})
 };
 plate.onpointerleave=()=>$('chip').hidden=true;
 plate.onlostpointercapture=()=>drag=null;
 plate.onclick=e=>{
  if(!picking||!ready)return;
  const rgb=samplePixel(e);
  if(Math.max(...rgb)-Math.min(...rgb)<18){note(t('这里接近灰色，试试颜色更鲜明的地方','Nearly gray. Try a more saturated color.'));return}
  append(t('只保留 ','Keep only colors near ')+hex(rgb)+t(' 附近的颜色。','.'),t('局部留色','Spot color'),{...selected().edit,temp:0,mode:'spot',rgb})
 };
 document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('overview')||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape'){
   if(picking)setPicker(false);else if(focus)isolate(false);else if(zoom)setZoom(false);else if(comparison)setCompare(false);
   return
  }
  if(!focus&&scrollY>home.offsetHeight-stage.offsetHeight+10)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();go(clamp(current+(e.key==='ArrowRight'?1:-1),0,versions.length-1))
  }
  if(e.code==='Space'&&!e.target.closest('button,a')&&!focus){e.preventDefault();play()}
  if(['PageDown','PageUp','ArrowUp','ArrowDown','Home','End'].includes(e.key))resume()
 });
 function append(words,title,edit,parent=current,color){
  stopShow();
  const time=new Date().toTimeString().slice(0,5);
  versions.push({time,words,title,edit,parent,color});
  updateVersions();layoutDesk();jump(versions.length-1);
  note(t('已添加版本 '+number(current)+'，基于 '+number(parent),'Added V'+number(current)+' from V'+number(parent)))
 }
 function mixLabel(a,b){
  return t('V'+number(a)+' 构图 · V'+number(b)+' 色彩','V'+number(a)+' framing · V'+number(b)+' color')
 }
 function combine(a,b){
  const {temp,mode,rgb}=versions[b].edit;
  const edit={...versions[a].edit,temp,mode,rgb};
  if(a===b||describe(versions[a].edit)===describe(edit)){
   go(a);note(t('两版色彩相同，已选中底版。','Same color settings. Base version selected.'));return
  }
  append(mixLabel(a,b),t('组合版本','Mix'),edit,a,b)
 }
 $('mixVersions').onclick=()=>{
  stopShow();
  for(const id of ['baseVersion','colorVersion']){
   $(id).replaceChildren(...versions.map((v,i)=>new Option('V'+number(i)+' · '+list.children[i].querySelector('span').textContent,i)))
  }
  $('baseVersion').value=current;
  const different=versions.findIndex(v=>v.edit.temp!==selected().edit.temp||v.edit.mode!==selected().edit.mode||v.edit.rgb!==selected().edit.rgb);
  $('colorVersion').value=different<0?(current+1)%versions.length:different;
  $('mixPanel').showModal()
 };
 $('mixForm').onsubmit=e=>{
  e.preventDefault();$('mixPanel').close();combine(+$('baseVersion').value,+$('colorVersion').value)
 };
 function adjust(words){
  const v=selected().edit,edit={...v};
  let title='';
  const parts=splitEdits(words);
  if(!parts.length){note(t('请写一句修改要求。','Enter an edit request.'));return}
  const requests=parts.map(versionRequest);
  if(requests.some(Boolean)){
   if(requests.some(r=>!r||!versions[r.index])||parts.length>2||parts.length===2&&requests[0].color===requests[1].color){
    note(t('请指定已有的版本，例如“第一版，颜色用第三版”。','Choose existing versions, e.g. “Use V01, color from V03”.'));return
   }
   const baseIndex=requests.find(r=>!r.color)?.index??current;
   const colorIndex=requests.find(r=>r.color)?.index;
   if(colorIndex==null)go(baseIndex);else combine(baseIndex,colorIndex);
   $('direction').value='';return
  }
  for(const p of parts){
   title=adjustPart(edit,p);
   if(!title&&/去掉|去除|消除|换背景|局部|remove |background|retouch|heal/i.test(p)){
    note(t('请点「局部修图」，在照片上涂抹选区。','Open Retouch and brush the area on your photo.'));return
   }
   if(!title){note(t('这句还无法预览。试试“提亮一点，冷一点”，也可以点取色。','Unsupported edit. Try “brighter, cooler” or pick a color.'));return}
  }
  if(describe(edit)===describe(v)){note(t('当前版本已经是这个效果了','This edit is already applied.'));return}
  append(words,title,edit);$('direction').value=''
 }
 $('gradeForm').onsubmit=e=>{e.preventDefault();adjust($('direction').value.trim())};
 $('direction').onfocus=stopShow;
 $('shortcuts').onclick=e=>{if(e.target.closest('button'))adjust(e.target.textContent)};
 const downloadName=()=>(opened.replace(/\.[^.]+$/,'')||'FrameBrief-Kailash')+'-V'+number(current);
 function download(blob,extension,name=downloadName()){
  if(!blob){note(t('导出失败，试试较小的照片','Export failed. Try a smaller photo.'));return}
  const a=document.createElement('a');
  a.download=name+extension;
  a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 }
 $('retouch').onclick=()=>{
  if(!ready)return;
  stopShow();setPicker(false);
  retouch(still,selected().edit,(title,edit)=>append(title,title,edit))
 };
 $('sharePhoto').onclick=()=>{
  if(!ready)return;
  stopShow();
  const canvas=document.createElement('canvas');
  render(canvas,selected().edit);shareProof(canvas,copy);canvas.width=0
 };
 $('shareRow').onclick=()=>shareProof($('localProof'),copy);
 $('savePhoto').onclick=()=>{
  if(!ready)return;
  stopShow();
  const canvas=document.createElement('canvas'),name=downloadName(),personal=!!sourceFile;
  try{
   render(canvas,selected().edit,true);
   canvas.toBlob(blob=>{
    download(blob,'.jpg',name);
    if(blob&&personal)count('export')
   },'image/jpeg',.96)
  }catch{note(t('导出失败，试试较小的照片','Export failed. Try a smaller photo.'))}
 };
 $('saveNotes').onclick=()=>{
  stopShow();
  const v=selected(),[x,y,width,height]=crop(v.edit);
  const summary=[t('FrameBrief · 照片交接单','FrameBrief · Photo brief'),opened||credit(),t('选定版本 V','Selected version V')+number(current)+'　'+v.time,'',t('按此版本处理','Use these settings'),describe(v.edit),
    t('成片尺寸 ','Output size ')+width+' × '+height+' px',v.edit.square?t('裁切左上角 (','Crop origin (')+x+', '+y+')':'',t('保留原片，另存副本。','Keep the original and save a copy.')];
  if(v.color!=null)summary.push(mixLabel(v.parent,v.color));
  download(new Blob(['\ufeff'+summary.join('\n')],{type:'text/plain;charset=utf-8'}),'.txt')
 };
 function loadPhoto(){
  w=still.naturalWidth;h=still.naturalHeight;ready=true;
  stage.classList.toggle('mountain',!opened);
  still.alt=opened||credit();
  $('savePhoto').disabled=false;
  updateVersions();display(current,true);layoutDesk()
 }
 async function useFile(file,row=null){
  stopShow();
  if(file&&!/^image\/(jpeg|png|webp|avif)$/.test(file.type)){note(t('请使用 JPG、PNG、WebP 或 AVIF 照片','Choose a JPG, PNG, WebP or AVIF photo.'));return}
  const url=file?URL.createObjectURL(file):mountainURL;
  const image=new Image();image.src=url;
  try{await image.decode()}catch{if(file)URL.revokeObjectURL(url);note(t('这张照片无法读取，请换一张','Unable to read this photo. Try another file.'));return}
  if((opened?versions.length>savedCount:versions.length>demo.length)&&!confirm(t('更换照片会清除当前暗房修改记录。继续更换吗？','Replace this photo and discard its edit history?'))){
   if(file)URL.revokeObjectURL(url);return
  }
  if(fileURL)URL.revokeObjectURL(fileURL);
  sourceFile=file;opened=file?.name||'';fileURL=file?url:'';
  versions=file?[{time:new Date().toTimeString().slice(0,5),title:t('原片','Original'),words:t('导入原片','Imported original'),edit:base}]:demo.slice();
  linked=null;current=0;ready=false;
  let index=0;
  if(row){
   if(row.chosen){
    versions=row.chosen.history.slice();index=row.chosen.index
   }else if(photoPlan(row).exportable){
    versions.push({time:versions[0].time,title:t('交接单','Brief'),words:row.job,edit:photoPlan(row).edit,parent:0});index=1
   }
   linked=row;
   document.querySelector('.utility .wordmark').click()
  }
  savedCount=versions.length;
  still.src=url;still.alt=opened||credit();
  await still.decode();loadPhoto();
  if(file&&!row)count('import');
  go(index)
 }
 $('refine').onclick=()=>{
  const row=currentRow();
  if(row?.photo){
   $('refine').disabled=true;
   useFile(row.photo.file,row).catch(()=>toast(t('无法打开这张照片，请重新导入。','Could not open the photo. Import it again.'))).finally(()=>$('refine').disabled=false)
  }
 };
 $('useVersion').onclick=()=>{
  const r=linked;
  if(!r||!records.includes(r)){
   note(t('交接单已更换，请从交接台重新打开照片。','Brief changed. Reopen the photo from Briefs.'));return
  }
  if(!current||describe(selected().edit)===describe(base)){note(t('当前是原片。请选择修改后的版本。','Select an edited version first.'));return}
  const edit=selected().edit;
  const limit=r.limit||'';
  const conflict=edit.square&&/不裁切|keep original framing/i.test(limit)||
   edit.mode!=='color'&&/保留彩色|keep in color/i.test(limit)||
   edit.brightness&&/原曝光|original exposure/i.test(limit)||edit.temp&&/原色温|original color temperature/i.test(limit);
  if(conflict){note(t('与保留项冲突，请先回交接台核对。','Conflicts with the brief. Review constraints first.'));return}
  r.changes.push(t('暗房选定 V','Darkroom · V')+number(current)+' · '+describe(edit));
  r.chosen={edit,index:current,history:versions.slice()};
  r.manual=true;r.job=describe(edit);r.state='ready';r.question='';
  edited=true;linked=null;savedCount=versions.length;
  $('useVersion').hidden=true;panel.querySelector('.import').hidden=false;$('restoreShot').hidden=false;
  focusRow(r);document.querySelector('.navOpen').click()
 };
 for(const b of document.querySelectorAll('.import'))b.onclick=()=>$('importFile').click();
 $('importFile').onchange=e=>{if(e.target.files[0])useFile(e.target.files[0]);e.target.value=''};
 $('restoreShot').onclick=()=>useFile(null);
 document.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  if(document.querySelector('dialog[open]')){e.preventDefault();return}
  e.preventDefault();
  if(document.body.classList.contains('overview')&&!focus)$('fileDrop').hidden=false
 });
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('fileDrop').hidden=true});
 document.addEventListener('drop',e=>{
  e.preventDefault();
  const dropped=Array.from(e.dataTransfer.files);
  if(!dropped.length)return;
  if(document.body.classList.contains('editing')){
   if(!document.querySelector('dialog[open]')||$('inputPanel').open)imports.add(dropped);
   return
  }
  if($('fileDrop').hidden)return;
  $('fileDrop').hidden=true;useFile(dropped[0])
 });
 updateVersions();display(0,true);layoutDesk();
 if(still.complete&&still.naturalWidth)loadPhoto();
 else{
  $('savePhoto').disabled=true;
  still.decode().then(()=>{if(!opened)loadPhoto()}).catch(()=>{if(!opened)note(t('样片无法加载，请打开本机照片。','Sample unavailable. Open a local photo.'))})
 }
 function compareDemo(){
  if(opened)return;
  go(demo.length-1);setCompare(true);
  note(t('拖动白线，对比原片和组合版','Drag the line to compare edits.'))
 }
 function replay(){
  stopShow();jump(0);play()
 }
 document.addEventListener('framebrief:language',()=>{
  stopShow();$('notice').hidden=true;
  demo=makeDemo();
  if(!opened)versions.splice(0,demo.length,...demo);
  else versions[0].title=t('原片','Original');
  const i=current;
  updateVersions();display(i,true);layoutDesk();
  if(at===1&&document.body.classList.contains('overview')&&scrollY<=home.offsetHeight-stage.offsetHeight)jump(i)
 });
 function captureDesk(){
  return {sourceFile,versions,current,link:records.indexOf(linked),direction:$('direction').value}
 }
 async function resumeDesk(data){
  const file=data.sourceFile,url=file?URL.createObjectURL(file):mountainURL;
  const img=new Image();img.src=url;
  try{await img.decode()}catch(e){if(file)URL.revokeObjectURL(url);throw e}
  stopShow();setCompare(false);setPicker(false);setZoom(false);
  if(fileURL)URL.revokeObjectURL(fileURL);
  sourceFile=file;opened=file?.name||'';fileURL=file?url:'';
  versions=data.versions;savedCount=versions.length;linked=records[data.link]||null;
  $('direction').value=data.direction;
  current=0;ready=false;still.src=url;
  await still.decode();loadPhoto();go(data.current)
 }
 return {layoutDesk,stopShow,replay,captureDesk,resumeDesk,compareDemo}
})();

(()=>{
 const $q=s=>document.querySelector(s),overview=()=>document.body.classList.contains('overview');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const frame=$q('.framebrief'),track=$q('.track'),finder=$('viewfinder'),strip=$('strip');
 const movie=$('movie'),video=movie.querySelector('video');
 let sample=0,step=-1,lines=[],start=0,manual=false,saved=null,waiting=false;
 const keep=()=>edited||!!draft||!example;
const baseChats=()=>originals[+en];
 const experiment=$('experiment'),phrase=$('phrase');
 let timer;
 function editPhrase(on){
  clearTimeout(timer);
  if(!on&&!experiment.hidden&&step!==-1){step=-1;moment(2)}
  experiment.hidden=!on;$('rewrite').hidden=on||keep();
  $q('.fullBrief').firstChild.textContent=keep()?t('返回正在编辑的清单 ','Return to your brief '):on?t('应用并核对清单 ','Apply and review '):t('核对完整清单 ','Review full brief ');
  if(on){
   phrase.setCustomValidity('');manual=true;showEffect();moment(2);
   experiment.querySelector('label').textContent=prefix();
   phrase.value=lines[2].slice(prefix().length);
   const options=en?[
    ['Restore color','Warmer','Black and white'],['Remove the runner on the right','Black and white','Darker'],
    ['Warmer instead','Black and white','Brighter'],['Darker instead','Black and white','Warmer'],
    ['Keep the original framing','Restore color','Brighter'],['Cooler instead','Black and white','Brighter']
   ][sample]:[['改回彩色','改为暖调','改成黑白'],['去掉右侧路人','改成黑白','改为压暗'],['改成暖一点','改成黑白','改为提亮'],['改为压暗','改成黑白','调暖'],['保留横版','改回彩色',t('提亮','Brighter')],['改成冷一点','改成黑白','改为提亮']][sample];
   phrase.placeholder=t('比如，','Try ')+options[0];
   $('suggestions').replaceChildren(...options.map(text=>{
    const b=document.createElement('button');b.type='button';b.textContent=text;
    b.onclick=()=>{phrase.value=text;phrase.dispatchEvent(new Event('input'))};return b
   }));
   phrase.focus({preventScroll:true});phrase.select()
  }
 }
 $('rewrite').onclick=()=>editPhrase(true);
 $('cancelPhrase').onclick=()=>editPhrase(false);
 function revise(text){
  examples[sample][2]=text;
  if(active===sample)exampleLoad();
  clearTimeout(timer);manual=true;scene(sample);$('rewrite').focus({preventScroll:true})
 }
 $('resetPhrase').onclick=()=>revise(baseChats()[sample]);
 phrase.oninput=e=>{
  phrase.setCustomValidity('');clearTimeout(timer);
  showEffect();if(!e.isComposing)timer=setTimeout(()=>moment(2,phrase.value.trim()),190)
 };
 experiment.onsubmit=e=>{
  e.preventDefault();
  const next=phrase.value.trim();
  if(!next){phrase.setCustomValidity(t('请填写一句反馈。','Enter an edit request.'));phrase.reportValidity();return}
  const parts=baseChats()[sample].split('\n');
  parts[2]=prefix()+next;
  revise(parts.join('\n'))
 };
 experiment.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();editPhrase(false);$('rewrite').focus({preventScroll:true})}};
 const loupe=$('loupe'),glass=loupe.firstElementChild;
 let holdTimer,inspecting=false,origin,blockClick=false;
 const bound=(v,min,max)=>Math.max(min,Math.min(max,v));
 function position(x,y){
  const box=finder.getBoundingClientRect(),scale=box.width/finder.clientWidth;
  const area=$('negative').getBoundingClientRect();
  const size=loupe.offsetWidth,z=2.25,w=area.width*z/scale,h=area.height*z/scale;
  const left=bound((x-box.x)/scale-size/2,6,finder.clientWidth-size-6);
  const top=bound((y-box.y)/scale-size/2,6,finder.clientHeight-size-6);
  const dx=bound((x-area.x)*z/scale-size/2,0,w-size);
  const dy=bound((y-area.y)*z/scale-size/2,0,h-size);
  loupe.style.transform='translate('+left+'px,'+top+'px)';
  const after=finder.dataset.mode==='after'||(finder.dataset.mode==='compare'&&x>box.left+box.width*split.value/100);
  loupe.classList.toggle('graded',after);
  Object.assign(glass.style,{width:w+'px',height:h+'px',left:-dx+'px',top:-dy+'px'})
 }
 function inspect(x,y){
  inspecting=true;touch=null;position(x,y);finder.classList.add('inspecting')
 }
 function release(){
  clearTimeout(holdTimer);origin=null;inspecting=false;finder.classList.remove('inspecting')
 }
 finder.addEventListener('pointerdown',e=>{
  if(e.target===split)return;
  if(!e.isPrimary||e.button!==0){release();return}
  blockClick=false;origin=[e.clientX,e.clientY];
  const start=()=>{
   if(!origin||!e.buttons)return;
   finder.setPointerCapture(e.pointerId);
   blockClick=true;inspect(e.clientX,e.clientY)
  };
  if(e.pointerType==='touch'||e.target.closest('#reticle'))holdTimer=setTimeout(start,270);
  else start()
 });
 finder.addEventListener('pointermove',e=>{
  if(inspecting&&e.isPrimary)position(e.clientX,e.clientY);
  else if(origin&&Math.hypot(origin[0]-e.clientX,origin[1]-e.clientY)>9)release()
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])finder.addEventListener(ev,release);
 finder.addEventListener('touchmove',e=>{if(inspecting&&e.cancelable)e.preventDefault()},{passive:false});
 finder.addEventListener('click',e=>{if(blockClick&&e.detail){blockClick=false;e.stopPropagation()}},true);
 finder.addEventListener('keydown',e=>{
  if(e.target!==finder||e.code!=='Space'||e.repeat)return;
  e.preventDefault();const r=finder.getBoundingClientRect();inspect(r.x+r.width/2,r.y+r.height/2)
 });
 finder.addEventListener('keyup',release);finder.addEventListener('blur',release);
 window.addEventListener('blur',release);
 const split=$('split'),modes=document.querySelectorAll('.modes button');
 const prefix=()=>lines[2].match(/^\S+\s+\S+\s+/)[0];
 let effectText='';
 function setMode(mode){
  finder.dataset.mode=mode;
  for(const b of modes)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  $('effect').textContent=mode==='before'?t('原片','Original'):effectText
 }
 modes.forEach(b=>b.onclick=()=>{manual=true;setMode(b.dataset.mode)});
 const showEffect=()=>{if(finder.dataset.mode==='before')setMode('after')};
 split.oninput=()=>finder.style.setProperty('--split',split.value+'%');
 setMode('after');
 function preview(row){
  const filters=[],notes=[];
  let square=false,partial=false;
  const ready=row.state==='ready';
  delete finder.dataset.person;
  if(ready){
   for(const job of row.job.split(separator())){
    if(grading[job]){
     filters.push(grading[job][0]);notes.push(grading[job][1])
    }else if(job===t('裁成正方形','Square crop')){square=true;notes.push(t('方形裁切','Square crop'))}
    else if(sample===1&&/^(去掉(右侧|右边|远处)?路人|Remove the runner on the right)$/.test(job)){
     finder.dataset.person='remove';notes.push(t('移除路人','Runner removed'))
    }else partial=true
   }
   if(sample===1&&/保留(右侧|右边|远处)?路人原样|Keep the runner on the right/.test(row.limit)){
    finder.dataset.person='keep';notes.push(t('保留路人','Runner kept'))
   }
  }
  $('sampleOnly').hidden=sample!==1;
  finder.toggleAttribute('data-square',square);
  finder.style.setProperty('--grade',filters.join(' ')||'none');
  if(partial)notes.push(notes.length?t('部分仅记录','Some edits are notes only'):t('仅记录，显示原片','Notes only · original'));
  effectText=notes.join(' · ')||(row.state==='hold'?t('待确认，显示原片','Pending · original'):t('保持原片','Original'));
  setMode(finder.dataset.mode)
 }
 function say(id,message){
  const el=$(id);
  if(el.textContent===message)return;
  el.textContent=message;
  if(!reduced.matches)el.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:285,easing:'ease-out'})
 }
 function moment(n,draft){
  if(step===n&&draft===undefined)return;
  step=n;
  const data=examples[sample],source=lines.slice(0,n+1);
  if(draft!==undefined)source[n]=prefix()+draft;
  const rows=arrange(data[1],source.join('\n'));
  const row=rows.find(r=>r.id===prefix().trim().split(/\s+/)[1]);
  const parts=row.job.split(separator()),job=parts.pop(),other=parts;
  $('filename').textContent=row.id;
  const waitingCrop=sample===0&&!keep()&&records.some(t=>t.question===cropPrompt())&&row.state==='ready';
  $('condition').textContent=draft!==undefined?t('试改中','Draft'):n<lines.length-1?t('回看 ','At ')+lines[n].slice(0,5):waitingCrop?t('构图待确认','Crop pending'):row.state==='ready'?t('最新要求','Latest'):stages()[row.state];$('condition').className='tag '+(n===lines.length-1&&draft===undefined?(waitingCrop?'hold':row.state):'');
  if(!keep()&&experiment.hidden)$q('.fullBrief').firstChild.textContent=n<lines.length-1?t('核对最新清单 ','Review latest brief '):waitingCrop?t('去确认构图 ','Review crop '):t('核对完整清单 ','Review full brief ');
  say('jobSummary',row.state==='hold'?row.question:job);
  const rest=row.state==='hold'?'':[...other,row.limit].filter(Boolean).join(separator());
  $('subjectLine').hidden=!rest;say('boundary',rest);
  $('revisions').textContent=n<lines.length-1?t('回到最新','Back to latest'):row.changes.length?changes(row.changes.length):'';
  $('revisions').disabled=n===lines.length-1;
  $('revisions').onclick=()=>choose(lines.length-1);
  finder.dataset.step=n;
  preview(row);
  [...$('quotes').children].forEach((b,j)=>{
    b.setAttribute('aria-pressed',j===n);
    b.classList.toggle('withdrawn',sample===1&&n===2&&j===1&&finder.dataset.person==='keep');
    b.classList.toggle('upcoming',j>n)
  })
 }
 function choose(i){
  if(!experiment.hidden)editPhrase(false);
  manual=true;showEffect();moment(i)
 }
 function fitStrip(){
  const tile=strip.children[sample];
  if(!overview()||!tile||strip.scrollWidth<=strip.clientWidth)return;
  const left=tile.offsetLeft-strip.firstElementChild.offsetLeft+(tile.offsetWidth-strip.clientWidth)/2;
  strip.scrollTo({left,behavior:reduced.matches?'instant':'smooth'})
 }
 function scene(i){
  sample=i;step=-1;release();editPhrase(false);
  const [name,,text]=examples[i];
  lines=text.split('\n').slice(0,3);
  $('project').textContent=name;
  $('counter').textContent=number(i)+' / '+String(examples.length).padStart(2,'0');
  finder.dataset.img=i;
  $('quotes').replaceChildren();
  lines.forEach((s,j)=>{
   const b=document.createElement('button'),time=document.createElement('time'),m=document.createElement('span');
   time.textContent=s.slice(0,5);m.textContent=s.slice(6);
   b.append(time,m);b.onclick=()=>choose(j);$('quotes').append(b)
  });
  for(const b of strip.children)b.setAttribute('aria-pressed',Number(b.dataset.img)===i);
  moment(lines.length-1);
  if(!reduced.matches)finder.animate([{opacity:.52},{opacity:1}],{duration:285});
  measure();fitStrip()
 }
 function select(i){
  manual=true;
  if(!keep()){active=i;exampleLoad()}
  scene(i)
 }
 strip.onclick=e=>{
  if(!overview())return;
  const b=e.target.closest('.sample');if(b)select(+b.dataset.img)
 };
 const change=d=>select((sample+d+examples.length)%examples.length);
 $('previous').onclick=()=>change(-1);$('next').onclick=()=>change(1);
 let touch;
 finder.addEventListener('touchstart',e=>{touch=e.target!==split&&e.touches.length===1?e.touches[0]:null},{passive:true});
 finder.addEventListener('touchend',e=>{
  if(!touch||e.touches.length)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  touch=null;
  if(Math.abs(dx)>Math.max(50,Math.abs(dy)*1.6))change(dx<0?1:-1)
 },{passive:true});
 finder.addEventListener('touchcancel',()=>touch=null,{passive:true});
 frame.addEventListener('keydown',e=>{
  if(!overview()||e.target.closest('input,textarea,select')||e.altKey||e.ctrlKey||e.metaKey||$q('dialog[open]'))return;
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();
  const d=e.key==='ArrowRight'?1:-1;
  if(e.target.closest('#quotes')){
   choose(Math.max(0,Math.min(step+d,lines.length-1)));
   $('quotes').children[step].focus({preventScroll:true})
  }else{
   change(d);
   if(e.target.closest('#strip'))strip.children[sample].focus({preventScroll:true})
  }
 });
 $('reticle').onclick=()=>choose(step===1?2:1);
 function expand(on){
  frame.classList.toggle('magnified',on);
  $('expand').title=on?t('还原样片','Restore view'):t('放大查看样片','Enlarge example');
  $('expand').setAttribute('aria-label',$('expand').title);
  $('expand').setAttribute('aria-pressed',on);
  measure();if(!on)fitStrip()
 }
 $('expand').onclick=()=>{manual=true;expand(!frame.classList.contains('magnified'))};
 $('guide').onclick=()=>$('help').showModal();
 $('film').onclick=()=>{if(en){replay();return}if(!video.src)video.src='/framebrief/kailash-demo.mp4';movie.showModal();video.play().catch(()=>{})};
 $('closeMovie').onclick=()=>movie.close();
 movie.onclick=e=>{if(e.target===movie)movie.close()};movie.onclose=()=>video.pause();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&frame.classList.contains('magnified')&&!$q('dialog[open]'))expand(false)});
 function measure(){
  if(!overview())return;
  start=track.getBoundingClientRect().top+scrollY-Math.max(76,(innerHeight-frame.offsetHeight)/2);
  paint()
 }
 function paint(){
  waiting=false;if(!overview())return;
  const y=scrollY;
  document.body.classList.toggle("inStory",y>=start-2);
 }
 addEventListener('scroll',()=>{
  if(!waiting){waiting=true;requestAnimationFrame(paint)}
 },{passive:true});
 addEventListener('resize',measure);new ResizeObserver(measure).observe(frame);
 const move=(y,smooth=false)=>scrollTo({top:Math.max(0,y),behavior:smooth&&!reduced.matches?'smooth':'instant'});
 function route(hash,back=false){
  release();stopShow();const write=hash==='#workspace';
  if(write){
   enlarge(false);
   if(overview())saved={scroll:scrollY,sample,step,manual};
   if(!keep()&&sample!==active){active=sample;exampleLoad()}
   document.body.className='editing';centerRow();
   expand(false);
   for(const b of strip.children)b.setAttribute('aria-pressed',example&&Number(b.dataset.img)===active);
   move(0)
  }else{
   const wasWorking=!overview();
   document.body.className='overview';
   if(wasWorking&&!keep())sample=active;
   const restore=back&&saved&&saved.sample===sample;
   manual=restore?saved.manual:false;
   scene(sample);
   if(restore)move(hash==='#story'?Math.max(start,saved.scroll):saved.scroll);
   layoutDesk();
   if(restore){
    paint();if(manual)moment(saved.step)
   }else if(hash==='#mix')compareDemo();
   else move(hash==='#story'?start:0,!wasWorking)
  }
  if(!reduced.matches&&write&&!document.startViewTransition)frame.animate([{opacity:.75,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})
 }
 document.addEventListener('framebrief:language',()=>{
  examples=en?english:chinese;
  if(example){
   files=examples[active][1];
   chat=examples[active][2]
  }
  const translated=arrange(briefIds(files,photos),chat);
  records=translated.map((r,i)=>records[i]?.manual?records[i]:Object.assign(records[i]||{},r));
  for(const r of records)if(r.chosen)r.job=describe(r.chosen.edit);
  linkPhotos();galleries();
  if(!grouping().length)tab='all';
  if(!grouping().includes(records[selected]))selected=records.indexOf(grouping()[0]);
  render();
  const position=step;
  scene(sample);
  if(position>=0)moment(position)
 });
 projects(()=>({
  active,records,selected,tab,edited,example,chat,files,draft,photos,desk:captureDesk(),workspace:!overview()
 }),async data=>{
  if(!data?.desk)throw Error('Missing project');
  if(!overview())route('#home');
  ({active,records,selected,tab,edited,example,chat,files,draft,photos}=data);
  sample=active;linkPhotos();render();
  $('inputPanel').onclose();
  experiment.hidden=true;
  await resumeDesk(data.desk);
  const url=new URL(location.href);url.hash=data.workspace?'workspace':'home';
  history.replaceState(null,'',url);
  if(data.workspace)route('#workspace');
  else scene(sample)
 },stopShow);
 history.scrollRestoration='manual';
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  const goto=a.hash;
  if(goto==='#workspace'&&!experiment.hidden){
   experiment.requestSubmit();
   if(!experiment.hidden)return
  }
  if(location.hash!==goto)history.pushState(null,'',goto);
  const returning=goto==='#story'&&!overview();
  const next=()=>{if(location.hash===goto)route(goto,returning)};
  if((returning||goto==='#workspace'&&overview())&&document.startViewTransition&&!reduced.matches){
   const r=(returning?$('scene'):finder).getBoundingClientRect();
   document.documentElement.classList.toggle('glide',!keep()&&r.top<innerHeight&&r.bottom>60);
   const transition=document.startViewTransition(next);
   transition.finished.finally(()=>document.documentElement.classList.remove('glide'));
  }else next()
 });
 addEventListener('popstate',()=>route(location.hash,location.hash!=='#workspace'));
 route(location.hash)
})();
