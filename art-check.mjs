import {build} from 'esbuild';import fs from 'node:fs';import assert from 'node:assert/strict';
const code=(await build({stdin:{contents:`export * from './src/art'; export * from './src/geometry'; export * from './src/model'`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const {art,baseline,geometry,parse}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.equal(new Set(baseline).size,121);assert.equal(new Set(art.map(p=>p.name)).size,art.length);
for(const [i,p] of art.entries()){
 const json=JSON.stringify(p,null,2);const file='Studio/Projects/Art'+String(i+1).padStart(3,'0')+'.json';
 try{parse(json);for(const l of p.layers){if(l.image)assert(fs.existsSync('public/'+l.image));if(l.kind===10){const g=geometry(l);for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));g.dispose()}}if(process.argv.includes('--write'))fs.writeFileSync(file,json);else assert.equal(fs.readFileSync(file,'utf8'),json)}catch(e){console.error(p.name,e.message);process.exitCode=1}
}console.log('Art checked:',art.length);
