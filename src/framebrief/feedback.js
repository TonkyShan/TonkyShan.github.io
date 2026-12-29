import {t} from './i18n.js';

const key='framebrief.usage';
const $=id=>document.getElementById(id);
const today=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const inFlight=new Set();
function consent(){
 try{return JSON.parse(localStorage.getItem(key))?.since||null}catch{return null}
}
async function send(category){
 const response=await fetch('https://framebrief-events.courteousopal1025.chatgpt.site/count',{
  method:'POST',body:category,credentials:'omit',referrerPolicy:'no-referrer',
  redirect:'error',keepalive:true,signal:AbortSignal.timeout?.(12000)
 });
 return response.status===204
}

// The browser remembers completed milestones only. No device ID leaves the browser.
export async function count(category){
 const since=consent();
 if(!since||inFlight.has(category))return;
 try{
  if(JSON.parse(localStorage.getItem(key))?.[category])return;
  inFlight.add(category);
  if(await send(category)&&consent()===since){
   const latest=JSON.parse(localStorage.getItem(key));
   latest[category]=true;
   localStorage.setItem(key,JSON.stringify(latest))
  }
 }catch{
  // Optional statistics must never interrupt an edit or download.
 }finally{inFlight.delete(category)}
}

export function setupFeedback(){
 const dialog=$('feedback'),submit=$('submitFeeling'),status=$('feedbackResult'),toggle=$('usageConsent');
 const choices=dialog.querySelectorAll('[data-feeling]');
 let selected='',sent=false;
 for(const button of document.querySelectorAll('.feedbackButton'))button.onclick=()=>{
  $('consentResult').textContent='';
  toggle.checked=!!consent();
  status.textContent=sent?t('反馈已收到，谢谢。','Thanks for your feedback.'):'';
  dialog.showModal()
 };
 for(const option of choices)option.onclick=()=>{
  selected=option.dataset.feeling;
  for(const other of choices)other.setAttribute('aria-pressed',String(other===option));
  submit.disabled=false;status.textContent=''
 };
 submit.onclick=async()=>{
  if(sent||!selected)return;
  for(const option of choices)option.disabled=true;
  submit.disabled=true;status.textContent=t('正在提交…','Sending…');
  try{sent=await send('fb_'+selected)}catch{sent=false}
  status.textContent=sent?t('反馈已收到，谢谢。','Thanks for your feedback.'):t('未能送达，请稍后重试。','Could not send. Please try again.');
  submit.disabled=sent;
  for(const option of choices)option.disabled=sent
 };
 toggle.onchange=()=>{
  try{
   if(toggle.checked){
    localStorage.setItem(key,JSON.stringify({since:today()}));
    count('visit')
   }else localStorage.removeItem(key);
   $('consentResult').textContent=toggle.checked?t('已开启','Enabled'):t('已关闭','Off')
  }catch{
   $('consentResult').textContent='';
  toggle.checked=!!consent();
   $('consentResult').textContent=t('浏览器无法保存此设置。','Cannot save this setting in this browser.')
  }
 };
 const since=consent();
 if(since){
  count('visit');
  if(since<today())count('return')
 }
}
