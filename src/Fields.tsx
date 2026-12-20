import {ChevronDown,Wind,Trash2,Plus} from 'lucide-react';
import {field,kinds,type Field} from './motion';
import type {Project} from './model';
export function Fields({p,update}:{p:Project,update:(p:Project,k:string)=>void}){
 const list=p.fields||[];
 function set(i:number,d:Partial<Field>,key=''){update({...p,fields:list.map((f,j)=>i===j?{...f,...d}:f)},key?'field'+i+key:'')}
 return <details className="force"><summary><ChevronDown/><Wind/>Поля движения · {list.length}</summary>
 <label><input type="checkbox" checked={!!p.guides} onChange={e=>update({...p,guides:e.target.checked},'')}/> Показать области</label>
 {list.map((f,i)=><div key={i}><div><input aria-label="Включить поле" type="checkbox" checked={f.enabled} onChange={e=>set(i,{enabled:e.target.checked})}/><select value={f.kind} onChange={e=>set(i,{kind:+e.target.value})}>{kinds.map((k,j)=><option key={k} value={j}>{k}</option>)}</select><button title="Удалить поле" onClick={()=>update({...p,fields:list.filter((_,j)=>i!==j)},'')}><Trash2/></button></div>
 {(['x','dx','radius'] as const).map((label,j)=><div key={label}>{['XYZ','Вектор','R / сила / спад'][j]}{([['x','y','z'],['dx','dy','dz'],['radius','strength','falloff']] as const)[j].map(k=><input key={k} aria-label={k} title={k} type="number" step="0.1" value={f[k]} onChange={e=>set(i,{[k]:Math.min(20,Math.max(j===2?.01:-20,+e.target.value))},k)}/>)}</div>)}
 <div>Кривая по возрасту частицы</div><div>{f.keys.map((v,j)=><input key={j} type="number" min={0} max={2} step={.1} value={v} aria-label={`${25*j}%`} onChange={e=>set(i,{keys:f.keys.map((a,k)=>k===j?Math.max(0,Math.min(2,+e.target.value)):a)},'keys')}/>)}</div></div>)}
 <button disabled={list.length>=8} onClick={()=>update({...p,fields:[...list,field()],guides:true},'')}><Plus/>Добавить поле</button></details>
}
