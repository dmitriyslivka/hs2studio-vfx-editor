import {Vector3} from 'three';
import {sampleKeys} from './model';
export const kinds=['Притяжение','Отталкивание','Гравитация','Вихрь','Спираль','Турбулентность','Поток','Направление','Схождение','Расширение','Время'];
export const field=()=>({kind:0,enabled:true,x:0,y:0,z:0,dx:0,dy:1,dz:0,radius:4,strength:1,falloff:1,keys:[0,1,1,1,0]});
export type Field=ReturnType<typeof field>;
const delta=new Vector3(),axis=new Vector3();
export function displace(v:Vector3,fields:Field[],age:number,u:number){
 for(const f of fields){if(!f.enabled)continue;
  delta.set(f.x,f.y,f.z);v.sub(delta);const r=v.length();
  if(r<f.radius){const s=sampleKeys(f.keys,u,4)*f.strength*Math.pow(1-r/f.radius,f.falloff),t=s*age;
   axis.set(f.dx,f.dy,f.dz);if(axis.lengthSq()<1e-8)axis.y=1;axis.normalize();
   switch(f.kind){
    case 0:v.multiplyScalar(Math.exp(-t));break;
    case 1:v.multiplyScalar(1+t/(.1+r));break;
    case 2:v.y-=.5*t*age;break;
    case 3:v.applyAxisAngle(axis,t);break;
    case 4:v.applyAxisAngle(axis,t*2).multiplyScalar(Math.exp(-t*.47));break;
    case 5:v.addScaledVector(delta.set(Math.sin(v.z*5+age*3),Math.cos(v.x*4-age*2),Math.sin(v.y*7+age)),s*.22);delta.set(f.x,f.y,f.z);break;
    case 6:v.addScaledVector(axis,t*(.68+.32*Math.sin(v.x*3+v.z+age)));break;
    case 7:v.addScaledVector(axis,t);break;
    case 8:v.lerp(axis.multiplyScalar(v.dot(axis)),1-Math.exp(-t));break;
    case 9:v.multiplyScalar(1+t);break;
    case 10:v.applyAxisAngle(axis,s*Math.sin(age*3));break;
   }
  }v.add(delta);
 }
}
