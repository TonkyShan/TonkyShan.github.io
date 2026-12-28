import { arrange } from './parser.js';
import examples from './examples.json';

const $=id=>document.getElementById(id);
const number=i=>String(i+1).padStart(2,'0');
const stages={ready:'可交接',hold:'待确认',off:'不修改'};
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let active=0,records=[],selected=0,tab='all',edited=false,example=true,editing=-1,token;
let chat='',files='',fresh=false,ratio='',draft=null;
function toast(t){
 (document.querySelector('dialog[open]')||document.body).append($('toast'));
 $('toast').textContent=t;$('toast').hidden=false;clearTimeout(token);token=setTimeout(()=>$('toast').hidden=true,2200)
}
const cropQuestion='保留横版，还是裁成方形？';
const grading={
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
 return source.map(s=>'<p><time>'+stamp(s)+'</time>'+esc(message(s))+'</p>').join('')||'<p>未找到对应的原话。</p>'
}
function load(list,text,isExample,result=arrange(list,text)){
 files=list;chat=text;example=isExample;edited=false;tab='all';draft=null;
 records=result;
 if(example){
  const links=[[6,7,0,8],[1],[2],[null,null,3],[4],[5]][active];
  records.forEach((r,i)=>{
   r.image=links[i];
   if(r.image===0&&r.question==='请确认「KAI_023 裁成方形还是保留横版？」是否为最终要求。')r.question=cropQuestion
  })
 }
 selected=Math.max(0,records.findIndex(t=>t.state==='hold'));render()
}
function exampleLoad(){load(examples[active][1],examples[active][2],true)}
function discard(){return !(edited||!example||draft)||confirm('替换这份交接单？还没导出的修改会丢失。')}
$('strip').innerHTML=examples.map(([name],i)=>
 '<button class="sample" data-img="'+i+'" title="'+name+'" aria-label="查看'+name+'"><span class="photo"></span></button>').join('');
$('cases').innerHTML=examples.map(([name],i)=>
 '<button data-case="'+i+'">'+thumb(i)+name+'</button>').join('');
