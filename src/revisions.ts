import {example,preset,names,descriptions,lengthOf,type Layer,type Project} from './model';
import {collection} from './collection';
export const legacy:Project[]=[...collection,...Array.from({length:5},(_,i)=>({...example(i),category:'Объём',description:'Объёмный проект Aether 2'})),...names.map((_,i)=>({...preset(i),category:'Классика',description:descriptions[i]}))];
type D=Partial<Layer>;
export function revisions(tools:typeof import('./art').tools,art:Project[],baseline:number[]){
 const {veil,flow,mesh,glass,mist,disk,ribbon,dust,glyph,series}=tools;
 const flame=(d:D={})=>veil('Язык пламени','flame',{height:2.8,radius:.83,warp:.25,shaderNoise:.66,ripple:.059,...d});
 const smoke=(d:D={})=>mist({opacity:.38,ripple:.033,shaderNoise:.31,...d});
 const wet=(d:D={})=>flow('Водный гребень','#55cfff',{image:'caustic.png',opacity:.69,width:.39,height:1.7,scrollX:-.34,fresnel:1.8,...d});
 const cracks=(d:D={})=>glass({image:'fissures.png',opacity:.72,...d});
 const flash=(d:D={})=>veil('Корона разряда','arc',{rz:90,shaderNoise:.56,pulse:.55,...d});
 const tear=(d:D={})=>veil('Излом','rift',{warp:.48,pulse:.11,...d});
 const core=(d:D={})=>disk({name:'Пульсар',image:'plasma2.jpg',height:.44,radius:1.34,spin:23,...d});
 const sun=(d:D={})=>glyph({radius:1.28,opacity:.76,...d});
 const map:Record<number,[string,Layer[]]>={
 12:['Наклонная магнитосфера',[core({rx:36,sy:.67}),ribbon({rx:88,turns:2.1})]],
 16:['Сплетение токов',[flow('Сердцевина','#5fe7dc',{turns:3.2,width:.16,orbit:-1.3,radius:.49})]],
 17:['Блуждающие следы',[smoke({sy:.23,rz:12,opacity:.27}),dust({noise:1.32,orbit:.69,rate:36,trails:true})]],
 18:['Высоковольтный мост',[flash({height:4.8,radius:.66,opacity:.83})]],
 19:['Трещины оболочки',[mesh('Скол',0,{image:'fissures.png',radius:1.46,ripple:.061,opacity:.51,fadeOut:.42})]],
 21:['Искровой зазор',[flash({radius:.48,height:2.27,warp:.13,pulse:.9})]],
 22:['Коронный разряд',series(5,i=>flash({rz:i*72,height:1.48,radius:.52,ry:i*37,delay:.09*i,opacity:.72}))],
 23:['Наведённые помехи',[tear({rz:88,sy:1.13,sx:.56,opacity:.81,shaderNoise:.4})]],
 24:['Клетка Фарадея',[mesh('Напряжение',0,{radius:1.32,orbit:.58,ripple:.02,image:'fissures.png',color:'#68beff',pulse:.42,opacity:.54})]],
 25:['Сверхзвуковой фронт',[flow('Ускоритель','#47acff',{height:4.25,rz:90,radius:.46,width:.22,turns:4.6,scrollX:-.79})]],
 26:['Рваная цепь',[-1,1].map(i=>flash({height:2.34,radius:.74,rz:90+13*i,x:i*.75,delay:i>0?.22:0}))],
 27:['Сток в землю',[flash({rz:17,height:2.68,radius:.84,y:.44,fadeOut:.51})]],
 30:['Ледяные спутники',[veil('Осколок','frost',{height:2.17,radius:.74,x:.76,rz:31}),cracks({height:1.4,rz:27}),smoke({sy:.26,rz:-19,opacity:.31})]],
 31:['Звезда инея',series(6,i=>cracks({rz:60*i,height:1.3,radius:.14,x:-.61*Math.sin(i*Math.PI/3),y:.61*Math.cos(i*Math.PI/3),delay:.085*i}))],
 32:['Ледяной пояс',[wet({height:.48,radius:1.73,width:.24,turns:2.46,rz:15,orbit:.43,image:'fissures.png'})]],
 33:['Снежный фронт',[smoke({rz:43,sy:.72,ry:20,opacity:.59}),dust({image:'flake.png',vy:-1.6,vx:.84,rate:134,size:.82})]],
 34:['Огранка вспышки',series(4,i=>cracks({height:1.98,radius:.22,ry:i*45,rz:i*48,fadeOut:.58,curve:[0,1.18,.86,.32,0]}))],
 35:['Излом башни',[cracks({height:3.71,radius:.53,warp:.36}),veil('Рост кристалла','frost',{y:-1,height:2,radius:1.36,opacity:.81})]],
 36:['Три очага',[-1,0,1].map(i=>flame({x:i*.37,ry:39*i,rz:-13*i,height:i?1.98:3.4,y:i?-.52:-.01,opacity:i?.58:.93}))],
 37:['Факел с шлейфом',[flame({height:1.87,radius:.46,y:-.31}),smoke({y:1.07,rz:-12,sy:.69,sx:.43,opacity:.44})]],
 39:['Тлеющая поверхность',[mesh('Жар',10,{rx:90,image:'fissures.png',height:2,radius:1.66,y:-1.25,color:'#ff3308',end:'#ff932e',pulse:.56,edgeSoft:.28,shaderNoise:.24})]],
 40:['Фронт горения',series(5,i=>flame({x:(i-2)*.72,ry:i*25,height:3+Math.sin(i*4)*1.08,y:-.24,radius:1.43,rz:i%2?-14:15,delay:.075*i}))],
 41:['Волна горячего воздуха',[flow('Марево','#ff5b12',{radius:1.48,width:.49,turns:.78,opacity:.55,ripple:.13,orbit:.48})]],
 42:['Вытянутый фитиль',[mesh('Огонёк',10,{image:'tongue.png',color:'#fff5a5',end:'#fe6925',height:1.54,radius:.54,warp:.059,shaderNoise:.38,pulse:.11,ripple:.054})]],
 43:['Радиальная вспышка',series(5,i=>flame({rz:72*i,ry:i*36,height:2.94,opacity:.8,curve:[.02,1.33,1.15,.4,0],fadeOut:.53}))],
 45:['Возврат брызг',[veil('Пена','aqua',{rx:55,height:2.14,radius:1.37,warp:.31,y:1.1,opacity:.68}),...series(3,i=>wet({height:2.84,radius:1.18,turns:.28,width:.29,ry:i*120,orbit:.43,opacity:.94,glow:1.38}))]],
 46:['Дождевые струи',[mesh('Завеса',10,{height:4,radius:1.78,image:'caustic.png',scrollY:.59,edgeSoft:.11,opacity:.18,warp:.31,color:'#6dbbf3'})]],
 47:['Капиллярные волны',[mesh('Поверхность',2,{radius:1,width:.99,image:'caustic.png',scrollY:.15,warp:.05,edgeSoft:.22,color:'#428ddb',opacity:.51,rx:10}),wet({height:.14,width:.31,radius:1.86,turns:3.28,orbit:.3,rx:12})]],
 48:['Жидкое зеркало',[mesh('Каустика',0,{image:'caustic.png',radius:1.1,fresnel:2.8,ripple:.076,scrollX:.18,opacity:.53,color:'#73b7e9'})]],
 49:['Коса всплеска',[veil('Брызги','aqua',{height:2.35,rz:51,rx:36,warp:.84,fadeOut:.42,curve:[.04,.85,1.3,1.43,1.52]})]],
 50:['Течение в воздухе',[wet({height:4.69,radius:.63,rz:84,turns:1.34,width:.48,orbit:.42})]],
 52:['Глубинный люк',[disk({rx:90,radius:3.05,height:2.46,opacity:.82}),wet({height:.53,opacity:.58,radius:1.55})]],
 53:['Зрачок разлома',[tear({sx:.63,sy:.85,warp:.32}),core({sx:.49,opacity:.68,spin:0})]],
 54:['Расходящаяся мембрана',[disk({radius:2.63,spin:-14,curve:[.03,.44,1,1.04,.02],opacity:.77})]],
 55:['Гравитационная поломка',[disk({warp:.45,ripple:.095,shaderNoise:1.15,radius:2.86,spin:24})]],
 56:['Точка схода',series(3,i=>disk({radius:2.58-i*.44,z:-i*1.17,ry:32,spin:i*11-13,opacity:.72,delay:i*.23}))],
 57:['Складки ткани мира',[flow('Складка','#bb62ff',{rx:72,width:.74,turns:2.64,warp:.17,orbit:.42})]],
 58:['Схлопывание',[core({radius:2.25,spin:52,curve:[1,.96,.52,.13,0]}),dust({pull:3.4,orbit:1.4,radius:2.21})]],
 59:['Призыв со дна печати',[sun({rx:90,radius:2.36}),ribbon({height:2.94,radius:1.34,color:'#ffc053',end:'#ffedb6'})]],
 61:['Стела письмен',[sun({ry:29,rz:30,radius:.82}),smoke({sy:.79,sx:.43,opacity:.22})]],
 62:['Лунная фаза',[disk({image:'caustic.png',name:'Лунный диск',radius:.84,spin:2,color:'#89a6ff',opacity:.52})]],
 63:['Пробуждение ключа',[sun({radius:1.82,spin:12,sy:.68,pulse:.26,delay:.36})]],
 64:['Развёртывание пергамента',[flow('Лист','#ffc065',{image:'glyph.png',turns:1.64,orbit:.24,width:.43,warp:.005,height:2.84})]],
 66:['Скол клятвы',[tear({rz:28,height:3.13,opacity:.62}),sun({ry:27,z:-.14,opacity:.59})]],
 67:['Холодное горение',[mesh('Белое пламя',10,{image:'tongue.png',radius:1.27,height:3.92,warp:.44,ripple:.12,shaderNoise:1.26,color:'#97cdff'})]],
 68:['Штора сияния',series(3,i=>flow('Аврора',['#70fadc','#8a9aff','#ea7dff'][i],{rz:86,height:4.5,width:1.06,radius:.68,turns:.66,orbit:.11,ry:15*i,scrollX:-.04,opacity:.62}))],
 69:['Призрак за спиной',[veil('Призрак','spirit',{ry:28,opacity:.59,delay:.31}),smoke({x:-.68,ry:65})]],
 70:['След кометы',[flow('Хвост','#a4d6ff',{height:3.58,rz:99,width:.34,radius:.4,turns:.78,orbit:.58}),core({x:1.12,radius:.62})]],
 71:['Дух в облаках',[veil('Лик','spirit',{sy:.68,opacity:.44}),smoke({rz:-42,ry:53,opacity:.73})]],
 72:['Струя серебра',[dust({image:'flake.png',rate:174,size:1.24,radius:1.52,orbit:.35,vy:.16,noise:.93})]],
 73:['Свет сердца',[core({radius:1.15,pulse:.56,opacity:.56}),ribbon({radius:.78,height:1.95})]],
 74:['Переход в дух',[veil('Проявление','spirit',{delay:.85,fadeIn:.51,warp:.64}),ribbon({turns:2.84,orbit:1.33,fadeOut:.64})]],
 75:['Приземный туман',[-1,1].map(i=>smoke({x:i*.8,y:-.71,sy:.44,ry:i*25,spin:i*2,opacity:.63}))],
 76:['Клубы пара',[smoke({ry:15,rz:-23,opacity:.65}),smoke({x:-.45,ry:88,spin:-4,sy:.82,opacity:.74})]],
 78:['Светлячки в траве',[dust({color:'#fcbb57',end:'#e3fd8c',shape:3,radius:3.4,rate:14,life:4,speed:.023,noise:.62,pulse:.4,size:1.96})]],
 79:['Порыв листвы',[dust({image:'flake.png',color:'#f89d41',end:'#953216',size:3.9,vy:-.65,vx:.29,y:.87,rate:38,noise:.76})]],
 80:['Снег крупным планом',[dust({image:'flake.png',size:1.76,vy:-.54,radius:2.47,y:.64,speed:.035,rate:103})]],
 81:['Сквозной ветер',[ribbon({rz:90,height:4.58,turns:1.65,width:.23,opacity:.61,orbit:.61})]],
 82:['Слои пыли',[smoke({sx:1.3,sy:.5,rz:11,color:'#a2acbb',opacity:.41})]],
 83:['Солнечная взвесь',[smoke({color:'#ffcf90',end:'#fff1b1',opacity:.73}),dust({image:'cinder.png',size:1.6,rate:43})]],
 84:['Предрассветная пыль',[smoke({rz:24,sy:1.3,color:'#feb678',opacity:.34}),dust({image:'flake.png',size:.95,speed:.05,vy:.13})]],
 85:['Дым в софите',[smoke({sx:.44,sy:1.18,opacity:.43,spin:0}),dust({shape:2,radius:.67,vy:-.62,y:.68,speed:.24})]],
 86:['Анаморфный блик',[core({radius:2.48,sy:.102,spin:0,opacity:.75})]],
 87:['Сбой питания',[flash({height:1.12,radius:.39,rz:6,pulse:.99,opacity:.52}),smoke({sy:.62,opacity:.22})]],
 88:['Россыпь света',[flow('Тропа','#ffb847',{height:4.2,rz:83,radius:.56,width:.49,orbit:.3,turns:.45})]],
 89:['Венец рассвета',[sun({radius:2.17,opacity:.37}),smoke({sy:.37,opacity:.29,color:'#ffcd88'})]],
 90:['Угасающая память',[smoke({opacity:.58,fadeOut:.73}),dust({image:'cinder.png',rate:86,speed:.53,life:1.5})]],
 91:['Плазменное сердце',[core({radius:1.94,ry:32}),flash({opacity:.36,height:2.96})]],
 92:['Серебряный проход',[disk({radius:2.68,ry:-27}),tear({height:3.04,opacity:.37})]],
 93:['Горение по спирали',[flow('Пламя','#ff811e',{end:'#ffcc4d',width:.58,turns:2.3,orbit:2.71}),flame({ry:31})]],
 94:['Ледяной шторм',series(3,i=>cracks({x:i-1,rz:-25,height:2.7-i*.48,warp:.27}))],
 95:['Часовой механизм',[sun({radius:2.34,rx:26}),sun({radius:1.24,ry:66,spin:26})]],
 96:['Заряженная сфера',[mesh('Сеть',0,{radius:1.23,image:'fissures.png',orbit:.42,fresnel:2,color:'#df76ff',opacity:.54})]],
 97:['Восходящие языки',[flame({height:3.32,radius:1.16,warp:.44}),smoke({y:1.02,sx:.7})]],
 98:['Знак призыва',[sun({radius:2.05,spin:-19}),sun({rx:90,y:-1.41})]],
 99:['Пурпурные врата',[disk({radius:2.68,sy:1.17,color:'#b27aff',end:'#f68cff'}),ribbon({rx:88})]],
 100:['Разряд между полюсами',[flash({rz:68}),flash({rz:121,ry:55,opacity:.66})]],
 101:['Защитный покров',[smoke({color:'#89ffd4',opacity:.54}),ribbon({rz:26,width:.16})]],
 102:['Тень у ног',[smoke({sy:.69,y:-.62,color:'#9143d9',end:'#844aee',opacity:.86}),tear({height:2,ry:30,opacity:.5})]],
 103:['Мантия света',[flow('Золото','#ffcf61',{turns:.68,width:.72,orbit:.16}),smoke({color:'#ffe7b2',opacity:.38})]],
 104:['Накопление',[core({curve:[0,.35,.73,1.45,.02],pulse:.31}),ribbon({orbit:-1.62,turns:2.43})]],
 105:['Воздушная воронка',[flow('Циклон','#95ff99',{width:.43,turns:3,orbit:2.14,radius:1.57})]],
 106:['Ритм знака',[sun({radius:1.75,pulse:.42,curve:[.25,1,.73,1,.25]})]],
 107:['Бегущая надпись',[mesh('Текст',2,{radius:1.42,width:.39,image:'glyph.png',rx:73,scrollX:.18,warp:.18,color:'#89afff'})]],
 108:['Смещение оси',[tear({rz:53,warp:.81,shaderNoise:.77}),core({radius:1.76,sy:.53})]],
 109:['Дымный столб',[smoke({sx:.78,opacity:.85,ry:-16}),smoke({ry:78,opacity:.57,spin:-7})]],
 110:['Отрыв кристаллов',series(5,i=>cracks({radius:.16,x:(i-2)*.43,rz:30-i*15,height:1.02+i*.26,delay:.11*i}))],
 111:['Подвешенные капли',[wet({turns:.63,orbit:.26,height:2.23}),veil('Взвесь','aqua',{sx:.74,opacity:.48})]],
 112:['Рывок ветра',[ribbon({rz:73,height:4.27,turns:2,width:.17,scrollX:-.85})]],
 113:['Земляная пыль',[smoke({sy:.62,y:-.89,color:'#cc783b',end:'#9e7958',opacity:.68})]],
 114:['Фотовспышка',[core({radius:2.19,fadeOut:.79,curve:[.1,1.4,.87,.18,0]})]],
 115:['Фронт удара',[disk({rx:61,radius:3.26,curve:[0,.43,.81,1.2,1.44],fadeOut:.55,warp:.24})]],
 116:['Детонация',[flame({radius:2.13,rz:54,fadeOut:.56}),flash({rz:29,opacity:.6})]],
 117:['Сфокусированный луч',[flow('Канал','#ff57cb',{height:4.71,rz:90,turns:5,radius:.29,width:.43,scrollX:-.85,glow:1.8})]],
 118:['Звёздный хвост',[ribbon({rz:-64,width:.28,turns:1.17,height:3.73}),core({x:1.52,y:.78,radius:.51})]],
 119:['Рассеивание формы',[veil('Дух','spirit',{opacity:.62,fadeOut:.79,ripple:.078})]],
 120:['Золотая пыль',[dust({image:'flake.png',rate:144,color:'#ffbd41',end:'#ffe599',size:2.24,speed:.083,vy:.25,orbit:.18})]],
 121:['След в воздухе',[flow('Хвост','#55ffed',{rz:-102,turns:1.4,radius:.75,height:3.4,scrollX:.64,width:.21})]]
 };
 for(const [key,[intent,extra]] of Object.entries(map)){
  const id=+key,p=legacy[id-1],duration=lengthOf(p);
  const layers=p.layers.map(l=>{
   const v={...l,opacity:l.opacity*(l.kind===3?.42:l.kind===10?.68:.78)};
   if(l.kind===7&&!l.image){v.image=l.name==='Пламя'?'tongue.png':'smog.png';v.opacity*=.58}
   if(id===40&&l.kind===7)v.opacity=.026;
   if(id===93&&l.meshType===5)v.opacity=.13;
   if([105,110,117,121].includes(id)&&l.kind!==10)v.opacity*=.28;
   if(id===87&&l.kind===3)v.opacity=.67;
   if(l.kind===11&&[30,31,32,33,34,35,94].includes(id)){v.meshType=11;v.image='fissures.png';v.warp=.12}
   if(l.kind===0&&[36,37,39,40,42,43,97].includes(id)){v.image='cinder.png';v.size*=1.42}
   return v;
  });
  extra.forEach((l,i)=>{const delay=Math.min(l.delay,duration*.52);layers.push({...l,loop:p.layers[0].loop,delay,duration:duration-delay,seed:143*id+37*i})});
  art.push({...p,layers,name:p.name+(id>90?' · '+p.category:' · II'),tags:[intent,'2.2',...(p.tags||[])],author:'LIGHTBOUND'});baseline.push(id-1);
 }
}
