import {Fields} from './Fields';
import {memo,useState,useEffect,useRef} from 'react';
import {LayoutGrid,Star,Search,ChevronDown,SlidersHorizontal,Palette,RotateCcw,Orbit,Clapperboard,Maximize2} from 'lucide-react';
import {fantasy,upgradedIDs} from './fantasy';
import {original} from './art';
import {library,cinema as art} from './Library';
import {lengthOf,type Layer,type Project} from './model';
import {createScene} from './scene';
export const laneColors=['#9c83ff','#58abff','#54d8cb','#d68cff','#ffb674'];
export const Shelf=memo(function Shelf({current,load,expand,expanded}:{expanded:boolean;current:Project;load:(p:Project)=>void;expand:()=>void}){
 const [q,query]=useState(''),[cat,filter]=useState('Все категории'),[fav,only]=useState(false),[stars,set]=useState<number[]>(()=>JSON.parse(localStorage.getItem('lb-stars')||'[]'));
 useEffect(()=>{if(!expanded)set(JSON.parse(localStorage.getItem('lb-stars')||'[]'))},[expanded]);
 const projects=cat==='Оригиналы 2.1'?library.slice(0,121):cat==='Ray / Equilibrium'?fantasy.filter(p=>p.category==='Рей'||p.name==='Silver Spatial Rift'):cat==='Fantasy Magic'?fantasy:[...fantasy,...art];
 const results=projects.filter(p=>(!fav||stars.includes(library.indexOf(p)))&&(cat==='Все категории'||cat==='Ray / Equilibrium'||cat==='Fantasy Magic'||cat==='Оригиналы 2.1'||cat===p.category)&&[p.name,p.category,p.description,...(p.tags||[])].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
 return <><div className="panelTitle"><LayoutGrid/>Библиотека<span className="badge">{results.length}</span><div className="spacer"/><button title="Развернуть каталог" onClick={expand}><Maximize2/></button></div>
 <div className="find"><Search/><input placeholder="Поиск эффектов..." value={q} onChange={e=>query(e.target.value)}/></div>
 <div className="filters2"><select aria-label="Категория" value={cat} onChange={e=>filter(e.target.value)}>{['Все категории','Fantasy Magic','Ray / Equilibrium','Оригиналы 2.1',...new Set([...fantasy,...art].map(p=>p.category!))].map(s=><option key={s}>{s}</option>)}</select><button className={fav?'active':''} title="Избранное" onClick={()=>only(!fav)}><Star fill={fav?'currentColor':'none'}/></button></div>
 <div className="shelf scroll">{results.map(p=>{const i=art.indexOf(p),id=library.indexOf(p)-121,sid=library.indexOf(p),marked=stars.includes(sid);return <div key={sid} className={'cover '+(current.name===p.name&&current.tags?.includes('2.3')===p.tags?.includes('2.3')&&p.layers.length===current.layers.length?'chosen':'')}>
 <button title={p.name+' · '+p.description} onClick={()=>load(p)}><i style={fantasy.includes(p)?{backgroundImage:`url(./fx/${fantasy.indexOf(p)}.jpg)`}:i>=0?{backgroundImage:upgradedIDs.includes(i)?`url(./fx/new${i}.jpg)`:`url(./frames/${i}.jpg)`}:{backgroundImage:'url(./atlas.jpg)',backgroundSize:'1100% 1100%',backgroundPosition:`${(id+121)%11*10}% ${Math.floor((id+121)/11)*10}%`}}/><span>{p.name}</span></button>
 <button aria-label={'Избранное: '+p.name} onClick={()=>{const next=marked?stars.filter(x=>x!==sid):[...stars,sid];set(next);localStorage.setItem('lb-stars',JSON.stringify(next))}}><Star fill={marked?'#ffce68':'none'} style={{color:marked?'#ffce68':''}}/></button></div>})}{!results.length&&<p>Эффекты не найдены</p>}</div></>
},(a,b)=>a.current===b.current&&a.expanded===b.expanded);
export function Quick({p,update,time,seek}:{time:number;seek:(n:number)=>void;p:Project;update:(v:Project,k:string)=>void}){
 const [phase,choose]=useState(4);
 const base=p.tags?.includes('2.3')?fantasy.find(a=>a.name===p.name):original(p)?art.find(a=>a.name===p.name):undefined,first=p.layers.find(x=>!x.locked&&!x.parent);if(!first)return null;
 const ref=base?.layers[p.layers.indexOf(first)];
 function range(title:string,value:number,min:number,max:number,step:number,fn:(v:number)=>void,suffix=''){
 return <label className="macro" key={title}>{title}<input aria-label={title} type="range" style={{background:`linear-gradient(90deg,var(--mint) ${100*(value-min)/(max-min)}%,#343844 0)`}} value={value} min={min} max={max} step={step} onChange={e=>fn(+e.target.value)}/><input type="number" aria-label={title+' значение'} value={+value.toFixed(2)} min={min} max={max} step={step} onChange={e=>{const n=+e.target.value;if(n>=min&&n<=max)fn(n)}}/><small>{suffix}</small></label>}
 const scale=first.sx/(ref?.sx||1)||1,duration=lengthOf(p);
 function apply(key:string,n:number){update({...p,layers:p.layers.map(l=>{if(l.locked)return l;switch(key){case 'duration':return {...l,delay:l.delay*n/duration,duration:l.duration*n/duration};case 'scale':return l.parent?l:{...l,sx:l.sx*n/scale,sy:l.sy*n/scale,sz:l.sz*n/scale,x:l.x*n/scale,y:l.y*n/scale,z:l.z*n/scale};case 'opacity':return {...l,opacity:Math.min(1,l.opacity*n/(first!.opacity||1))};case 'glow':return {...l,glow:l.glow*n/(first!.glow||1)};default:return {...l,sim:n}}})},key)}
 function adjust(title:string,key:'radius'|'width'|'height'|'warp'|'orbit'|'opacity'|'scrollY'|'fresnel'|'ripple'|'glow'|'sx'|'sy',min:number,max:number,test:(l:Layer)=>boolean){
    const a=p.layers.find(l=>test(l)&&!l.locked);if(!a)return null;
    return range(title,a[key],min,max,.01,n=>update({...p,layers:p.layers.map(l=>l.locked||!test(l)?l:{...l,[key]:n})},title))
 }
 const source=first.name==='Горизонт'?p.layers[1]||first:first;
 const colors=[source.color,source.middle||p.layers[2]?.color||'#97aeff',source.end];
 const tint=(i:number,c:string)=>update({...p,layers:p.layers.map(l=>l.locked||l.name==='Горизонт'?l:{...l,[['color','middle','end'][i]]:c})},'color'+i);
 return <div className="quick"><details open><summary><ChevronDown/><SlidersHorizontal/>Основные параметры{base&&<button title="Вернуть исходную композицию" onClick={e=>{e.preventDefault();update(base,'')}}><RotateCcw/></button>}</summary>
 {range('Масштаб',scale,.1,3,.01,n=>apply('scale',n))}
 {range('Интенсивность',first.glow,.05,2,.01,n=>apply('glow',n))}
 {range('Скорость',first.sim,.1,3,.05,n=>apply('sim',n))}
 {range('Длительность',duration,.5,15,.1,n=>apply('duration',n),'с')}
 {range('Прозрачность',first.opacity*100,1,100,1,n=>apply('opacity',n/100),'%')}
 </details><details open><summary><ChevronDown/><Palette/>Палитра</summary>
 <div className="spectrum" style={{background:`linear-gradient(90deg,${colors.join(',')})`}}>{colors.map((c,i)=><input key={i} type="color" aria-label={['Начало','Середина','Конец'][i]} value={c} onChange={e=>tint(i,e.target.value)}/>)}</div>
 <div className="swatches">{['#ffffff','#96eaff','#519aff','#8163ff','#c37bff','#ff71ad','#ffae62','#65e5be'].map(c=><button key={c} title={'Тонировать '+c} style={{background:c}} onClick={()=>update({...p,layers:p.layers.map(l=>l.locked||l.name==='Горизонт'?l:{...l,color:c,middle:'',end:c})},'tint')}/>)}</div>
 {base&&<div className="variants">{['Subtle','Standard',base.category==='Рей'||base.name==='Silver Spatial Rift'?'Manifestation':'Cinematic'].map((s,i)=><button key={s} className={(p.variant??1)===i?"pickedMode":""} onClick={()=>update({...p,variant:i,layers:p.layers.map((l,j)=>{const b=base.layers[j];return !b||l.locked?l:{...l,orbit:b.orbit*[.72,1,1.18][i],spin:b.spin*[.72,1,1.18][i],size:b.size*[.86,1,1.07][i],glow:b.glow*[.74,1,1.11][i],rate:Math.min(1000,Math.round(b.rate*[.7,1,1.45][i])),fadeIn:Math.min(1-l.fadeOut,b.fadeIn*[1.24,1,.73][i])}})},'variant')}>{s}</button>)}</div>}
 {(base?.category==='Рей'||base?.name==='Silver Spatial Rift')&&<select className="placement" aria-label="Размещение" value="" onChange={e=>{
 const [x,y,z,k]=[[0,0,0,1],[0,.04,0,.22],[0,-.22,0,.32],[0,-.51,-.38,.53],[.48,-.73,.18,.16],[0,-.67,0,.58],[0,-1.61,0,.48]][+e.target.value];
 update({...p,layers:p.layers.map((l,j)=>{const b=base.layers[j];if(l.locked||l.parent||!b)return l;return {...l,x:x+b.x*k,y:y+b.y*k,z:z+b.z*k,sx:b.sx*k,sy:b.sy*k,sz:b.sz*k}})},'placement')
 }}><option disabled value="">Размещение у манекена</option>{['Центр сцены','Голова','Плечи','За спиной','Ладонь','Вокруг тела','Пол'].map((s,i)=><option key={s} value={i}>{s}</option>)}</select>}
 </details>
 {p.category==='Гравитация'&&p.layers.some(l=>l.kind===0)&&<details open><summary><ChevronDown/><Orbit/>Гравитация</summary>
 {(['radius','pull','orbit','rate'] as const).map((k,i)=>{const a=p.layers.find(l=>l.kind===0&&!l.locked);if(!a)return null;return range(['Радиус поля','Притяжение','Вращение','Частицы'][i],a[k],0,[6,3,3,1000][i],i===3?1:.01,n=>update({...p,layers:p.layers.map(l=>l.kind!==0||l.locked?l:{...l,[k]:n})},k))})}</details>}
 {p.category==='Пространство'&&<details open><summary><ChevronDown/><Orbit/>Пространство</summary>
 {adjust('Ширина','sx',.05,3,l=>l.kind===10)}{adjust('Высота','sy',.05,3,l=>l.kind===10)}{adjust('Излом','warp',0,1,l=>l.kind===10)}{adjust('Мембрана','opacity',0,1,l=>l.kind===10&&l.meshType===10)}
 </details>}
 {p.category==='Духи'&&<details open><summary><ChevronDown/><Orbit/>Духовная энергия</summary>
 {adjust('Сияние','glow',0,2,l=>l.kind===10)}{adjust('Течение','scrollY',-.5,.5,l=>l.image==='woven.jpg'||l.image==='rain.jpg')}{adjust('Проекция','opacity',0,1,l=>l.image==='spirit.jpg')}{adjust('Нити','width',.001,.15,l=>[7,12].includes(l.meshType))}
 </details>}
 {(p.category==='Ядра'||/Orb|Sphere/.test(p.name))&&<details open><summary><ChevronDown/><Orbit/>Энергия ядра</summary>
 {adjust('Ядро','radius',.1,2,l=>l.kind===10&&l.meshType===0)}{adjust('Свечение','glow',0,2,l=>l.kind===3||l.meshType===9)}{adjust('Оболочка','ripple',0,.2,l=>l.kind===10)}{adjust('Кромка','fresnel',0,5,l=>l.kind===10)}{adjust('Скорость','orbit',-3,3,l=>l.kind===10&&l.orbit!==0)}
 </details>}
 <details open><summary><ChevronDown/><Clapperboard/>Постановочный кадр</summary>
 {range('Фаза',time/duration*100,0,100,.1,n=>seek(n*duration/100),'%')}
 {range('Seed',first.seed,0,99999,1,n=>update({...p,layers:p.layers.map(l=>l.locked?l:{...l,seed:(100000+l.seed-first.seed+Math.round(n))%100000})},'seed'))}
 <label style={{display:'flex',alignItems:'center',gap:8,fontSize:12}}><input type="checkbox" checked={p.layers.every(l=>l.loop)} onChange={e=>update({...p,layers:p.layers.map(l=>l.locked?l:{...l,loop:e.target.checked})},'')}/>Цикл слоёв в Studio</label>
 <select className="placement" aria-label="Фаза проявления" value="" onChange={e=>seek(duration*Number(e.target.value))}><option value="" disabled>Выбрать фазу</option>{['Зарождение','Накопление','Формирование','Проявление','Удержание','Пик','Затухание','Остаточное движение'].map((s,i)=><option key={s} value={[.05,.13,.22,.32,.48,.67,.86,.96][i]}>{s}</option>)}</select>
 {(p.category==='Ядра'||/Orb|Sphere/.test(p.name))&&<select className="placement" value="" aria-label="Состояние сферы" onChange={e=>{const i=Number(e.target.value);const start=[.01,.02,.19,.35,.22,.22,1][i],end=[.24,.19,.19,1,.48,.22,.01][i];update({...p,envelope:Array.from({length:17},(_,j)=>start+(end-start)*j/16),destination:i===4?[0,.9,0]:i===5?[1.5,.4,0]:undefined},'state');seek(duration*.5)}}><option disabled value="">Состояние сферы</option>{['Зарождение','Формирование в ладони','Удержание','Нарастание','Отделение','Перемещение','Рассеивание'].map((s,i)=><option key={s} value={i}>{s}</option>)}</select>}
 {p.destination&&p.destination.map((v,i)=>range('Цель '+'XYZ'[i],v,-5,5,.01,n=>update({...p,destination:p.destination!.map((a,j)=>j===i?n:a)},'dest'+i)))}
 </details><details><summary><ChevronDown/><Orbit/>Кривые фаз</summary>
 <select className="placement" aria-label="Редактировать фазу" value={phase} onChange={e=>{choose(+e.target.value);seek(duration*(+e.target.value+.5)/8)}}>{['Зарождение','Накопление','Формирование','Проявление','Удержание','Пик','Затухание','Остаточное движение'].map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
 <svg style={{width:'100%',height:68}} viewBox="0 0 240 68" preserveAspectRatio="none"><rect x={phase*30} width="30" height="68" fill="#33294f"/><polyline points={Array.from({length:17},(_,i)=>`${i*15},${67-(p.envelope?.[i]??1)*22}`).join(' ')} stroke="#bba2ff" strokeWidth="2" fill="none"/></svg>
 {['Начало','Середина','Конец'].map((s,j)=>{const i=phase*2+j;return range(s,p.envelope?.[i]??1,.01,3,.01,n=>update({...p,envelope:Array.from({length:17},(_,k)=>i===k?n:p.envelope?.[k]??1)},'phase'+i),'×')})}
 <button onClick={()=>update({...p,envelope:undefined,destination:undefined},'')}>Сбросить траекторию</button>
 </details><Fields p={p} update={update}/></div>
}
export function Before({project,time,grid,view,bg,figure,source}:{source:ReturnType<typeof createScene>|null,project:Project,time:number,grid:boolean,view:string,bg:number,figure:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),scene=useRef<ReturnType<typeof createScene>|null>(null),base=original(project)!;
 useEffect(()=>{const s=createScene(canvas.current!,()=>{},()=>{});scene.current=s;s.build(base);s.configure(-1,'select',grid,false);s.backdrop(bg,figure);s.view(view);let frame=0;const draw=()=>{if(source)s.follow(source.pose());s.frame(clock.current);frame=requestAnimationFrame(draw)};draw();return()=>{cancelAnimationFrame(frame);s.dispose()}},[base,grid,view,bg,figure,source]);
 const clock=useRef(0);clock.current=time*lengthOf(base)/lengthOf(project);
 return <div className="before"><canvas ref={canvas}/><b>2.1 · До</b></div>
}