$('projects').onclick=()=>$('library').showModal();
$('cases').onclick=e=>{
 const b=e.target.closest('[data-case]');if(!b||!discard())return;
 active=+b.dataset.case;exampleLoad();$('library').close()
};
function countLines(text){return text.split('\n').filter(x=>x.trim()).length}
function compose(create){
 if(draft&&draft.create!==create){
  if(!confirm('切换输入会放弃未整理的草稿，继续吗？'))return;
  draft=null
 }
 fresh=create;
 $('inputTitle').textContent=create?'新建交接单':'客户消息';
 $('chat').value=draft?.create===create?draft.chat:create?'':chat;
 $('files').value=draft?.create===create?draft.files:create?'':files;
 $('draftCount').textContent=countLines($('chat').value)+' 条';
 $('inputError').hidden=true;$('inputPanel').showModal();$('chat').focus()
}
$('newBrief').onclick=()=>compose(true);
$('fold').onclick=()=>compose(false);
function remember(){
 const text=$('chat').value,list=$('files').value;
 $('draftCount').textContent=countLines(text)+' 条';$('inputError').hidden=true;
 draft=(fresh?!text&&!list:text===chat&&list===files)?null:{create:fresh,chat:text,files:list}
}
$('chat').oninput=$('files').oninput=remember;
$('reset').onclick=()=>{
 if(($('chat').value||$('files').value)&&!confirm('清空编辑框里的消息和编号？已整理的清单不会改变。'))return;
 $('chat').value=$('files').value='';remember();$('chat').focus()
};
$('inputPanel').onclose=()=>{
 $('fold').classList.toggle('modified',draft?.create===false);
 $('newBrief').classList.toggle('modified',draft?.create===true)
};
$('go').onclick=()=>{
 const text=$('chat').value,list=$('files').value;
 const result=arrange(list,text);
 if(!text.trim()||!result.length){
  $('inputError').textContent='请填写客户消息，包含照片编号和修改要求。';$('inputError').hidden=false;$('chat').focus();return
 }
 if((edited||fresh&&!example)&&!confirm('整理后会替换当前清单及手动核对结果，继续吗？'))return;
 load(list,text,example&&!fresh&&text===examples[active][2]&&list===examples[active][1],result);
 $('inputPanel').close();window.scrollTo(0,0)
};
function centerRow(){
 const rail=$('rows'),row=rail.querySelector('[aria-pressed=true]');
 if(row&&rail.clientWidth)rail.scrollLeft+=row.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-row.offsetWidth)/2
}
function render(){
 const r=records[selected];ratio='';
 $('sheet-heading').textContent=example?examples[active][0]:'修图交接单';
 $('sampleFlag').hidden=!example;
 $('linecount').textContent=countLines(chat);
 $('tabs').innerHTML=Object.entries({all:'全部',hold:'待确认',ready:'可交接',off:'不修改'}).map(([key,name])=>{
  const n=key==='all'?records.length:records.filter(t=>t.state===key).length;
  return '<button data-view="'+key+'" aria-pressed="'+(key===tab)+'" '+(!n?'disabled':'')+'>'+name+' <span>'+n+'</span></button>'
 }).join('');
 $('ask').hidden=pending().length<2;
 $('rows').innerHTML=grouping().map(t=>'<button class="card" data-no="'+records.indexOf(t)+'" aria-pressed="'+(t===r)+'">'+
  (t.image!=null?thumb(t.image):'<span class="fileNo">'+number(records.indexOf(t))+'</span>')+
  '<span class="fileMeta"><b>'+esc(t.id)+'</b><span class="tag '+t.state+'">'+stages[t.state]+'</span></span></button>').join('');
 centerRow();
 const hold=r.state==='hold',picture=r.image!=null;
 const crop=hold&&picture&&r.question===cropQuestion;
 const filters=picture&&(!hold||crop)?r.job.split('；').map(j=>grading[j]?.[0]).filter(Boolean):[];
 $('sheet').style.setProperty('--workGrade',filters.join(' ')||'none');
 $('scene').hidden=!picture;$('transcript').hidden=picture;$('zoomProof').hidden=!picture;
 $('scene').dataset.img=picture?r.image:'';$('aspect').dataset.img=picture?r.image:'';
 $('scene').classList.toggle('cropped',!hold&&r.job.includes('裁成正方形'));
 $('transcript').innerHTML='<h3>客户原话</h3>'+quoteHTML(r.source);
 $('frameFile').textContent=r.id;$('imageState').textContent=picture?(filters.length||$('scene').classList.contains('cropped')?'效果预览':'参考原片'):'';
 $('stateFlag').className='tag '+r.state;$('stateFlag').textContent=stages[r.state]+(r.manual?' · 已核对':'');
 $('stamp').textContent=stamp(r.source.at(-1));
 $('instruction').textContent=hold?r.question:r.job;
 $('constraint').textContent=crop?'点选构图看效果，收到客户回复后再确认。':hold?'这张照片暂不处理。收到回复后，请核对要求。':r.limit;
 $('constraint').hidden=!$('constraint').textContent;
 $('aspect').hidden=!crop;$('accept').parentElement.hidden=!hold;
 for(const b of $('aspect').children)b.setAttribute('aria-pressed','false');
 $('accept').disabled=crop;$('accept').textContent=crop?'确认构图':'核对回复';
 $('manual').hidden=hold&&!crop;
 $('sources').open=!hold&&picture;
 $('sourceCount').textContent=picture?'客户原话 '+r.source.length:'修改记录';
 $('diffCount').textContent=r.changes.length?r.changes.length+' 次变更':'';
 $('sources').hidden=!picture&&!r.changes.length;
 $('history').innerHTML=(picture?quoteHTML(r.source):'')+(r.changes.length?'<div class="changes">历史变更，仅供核对<br>'+r.changes.map(esc).join('<br>')+'</div>':'');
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
 $('imageState').textContent=square?'方形预览':'横版预览';
 $('accept').disabled=false;$('accept').textContent=square?'确认方形':'确认横版'
};
function enlarge(on){
 $('workImage').classList.toggle('enlarged',on);
 $('zoomProof').setAttribute('aria-label',on?'退出放大':'放大查看构图');
 $('zoomProof').title=$('zoomProof').getAttribute('aria-label')
}
$('zoomProof').onclick=()=>enlarge(!$('workImage').classList.contains('enlarged'));
addEventListener('keydown',e=>{if(e.key==='Escape')enlarge(false)});
function checkRow(){
 editing=selected;const r=records[editing];
 $('phase').value=r.state;$('eid').value=r.id;$('ejob').value=r.job.startsWith('先暂停')?'':r.job;$('elim').value=r.limit;$('eq').value=r.question;
 $('evidence').textContent=r.source.join('\n')||'暂无对应原话';$('err').hidden=true;
 $('phase').onchange();$('edit').showModal()
}
$('manual').onclick=checkRow;
$('accept').onclick=()=>{
 if(!ratio){checkRow();return}
 const r=records[selected],square=ratio==='square';
 const job=[...r.job.split('；').filter(x=>!x.startsWith('先暂停')&&x!=='裁成正方形'),square?'裁成正方形':'保留横版，不裁切'].filter(Boolean).join('；');
 saveReview(selected,{id:r.id,state:'ready',job,limit:r.limit.split('；').filter(t=>!t.includes('不裁切')).join('；'),question:''})
};
function saveReview(i,fields){
 const r=records[i];
 r.changes.push('人工核对 · '+r.id+' '+stages[r.state]+' → '+fields.id+' '+stages[fields.state]);
 Object.assign(r,fields,{manual:true});edited=true;
 if(tab!=='all'&&!grouping().length)tab='all';
 const next=grouping().find(t=>t.state==='hold'&&t!==r);
 selected=records.indexOf(next|| (grouping().includes(r)?r:grouping()[0]));
 render();toast('核对已保存'+(next?'，已切换到下一项':''))
}
$('about').onclick=()=>$('help').showModal();
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('publish').onclick=()=>{
 $('deliverText').textContent=output();
 $('warning').textContent=(draft?'有未整理的输入，以下为上次整理的清单。':'')+(pending().length?pending().length+' 张待确认，已单独列出，暂不执行。':'已包含全部分组，未附原话记录。');
 $('delivery').showModal()
};
$('query').onclick=()=>{const r=records[selected];copy(r.question===cropQuestion?r.id+' '+r.question:r.question)};
$('phase').onchange=()=>{$('qbox').hidden=$('phase').value!=='hold';$('ejob').required=$('phase').value==='ready'};
$('cancel').onclick=()=>$('edit').close();
$('review').onsubmit=e=>{
 e.preventDefault();const r=records[editing],id=$('eid').value.trim(),job=$('ejob').value.trim(),limit=$('elim').value.trim(),state=$('phase').value,question=state==='hold'?$('eq').value.trim():'';
 const fail=t=>{$('err').textContent=t;$('err').hidden=false};
 if(!id||records.some((x,i)=>i!==editing&&x.id.toLowerCase()===id.toLowerCase()))return fail('请填写唯一的完整文件名。');
 if(state==='ready'&&(/^未定位/.test(id)||!job||/暂停|不再修改|取消处理/.test(job)))return fail('请先填写确定的文件名和实际执行要求。');
 if(state==='hold'&&!question)return fail('请写明需要确认的内容。');
 const actual=state==='off'?'保持原样，不执行修改':job;
 $('edit').close();saveReview(editing,{id,job:actual,limit,question,state})
};
function output(){
 let out=['摄影交接单'+(example?' · 虚构示例':''),'仅处理「可交接」组，修图前请核对原片和保留项。'];
 for(const key of ['ready','hold','off']){
  const group=records.filter(t=>t.state===key);if(!group.length)continue;
  out.push('','【'+stages[key]+'】'+(key==='hold'?' 以下文件先不处理':''));
  for(const r of group)out.push(r.id+' ｜ '+(key==='hold'?r.question:r.job)+(r.limit?' ｜ '+r.limit:'')+(r.manual?' ｜ 人工核对':''))
 }
 return out.join('\n')
}
async function copy(t){
 try{await navigator.clipboard.writeText(t);toast('已复制')}catch{
 const el=document.createElement('textarea');(document.querySelector('dialog[open]')||document.body).append(el);el.value=t;el.select();let ok=false;
 try{ok=document.execCommand('copy')}catch{}el.remove();if(ok)toast('已复制');else prompt('请手动复制以下内容',t)
 }}
