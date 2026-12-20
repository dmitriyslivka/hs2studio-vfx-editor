import {zipSync} from 'fflate';
import {lengthOf,type Project} from './model';
import {createScene,images} from './scene';

// Unassociate additive RGB using the smallest alpha that can reproduce it over black.
export function luminousAlpha(data:Uint8ClampedArray){
 for(let i=0;i<data.length;i+=4){
  const a=Math.max(data[i],data[i+1],data[i+2]);data[i+3]=a;
  if(a)for(let j=i;j<i+3;j++)data[j]=data[j]*255/a;
 }
}
export async function capture(p:Project,source:ReturnType<typeof createScene>,time:number,solo:number,frames:number,progress:(s:string)=>void){
 const canvas=document.createElement('canvas');
 canvas.style.cssText='position:fixed;left:-4000px;top:0;width:720px;height:720px;pointer-events:none';document.body.append(canvas);
 const scene=createScene(canvas,()=>{},()=>{});
 try{
  const target=document.createElement('canvas');target.width=target.height=720;
  const ctx=target.getContext('2d',{willReadFrequently:true})!;
  const files:Record<string,Uint8Array>={};
  scene.build(p,solo);scene.configure(-1,'select',false,false);scene.backdrop(3,false);scene.follow(source.pose());
  await scene.ready();await new Promise(requestAnimationFrame);
  for(const l of p.layers)if(l.image&&!images.has(l.image))throw Error('Нет текстуры '+l.image);
  for(let i=0;i<frames;i++){
   progress(`PNG · ${i+1} / ${frames}`);
   scene.frame(frames===1?time:lengthOf(p)*i/frames);
   ctx.drawImage(canvas,0,0,720,720);
   const pixels=ctx.getImageData(0,0,720,720);luminousAlpha(pixels.data);ctx.putImageData(pixels,0,0);
   const blob=await new Promise<Blob>((resolve,reject)=>target.toBlob(b=>b?resolve(b):reject(Error('PNG'))));
   files[`fx_${String(i).padStart(3,'0')}.png`]=new Uint8Array(await blob.arrayBuffer());
  }
  const bytes=frames===1?files['fx_000.png']:zipSync(files,{level:0});
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)]));link.download=p.name+(frames===1?'-alpha.png':'-frames.zip');link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);progress('Экспорт завершён');
 }finally{scene.dispose();canvas.remove()}
}
