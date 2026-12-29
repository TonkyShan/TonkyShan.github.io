import {t} from './i18n.js';

export const layerTitle=layer=>layer.type==='background'?t('换背景','New background'):
 layer.type==='heal'?t('消除','Heal'):t('局部曝光 ','Local exposure ')+layer.ev+' EV';

export function surface(w,h){
 const c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 return c
}

// Find a nearby, non-overlapping patch with similar colors along its edges.
export function matchPatch(canvas,stroke){
 const w=canvas.width,h=canvas.height,r=stroke.size*Math.min(w,h)/2;
 let x=w,y=h,u=0,v=0;
 for(const [a,b] of stroke.points){
  x=Math.min(x,a*w-r);u=Math.max(u,a*w+r);
  y=Math.min(y,b*h-r);v=Math.max(v,b*h+r)
 }
 x=Math.max(0,Math.floor(x));y=Math.max(0,Math.floor(y));
 u=Math.min(w,Math.ceil(u));v=Math.min(h,Math.ceil(v));
 const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const border=[];
 for(let i=x;i<u;i++){
  if(y)border.push((y-1)*w+i);
  if(v<h)border.push(v*w+i)
 }
 for(let i=y;i<v;i++){
  if(x)border.push(i*w+x-1);
  if(u<w)border.push(i*w+u)
 }
 let best=Infinity,offset;
 const dx=u-x,dy=v-y;
 for(let j=Math.max(-y,-2*dy-36);j<=Math.min(h-v,2*dy+36);j++){
  for(let i=Math.max(-x,-2*dx-36);i<=Math.min(w-u,2*dx+36);i++){
   if(Math.abs(i)<dx&&Math.abs(j)<dy)continue;
   if(i+x===0&&x||j+y===0&&y||u+i===w&&u<w||v+j===h&&v<h)continue;
   let cost=(i*i+j*j)*border.length*.012;
   const shift=(j*w+i)*4;
   for(const p of border){
    const k=p*4;
    for(let c=k;c<k+3;c++)cost+=(data[c]-data[c+shift])**2;
    if(cost>=best)break
   }
   if(cost<best){best=cost;offset=[i/w,j/h]}
  }
 }
 return offset
}

export function brush(ctx,stroke,w,h,color){
 ctx.strokeStyle=color;ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=stroke.size*Math.min(w,h);
 ctx.beginPath();
 const [x,y]=stroke.points[0];
 ctx.moveTo(x*w,y*h);ctx.lineTo(x*w+.001,y*h);
 for(const [a,b] of stroke.points)ctx.lineTo(a*w,b*h);
 ctx.stroke()
}

function background(ctx,layer,w,h){
 const mask=surface(320,320),m=mask.getContext('2d'),pixels=m.createImageData(320,320);
 for(let i=0;i<layer.mask.length;i++)pixels.data[i*4+3]=255-layer.mask[i];
 m.putImageData(pixels,0,0);
 ctx.drawImage(mask,0,0,w,h);
 for(const stroke of layer.strokes){
  ctx.globalCompositeOperation=stroke.restore?'destination-out':'source-over';
  brush(ctx,stroke,w,h,'black')
 }
 ctx.globalCompositeOperation='source-in';
 if(layer.image){
  const {width,height}=layer.image,bg=surface(width,height),k=Math.max(w/width,h/height);
  bg.getContext('2d').putImageData(layer.image,0,0);
  ctx.drawImage(bg,(w-width*k)/2,(h-height*k)/2,width*k,height*k)
 }else{
  ctx.fillStyle=layer.color;ctx.fillRect(0,0,w,h)
 }
}

// Layer bounds are in original image pixels. A later crop only changes the viewport.
export function composite(ctx,layer,view){
 const [x,y,width,height]=layer.rect;
 const sx=ctx.canvas.width/view[2],sy=ctx.canvas.height/view[3];
 const left=Math.round((x-view[0])*sx),top=Math.round((y-view[1])*sy);
 const w=Math.round(width*sx),h=Math.round(height*sy);
 if(layer.type==='background'){
  const temp=surface(w,h);
  background(temp.getContext('2d'),layer,w,h);
  ctx.drawImage(temp,left,top);temp.width=0;return
 }
 for(const stroke of layer.strokes){
  const radius=stroke.size*Math.min(w,h)/2;
  let x0=w,y0=h,x1=0,y1=0;
  for(const [x,y] of stroke.points){
   x0=Math.min(x0,x*w-radius);x1=Math.max(x1,x*w+radius);
   y0=Math.min(y0,y*h-radius);y1=Math.max(y1,y*h+radius)
  }
  if(layer.type==='light'){
   x0-=radius;y0-=radius;x1+=radius;y1+=radius
  }
  const a=Math.max(0,Math.floor(x0)),b=Math.max(0,Math.floor(y0));
  const patch=surface(Math.min(w,Math.ceil(x1))-a,Math.min(h,Math.ceil(y1))-b);
  const p=patch.getContext('2d');
  p.translate(-a,-b);
  p.filter='blur('+Math.max(.5,radius*(layer.type==='light'?.34:.12))+'px)';
  brush(p,stroke,w,h,'#fff');
  p.filter='none';p.globalCompositeOperation='source-in';
  const [dx,dy]=stroke.offset||[0,0];
  p.drawImage(ctx.canvas,-left-Math.round(dx*w),-top-Math.round(dy*h));
  if(layer.type==='light'){
   const img=p.getImageData(0,0,patch.width,patch.height),gain=2**layer.ev;
   for(let i=0;i<img.data.length;i+=4)for(let c=i;c<i+3;c++)img.data[c]*=gain;
   p.putImageData(img,0,0)
  }
  ctx.drawImage(patch,left+a,top+b);patch.width=0
 }
}
