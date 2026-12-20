import assert from 'node:assert/strict';import fs from 'node:fs';
export default async function test(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const choose=async (name)=>p.getByRole('button',{name,exact:true}).first().click({timeout:8000});
 const label=async()=>p.locator('.time strong').innerText();
 await p.locator('[aria-label="Фаза проявления"]').selectOption('0.67');assert.equal(await label(),'4.02');
 await choose('Сохранить');await p.reload();await p.locator('.time strong').waitFor();assert.equal(await label(),'4.02');
 await choose('Экспорт');const down=p.waitForEvent('download',{timeout:15000});await p.getByText('Пакет · ZIP').first().click();const zip=await down;
 await p.locator('.shelf .cover').nth(1).locator('button').first().click();assert.equal(await p.locator('button.title').innerText(),'Frost Bloom');
 await p.locator('input[accept=".json,.zip"]').first().setInputFiles({name:'test.zip',mimeType:'application/zip',buffer:fs.readFileSync(await zip.path())});await p.waitForFunction(()=>document.querySelector('.time strong')?.innerText==='4.02');
 await p.locator('details.force summary').click();await p.getByText('Добавить поле').click();await p.locator('details.force select').selectOption('4');await p.waitForTimeout(500);
 await p.locator('[title="Удалить поле"]').first().click();
 const results=await p.evaluate(async()=>{
  const {createScene}=await import('/src/scene.ts'),{fantasy}=await import('/src/fantasy.ts'),{field}=await import('/src/motion.ts');
  const c=document.createElement('canvas');c.style='position:fixed;top:0;left:0;width:320px;height:320px';document.body.append(c);
  const s=createScene(c,()=>{},()=>{});s.configure(-1,'select',false,false);const effect=fantasy[0];s.build(effect);await s.ready();s.frame(2.4);const a=JSON.stringify(s.bake());s.frame(4.7);s.frame(2.4);const deterministic=a===JSON.stringify(s.bake());
  const fields=Array.from({length:11},(_,kind)=>({...field(),kind}));for(const f of fields){s.build({...effect,fields:[f]});s.frame(2.4);if(a===JSON.stringify(s.bake()))throw Error('inactive field '+f.kind)}
  const multi={...effect,quality:0,layers:[...effect.layers,...fantasy[11].layers,...fantasy[5].layers]};s.build(multi);await s.ready();s.frame(2.1);
  const start=performance.now();for(let i=0;i<30;i++){s.frame(2.2+i/30);if(i%5===4)c.toDataURL()}
  const elapsed=performance.now()-start; s.dispose();c.remove();return {deterministic,elapsed,webgl:s.webgl,layers:multi.layers.length};
 });console.log(JSON.stringify(results));assert(results.deterministic);assert.deepEqual(errors,[]);console.log('Browser OK: phase, local restore, zip roundtrip, fields, rewind, multi-layer disposal');
}
