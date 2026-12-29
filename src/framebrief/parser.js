import {en,t} from './i18n.js';
import {versionRequest,editPhrase,splitEdits} from './edits.js';

// 用本机词例建立字级 TF-IDF 索引。相似度低或首两类太接近时拒绝猜测。
const phrases={
  light:'调亮|亮一点|曝光再加一点|增加亮度|照片提亮|太暗了提一点曝光|稍微亮些|曝光提高一点|亮度调高|整体亮一点|调亮一点|稍微提亮些|提亮|画面更明亮一些|图再亮一点|亮一些|简单调亮|曝光提一点|加点亮度|光线调亮点|提亮一点|提亮些|亮度加一点',
  dark:'调暗|压暗|暗一点|亮度调低|降低曝光|太亮了压一压|压低一点曝光|稍微暗些',
  warm:'调暖|调暖一点|暖一点|偏暖一些|再暖点|画面暖些|色调暖一点|色温高一点',
  cold:'冷一点|偏冷一些|色调冷一点|冷一点点|调冷色|调冷|色温低一点',
  mono:'转成黑白|修成黑白|换成黑白|转黑白|改成黑白|黑白版|做成黑白|调成黑白|换黑白|黑白',
  color:'保持彩色|保留彩色|留彩色|不做黑白|别用黑白|不要黑白|还原彩色|改回彩色',
  touch:'精修|常规精修|正常精修|常规修一下|帮忙精修这张|按常规精修|照常精修|修一下',
  original:'只给原片|直接给原片|交原片|要原片|发原图|直接给原图|原片直出|给原图|原片|原图就好',
  proof:'先发预览|先发预览图|只给预览|先看小样|给我预览一下|修好先给我看|先看预览|先看小图|发预览确认|先发小样',
  stop:'这张不要了|取消这张精修|取消修图|保持不变|不修了|不用修了|不要修了|取消精修|不要改|先别动|别修了|保持原样|保留原样|原样保留|不要动|不改了|别改了|不用改|不用动|不动了|先不修|取消这张|维持原样|保持不变',
  square:'裁正方形|裁成方的|方形裁切|裁方形|裁方|裁成正方形|正方形|裁成1:1',
  nocrop:'不要裁|保留横版|不裁剪|保持横版|别裁|不裁|不要裁剪|保持构图|横版别裁|不裁切|不裁了',
  notext:'不加字|不要加字|不要加文字|别加字',
  natural:'肤色自然一点|自然肤色|肤色要自然|肤色还原|肤色调得自然些|保留自然肤色',
  skin:'磨皮|轻微磨皮|磨皮一点|磨一下皮|稍微磨下皮|轻轻磨皮',
  noskin:'不要磨皮|不磨皮|别磨皮|保留皮肤纹理|无需磨皮'
};
const norm=s=>s.replace(/[\s。！!，,、：:；;~～“”"'（）]/g,'').toLowerCase();
function grams(s){
 const t=norm(s), f=new Map();
 for(const n of [1,2,3]) for(let j=0;j<=t.length-n;j++){
   const g=t.slice(j,j+n); f.set(g,(f.get(g)||0)+(n===1?.62:1))
 }
 return f
}
const docs=[],df=new Map();
for(const [intent,list] of Object.entries(phrases))for(const text of list.split('|')){
 const bag=grams(text);docs.push({intent,bag});for(const key of bag.keys())df.set(key,(df.get(key)||0)+1)
}
function vec(bag){
 let len=0;const v=new Map();
 for(let [k,x] of bag){let a=x*(1+Math.log((docs.length+1)/((df.get(k)||0)+1)));v.set(k,a);len+=a*a}
 for(let [k,x] of v)v.set(k,x/Math.sqrt(len));return v
}
for(let doc of docs)doc.v=vec(doc.bag);
function classify(s){
 const v=vec(grams(s)),scores={};
 for(const {intent,v:w} of docs){
  let z=0;for(const [k,a] of v)z+=a*(w.get(k)||0);
  scores[intent]=Math.max(scores[intent]||0,z)
 }
 const [[label,score],[,next]]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
 return score>=.55&&score-next>=.13 ?label:''
}
const labels={
 light:['曝光','适当提亮'],dark:['曝光','适当压暗'],warm:['色温','色调偏暖'],cold:['色温','色调偏冷'],
 mono:['色彩','转为黑白'],color:['色彩','保留彩色',1],touch:['修饰','常规精修'],proof:['交付','仅发预览，确认前不交成片',1],
 square:['裁切','裁成正方形'],nocrop:['裁切','保留原构图，不裁切',1],notext:['文字','不加字',1],
 natural:['肤色','保持自然肤色',1],skin:['磨皮','轻微磨皮'],noskin:['磨皮','保留皮肤纹理，不磨皮',1]
}
const operations={
 '适当提亮':'Brighten','适当压暗':'Darken','色调偏暖':'Warmer','色调偏冷':'Cooler','转为黑白':'Black and white','保留彩色':'Keep in color',
 '常规精修':'Retouch','仅发预览，确认前不交成片':'Preview only, wait for approval','裁成正方形':'Square crop','保留原构图，不裁切':'Keep original framing',
 '不加字':'No text','保持自然肤色':'Natural skin tones','轻微磨皮':'Light skin smoothing','保留皮肤纹理，不磨皮':'Preserve skin texture',
 '交付原片':'Send original','不修图':'No edits','保留右侧路人原样':'Keep the runner on the right','去掉右侧路人':'Remove the runner on the right',
 '保持原曝光不变':'Keep original exposure','保持原色温不变':'Keep original color temperature'
};
function newRow(id){return {id,items:new Map(),claims:[],source:[],changes:[],off:'',version:'',touched:false,manual:false}}
function outOfOrder(source){
 let previous;
 for(const line of source){
   const stamp=line.match(/^(?:[-•]\s*)?(?:(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\s*)?[\[【]?(\d{1,2})[:：](\d{2})(?:[:：](\d{2}))?/);
   if(!stamp)continue;
   const [,year,m,d,h,min,sec]=stamp;
   const day=year?Number(year)*10000+Number(m)*100+Number(d):null;
   const time=Number(h)*3600+Number(min)*60+Number(sec||0);
   if(previous&&(day&&previous.day&&day!==previous.day?day<previous.day:time<previous.time))return true;
   previous={day,time}
 }
 return false
}
function finish(r){
 if(outOfOrder(r.source))r.claims.push(r.id+t(' 的消息时间出现倒序，请按时间核对最终要求。',' — Check the message order before editing.'));
 const jobs=[],limits=[];
 for(const [key,v] of r.items)(v.keep?limits:jobs).push(v.value);
 const hasVersion=r.items.has('版本')||r.items.has('参考色彩');
 const state=r.claims.length?'hold':r.off?'off':jobs.length||r.items.has('交付')||hasVersion?'ready':'off';
 return {id:r.id,state,job:r.off||jobs.join(t('；','; '))||(state==='hold'?t('先暂停，确认后再分派','Wait for confirmation'):hasVersion?t('按指定版本处理','Use specified versions'):state==='ready'?t('仅按交付要求处理','Follow delivery instructions only'):t('保持原样','Leave unchanged')),
  limit:limits.join(t('；','; '))||'',version:r.version,question:[...new Set(r.claims)].join(' '),
  source:r.source,changes:r.changes,manual:r.manual}
}
export function arrange(list,chat){
 let ids=Array.isArray(list)?list:[...new Set(list.split(/[\s,，、;；]+/).map(x=>x.trim()).filter(Boolean))];
 const supplied=!!ids.length;
 const rows=new Map(), misc=[],nameRe=/(?:[A-Za-z0-9_\u4e00-\u9fa5-]+\/)?(?:[a-zA-Z][a-zA-Z0-9_-]*\d{1,9}|\d{3,12})(?:\.(?:jpg|jpeg|webp|avif|heic|dng|png|tiff?|cr2|arw|nef|raw))?/gi;
 // Local filenames may contain spaces, non-Latin letters, or no digits at all.
 const known=Array.isArray(list)?[...new Set(list.map(id=>id.replace(/\.(?:jpg|jpeg|png|webp|avif)$/i,'')))].filter(Boolean).sort((a,b)=>b.length-a.length).map(id=>{
  const escaped=id.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  const ext='(?:\\.(?:jpg|jpeg|png|webp|avif))?';
  return new RegExp('(?<![a-z0-9_./-])'+escaped+ext+'(?![a-z0-9_/-]|\\.[a-z0-9])','gi')
 }):[];
 const extract=s=>{
  const names=[];
  for(const re of known)s=s.replace(re,m=>{names.push(m);return ' '.repeat(m.length)});
  return [...names,...[...s.matchAll(nameRe)].filter(m=>{
  if(/^(?:v|version)\d+$/i.test(m[0]))return false;
  if(!/^\d+$/.test(m[0]))return true;
  return !/[:：年月日]/.test(s[m.index+m[0].length]||'')&&!/[年月日:：]/.test(s[m.index-1]||'')
 }).map(m=>m[0])]
 };
 const cleanLine=s=>s.replace(/^(?:[-•]\s*)?(?:(?:\d{4}[-/.]\d\d?[-/.]\d\d?)?\s*[\[【]?\d{1,2}[:：]\d{2}(?:[:：]\d{2})?[\]】]?\s*)?(?:(?:[Cc]lient|[Cc]ustomer|客户|顾客|客人|买家|用户|新娘|客片反馈)[：:]\s*)?/,'').trim();
 const lines=chat.split(/\n/).map(x=>x.trim()).filter(Boolean);
 const stem=x=>x.replace(/\.(?:jpg|jpeg|webp|avif|heic|dng|png|tiff?|cr2|arw|nef|raw)$/i,'').toLowerCase();
 // 有目录或扩展名时，裸编号是引用；同名不同目录不能靠先后顺序推断。
 function pointsTo(id,ref){
   const candidate=ref.includes('/')?id:id.split('/').pop();
   return stem(ref)===ref.toLowerCase()||stem(candidate)===candidate.toLowerCase()
     ?stem(candidate)===stem(ref):candidate.toLowerCase()===ref.toLowerCase()
 }
 if(!supplied){
   const found=[...new Set(lines.flatMap(line=>extract(cleanLine(line))))];
   ids=found.filter(ref=>!found.some(id=>id.length>ref.length&&pointsTo(id,ref)))
 }
 for(const id of ids)rows.set(id,newRow(id));
 const matches=t=>ids.filter(id=>pointsTo(id,t));
 const rxQuote=x=>x.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
 const add=(r,s)=>{r.touched=true;if(r.source.at(-1)!==s)r.source.push(s)}
 let src='',last=[],seq=[],loose=0;
 function ask(target,text){
  if(!target.length){const r=newRow(t('未定位 ','Unmatched ')+(++loose));add(r,src);r.claims.push(text);misc.push(r);return}
  for(const id of target){const r=rows.get(id);add(r,src);r.claims.push(text)}
 }
 function put(r,key,value,keep=false,rev=false){
  if(en&&Object.hasOwn(operations,value))value=operations[value];
  const old=r.items.get(key)
  if(old&&old.value!==value){
   const event=old.value+' → '+value;
   if(!rev&&old.line===src){r.claims.push(t('同一条消息有两个要求，请确认「'+old.value+'」还是「'+value+'」？','Which edit should apply, '+old.value+' or '+value+'?'));return}
   if(!rev&&['曝光','色温','色彩','裁切','磨皮'].includes(key)&&!keep){r.claims.push(t('前后要求不同，请确认「'+old.value+'」还是「'+value+'」？','Which edit should apply, '+old.value+' or '+value+'?'));return}
   r.changes.push(event)
  }
  r.items.set(key,{value,keep,line:src})
 }
 function stop(r,msg){
  if(r.items.size)r.changes.push(t('停止执行「'+[...r.items.values()].map(i=>i.value).join('、')+'」','Cancelled '+[...r.items.values()].map(i=>i.value).join(', ')))
  r.off=msg;r.items.clear();r.version=''
 }
 const ordinal='一二三四五六七八九十';
 const number=x=>ordinal.includes(x)?ordinal.indexOf(x)+1:Number(x);
 for(const line of lines){
   src=line;let focus=[],amb=false;
   const text=cleanLine(line);
   if(!text)continue;
   if(/^(客服|我|摄影师|修图师)[：:]/.test(text)){ask([],t('这句由工作室发出，请核实客户是否同意。','Studio message. Has the client agreed?'));continue}
   const clauses=text.replace(/\b(actually|instead)\s*,\s*/ig,'$1 ').replace(/(\d)\s+and\s+(?=[a-zA-Z_-]*\d)/gi,'$1、').replace(/(^|[，,。；;])([a-zA-Z0-9_\-/.、 ]+)[,，]\s*(?=[a-zA-Z_-]*\d{2,})/g,'$1$2、').split(/[，,。；;！!\n]+/).map(s=>s.trim()).filter(Boolean);
   for(let clause of clauses){
     let s=clause;
     if(/^(谢谢[了哈]?|好的?|麻烦了|辛苦了|嗯+|等等|哦+|对[了的]?|很好|可以的|还有|另外)$/.test(s))continue;
     const replace=s.match(/(?:第([一二三四五六七八九十\d])张|(.+?))\s*(?:替换为|换成|换为|改用|换到)\s*(\S+)/);
     if(replace&&matches(replace[3]).length>0&&!/黑白|彩色|第.?版|色调|正方形/.test(s)){
        const old=replace[1]?[seq[number(replace[1])-1]].filter(Boolean):matches(replace[2].replace(/^把/,'').trim());
        const to=matches(replace[3]);
        if(old.length!==1||to.length!==1||old[0]===to[0]){ask([...new Set([...old,...to])],t('请确认替换前后的完整文件名。','Confirm both filenames before replacing.'));continue}
        const a=rows.get(old[0]),b=rows.get(to[0]);add(a,src);add(b,src);
        stop(a,'取消处理，已换成 '+b.id);b.changes.push('替换 '+a.id+'，旧要求不沿用');focus=last=[b.id];seq=seq.map(k=>k===a.id?b.id:k);continue
     }
     let words=extract(s);
     if(!known.length)for(const id of ids)if(s.includes(id)&&!words.includes(id)&&!words.some(w=>w.includes(id)||id.includes(w)))words.push(id)
     let chosen=[],unknown=false;
     for(const w of words){
       const hit=matches(w);
       if(!hit.length){ask([],t('清单中找不到「'+w+'」，请确认文件名。','Unknown file “'+w+'”. Check the name.'));unknown=true;continue}
       if(hit.length>1){ask(hit,t('请确认「'+w+'」指的是 '+hit.join(' 还是 ')+'？','Does “'+w+'” mean '+hit.join(' or ')+'?'));unknown=true;continue}
       chosen.push(hit[0]);s=s.replace(new RegExp(rxQuote(w),'i'),' ')
     }
     if(unknown){focus=[];last=[];amb=true;continue}
     chosen=[...new Set(chosen)];
     if(chosen.length>1)seq=chosen.slice();
     const order=s.match(/第([一二三四五六七八九十\d])张/);
     if(!chosen.length&&order){
       const f=seq[number(order[1])-1];if(!f){ask(ids,'请说明「'+order[0]+'」对应的文件名。');continue}
       chosen=[f];s=s.replace(order[0],'')
     }
     const all=s.match(/^(?:all(?: photos| images)?|every photo)\b/i)||s.match(/(?:这|那|共)?([两一二三四五六七八九十\d])张|全部|所有(?:的)?(?:照片|片子|图|文件)?|每一张|整组/);
     if(!chosen.length&&all&&!/另外一张|另一张|上一张|下一张|这一张|那一张|上面|下面/.test(s)){
       if(all[1]&&number(all[1].replace('两','二'))!==ids.length){ask(ids,t('请核对照片数量和文件名。','Check the photo count and filenames.'));continue}
       chosen=ids;s=s.replace(all[0],'')
     }
     if(!chosen.length&&/上面|下面|左边那张|右边那张|左图|右图|另一张|另外一张|这张|那张|上一张|下一张/.test(s)&&ids.length>1){
       const msg=/裁|方形|方的/.test(s)?'请确认要裁方的是 '+ids.join(' 还是 ')+'？另一张是否保留横版不裁？':'请把指代位置换成文件名：'+ids.join(' / ')+'。';
       ask(ids,msg);amb=true;focus=ids;continue
     }
     if(!chosen.length&&/都|全都/.test(s)&&!focus.length)chosen=ids;
     if(!chosen.length&&/除|以外|除了/.test(s)&&/其余|其它|剩下|剩余/.test(s)){ask(ids,t('请列出这条要求适用的文件。','Which files does this apply to?'));continue}
     if(!chosen.length&&/^(其余|剩下的|其他照片)/.test(s)){ask(ids,t('请明确其余照片的编号。','List the remaining photo IDs.'));continue}
     if(!chosen.length&&/牌子|路牌|水瓶|路人|车架/.test(s)){
       const what=/牌子|路牌/.test(s)?'路牌':s.match(/水瓶|路人|车架/)[0];
       const prior=ids.filter(k=>rows.get(k).items.has(what));
       if(prior.length===1&&/留|保留|不用|不要|撤回|取消/.test(s)&&!(focus.length&&focus[0]!==prior[0]))chosen=prior
     }
     if(chosen.length){focus=last=chosen;amb=false}
     let target=chosen.length?chosen:focus.length?focus:ids.length===1?ids:[];
     if(!target.length&&/^(其他|其余|还是|基于|也|改成|改为|等等|不加|不要加|别加|先发|先看|别直接|不用去|别去|不裁|不磨|留着|算了|刚才)/.test(s))target=last;
     if(amb&&/加字|彩色/.test(s))target=ids;
     if(!target.length&&last.length===1&&versionRequest(s))target=last;
     if(!target.length&&last.length&&/算了|撤销|撤回|留着|不要|别|不用|取消|前一条/.test(s))target=last;
     if(!target.length){ask([],t('这句话对应哪张照片？请补充完整编号。','Which file is this for? Include the full photo ID.'));continue}
     s=s.trim().replace(/^[:：-]\s*/,'').replace(/^(?:and\s+|、)+/i,'').trim();
     const requests=splitEdits(s).map(versionRequest);
     if(requests.length&&requests.every(r=>r&&r.index>=0)){
       for(const id of target){
         const r=rows.get(id);add(r,src);
         if(r.off||r.items.has('原片')){
           ask([id],t('此前已取消或只交原片，请确认是否重新开始修改。','Editing was cancelled. Should it resume?'));continue
         }
         for(const request of requests){
           const ver='v'+(request.index+1),label='V'+String(request.index+1).padStart(2,'0');
           if(request.color)put(r,'参考色彩',t('沿用 '+ver+' 的色彩','Use color from '+label),true,true);
           else{r.version=ver;put(r,'版本',t('以 '+ver+' 副本为底，不覆盖旧版','Work from a copy of '+label),true,true)}
         }
       }
       continue
     }
     const switched=/\b(?:actually|instead|switch to)\b/i.test(s);
     if(/[a-z]/i.test(s)&&!/[？?]/.test(s)){
       s=splitEdits(s).map(editPhrase).join('并且');
       if(s==='保留原构图')s='保留横版'
     }
     if(/\bv\d+\b/i.test(s)&&/[a-uw-z?？]/i.test(s)){
       ask(target,t('请确认「'+clause+'」具体怎么处理。','Please clarify “'+clause+'”.'));continue
     }
     if(chosen.length)s=s.trim().replace(/^这张(?:照片)?/,'');
     if(/^(算了|刚才的?算了|撤回|撤销|取消|不用了|前一条作废)$/.test(s.trim())){ask(target,t('请确认要撤销哪一项操作。','Which edit should be undone?'));continue}
     const rev=switched||/改回|改为|改成|换成|还是|留着|取消|不用|撤回|别|不再|不要/.test(s);
     const v=s.match(/(?:第([一二三四五六七八九十\d])版|初版|[vV](\d+))/);
     if(v&&/(第一版|基于|用|还是|选|回到|按|第.版|从|[vV]\d)/.test(s)){
       for(const id of target){
         const r=rows.get(id);add(r,src)
         const ver='v'+(v[1]?number(v[1]):v[2]||'1');
         if(/(?:不要|别|不用|不是).*(?:版|v\d)|[或和与].*(?:版|v\d)/i.test(s)){ask([id],t('请确认要用作底片的版本。','Which version should be used as the base?'));continue}
         if(r.version&&r.version!==ver)r.changes.push(t('底片 '+r.version+' → '+ver,'Base '+r.version+' → '+ver));
         r.version=ver;put(r,'版本',t('以 '+ver+' 副本为底，不覆盖旧版','Work from a copy of '+ver.toUpperCase()),true,true)
       }
       s=s.replace(v[0],'').replace(/还是|自然|基于|从|用|作为底片|为底|那个|这个|按|^更|^的|不错/g,'')
     }
     s=s.replace(/^\s*(?:请帮我|麻烦帮我|请把|能不能|帮我|顺便把|记得|帮忙|想要|麻烦|先把|顺便|请|把|其他按|其余按|另外|再帮我|然后|一起|其他|修完|都要|全部|都|也|那就|给我|还是|要|改为|改成|换成|按|精修前的)\s*/g,'').replace(/(?:还是要的|还是要|就行了|就行|一下吧|谢谢|可以吗|吧|哈|啊|呀|就好|！)$/,'').replace(/^[、和及与跟\s]+|[、和及与跟\s]+$/g,'').trim();
     if(/[a-z]/i.test(s)&&!/[?？]/.test(s)){ask(target,t('请确认「'+clause+'」具体怎么处理。','What should be done for “'+clause+'”?'));continue}
     if(!s||/^(都|和|很好|挺好|挺好的|是的|好看|很好看|是|的)$/.test(s))continue;
     const actions=[];
     if(/[？?]|可能|也许|或者|还没定|待定|纠结|先等等|暂缓|待会|等我确认|要不|再说|别急|能否/.test(clause)){
       ask(target,t('请确认「'+clause+'」是否为最终要求。','Please confirm “'+clause+'”'));continue
     }
     const obj=s.replace(/背景(路牌|行人|杂物|路人)/g,'$1').match(/路牌|牌子|水瓶|路人|行人|车架|垃圾桶|电线|杂物|背景人物|痘痘|眼袋|黑眼圈|污点|痘印|反光|背景|天空|衣服|头发|下巴|眼镜|发丝|斑点|脸型/);
     if(obj){
       let name=obj[0].replace('牌子','路牌');
       const pos=(s.match(/地面|右侧|左侧|左边|右边|远处|后面|身后/)||[''])[0];
       if(/(?:别|不要|不用|不想|取消)(?:再)?保留/.test(s))ask(target,'请确认「'+clause+'」最终要保留还是去掉。');
       else if(/保留|别动|不改|不动|不要动|原样|留着|留下|不用去|别去|不要去|别p|不用修|不修|别修|不用调|别调整|不要调|别删|不用删|不要删|不要抹|别抹|不用移除|不去掉|不去除|别移除|不要移除|不能动/.test(s))actions.push([name,'保留'+pos+name+'原样',true]);
       else if(/去掉|去除|移除|删掉|消掉|去[路水]|抹掉|修掉|擦掉|去一下|p掉|去一去|清掉/i.test(s)&&!/[不别]/.test(s))actions.push([name,'去掉'+pos+name,false]);
       else if(/红一点|更红|加红/.test(s)&&!/[不别]/.test(s))actions.push([name,name+'偏红一点',false])
     }
     if(actions.length&&/提亮|精修|暗一点|黑白|磨皮|裁切|预览|裁方/.test(s))ask(target,'同一句包含多个要求，请分开核对「'+clause+'」。');
     if(!actions.length){
       const items=s.split(/(?:并且|然后|同时|再帮我|以及|并(?=调|提|裁|去|磨|保|转|精))+/).filter(Boolean);
       for(const part of items){
         if(/(调亮|亮一点|提亮|压暗|暖一点|冷一点|转黑白|裁方形|裁成方形|磨皮|精修|预览).*(调亮|亮一点|提亮|压暗|暖一点|冷一点|转黑白|裁方形|裁成方形|磨皮|精修|预览)/.test(part)){ask(target,'请拆开确认「'+clause+'」的各项要求。');continue}
         let tag=classify(part.replace(/^(?:都|再|还要|只|稍微|也|要|再来)/,''));
         if(/^(提亮|调亮|亮|增加曝光)(些|点|一点|一些)?$/.test(part))tag='light';
         if(/^(压暗|调暗|暗|降低曝光)(些|点|一点|一些)?$/.test(part))tag='dark';
         if(/^(暖调|调暖|暖|偏暖)(些|点|一点|一些)?$/.test(part))tag='warm';
         if(/^(冷调|调冷|冷|偏冷)(些|点|一点|一些)?$/.test(part))tag='cold';
         if(/^(方形|裁成方形|裁成正方形|1:1|裁成1:1)$/.test(part))tag='square';
         if(/^(?:只|直接)?(?:给|发)(?:我)?原[片图]$/.test(part))tag='original';
         if(/不要修了|不修了|别改了|不要再修|不用修了|取消精修|别修了|不用再修|不需要修了|保持原样/.test(part))tag='stop';
         if(/别直接发|不发最终|不要直接发|先不发成片/.test(part))tag='proof';
         if(/不要发预览|别发预览|不发预览|不要原片|别发原片|别给原图|不用发|不发原/.test(part))tag='';
         if(/别加字|不要加字|不加字/.test(part)&&part.length<9)tag='notext';
         if(/保留原构图|别裁|不要裁|不裁/.test(part)&&part.length<12)tag='nocrop';
         if(/不用磨皮|不要磨皮|不磨皮|别磨皮/.test(part))tag='noskin';
         if(/不要黑白|不做黑白|别转黑白/.test(part))tag='color';
         if(/(?:不用|不要|不必|无需|别|不再|取消)(提亮|调亮|压暗|调暗|调暖|调冷|加亮)/.test(part)){
           const key=/暖|冷/.test(part)?'色温':'曝光'; actions.push([key,'保持原'+key+'不变',true]);continue
         }
         if(/[不别勿莫]|无需|撤回/.test(part)&&!['stop','nocrop','notext','noskin','proof','color'].includes(tag))tag='';
         if(tag==='stop'||tag==='original')actions.push([tag]);
         else if(tag&&labels[tag])actions.push(labels[tag]);
         else ask(target,t('请确认「'+clause+'」具体怎么处理。','What should be done for “'+clause+'”?'))
       }
     }
     for(const id of target){
       const r=rows.get(id);add(r,src);
       for(const [key,value,keep] of actions){
         if(key==='stop'){if(!r.off)stop(r,t('保持原样，不再修改','Leave unchanged'));continue}
         if((key==='original'&&r.items.has('交付'))||(key==='交付'&&r.items.has('原片'))){
           ask([id],id+t(' 同时提到预览和原片，请确认应先交哪一种。',' — Send the preview or the original first?'));continue
         }
         if(key==='original'){stop(r,'');put(r,'原片','交付原片');put(r,'禁止','不修图',true);continue}
         if(r.off||r.items.has('原片')&&key!=='交付'){ask([id],t('此前已取消或只交原片，请确认是否重新开始修改。','Editing was cancelled. Should it resume?'));continue}
         put(r,key,value,!!keep,rev)
       }
     }
   }
 }
 const result=[...rows.values(),...misc];
 for(const r of result)if(!r.touched||(!r.off&&!r.items.size&&!r.claims.length))r.claims.push(t('没有明确操作，请确认是否保持原样。','No clear edit. Leave this photo unchanged?'));
 return result.map(finish)
}