$('copy').onclick=()=>copy(output());
$('ask').onclick=()=>copy([...new Set(records.filter(t=>t.state==='hold').map(t=>t.question))].join('\n'));
$('save').onclick=()=>{const blob=new Blob(['\ufeff'+output()],{type:'text/plain;charset=utf-8'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='FrameBrief-摄影交接单.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)};

exampleLoad();

const {layoutDesk,stopShow}=(()=>{
 const stage=$('stage'),home=$('home'),wall=$('wall'),plate=$('plate'),look=$('look'),still=$('still');
 const intro=stage.querySelector('.coverTitle'),panel=$('decisions'),rack=stage.querySelector('.rack');
 const reel=$('scrub'),curtain=$('curtain'),control=curtain.querySelector('input'),list=$('versions');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)'), mobile=matchMedia('(max-width:780px),(max-aspect-ratio:9/11)');
 const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),mix=(a,b,t)=>a+(b-a)*t;
 const base={brightness:0,temp:0,mode:'color',square:false};
 const demo=[
  {time:'07:32',title:'原片',words:'冈仁波齐，日出。',edit:base},
  {time:'07:36',title:'黑白',words:'先试一版黑白。',edit:{...base,mode:'mono'}},
  {time:'07:41',title:'局部留色',words:'把山顶那抹金色留住。',edit:{...base,mode:'spot',rgb:[246,180,106]}},
  {time:'07:46',title:'暖调',words:'恢复彩色，再暖一点。',edit:{...base,temp:1}},
  {time:'07:50',title:'方形封面',words:'这版好，裁一张方形封面。',edit:{...base,temp:1,square:true}}
 ];
 const mountainURL=still.src;
 const credit=()=>'冈仁波齐 · Weichao Deng';
 let versions=demo.slice(),current=0,opened='',fileURL='',timer=0,noticeTimer,zoom=false,panX=0,panY=0,focus=false,drag=null;
 let picking=false,comparison=false,ready=false,travel=0,interval=1,at=0,manual=false,prevY=-1,frame=0;
 let w=3840,h=2366,fit;
 const note=text=>{
  clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').hidden=false;
  noticeTimer=setTimeout(()=>$('notice').hidden=true,3200)
 };
 const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
 const selected=()=>versions[current];
 function crop(edit){
  const side=Math.min(w,h);
  return edit.square?[Math.round((w-side)*(opened ? .5 : .85)),Math.round((h-side)*.5),side,side]:[0,0,w,h]
 }
 function pixels(image,edit){
  const d=image.data,light=Math.pow(2,edit.brightness*.32),rGain=light*(1+.13*edit.temp),bGain=light*(1-.18*edit.temp);
  const spot=edit.mode==='spot',mono=edit.mode==='mono';
  const [x,y,z]=edit.rgb||[0,0,0],dx=x-y,dy=z-y,len=Math.hypot(dx,dy)||1;
  const sat=1-Math.min(x,y,z)/(Math.max(x,y,z)||1);
  for(let i=0;i<d.length;i+=4){
   const r=d[i],g=d[i+1],b=d[i+2],gray=r*.24+g*.66+b*.10;
   let amount=mono?0:1;
   if(spot){
    const a=r-g,c=b-g,mag=Math.sqrt(a*a+c*c)||1;
    const align=(a*dx+c*dy)/(len*mag);
    const saturation=1-Math.min(r,g,b)/(Math.max(r,g,b)||1);
    amount=clamp((align-.957)*30,0,1)*Math.min(1,mag/42)*clamp((saturation-sat+.27)*6,0,1)
   }
   d[i]=(gray+(r-gray)*amount)*rGain;
   d[i+1]=(gray+(g-gray)*amount)*light;
   d[i+2]=(gray+(b-gray)*amount)*bGain
  }
 }
 function render(target,edit,full=false){
  const [x,y,width,height]=crop(edit),k=full?1:Math.min(1,2160/Math.max(width,height));
  target.width=Math.round(width*k);target.height=Math.round(height*k);
  const ctx=target.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#080809';ctx.fillRect(0,0,target.width,target.height);
  ctx.drawImage(still,x,y,width,height,0,0,target.width,target.height);
  if(edit.mode==='color'&&!edit.brightness&&!edit.temp)return;
  for(let top=0;top<target.height;top+=384){
   const img=ctx.getImageData(0,top,target.width,Math.min(384,target.height-top));
   pixels(img,edit);ctx.putImageData(img,0,top)
  }
 }
 function describe(e){
  return [e.mode==='mono'?'黑白':e.mode==='spot'?'仅保留 '+hex(e.rgb)+' 相近颜色':'彩色',e.temp>0?'暖调':e.temp<0?'冷调':'原色温',
   e.brightness?'曝光 '+(e.brightness*.32).toFixed(2)+' EV':'原曝光',e.square?'正方形裁切':'保留原构图'].join(' · ')
 }
 function updateVersions(){
  list.replaceChildren(...versions.map((v,i)=>{
   const b=document.createElement('button'),time=document.createElement('time'),message=document.createElement('span'),dot=document.createElement('i');
   time.textContent=v.time;message.textContent=v.words;
   if(v.edit.mode==='spot')dot.style.setProperty('--sampleColor',hex(v.edit.rgb));
   b.title=(v.parent!=null?'基于 V'+number(v.parent)+' · ':'')+describe(v.edit);b.append(time,message,dot);b.onclick=()=>go(i);return b
  }));
  reel.max=Math.max(1,versions.length-1);reel.disabled=versions.length===1;
  $('roll').disabled=$('runShow').disabled=versions.length===1;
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
  $('restoreShot').hidden=!opened;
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
  $('roll').title='播放修改过程';
  $('roll').setAttribute('aria-label',$('roll').title);
  $('roll').querySelector('path').setAttribute('d','M6 3v18l15-9z')
 }
 function play(){
  if(timer){stopShow();return}
  if(versions.length===1)return;
  if(at<1)enterDesk();else if(current===versions.length-1)jump(0);
  $('roll').title='暂停回放';$('roll').setAttribute('aria-label',$('roll').title);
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
  $('isolate').title=on?'退出全屏':'全屏看图';
  $('isolate').setAttribute('aria-label',$('isolate').title);
  $('isolate').querySelector('path').setAttribute('d',on?'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
  if(!on){const version=current;layoutDesk();jump(version)}
  measurePhoto()
 }
 $('isolate').onclick=()=>isolate(!focus);
 function setPicker(on){
  picking=on;stage.classList.toggle('picking',on);$('eye').setAttribute('aria-pressed',on);
  $('chip').hidden=true;
  if(on){setCompare(false);look.style.opacity=0;note('点选原片中想保留的颜色')}else look.style.opacity=''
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
  if(Math.max(...rgb)-Math.min(...rgb)<18){note('这里接近灰色，试试颜色更鲜明的地方');return}
  append('只保留 '+hex(rgb)+' 附近的颜色。','局部留色',{...selected().edit,temp:0,mode:'spot',rgb})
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
 function append(words,title,edit){
  stopShow();
  const time=new Date().toTimeString().slice(0,5);
  const parent=current;
  versions.push({time,words,title,edit,parent});
  updateVersions();layoutDesk();jump(versions.length-1);
  note('已添加版本 '+number(current)+'，基于 '+number(parent))
 }
 function adjust(words){
  const v=selected().edit,edit={...v};
  let title='';
  const parts=words.replace(/[。！!]/g,'').trim().split(/[，,、；;]|然后|并且/);
  for(const p of parts){
   const s=p.trim().replace(/^(请|把画面|帮我|再|改成|改为|稍微|整体|想要|给我)+/,'').replace(/(吧|就好|就行)$/,'');
   if(/^(返回原片|原图|恢复原片|原片)$/.test(s)){Object.assign(edit,base);title='原片'}
   else if(/^(黑白|转黑白|转成黑白|黑白版|去色|黑白的)$/.test(s)){edit.mode='mono';edit.temp=0;title='黑白'}
   else if(/^(保留|改回|恢复|还原|不要黑白，?)?彩色$|^不要黑白$/.test(s)){edit.mode='color';title='彩色'}
   else if(/^(调暖|暖|暖色|偏暖|温暖)(些|点|一点|一些)?$/.test(s)){edit.temp=1;title='暖调'}
   else if(/^(调冷|冷|冷色|偏冷)(些|点|一点|一些)?$/.test(s)){edit.temp=-1;title='冷调'}
   else if(/^(压暗|调暗|暗|降低曝光)(些|点|一点|一些)?$/.test(s)){edit.brightness=Math.max(-5,edit.brightness-1);title='压暗'}
   else if(/^(提亮|调亮|亮|增加曝光)(些|点|一点|一些)?$/.test(s)){edit.brightness=Math.min(5,edit.brightness+1);title='提亮'}
   else if(/^(方形|正方形|1:1|裁方形|裁成方形|裁正方形|裁成正方形|裁方|方形裁切)$/.test(s)){edit.square=true;title='方形'}
   else if(/^(不裁|不裁了|不裁剪|不要裁|原构图|保留原构图|取消裁切)$/.test(s)){edit.square=false;title='原构图'}
   else if(/^(只留|保留|只保留)(红|蓝|绿|黄)色?$/.test(s)){
    edit.rgb=({红:[200,10,5],蓝:[35,78,210],绿:[0,180,40],黄:[248,211,0]})[s.match(/[红蓝绿黄]/)[0]];
    edit.mode='spot';edit.temp=0;title='局部留色'
   }else{note('这句还无法预览。试试“提亮一点，冷一点”，也可以点取色。');return}
  }
  if(describe(edit)===describe(v)){note('当前版本已经是这个效果了');return}
  append(words,title,edit);$('direction').value=''
 }
 $('gradeForm').onsubmit=e=>{e.preventDefault();adjust($('direction').value.trim())};
 $('direction').onfocus=stopShow;
 $('shortcuts').onclick=e=>{if(e.target.closest('button'))adjust(e.target.textContent)};
 const downloadName=()=>(opened.replace(/\.[^.]+$/,'')||'FrameBrief-Kailash')+'-V'+number(current);
 function download(blob,extension,name=downloadName()){
  if(!blob){note('导出失败，试试较小的照片');return}
  const a=document.createElement('a');
  a.download=name+extension;
  a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 }
 $('savePhoto').onclick=()=>{
  stopShow();
  const canvas=document.createElement('canvas'),name=downloadName();
  render(canvas,selected().edit,true);canvas.toBlob(blob=>download(blob,'.jpg',name),'image/jpeg',.96)
 };
 $('saveNotes').onclick=()=>{
  stopShow();
  const v=selected(),[x,y,width,height]=crop(v.edit);
  const summary=['FrameBrief · 照片交接单',opened||credit(),'选定版本 V'+number(current)+'　'+v.time,'','按此版本处理',describe(v.edit),
    '成片尺寸 '+width+' × '+height+' px',v.edit.square?'裁切左上角 ('+x+', '+y+')':'','保留原片，另存副本。'];
  download(new Blob(['\ufeff'+summary.join('\n')],{type:'text/plain;charset=utf-8'}),'.txt')
 };
 function loadPhoto(){
  w=still.naturalWidth;h=still.naturalHeight;ready=true;
  stage.classList.toggle('mountain',!opened);
  still.alt=opened||credit();
  $('savePhoto').disabled=false;
  updateVersions();display(0,true);layoutDesk()
 }
 async function useFile(file){
  stopShow();
  if(file&&!/^image\/(jpeg|png|webp|avif)$/.test(file.type)){note('请使用 JPG、PNG、WebP 或 AVIF 照片');return}
  const url=file?URL.createObjectURL(file):mountainURL;
  const image=new Image();image.src=url;
  try{await image.decode()}catch{if(file)URL.revokeObjectURL(url);note('这张照片无法读取，请换一张');return}
  if((opened&&versions.length>1||!opened&&versions.length>demo.length)&&!confirm('更换照片会清除当前暗房修改记录。继续更换吗？')){
   if(file)URL.revokeObjectURL(url);return
  }
  if(fileURL)URL.revokeObjectURL(fileURL);
  opened=file?.name||'';fileURL=file?url:'';
  versions=file?[{time:new Date().toTimeString().slice(0,5),title:'原片',words:'导入原片',edit:base}]:demo.slice();
  ready=false;still.src=url;still.alt=opened||credit();
  await still.decode();loadPhoto();
  go(0)
 }
 for(const b of document.querySelectorAll('.import'))b.onclick=()=>$('importFile').click();
 $('importFile').onchange=e=>{if(e.target.files[0])useFile(e.target.files[0]);e.target.value=''};
 $('restoreShot').onclick=()=>useFile(null);
 document.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();
  if(document.body.classList.contains('overview')&&!focus)$('fileDrop').hidden=false
 });
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('fileDrop').hidden=true});
 document.addEventListener('drop',e=>{
  e.preventDefault();
  if($('fileDrop').hidden)return;
  $('fileDrop').hidden=true;if(e.dataTransfer.files.length)useFile(e.dataTransfer.files[0])
 });
 updateVersions();display(0,true);layoutDesk();
 if(still.complete&&still.naturalWidth)loadPhoto();else still.decode().then(loadPhoto);
 return {layoutDesk,stopShow}
})();

