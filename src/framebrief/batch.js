import {t} from './i18n.js';
import {base,adjustPart,renderPhoto} from './photo.js';
import {splitEdits} from './edits.js';
import {Zip,ZipPassThrough} from 'fflate';

const key=s=>s.normalize('NFC').toLowerCase();
const stem=s=>s.replace(/\.(?:jpe?g|png|avif|webp)$/i,'');
export function photoKeys(photos){
 return [...new Set(photos.map(p=>p.file.name))]
}
export function linkFiles(rows,photos){
 const links=rows.map(row=>photos.filter(p=>{
  const id=key(row.id),name=key(p.file.name);
  return id===name||id===stem(name)
 }));
 rows.forEach((row,i)=>{
  const found=links[i];
  row.ambiguous=found.length>1||found.length===1&&links.some((list,j)=>j!==i&&list.includes(found[0]));
  row.photo=row.ambiguous?undefined:found[0]
 })
}

// A valid brief can contain work that the local photo editor cannot perform.
const instructions={
 '适当提亮':'提亮','适当压暗':'压暗','色调偏暖':'调暖','色调偏冷':'调冷','转为黑白':'黑白',
 '保留横版':'不裁','不裁切':'不裁','keep landscape framing':'不裁'
};
export function photoPlan(row){
 const skip=reason=>({reason,edit:base,exportable:false});
 if(row.ambiguous)return skip(t('文件名重复，请移除重名照片或填写完整文件名。','Ambiguous match. Remove duplicates or use the full filename.'));
 if(!row.photo)return skip(t('未匹配照片','No matching photo'));
 if(row.state==='hold')return skip(t('待核对，暂不出图','Pending review'));
 if(row.state==='off')return skip(t('保留原片，不导出','No edits'));
 if(row.chosen)return {edit:row.chosen.edit,exportable:true};
 const edit={...base};
 const limits=row.limit.split(/[；;]/).map(x=>x.trim()).filter(Boolean);
 const proof=limits.some(x=>/仅发预览|preview only/i.test(x));
 const previewOnly=skip(t('只发预览，暂不导出成片','Preview only. Excluded from JPG export.'));
 if(proof&&/^(仅按交付要求处理|Follow delivery instructions only)$/i.test(row.job))return previewOnly;
 if(limits.some(x=>/副本为底|沿用 .*色彩|from (?:a copy of )?V\d+/i.test(x)&&!/\bv0*1\b/i.test(x)))
  return skip(t('缺少指定版本，请先核对','Missing reference version'));
 for(const part of splitEdits(row.job)){
  if(/^原片$|^原图$|^original$|^send original$|^交付原片$/i.test(part)||
     !adjustPart(edit,instructions[part.toLowerCase()]||part))
   return {...skip(t('需手动处理，未自动出图。','Manual work required. No JPG generated.')),refinable:!limits.length}
 }
 for(const x of limits){
  if(/仅发预览|preview only/i.test(x))continue;
  if(/^(保留彩色|keep in color)$/i.test(x)&&edit.mode==='color')continue;
  if(/^(保留原构图，不裁切|keep original framing)$/i.test(x)&&!edit.square)continue;
  if(/^(保持原曝光不变|keep original exposure)$/i.test(x)&&!edit.brightness)continue;
  if(/^(保持原色温不变|keep original color temperature)$/i.test(x)&&!edit.temp)continue;
  if(/^(不加字|no text|保留皮肤纹理，不磨皮|preserve skin texture|以 v0*1 副本为底，不覆盖旧版|work from a copy of v0*1)$/i.test(x))continue;
  return skip(t('保留项需要核对，已跳过出图','Review the constraints before exporting.'))
 }
 if(!edit.square&&!edit.brightness&&!edit.temp&&edit.mode==='color')return skip(t('没有需要执行的画面调整','No image adjustments'));
 return proof?{...previewOnly,edit}:{edit,exportable:true}
}

export async function readImage(file,work){
 const image=new Image(),url=URL.createObjectURL(file);
 try{
  image.src=url;await image.decode();
  return await work(image)
 }finally{
  image.removeAttribute('src');URL.revokeObjectURL(url)
 }
}
export async function makePhoto(file){
 if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type))throw Error('Unsupported type');
 return readImage(file,image=>{
  const canvas=document.createElement('canvas'),k=Math.min(1,240/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(image.naturalWidth*k));canvas.height=Math.max(1,Math.round(image.naturalHeight*k));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return {file,thumb:canvas.toDataURL('image/jpeg',.85)}
 })
}
export function jpgName(row){
 return (stem(row.photo.file.name).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')||'FrameBrief')+'-FrameBrief.jpg'
}
export function makeJpg(row){
 const plan=photoPlan(row);
 if(!plan.exportable)throw Error(plan.reason);
 return readImage(row.photo.file,async image=>{
  const canvas=document.createElement('canvas');
  try{
   renderPhoto(canvas,image,plan.edit,true);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
   if(!blob)throw Error('JPG');
   return blob
  }finally{canvas.width=canvas.height=0}
 })
}
export async function makeArchive(rows,progress){
 const parts=[];
 const zip=new Zip((error,data)=>{
  if(error)throw error;
  parts.push(new Blob([data]))
 });
 // Decode one original at a time. Already-compressed JPGs need no deflate pass.
 for(const [i,row] of rows.entries()){
  progress(i,row);
  const jpg=await makeJpg(row);
  const entry=new ZipPassThrough(String(i+1).padStart(2,'0')+'-'+jpgName(row));
  zip.add(entry);entry.push(new Uint8Array(await jpg.arrayBuffer()),true)
 }
 zip.end();
 return new Blob(parts,{type:'application/zip'})
}
