import {t} from './i18n.js';

const key='framebrief.usage';
const $=id=>document.getElementById(id);
const today=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const inFlight=new Set();
let unavailable=false;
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
  const ok=await send(category);
  unavailable=!ok;
  if(ok&&consent()===since){
   const latest=JSON.parse(localStorage.getItem(key));
   latest[category]=true;
   localStorage.setItem(key,JSON.stringify(latest))
  }
 }catch{
  unavailable=true;
 }finally{inFlight.delete(category)}
}

export function setupFeedback(copy){
 const dialog=$('feedback'),submit=$('submitFeeling'),status=$('feedbackResult'),toggle=$('usageConsent');
 const choices=dialog.querySelectorAll('[data-feeling]');
 const fallback=$('copyFeeling');
 let selected='',sent=false;
 function showConsent(){
  $('consentResult').textContent=toggle.checked&&unavailable?t('暂时连不上统计服务','Counts unavailable'):''
 }
 fallback.onclick=()=>{
  const option=dialog.querySelector('[data-feeling][aria-pressed=true]');
  if(option)copy('FrameBrief · '+option.textContent)
 };
 for(const button of document.querySelectorAll('.feedbackButton'))button.onclick=()=>{
  toggle.checked=!!consent();showConsent();
  if(sent)status.textContent=t('反馈已收到，谢谢。','Thanks for your feedback.');
  dialog.showModal()
 };
 if(new URL(location.href).searchParams.get('check')==='1'){
  $('probeArea').hidden=false;
  $('checkService').onclick=async()=>{
   $('checkService').disabled=true;
   $('checkResult').textContent=t('检测中…','Checking…');
   let ok=false;
   try{ok=await send('verify')}catch{}
   $('checkResult').textContent=ok?t('连接成功，测试已送达。','Connected. Test received.'):t('无法连接统计服务。你仍然可以正常修图和导出。','Service unavailable. Editing and downloads still work.');
   $('checkService').disabled=false
  };
  document.querySelector('.feedbackButton').click()
 }
 for(const option of choices)option.onclick=()=>{
  selected=option.dataset.feeling;fallback.hidden=true;
  for(const other of choices)other.setAttribute('aria-pressed',String(other===option));
  submit.disabled=false;status.textContent=''
 };
 submit.onclick=async()=>{
  if(sent||!selected)return;
  for(const option of choices)option.disabled=true;
  fallback.hidden=true;submit.disabled=true;status.textContent=t('正在提交…','Sending…');
  try{sent=await send('fb_'+selected)}catch{sent=false}
  status.textContent=sent?t('反馈已收到，谢谢。','Thanks for your feedback.'):t('未能送达。可以重试，或复制后发给作者。','Could not send. Retry or copy your feedback for the author.');
  fallback.hidden=sent;
  submit.disabled=sent;
  for(const option of choices)option.disabled=sent
 };
 toggle.onchange=async()=>{
  try{
   if(toggle.checked){
    localStorage.setItem(key,JSON.stringify({since:today()}));
    await count('visit')
   }else localStorage.removeItem(key);
   showConsent()
  }catch{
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
