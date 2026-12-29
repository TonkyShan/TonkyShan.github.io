import {t} from './i18n.js';

const $=id=>document.getElementById(id);
function transact(mode,action){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('framebrief-projects',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('projects');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result;
   try{
    const tx=db.transaction('projects',mode);
    const result=action(tx.objectStore('projects'));
    tx.oncomplete=()=>resolve(result.result);
    tx.onabort=()=>reject(tx.error)
   }catch(e){reject(e)}
   finally{db.close()}
  }
 })
}

export function projects(capture,resume,stop){
 const dialog=$('localProjects'),field=$('projectName'),list=$('savedList'),button=$('storeProject');
 let current='';
 async function run(fn){
  button.disabled=true;list.inert=true;$('storeStatus').textContent='';
  try{await fn()}
  catch{$('storeStatus').textContent=t('读写失败，请检查浏览器是否允许存储以及剩余空间。','Could not access the project. Check site storage permissions and free space.')}
  finally{button.disabled=false;list.inert=false}
 }
 async function refresh(){
  const keys=await transact('readonly',store=>store.getAllKeys());
  list.replaceChildren();
  if(!keys.length)list.textContent=t('还没有保存的项目。','No saved projects yet.');
  for(const key of keys){
   const item=document.createElement('div'),open=document.createElement('button'),remove=document.createElement('button');
   open.textContent=key;remove.textContent=t('删除','Delete');
   open.onclick=()=>run(async()=>{
    if(!confirm(t('打开「'+key+'」？当前未保存的修改会丢失。','Open “'+key+'”? Unsaved changes will be lost.')))return;
    const data=await transact('readonly',store=>store.get(key));
    await resume(data);current=key;dialog.close()
   });
   remove.onclick=()=>run(async()=>{
    if(!confirm(t('永久删除本机项目「'+key+'」？','Delete “'+key+'” from this browser permanently?')))return;
    await transact('readwrite',store=>store.delete(key));
    if(current===key)current=field.value='';
    await refresh()
   });
   item.append(open,remove);list.append(item)
  }
 }
 button.onclick=()=>run(async()=>{
  const key=field.value.trim();
  if(!key){field.focus();$('storeStatus').textContent=t('请填写项目名称。','Enter a project name.');return}
  const exists=await transact('readonly',store=>store.count(key));
  if(exists&&!confirm(t('覆盖已保存的「'+key+'」？','Replace saved project “'+key+'”?')))return;
  const data=capture();
  await transact('readwrite',store=>store.put(data,key));
  current=key;await refresh();$('storeStatus').textContent=t('已保存到本机。','Saved in this browser.')
 });
 for(const b of document.querySelectorAll('.localProjects'))b.onclick=()=>{
  stop();field.value=current;dialog.showModal();run(refresh)
 }
}
