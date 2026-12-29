const $=id=>document.getElementById(id);
let en=new URL(location.href).searchParams.get('lang')==='en';
const t=(zh,english)=>en?english:zh;
const [id,format,payload,reply,end,...extra]=location.hash.slice(1).split('.');
const received=reply!=='end';
let approved=null,notes=[],active=-1,valid=false;
const safe64=s=>s.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode=s=>atob(s.replaceAll('-','+').replaceAll('_','/'));
function fail(){
 valid=false;
 document.querySelector('main').hidden=$('lang').hidden=true;
 $('problem').hidden=false;
 $('problem').textContent=t('审片链接不完整或已损坏。请索取完整链接或审片文件。','Incomplete or damaged review link. Ask for the full link or the review file.')
}
function init(){
 if(!/^[a-f0-9]{8}$/.test(id)||!['webp','png'].includes(format)||!payload||payload.length>5000000||!/^[A-Za-z0-9_-]+$/.test(payload)||extra.length||
   (received?end!=='end':end!==undefined))return fail();
 if(received){
  if(!reply||reply.length>160000)return fail();
  const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(decode(reply),c=>c.charCodeAt(0))));
  if(typeof data.approved!=='boolean'||!Array.isArray(data.notes)||data.notes.length>50||
   !data.notes.every(n=>typeof n.text==='string'&&n.text.length<=600&&[n.x,n.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)))return fail();
  ({approved,notes}=data)
 }
 $('photo').onerror=fail;
 $('photo').onload=()=>{
  valid=true;document.querySelector('main').hidden=false;
  $('code').textContent=id;render()
 };
 $('photo').src='data:image/'+format+';base64,'+payload.replaceAll('-','+').replaceAll('_','/')
}
function status(){
 return approved?t('确认通过','Approved'):t('需要修改','Changes requested')
}
function highlight(i){
 active=i;
 for(const el of document.querySelectorAll('[data-index]'))el.classList.toggle('active',+el.dataset.index===active)
}
function update(){
 $('msg').textContent='';$('fallback').hidden=true;
 $('approved').setAttribute('aria-pressed',approved===true);
 $('changes').setAttribute('aria-pressed',approved===false);
 $('send').disabled=$('plain').disabled=approved===null||(!approved&&!notes.length)||notes.some(n=>!n.text.trim());
 $('add').disabled=notes.length>=50
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN';
 $('lang').textContent=t('EN','中文');
 document.querySelector('h1').textContent=received?status():t('审阅照片','Review photo');
 $('help').textContent=received?t('点标记查看对应意见。','Select a pin to find its comment.'):t('点照片添加标注，写下意见后选择是否通过。','Tap the photo to pin a comment, then choose a decision.');
 $('photo').alt=t('审片预览','Photo proof');
 $('editing').hidden=received;
 $('add').textContent=t('＋ 添加标注','＋ Add a pin');
 $('approved').textContent=t('确认通过','Approve');
 $('changes').textContent=t('需要修改','Request changes');
 $('send').textContent=t('复制反馈链接','Copy feedback link');
 $('plain').textContent=t('复制文字反馈','Copy as text');
 document.querySelector('small').textContent=received?t('这是反馈快照，持有链接的人均可查看。','Anyone with this link can see this snapshot.'):
  t('请把反馈链接或文字手动发回。链接含预览和标注，任何持有者可查看。请勿写入私密信息。','Send the link or text back yourself. Anyone with the link can see the preview and notes. Avoid private details.');
 $('notes').replaceChildren();$('pins').replaceChildren();
 notes.forEach((n,i)=>{
  const pin=document.createElement('button'),row=document.createElement('div'),label=document.createElement('b');
  pin.style.left=n.x*100+'%';pin.style.top=n.y*100+'%';
  pin.textContent=label.textContent=i+1;pin.dataset.index=row.dataset.index=i;
  row.append(label);
  let field;
  if(received){
   field=document.createElement('span');field.textContent=n.text;row.append(field);
   row.onclick=()=>highlight(i)
  }else{
   field=document.createElement('textarea');field.rows=2;field.maxLength=600;
   field.placeholder=t('写下意见','Your comment');field.value=n.text;
   field.setAttribute('aria-label',t('标注 ','Pin ')+(i+1));
   field.onfocus=()=>highlight(i);
   field.oninput=()=>{n.text=field.value;update()};
   const remove=document.createElement('button');remove.textContent='×';
   remove.setAttribute('aria-label',t('删除标注 ','Delete pin ')+(i+1));
   remove.onclick=()=>{notes.splice(i,1);active=-1;render()};
   row.append(field,remove)
  }
  pin.onclick=()=>{highlight(i);row.scrollIntoView({block:'nearest'});field.focus()};
  $('pins').append(pin);$('notes').append(row)
 });
 highlight(active);update()
}
function add(x,y){
 if(received||notes.length>=50)return;
 active=notes.push({x,y,text:''})-1;render();
 $('notes').lastChild.querySelector('textarea').focus()
}
$('photo').onclick=e=>{
 const box=e.target.getBoundingClientRect();
 add((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)
};
$('add').onclick=()=>add(.5,.5);
$('lang').onclick=()=>{en=!en;render()};
$('approved').onclick=()=>{approved=true;update()};
$('changes').onclick=()=>{approved=false;update()};
async function copy(text){
 if(!valid)return;
 try{
  await navigator.clipboard.writeText(text);
  $('msg').textContent=received?t('已复制','Copied'):t('已复制，请粘贴发回给对方。','Copied. Paste it into a message to the sender.')
 }catch{
  $('fallback').hidden=false;$('fallback').value=text;$('fallback').select();
  $('msg').textContent=t('请手动复制。','Copy the selected text.')
 }
}
$('plain').onclick=()=>copy(['FrameBrief · '+id+' · '+status(),...notes.map((n,i)=>(i+1)+' ('+Math.round(n.x*100)+'%, '+Math.round(n.y*100)+'%) '+n.text)].join('\n'));
$('send').onclick=()=>{
 const bytes=new TextEncoder().encode(JSON.stringify({approved,notes}));
 const value=safe64(btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')));
 copy(location.origin+location.pathname+'?lang='+t('zh','en')+'#'+[id,format,payload,value,'end'].join('.'))
};
addEventListener('hashchange',()=>location.reload());
try{init()}catch{fail()}
