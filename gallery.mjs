// Optional tooling, not required to run Aether. Start Vite on port 5173 first.
import {chromium as pw} from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
const browser=await pw.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
try{
 const page=await browser.newPage();
 page.on('pageerror',console.error);page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
 await page.route('**/review-canvas',r=>r.fulfill({contentType:'text/html',body:'<canvas style="height:364px;width:364px"></canvas>'}));
 await page.goto('http://localhost:5173/review-canvas');
 const n=await page.evaluate(async()=>{
  const {createScene}=await import('/src/scene.ts');const {art,original}=await import('/src/art.ts');const {lengthOf}=await import('/src/model.ts');
  const c=document.querySelector('canvas'),s=createScene(c,()=>{},()=>{});if(!s.webgl)throw Error('WebGL required');s.configure(-1,'select',false,false);
  window.snap=async i=>{
   const p=art[i],old=original(p),frames=[];
   const take=(view,t)=>{s.view(view);s.frame(t);frames.push(c.toDataURL('image/jpeg',.94).split(',')[1])};
   if(i<26){s.build(old);await s.ready();take('',lengthOf(old)*.4)}
   s.build(p);await s.ready();take('',lengthOf(p)*.4);
   if(i<26){for(const view of ['Спереди','Сбоку','Три четверти','Сзади'])take(view,lengthOf(p)*.4);for(const t of [.04,.25,.5,.75,.96])take('',lengthOf(p)*t)}
   return frames;
  };return art.length;
 });
 const dir='public/frames';fs.mkdirSync(dir,{recursive:true});const contact=[];
 for(let i=0;i<n;i++){
  const file=`${dir}/${i}.jpg`;
  if((i>=Number(process.argv[2]||0)&&i<Number(process.argv[3]||n))||!fs.existsSync(file)){
   const shots=await page.evaluate(i=>window.snap(i),i);const row=[];
   for(const [j,src] of shots.entries()){
    const raw=Buffer.from(src,'base64');if(j===(i<26?1:0))fs.writeFileSync(file,raw);
    if(i<26)row.push({left:j*220,top:0,input:await sharp(raw).resize(220).png().toBuffer()});
   }
   if(i<26)await sharp({create:{width:2420,height:220,channels:3,background:'#080910'}}).composite(row).jpeg({quality:92}).toFile(`${dir}/sheet${i}.jpg`);
  }
  contact.push({left:(i%10)*184,top:Math.floor(i/10)*184,input:await sharp(file).resize(184).png().toBuffer()});console.log(i+1);
 }
 await sharp({create:{width:1840,height:Math.ceil(n/10)*184,channels:3,background:'#080910'}}).composite(contact).jpeg({quality:94}).toFile(`${dir}/contact.jpg`);
}finally{await browser.close()}
