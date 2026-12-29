import {t} from './i18n.js';
import {surface} from './layers.js';

const $=id=>document.getElementById(id);
export function shareProof(canvas,copy){
 const k=Math.min(1,1000/Math.max(canvas.width,canvas.height)),c=surface(canvas.width*k,canvas.height*k);
 c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
 const image=c.toDataURL('image/webp',.74);
 const [type,base64]=image.split(',');
 const id=crypto.randomUUID().slice(0,8);
 const payload=base64.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 const link=location.origin+'/framebrief/review/?lang='+t('zh','en')+'#'+id+'.'+(type.includes('webp')?'webp':'png')+'.'+payload+'.end';
 $('sentPreview').src=image;
 $('proofID').textContent=id;
 $('proofLink').onclick=()=>copy(link);
 $('proofFile').onclick=()=>{
  const file='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FrameBrief</title><body style="background:#111;color:white;text-align:center;padding:20vh 0;font:18px system-ui">FrameBrief · '+id+'<p><a rel="noreferrer" style="color:#ffc078" href="'+link+'">'+t('打开审片 ↗','Open review ↗')+'</a></p>';
  const a=document.createElement('a');
  a.download='FrameBrief-'+id+'.html';
  a.href=URL.createObjectURL(new Blob([file],{type:'text/html'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 };
 $('sendProof').onclose=()=>{
  $('sentPreview').removeAttribute('src');$('proofLink').onclick=$('proofFile').onclick=null
 };
 $('sendProof').showModal()
}
