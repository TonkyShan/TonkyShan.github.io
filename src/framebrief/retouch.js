import {t} from './i18n.js';
import {cropArea,renderPhoto} from './photo.js';
import {readImage} from './batch.js';
import {surface,matchPatch,brush,composite,layerTitle} from './layers.js';

const $=id=>document.getElementById(id);
function scaled(image,max){
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,k=Math.min(1,max/Math.max(w,h));
 const c=surface(w*k,h*k);c.getContext('2d',{willReadFrequently:max===360}).drawImage(image,0,0,c.width,c.height);return c
}
export function retouch(still,edit,apply){
 const dialog=$('tools');
 dialog.innerHTML='<div class="dialogTop"><h2>'+t('局部修图','Retouch')+'</h2><button id="dismissTools" aria-label="'+t('关闭','Close')+'">×</button></div>'+
  '<div class="toolGrid"><div id="paintArea"><i id="brushCursor" hidden></i></div><div class="settings">'+
  '<div class="modes" id="toolModes"><button data-tool="heal">'+t('消除','Heal')+'</button><button data-tool="light">'+t('局部曝光','Exposure')+'</button><button data-tool="background">'+t('换背景','Background')+'</button></div>'+
  '<p id="howTo"></p><div id="backOptions" hidden><div class="toolRow"><input id="colorFill" type="color" value="#dee3e8" aria-label="'+t('背景颜色','Background color')+'"><input id="backFile" type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif"><button id="pickBack">'+t('选背景照片','Choose photo')+'</button></div>'+
  '<div class="toolRow"><button id="removeMask">'+t('擦除背景','Erase')+'</button><button id="restoreMask">'+t('恢复主体','Restore')+'</button></div></div>'+
  '<label id="power">'+t('曝光','Exposure')+'<input id="ev" type="range" min="-1.5" max="1.5" step=".1" value=".5"><output></output></label>'+
  '<label>'+t('笔刷','Brush')+'<input id="brushSize" type="range" min="1" max="28" value="7"><output></output></label>'+
  '<div class="toolRow"><button id="undoStroke">'+t('撤回一笔','Undo stroke')+'</button><button id="showBase">'+t('修改前','Before')+'</button></div>'+
  '<small id="toolMsg" role="status"></small><button id="manualBrush" hidden>'+t('改用手动','Brush manually')+'</button><button id="keepTool" class="paper">'+t('生成新版本','Create version')+'</button></div></div>';
 const source=surface(1,1);
 renderPhoto(source,still,edit);
 const preview=scaled(source,1440),proxy=scaled(source,360),canvas=surface(preview.width,preview.height);
 source.width=0;
 $('paintArea').append(canvas);canvas.id='paint';
 const ctx=canvas.getContext('2d'),rect=cropArea(edit,still.naturalWidth,still.naturalHeight);
 const layers={heal:{type:'heal',rect,strokes:[]},light:{type:'light',rect,strokes:[],ev:.5},
  background:{type:'background',rect,strokes:[],color:$('colorFill').value}};
 let layer,stroke,worker,restore=false,before=false,busy=false,warning='',manualMask=false;
 let loaded=0;
 const size=$('brushSize'),ev=$('ev'),bg=layers.background;
 function progress(){
  const percent=Math.min(100,Math.floor(loaded*100/(11210254+4574861)));
  $('toolMsg').textContent=percent===100?t('正在识别主体…','Finding the subject…'):
   t('载入本机抠图模型 ','Loading model ')+percent+'% · 16 MB'
 }
 function redraw(){
  const hasEffect=layer===bg?!!bg.mask&&(!manualMask||bg.strokes.length):layer.strokes.length>0&&layer.ev!==0;
  $('showBase').setAttribute('aria-pressed',before);
  $('showBase').textContent=before?t('查看效果','After'):t('修改前','Before');
  $('showBase').disabled=!hasEffect;
  $('undoStroke').disabled=!layer.strokes.length;
  $('keepTool').disabled=!hasEffect||before||busy;
  $('keepTool').textContent=hasEffect?t('应用','Apply ')+layerTitle(layer)+' →':t('生成新版本','Create version');
  $('removeMask').setAttribute('aria-pressed',!restore);
  $('restoreMask').setAttribute('aria-pressed',restore);
  $('manualBrush').hidden=layer!==bg||!!bg.mask;
  if(!$('manualBrush').hidden)progress();
  else $('toolMsg').textContent=warning||(layer===bg&&manualMask?t('请手动涂抹需要替换的背景。','Brush away the background manually.'):'');
  ev.nextElementSibling.textContent=ev.value+' EV';
  size.nextElementSibling.textContent=size.value+'%';
  ctx.drawImage(preview,0,0);
  if(hasEffect&&!before)composite(ctx,layer,rect)
 }
 function detect(){
  const input=surface(320,320).getContext('2d');
  input.drawImage(still,...rect,0,0,320,320);
  const done=mask=>{
   worker?.terminate();worker=null;
   manualMask=!mask;
   bg.mask=mask||new Uint8ClampedArray(320*320).fill(255);
   redraw()
  };
  try{
   worker=new Worker('/framebrief/ai/subject.js?v=2');
   $('manualBrush').onclick=()=>done(null);
   worker.onmessage=e=>{
    if(e.data?.loaded){
     loaded=e.data.loaded;
     if(layer===bg)progress()
    }else done(e.data)
   };
   worker.onerror=()=>done(null);
   const data=input.getImageData(0,0,320,320).data;
   worker.postMessage(data,[data.buffer])
  }catch{done(null)}
 }
 function select(type){
  layer=layers[type];before=false;warning='';
  for(const b of $('toolModes').children)b.setAttribute('aria-pressed',b.dataset.tool===type);
  $('backOptions').hidden=layer!==bg;$('power').hidden=type!=='light';
  $('howTo').textContent=type==='heal'?t('用一笔盖住小路人或杂物。松开后自动匹配附近的纹理，复杂背景可分次修补。','Cover one small distraction per stroke. Release to patch from nearby textures.'):
   type==='light'?t('涂抹要调整的区域。向左调暗，向右提亮。多笔重叠会叠加效果。','Paint an area, then adjust its exposure. Overlapping strokes build up.'):
   t('自动保留主体，选择纯色或背景照片。用笔刷修正边缘。','Keep the subject against a color or another photo. Brush to refine edges.');
  if(layer===bg&&!bg.mask&&!worker)detect();
  redraw()
 }
 for(const b of $('toolModes').children)b.onclick=()=>select(b.dataset.tool);
 $('undoStroke').onclick=()=>{layer.strokes.pop();before=false;warning='';redraw()};
 $('showBase').onclick=()=>{before=!before;redraw()};
 ev.oninput=()=>{layer.ev=+ev.value;before=false;redraw()};
 size.oninput=()=>size.nextElementSibling.textContent=size.value+'%';
 $('restoreMask').onclick=()=>{restore=true;redraw()};
 $('removeMask').onclick=()=>{restore=false;redraw()};
 $('colorFill').oninput=e=>{bg.color=e.target.value;delete bg.image;before=false;redraw()};
 $('pickBack').onclick=()=>$('backFile').click();
 $('backFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  busy=true;redraw();
  try{
   const image=await readImage(file,img=>{
    const c=scaled(img,2560);return c.getContext('2d').getImageData(0,0,c.width,c.height)
   });
   if(canvas.isConnected){bg.image=image;before=false;warning=''}
  }catch{warning=t('无法读取背景照片。','Could not read that photo.')}
  finally{busy=false;if(canvas.isConnected)redraw()}
 };
 function draw(e){
  const box=canvas.getBoundingClientRect(),unit=x=>Math.min(1,Math.max(0,x));
  stroke.points.push([unit((e.clientX-box.left)/box.width),unit((e.clientY-box.top)/box.height)]);
  brush(ctx,{...stroke,points:stroke.points.slice(-2)},canvas.width,canvas.height,'#ffbf79aa')
 }
 canvas.onpointerdown=e=>{
  if(stroke||before||e.button!==0||layer===bg&&!bg.mask)return;
  canvas.setPointerCapture(e.pointerId);
  stroke={size:+size.value/100,points:[],restore};warning='';draw(e)
 };
 const cursor=$('brushCursor');
 canvas.onpointermove=e=>{
  if(e.pointerType==='mouse'){
   const area=$('paintArea').getBoundingClientRect();
   cursor.hidden=before;
   Object.assign(cursor.style,{left:e.clientX-area.left+'px',top:e.clientY-area.top+'px',width:Math.min(canvas.clientWidth,canvas.clientHeight)*size.value/100+'px'})
  }
  if(stroke&&canvas.hasPointerCapture(e.pointerId))draw(e)
 };
 canvas.onpointerleave=()=>cursor.hidden=true;
 canvas.onpointerup=e=>{
  if(!stroke||!canvas.hasPointerCapture(e.pointerId))return;
  if(layer.type==='heal')stroke.offset=matchPatch(proxy,stroke);
  if(layer.type==='heal'&&!stroke.offset)warning=t('周围空间不足，请缩小选区。','Not enough nearby texture. Try a smaller area.');
  else layer.strokes.push(stroke);
  stroke=null;redraw()
 };
 canvas.onpointercancel=()=>{stroke=null;redraw()};
 $('keepTool').onclick=()=>{
  dialog.close();apply(layerTitle(layer),{...edit,layers:[...(edit.layers||[]),layer]})
 };
 $('dismissTools').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  worker?.terminate();dialog.replaceChildren();dialog.onclose=null;
  canvas.width=preview.width=0
 };
 select('heal');dialog.showModal()
}
