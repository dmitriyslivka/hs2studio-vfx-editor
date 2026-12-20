// Run with a Playwright Page against Vite dev server (see PROGRESS).
import fs from 'node:fs';
export default async function capture(page){
 await page.route('**/capture-fantasy',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0">'}));
 await page.goto(new URL('/capture-fantasy',page.url()).href);
 const {n,ids}=await page.evaluate(async()=>{
  const {createScene}=await import('/src/scene.ts'),{fantasy,revise,upgradedIDs}=await import('/src/fantasy.ts'),{art}=await import('/src/art.ts'),{lengthOf}=await import('/src/model.ts');
  const c=document.createElement('canvas');c.style='width:420px;height:420px;position:absolute;top:0';document.body.append(c);
  const s=createScene(c,()=>{},()=>{});s.configure(-1,'select',false,false);if(!s.webgl)throw Error('WebGL required');let last;
  window.capture=async(i,v,t,mode)=>{const pr=mode==='old'?art[i]:mode==='new'?revise(art[i],i):fantasy[i];if(last!==pr){s.build(pr);await s.ready();last=pr}s.view(v);s.frame(mode?2.4:t*lengthOf(pr));return c.toDataURL('image/jpeg',.94).split(',')[1]};window.controls=async i=>{const pr=fantasy[i];await window.capture(i,'',.5,'');return {...pr,still:true,frameTime:lengthOf(pr)*.5,baked:s.bake()}};return {n:fantasy.length,ids:upgradedIDs}
 });
 fs.mkdirSync('public/fx',{recursive:true});
 const take=async(i,path,v='',t=.45,mode='')=>{const url='public/fx/'+path+'.jpg';if(process.env.RESUME&&fs.existsSync(url))return;fs.writeFileSync(url,Buffer.from(await page.evaluate(args=>window.capture(...args),[i,v,t,mode]),'base64'))};
 fs.mkdirSync('Studio/Control',{recursive:true});
 for(const i of [0,6,3,5,1,2,8,11]){const pose=await page.evaluate(i=>window.controls(i),i);fs.writeFileSync('Studio/Control/'+pose.name+'.json',JSON.stringify(pose,null,2))}
 for(let i=0;i<n;i++)await take(i,i);
 for(const i of ids)for(const mode of ['old','new'])await take(i,mode+i,'',0,mode);
 for(let i=0;i<14;i++){for(const [j,v] of ['Спереди','Сбоку','Три четверти','Сзади'].entries())await take(i,`${i}-v${j}`,v,.5);for(let j=1;j<10;j+=2)await take(i,`${i}-t${j}`,'',j/10)}
}
