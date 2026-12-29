import {composite,layerTitle,surface} from './layers.js';
import {t} from './i18n.js';
import {editPhrase} from './edits.js';

export const base={brightness:0,temp:0,mode:'color',square:false};
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
export function cropArea(edit,w,h){
  const side=Math.min(w,h);
  return edit.square?[Math.round((w-side)*.5),Math.round((h-side)*.5),side,side]:[0,0,w,h]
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
export function renderPhoto(target,still,edit,full=false){
  const [x,y,width,height]=cropArea(edit,still.naturalWidth,still.naturalHeight),k=full?1:Math.min(1,2160/Math.max(width,height));
  target.width=Math.round(width*k);target.height=Math.round(height*k);
  const ctx=target.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#080809';ctx.fillRect(0,0,target.width,target.height);
  if(edit.square&&edit.layers?.some(l=>l.rect[2]!==width||l.rect[3]!==height)){
   const whole=surface(1,1);
   renderPhoto(whole,still,{...edit,square:false},full);
   const sx=whole.width/still.naturalWidth,sy=whole.height/still.naturalHeight;
   ctx.drawImage(whole,x*sx,y*sy,width*sx,height*sy,0,0,target.width,target.height);
   whole.width=0;return
  }
  ctx.drawImage(still,x,y,width,height,0,0,target.width,target.height);
  if(edit.mode!=='color'||edit.brightness||edit.temp){
   for(let top=0;top<target.height;top+=384){
    const img=ctx.getImageData(0,top,target.width,Math.min(384,target.height-top));
    pixels(img,edit);ctx.putImageData(img,0,top)
   }
  }
  for(const layer of edit.layers||[])composite(ctx,layer,[x,y,width,height])
 }
export function describe(e){
  return [e.mode==='mono'?t('黑白','B&W'):e.mode==='spot'?t('仅保留 ','Keep only colors near ')+hex(e.rgb)+t(' 相近颜色',''):t('彩色','Color'),e.temp>0?t('暖调','Warmer'):e.temp<0?t('冷调','Cooler'):t('原色温','Original temperature'),
   e.brightness?t('曝光 ','Exposure ')+(e.brightness*.32).toFixed(2)+' EV':t('原曝光','Original exposure'),e.square?t('正方形裁切','Square crop'):t('保留原构图','Original framing'),...(e.layers||[]).map(layerTitle)].join(' · ')
 }

export function adjustPart(edit,p){
   const s=editPhrase(p).replace(/^直接给原片$/,'原片').replace(/^(请|把画面|帮我|再|改成|改为|稍微|整体|想要|给我)+/,'').replace(/(吧|就好|就行)$/,'');
   if(/^(返回原片|原图|恢复原片|原片)$/.test(s)){Object.assign(edit,base);delete edit.layers;return t('原片','Original')}
   else if(/^(黑白|转黑白|转成黑白|黑白版|去色|黑白的)$/.test(s)){edit.mode='mono';edit.temp=0;return t('黑白','B&W')}
   else if(/^(保留|改回|恢复|还原|不要黑白，?)?彩色$|^不要黑白$/.test(s)){edit.mode='color';return t('彩色','Color')}
   else if(/^(调暖|暖|暖色|偏暖|温暖)(些|点|一点|一些)?$/.test(s)){edit.temp=1;return t('暖调','Warmer')}
   else if(/^(调冷|冷|冷色|偏冷)(些|点|一点|一些)?$/.test(s)){edit.temp=-1;return t('冷调','Cooler')}
   else if(/^(压暗|调暗|暗|降低曝光)(些|点|一点|一些)?$/.test(s)){edit.brightness=Math.max(-5,edit.brightness-1);return t('压暗','Darker')}
   else if(/^(提亮|调亮|亮|增加曝光)(些|点|一点|一些)?$/.test(s)){edit.brightness=Math.min(5,edit.brightness+1);return t('提亮','Brighter')}
   else if(/^(方形|正方形|1:1|裁方形|裁成方形|裁正方形|裁成正方形|裁方|方形裁切)$/.test(s)){edit.square=true;return t('方形','Square')}
   else if(/^(不裁|不裁了|不裁剪|不要裁|保留横版|原构图|保留原构图|取消裁切)$/.test(s)){edit.square=false;return t('原构图','Uncropped')}
   else if(/^(只留|保留|只保留)(红|蓝|绿|黄)色?$/.test(s)){
    edit.rgb=({红:[200,10,5],蓝:[35,78,210],绿:[0,180,40],黄:[248,211,0]})[s.match(/[红蓝绿黄]/)[0]];
    edit.mode='spot';edit.temp=0;return t('局部留色','Spot color')
   }
 return ''
}
