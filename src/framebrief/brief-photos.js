import {count} from './feedback.js';
import {t} from './i18n.js';
import {base,renderPhoto} from './photo.js';
import {readImage,makePhoto,photoPlan,jpgName,makeJpg,makeArchive} from './batch.js';

const $=id=>document.getElementById(id);

export function attachments(remember,compose){
 const input=$('batchPicker'),form=$('inputPanel'),chat=$('chat');
 let selection=[],generation=0;
 function draw(){
  $('photoCount').textContent=selection.length?t(selection.length+' 张 · 仅在本机',selection.length+' photos · Local only'):'JPG · PNG · WebP · AVIF';
  $('fileList').hidden=!selection.length;
  $('fileList').replaceChildren(...selection.map(({file,thumb},i)=>{
   const item=document.createElement('div'),image=new Image(),name=document.createElement('button'),remove=document.createElement('button');
   image.src=thumb;image.alt='';name.textContent=file.name;name.title=file.name;
   name.onclick=()=>{
    const before=chat.value.slice(0,chat.selectionStart);
    chat.setRangeText((before&&!before.endsWith('\n')?'\n':'')+file.name+' ',chat.selectionStart,chat.selectionEnd,'end');
    remember();chat.focus()
   };
   remove.textContent='×';remove.setAttribute('aria-label',t('移除 ','Remove ')+file.name);
   remove.onclick=()=>{selection.splice(i,1);draw();remember()};
   item.append(image,name,remove);return item
  }));
  const hasFiles=selection.length>0;
  $('files').hidden=$('filesTitle').hidden=hasFiles&&!$('files').value.trim();
  $('importHint').textContent=hasFiles?t('点文件名插入编号，每行一条要求。也可以直接写“全部提亮”。','Tap a filename to insert it, one request per line. Or try “All photos brighter”.'):t('只粘贴脱敏后的客户原话，每条消息一行。','Remove personal details. Use one message per line with the photo ID.');
  chat.placeholder=hasFiles?selection[0].file.name+t(' 提亮一点，冷一点。',' Brighter, cooler.'):t('例如\n10:05 C108 提亮一点。\n10:08 C108 保留横版。','10:05 C108 Make it brighter.\n10:08 C108 Keep the original framing.')
 }
 function busy(on){for(const id of ['choosePhotos','go','reset'])$(id).disabled=on}
 function reset(photos){
  generation++;selection=photos.slice();busy(false);
  $('fileProblem').hidden=true;draw()
 }
 async function add(files){
  if(!files.length||$('go').disabled&&form.open)return;
  if(!form.open&&!compose())return;
  const token=++generation,bad=[];
  busy(true);
  for(const [i,file] of files.entries()){
   $('photoCount').textContent=t('正在读取 ','Reading ')+(i+1)+' / '+files.length;
   try{
    const photo=await makePhoto(file);
    if(token!==generation||!form.open)return;
    selection.push(photo);count('import')
   }catch{bad.push(file.name)}
   if(token!==generation||!form.open)return
  }
  if(selection.length&&chat.dataset.example&&chat.value===chat.dataset.example){
   chat.value=$('files').value=''
  }
  busy(false);draw();remember();
  $('fileProblem').hidden=!bad.length;
  $('fileProblem').textContent=t('无法读取以下文件，请换用 JPG、PNG、WebP 或 AVIF。','Unable to read these files. Use JPG, PNG, WebP or AVIF. ')+bad.join(', ')
 }
 $('choosePhotos').onclick=$('importBatch').onclick=()=>input.click();
 input.onchange=()=>{const files=Array.from(input.files);input.value='';add(files)};
 form.addEventListener('close',()=>{generation++;busy(false)});
 return {reset,add,files:()=>selection.slice()}
}

