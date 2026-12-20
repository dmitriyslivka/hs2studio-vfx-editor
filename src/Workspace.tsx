import {memo,useState,useEffect,useRef} from 'react';
import {LayoutGrid,Star,Search,ChevronDown,SlidersHorizontal,Palette,RotateCcw,Maximize2} from 'lucide-react';
import {art,original} from './art';
import {library} from './Library';
import {lengthOf,type Project} from './model';
import {createScene} from './scene';
export const laneColors=['#9c83ff','#58abff','#54d8cb','#d68cff','#ffb674'];
export const Shelf=memo(function Shelf({current,load,expand,expanded}:{expanded:boolean;current:Project;load:(p:Project)=>void;expand:()=>void}){
 const [q,query]=useState(''),[cat,filter]=useState('Все категории'),[fav,only]=useState(false),[stars,set]=useState<number[]>(()=>JSON.parse(localStorage.getItem('lb-stars')||'[]'));
 useEffect(()=>{if(!expanded)set(JSON.parse(localStorage.getItem('lb-stars')||'[]'))},[expanded]);
 const projects=cat==='Оригиналы 2.1'?library.slice(0,121):art;
 const results=projects.filter(p=>(!fav||stars.includes(library.indexOf(p)))&&(cat==='Все категории'||cat==='Оригиналы 2.1'||cat===p.category)&&[p.name,p.category,p.description,...(p.tags||[])].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
 return <><div className="panelTitle"><LayoutGrid/>Библиотека<span className="badge">{results.length}</span><div className="spacer"/><button title="Развернуть каталог" onClick={expand}><Maximize2/></button></div>
 <div className="find"><Search/><input placeholder="Поиск эффектов..." value={q} onChange={e=>query(e.target.value)}/></div>
 <div className="filters2"><select aria-label="Категория" value={cat} onChange={e=>filter(e.target.value)}>{['Все категории','Оригиналы 2.1',...new Set(art.map(p=>p.category!))].map(s=><option key={s}>{s}</option>)}</select><button className={fav?'active':''} title="Избранное" onClick={()=>only(!fav)}><Star fill={fav?'currentColor':'none'}/></button></div>
 <div className="shelf scroll">{results.map(p=>{const i=art.indexOf(p),id=library.indexOf(p)-121,sid=library.indexOf(p),marked=stars.includes(sid);return <div key={sid} className={'cover '+(current.name===p.name&&p.layers.length===current.layers.length?'chosen':'')}>
 <button title={p.name+' · '+p.description} onClick={()=>load(p)}><i style={i>=0?{backgroundImage:`url(./frames/${i}.jpg)`}:{backgroundImage:'url(./atlas.jpg)',backgroundSize:'1100% 1100%',backgroundPosition:`${(id+121)%11*10}% ${Math.floor((id+121)/11)*10}%`}}/><span>{p.name}</span></button>
 <button aria-label={'Избранное: '+p.name} onClick={()=>{const next=marked?stars.filter(x=>x!==sid):[...stars,sid];set(next);localStorage.setItem('lb-stars',JSON.stringify(next))}}><Star fill={marked?'#ffce68':'none'} style={{color:marked?'#ffce68':''}}/></button></div>})}{!results.length&&<p>Эффекты не найдены</p>}</div></>
},(a,b)=>a.current===b.current&&a.expanded===b.expanded);
export function Quick({p,update}:{p:Project;update:(v:Project,k:string)=>void}){
 const base=original(p)?art.find(a=>a.name===p.name):undefined,first=p.layers.find(x=>!x.locked&&!x.parent);if(!first)return null;
 const ref=base?.layers[p.layers.indexOf(first)];
 function range(title:string,value:number,min:number,max:number,step:number,fn:(v:number)=>void,suffix=''){
 return <label className="macro" key={title}>{title}<input aria-label={title} type="range" style={{background:`linear-gradient(90deg,var(--mint) ${100*(value-min)/(max-min)}%,#343844 0)`}} value={value} min={min} max={max} step={step} onChange={e=>fn(+e.target.value)}/><input type="number" aria-label={title+' значение'} value={+value.toFixed(2)} min={min} max={max} step={step} onChange={e=>{const n=+e.target.value;if(n>=min&&n<=max)fn(n)}}/><small>{suffix}</small></label>}
 const scale=first.sx/(ref?.sx||1)||1,time=lengthOf(p);
 function apply(key:string,n:number){update({...p,layers:p.layers.map(l=>{if(l.locked)return l;switch(key){case 'duration':return {...l,delay:l.delay*n/time,duration:l.duration*n/time};case 'scale':return l.parent?l:{...l,sx:l.sx*n/scale,sy:l.sy*n/scale,sz:l.sz*n/scale,x:l.x*n/scale,y:l.y*n/scale,z:l.z*n/scale};case 'opacity':return {...l,opacity:Math.min(1,l.opacity*n/(first!.opacity||1))};case 'glow':return {...l,glow:l.glow*n/(first!.glow||1)};default:return {...l,sim:n}}})},key)}
 const colors=[first.color,first.middle||p.layers[1]?.color||'#97aeff',first.end];
 const tint=(i:number,c:string)=>update({...p,layers:p.layers.map(l=>l.locked?l:{...l,[['color','middle','end'][i]]:c})},'color'+i);
 return <div className="quick"><details open><summary><ChevronDown/><SlidersHorizontal/>Основные параметры{base&&<button title="Вернуть исходную композицию" onClick={e=>{e.preventDefault();update(base,'')}}><RotateCcw/></button>}</summary>
 {range('Масштаб',scale,.1,3,.01,n=>apply('scale',n))}
 {range('Интенсивность',first.glow,.05,2,.01,n=>apply('glow',n))}
 {range('Скорость',first.sim,.1,3,.05,n=>apply('sim',n))}
 {range('Длительность',time,.5,15,.1,n=>apply('duration',n),'с')}
 {range('Прозрачность',first.opacity*100,1,100,1,n=>apply('opacity',n/100),'%')}
 </details><details open><summary><ChevronDown/><Palette/>Палитра</summary>
 <div className="spectrum" style={{background:`linear-gradient(90deg,${colors.join(',')})`}}>{colors.map((c,i)=><input key={i} type="color" aria-label={['Начало','Середина','Конец'][i]} value={c} onChange={e=>tint(i,e.target.value)}/>)}</div>
 <div className="swatches">{['#ffffff','#96eaff','#519aff','#8163ff','#c37bff','#ff71ad','#ffae62','#65e5be'].map(c=><button key={c} title={'Тонировать '+c} style={{background:c}} onClick={()=>update({...p,layers:p.layers.map(l=>l.locked?l:{...l,color:c,middle:'',end:c})},'tint')}/>)}</div>
 {base?.category==='Рей'&&<div className="variants">{['Subtle','Standard','Manifestation'].map((s,i)=><button key={s} onClick={()=>update({...p,layers:p.layers.map((l,j)=>{const b=base.layers[j];return !b||l.locked?l:{...l,glow:b.glow*[.74,1,1.24][i],rate:Math.min(1000,Math.round(b.rate*[.7,1,1.45][i])),fadeIn:Math.min(1-l.fadeOut,b.fadeIn*[1.24,1,.73][i])}})},'variant')}>{s}</button>)}</div>}
 {base?.category==='Рей'&&<select className="placement" aria-label="Размещение" value="" onChange={e=>{
 const [x,y,z,k]=[[0,0,0,1],[0,.04,0,.22],[0,-.22,0,.32],[0,-.51,-.38,.53],[.48,-.73,.18,.16],[0,-.67,0,.58],[0,-1.61,0,.48]][+e.target.value];
 update({...p,layers:p.layers.map((l,j)=>{const b=base.layers[j];if(l.locked||l.parent||!b)return l;return {...l,x:x+b.x*k,y:y+b.y*k,z:z+b.z*k,sx:b.sx*k,sy:b.sy*k,sz:b.sz*k}})},'placement')
 }}><option disabled value="">Размещение у манекена</option>{['Центр сцены','Голова','Плечи','За спиной','Ладонь','Вокруг тела','Пол'].map((s,i)=><option key={s} value={i}>{s}</option>)}</select>}
 </details></div>
}
export function Before({project,time,grid,view,bg,figure,source}:{source:ReturnType<typeof createScene>|null,project:Project,time:number,grid:boolean,view:string,bg:number,figure:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),scene=useRef<ReturnType<typeof createScene>|null>(null),base=original(project)!;
 useEffect(()=>{const s=createScene(canvas.current!,()=>{},()=>{});scene.current=s;s.build(base);s.configure(-1,'select',grid,false);s.backdrop(bg,figure);s.view(view);let frame=0;const draw=()=>{if(source)s.follow(source.pose());s.frame(clock.current);frame=requestAnimationFrame(draw)};draw();return()=>{cancelAnimationFrame(frame);s.dispose()}},[base,grid,view,bg,figure,source]);
 const clock=useRef(0);clock.current=time*lengthOf(base)/lengthOf(project);
 return <div className="before"><canvas ref={canvas}/><b>2.1 · До</b></div>
}