(()=>{
 const $q=s=>document.querySelector(s),overview=()=>document.body.classList.contains('overview');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const frame=$q('.framebrief'),track=$q('.track'),finder=$('viewfinder'),strip=$('strip');
 const movie=$('movie'),video=movie.querySelector('video');
 let sample=0,step=-1,lines=[],start=0,last=0,manual=false,saved=null,waiting=false;
 const keep=()=>edited||!!draft||!example;
const baseChats=examples.map(x=>x[2]);
 const experiment=$('experiment'),phrase=$('phrase');
 let timer;
 function editPhrase(on){
  clearTimeout(timer);
  if(!on&&!experiment.hidden&&step!==-1){step=-1;moment(2)}
  experiment.hidden=!on;$('rewrite').hidden=on||keep();
  $q('.fullBrief').firstChild.textContent=keep()?'返回正在编辑的清单 ':on?'应用并核对清单 ':'核对完整清单 ';
  if(on){
   phrase.setCustomValidity('');manual=true;showEffect();moment(2);
   experiment.querySelector('label').textContent=prefix();
   phrase.value=lines[2].slice(prefix().length);
   const options=[['改回彩色','改为暖调','改成黑白'],['去掉右侧路人','改成黑白','改为压暗'],['改成暖一点','改成黑白','改为提亮'],['改为压暗','改成黑白','调暖'],['保留横版','改回彩色','提亮'],['改成冷一点','改成黑白','改为提亮']][sample];
   phrase.placeholder='比如，'+options[0];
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
 $('resetPhrase').onclick=()=>revise(baseChats[sample]);
 phrase.oninput=e=>{
  phrase.setCustomValidity('');clearTimeout(timer);
  showEffect();if(!e.isComposing)timer=setTimeout(()=>moment(2,phrase.value.trim()),190)
 };
 experiment.onsubmit=e=>{
  e.preventDefault();
  const next=phrase.value.trim();
  if(!next){phrase.setCustomValidity('请填写一句反馈。');phrase.reportValidity();return}
  const parts=baseChats[sample].split('\n');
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
  $('effect').textContent=mode==='before'?'原片':effectText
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
   for(const job of row.job.split('；')){
    if(grading[job]){
     filters.push(grading[job][0]);notes.push(grading[job][1])
    }else if(job==='裁成正方形'){square=true;notes.push('方形裁切')}
    else if(sample===1&&/^去掉(右侧|右边|远处)?路人$/.test(job)){
     finder.dataset.person='remove';notes.push('移除路人')
    }else partial=true
   }
   if(sample===1&&/保留(右侧|右边|远处)?路人原样/.test(row.limit)){
    finder.dataset.person='keep';notes.push('保留路人')
   }
  }
  finder.toggleAttribute('data-square',square);
  finder.style.setProperty('--grade',filters.join(' ')||'none');
  if(partial)notes.push(notes.length?'部分仅记录':'仅记录，显示原片');
  effectText=notes.join(' · ')||(row.state==='hold'?'待确认，显示原片':'保持原片');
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
  const parts=row.job.split('；'),job=parts.pop(),other=parts;
  $('filename').textContent=row.id;
  const waitingCrop=sample===0&&!keep()&&records.some(t=>t.question===cropQuestion)&&row.state==='ready';
  $('condition').textContent=draft!==undefined?'试改中':n<lines.length-1?'回看 '+lines[n].slice(0,5):waitingCrop?'构图待确认':row.state==='ready'?'最新要求':stages[row.state];$('condition').className='tag '+(n===lines.length-1&&draft===undefined?(waitingCrop?'hold':row.state):'');
  if(!keep()&&experiment.hidden)$q('.fullBrief').firstChild.textContent=n<lines.length-1?'核对最新清单 ':waitingCrop?'去确认构图 ':'核对完整清单 ';
  say('jobSummary',row.state==='hold'?row.question:job);
  const rest=row.state==='hold'?'':[...other,row.limit].filter(Boolean).join('；');
  $('subjectLine').hidden=!rest;say('boundary',rest);
  $('revisions').textContent=n<lines.length-1?'回到最新':row.changes.length?row.changes.length+' 次变更':'';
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
  $('expand').title=on?'还原样片':'放大查看样片';
  $('expand').setAttribute('aria-label',$('expand').title);
  $('expand').setAttribute('aria-pressed',on);
  measure();if(!on)fitStrip()
 }
 $('expand').onclick=()=>{manual=true;expand(!frame.classList.contains('magnified'))};
 $('guide').onclick=()=>$('help').showModal();
 $('film').onclick=()=>{if(!video.src)video.src='/framebrief/kailash-demo.mp4';movie.showModal();video.play().catch(()=>{})};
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
  last=y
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
   if(overview())saved={scroll:last,sample,step,manual};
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
   scene(sample);layoutDesk();
   if(restore){
    move(hash==='#story'?Math.max(start,saved.scroll):saved.scroll);
    paint();if(manual)moment(saved.step)
   }else move(hash==='#story'?start:0,!wasWorking)
  }
  if(!reduced.matches&&write&&!document.startViewTransition)frame.animate([{opacity:.75,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'})
 }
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
