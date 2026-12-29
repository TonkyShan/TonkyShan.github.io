// Keep model loading and inference off the UI thread.
self.onmessage=async({data})=>{
 try{
  const ort=await import('./ort.wasm.min.mjs');
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=new URL('./',location.href).href;
  const session=await ort.InferenceSession.create(new URL('u2netp.onnx',location.href).href,{executionProviders:['wasm']});
  const size=320*320,input=new Float32Array(3*size);
  for(let c=0;c<3;c++){
   const mean=[.485,.456,.406][c],std=[.229,.224,.225][c];
   for(let i=0;i<size;i++)input[c*size+i]=(data[i*4+c]/255-mean)/std
  }
  const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,320,320])});
  const values=outputs[session.outputNames[0]].data;
  let low=Infinity,high=-Infinity;
  for(const v of values){low=Math.min(low,v);high=Math.max(high,v)}
  if(!(high-low>.03))throw Error('No subject');
  const mask=Uint8ClampedArray.from(values,v=>((v-low)/(high-low)-.15)*255/.7);
  self.postMessage(mask,[mask.buffer])
 }catch{self.postMessage(null)}
}