let proofToken=0;
export function showProof(row,hasPhotos,toast){
 const token=++proofToken,canvas=$('localProof'),original=$('originalView'),state=$('imageState');
 const plan=photoPlan(row);
 canvas.hidden=original.hidden=$('shareRow').hidden=true;
 $('photoActions').hidden=!hasPhotos;
 $('photoNote').hidden=!plan.reason;
 $('photoNote').textContent=plan.reason||'';
 $('localActions').hidden=!plan.exportable&&!plan.refinable&&!(row.photo&&!row.source.length&&row.state==='hold');
 $('singleJpg').hidden=!plan.exportable;
 $('singleJpg').disabled=false;
 $('singleJpg').onclick=async()=>{
  $('singleJpg').disabled=true;
  try{saveBlob(await makeJpg(row),jpgName(row))}
  catch{toast(t('导出失败，试试较小的照片。','Export failed. Try a smaller photo.'))}
  finally{$('singleJpg').disabled=false}
 };
 if(!row.photo)return;
 state.textContent=t('正在读取','Loading');
 canvas.width=canvas.height=0;
 original.setAttribute('aria-pressed','false');original.textContent=t('看原片','Original');
 async function paint(before){
  original.disabled=true;$('shareRow').hidden=true;
  try{
   await readImage(row.photo.file,image=>{
    if(token!==proofToken)return;
    renderPhoto(canvas,image,before?base:plan.edit);
    const effect=!before&&plan.edit!==base;
    canvas.hidden=$('shareRow').hidden=false;
    state.textContent=effect?t('效果预览','Preview'):t('原片','Original');
    original.hidden=plan.edit===base;
    original.setAttribute('aria-pressed',String(before));
    original.textContent=before?t('看效果','Show edit'):t('看原片','Original')
   })
  }catch{
   if(token===proofToken)state.textContent=t('读取失败，请重新导入','Reimport this photo')
  }finally{if(token===proofToken)original.disabled=false}
 }
 original.onclick=()=>paint(original.getAttribute('aria-pressed')!=='true');
 paint(false)
}
function saveBlob(blob,name){
 const a=document.createElement('a');
 a.download=name;a.href=URL.createObjectURL(blob);a.click();count('export');
 setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}

export function bundle(rows,photos){
 const panel=$('bundle'),button=$('saveBatch'),status=$('zipStatus'),skipped=$('skipped'),dialog=$('delivery');
 panel.hidden=!photos.length;
 if(panel.hidden)return;
 const printable=rows.filter(row=>photoPlan(row).exportable);
 const notes=rows.filter(row=>!photoPlan(row).exportable).map(row=>row.id+' · '+photoPlan(row).reason);
 for(const p of photos)if(!rows.some(r=>r.photo===p))notes.push(p.file.name+t(' · 无唯一匹配',' · No unique match'));
 skipped.open=!printable.length;skipped.hidden=!notes.length;
 skipped.querySelector('summary').textContent=t('查看跳过的项目','Review skipped items');
 skipped.querySelector('ul').replaceChildren(...notes.map(text=>{
  const item=document.createElement('li');item.textContent=text;return item
 }));
 button.hidden=!printable.length;
 button.textContent=t('下载 '+printable.length+' 张 JPG · ZIP','Download '+printable.length+' JPGs · ZIP');
 status.className='';
 status.textContent=printable.length?t('只打包符合要求的照片，不含对话和原片。','Edited photos only. No messages or originals.'):t('暂无可以批量导出的照片。','No photos are ready for export.');
 button.onclick=async()=>{
  let current;
  button.disabled=true;status.className='';
  const cancel=new AbortController();
  dialog.addEventListener('close',()=>cancel.abort(),{once:true});
  try{
   const archive=await makeArchive(printable,(i,row)=>{
    cancel.signal.throwIfAborted();
    current=row;status.textContent=(i+1)+' / '+printable.length+' · '+row.photo.file.name
   });
   if(cancel.signal.aborted)return;
   saveBlob(archive,'FrameBrief-JPG.zip');
   status.textContent=t('打包完成，请查看下载。','Archive ready. Check your downloads.')
  }catch{
   if(cancel.signal.aborted)return;
   status.className='problem';
   status.textContent=(current?.photo.file.name||'')+t(' 打包失败，请尝试单张下载或较小的照片。',' could not be packaged. Try single downloads or smaller photos.')
  }finally{if(!cancel.signal.aborted)button.disabled=false}
 };
 button.disabled=false
}
