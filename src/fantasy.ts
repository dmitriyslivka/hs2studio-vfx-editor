import {tools} from './art';
import {layer,project,type Layer,type Project} from './model';
const {mesh,series:S,dust,glyph,veil,flow,glass,ribbon,disk}=tools;
type D=Partial<Layer>;
const lilac='#a477ff',ice='#9edeff',gold='#ffab42',white='#ffffff',blue='#4e87ff';
const horizon=(radius=.83)=>mesh('Горизонт',0,{radius,blend:1,color:'#020108',end:'#080219',frontOnly:true,segments:96,curve:[.01,1,1,1,.01]});
const corona=(r:number,d:D={})=>layer(3,'Световая линза','#bd88ff',{end:'#bdabff',image:'corona.jpg',size:r*2.68,spin:12,fadeIn:.22,fadeOut:.2,animateSize:true,curve:[.01,1,1,1,0],...d});
const ring=(d:D={})=>mesh('Аккреция',2,{image:'accretion.jpg',color:'#9751ff',end:'#c293ff',radius:1.79,width:1.26,warp:.13,orbit:.48,scrollX:.05,rz:17,rx:-4,segments:160,edgeSoft:.08,curve:[.1,.97,1,1,.01],...d});
const mote=(d:D={})=>dust({name:'Звёздный приток',color:'#8648fe',end:'#efceff',radius:3,rate:490,life:3,size:.44,speed:0,spread:.04,noise:.05,orbit:.31,pull:.46,fadeIn:.12,fadeOut:.25,...d});
const gem=(d:D={})=>glass({image:'fissures.png',opacity:.82,delay:.25,curve:[.01,.47,1,1,.01],...d});
const sheet=(d:D={})=>mesh('Полотно',10,{image:'woven.jpg',warp:.22,shaderNoise:.16,height:3.6,radius:1,scrollY:.09,color:ice,ripple:.028,edgeSoft:.21,...d});
const line=(d:D={})=>mesh('Разряд',7,{width:.009,height:3.6,color:ice,warp:.057,ax:0,bx:.15,az:.1,bz:-.1,...d});
const lens=[horizon(),corona(.83),ring(),ring({name:'Фотонный след',radius:1.27,width:.56,orbit:-.37,warp:.04,rx:-3,color:'#d49cff',scrollX:-.12,opacity:.84}),mote(),mote({name:'Искры',size:1.18,rate:58,radius:3.5,orbit:-.19,pull:.32}),corona(.84,{name:'Корона',color:'#8541ff',end:'#7746ff',spin:-19,opacity:.75}),ring({name:'Дальняя орбита',radius:2.12,width:1.14,orbit:.22,warp:.12,rz:23,rx:3,opacity:.49}),mote({name:'Орбитальная пыль',shape:0,rx:61,ry:0,rz:18,sz:.15,rate:450,size:.4,orbit:1.25,pull:.71,life:2.65})];
const frost=[gem({height:3.45,radius:.43}),...S(12,i=>gem({height:2.55-i*.095,radius:.29-i*.009,rz:33+i*3,ry:i*137,y:-.32-i*.055,delay:.48+i*.088,orbit:.05})),veil('Иней','frost',{warp:.38,opacity:.63,y:-.36}),dust({vy:-.36,rate:88,size:.43})];
const rift=[...S(3,i=>veil('Срез пространства','rift',{height:4.9,radius:1.4,ry:i*58,warp:.34,delay:i*.23,opacity:.85,pulse:.12})),line({width:.017,rz:-6}),...S(7,i=>line({height:.84+i*.08,x:(i%2?1:-1)*.34,y:1.4-i*.45,rz:(i%2?1:-1)*37,opacity:.55,width:.005,delay:.14*i})),mote({radius:1.36,sy:1.6,pull:-.37,rate:90})];
const silver=[mesh('Жемчужина',0,{image:'plasma.jpg',radius:.64,color:ice,orbit:.23,opacity:.69}),corona(.73,{color:ice,end:white,opacity:.7}),...S(2,i=>ring({name:'Противоток',color:ice,end:white,rz:i?37:-37,rx:16,radius:1.26,width:.48,orbit:i?-.26:.26,opacity:.76})),...S(6,i=>ribbon({width:.032,radius:1.44,ry:i*60,turns:.74,orbit:.17,height:2.8})),mote({color:ice,end:white,rate:120,size:.45})];
const rune=(d:D={})=>glyph({image:'silver-seal.jpg',color:'#b5d5ff',end:'#e8f8ff',...d});
const seal=[rune({radius:2.49,spin:6}),rune({radius:1.31,spin:-16,z:.16,delay:.54}),...S(2,i=>rune({radius:1.76,ry:i?38:-38,spin:i?11:-13,opacity:.4,z:-.29})),...S(3,i=>rune({radius:.44,x:1.55*Math.sin(i*2.094),y:1.55*Math.cos(i*2.094),z:.34,spin:-32,delay:.25+i*.27})),mote({shape:4,pull:.26,radius:2.03,color:ice,rate:120})];
const spirit=[veil('Астральная глубина','spirit',{ry:89,radius:1.48,height:4.28,warp:.53,opacity:.45,delay:.64}),veil('Дух','spirit',{delay:.38,warp:.24,alphaCurve:[0,.54,1,.86,0]}),...S(5,i=>sheet({radius:.66,ry:i*72,rz:8*Math.sin(i),opacity:.46,delay:.17*i,scrollY:-.05-i*.01})),dust({vy:.55,rate:80,size:.5,color:'#5affef'})];
const pressure=[...S(5,i=>sheet({name:'Давление',image:'rain.jpg',radius:1.58,height:3.24,ry:i*36,warp:.13,scrollY:.42+i*.05,opacity:.67,color:lilac})),...S(3,i=>ring({name:'Удар о поверхность',rz:0,rx:0,radius:1.58,width:.43,warp:.028,y:-1.51,delay:.6*i,curve:[.05,.57,1,1.12,1.3],fadeOut:.48})),mote({shape:3,radius:2.5,vy:-1.9,life:1.32,pull:0,orbit:0,y:1.22})];
const fire=[...S(4,i=>veil('Язык огня','flame',{color:'#ff983b',end:'#ff5613',opacity:.83,x:.51*Math.sin(i*2),z:.51*Math.cos(i*2),radius:1.18,height:4.2,ry:i*71,warp:.3,shaderNoise:.68,ripple:.055,pulse:.14,delay:i*.09})),...S(3,i=>flow('Пламя','#ff5113',{end:'#ffc352',orbit:2.4,width:.38,turns:1.41,height:3.45,ry:i*120,warp:.17})),dust({vy:1.52,y:-1.2,rate:151,life:2,color:gold,end:'#ff3900',orbit:.4})];
const water=[...S(3,i=>flow('Гребень волны','#34ceff',{end:ice,image:'caustic.png',width:.48-i*.1,orbit:-1.29,scrollX:-.38,ry:i*120,turns:.98,fresnel:1.6})),veil('Капли','aqua',{warp:.63,spin:-17,opacity:.72}),dust({gravity:.21,vy:1.45,rate:118,size:.62,orbit:.75})];
export const fantasy:Project[]=[];
const G='Гравитация',R='Рей',B='Ядра',T='Время',P='Пространство',E='Стихии',Duh='Духи';
function add(name:string,category:string,description:string,layers:Layer[],duration=6){const id=fantasy.length;fantasy.push({...project(name,layers.map((l,i)=>({...l,seed:1717+id*199+i*19,duration:duration-l.delay}))),category,description,author:'LIGHTBOUND',tags:['Fantasy Magic','2.3',category]})}
add('Gravity Singularity',G,'Затеняющее ядро, линза и наклонные потоки звёздной материи.',lens);
add('Frost Bloom',E,'Каскадное раскрытие граней из общего основания.',frost);
add('Fire Vortex',E,'Вращающийся столб разорванного пламени.',fire,5);
add('Silver Spatial Rift',P,'Ветвящийся световой шов с поперечными срезами.',rift);
add('Arcane Sphere',B,'Вложенные печати вращаются вокруг золотого узла.',[mesh('Солнце',0,{radius:.56,image:'plasma.jpg',color:gold,end:gold,pulse:.17}),...S(3,i=>glyph({radius:1.87-i*.23,ry:i*53,rx:15*i,color:gold,end:'#ffdb84',spin:9-i*12})),corona(.61,{color:gold,end:gold}),mote({color:gold,end:gold,rate:175})]);
add('Spirit Manifestation',Duh,'Медленное проявление духа внутри восходящей вуали.',spirit,8);
add('Silver Equilibrium Orb',R,'Две серебряные волны удерживают жемчужину.',silver,8);
add('Temporal Echo',T,'Каскад следов смещённой временной печати.',S(6,i=>glyph({radius:1.2,ry:40,x:i*.43-1.1,z:-i*.31+.82,spin:27,delay:i*.32,opacity:1-i*.135,color:gold,end:'#ff8364',fadeIn:.04,fadeOut:.33})),4);
add('Water Spiral',E,'Три текучих гребня, брызги и падающие капли.',water);
add('Gravity Pressure Field',G,'Нисходящие полосы и волны у земли.',pressure);
add('Void Orb',B,'Тёмное ядро с холодной каймой.',[horizon(1.17),corona(1.17,{color:blue,end:ice,opacity:.68,spin:-7}),mesh('Глубина',0,{image:'plasma.jpg',opacity:.18,radius:1.19,orbit:.35})]);
add('Ancient Covenant',R,'Три спутника и двойное руническое письмо.',seal,8);
add('Folding Space',P,'Гофрированные плоскости поочерёдно меняют угол.',S(7,i=>sheet({name:'Складка',image:'fissures.png',radius:.32,x:i*.45-1.35,ry:i%2?42:-42,orbit:(i%2?1:-1)*.31,warp:.13,ripple:.066,color:lilac,delay:i*.17})));
add('Time Stillness',T,'Неподвижная взвесь в едва колеблющейся границе.',[corona(1.65,{spin:.68,opacity:.44,color:gold,end:gold}),...S(17,i=>gem({color:gold,end:'#fff0b4',radius:.096,height:.38,ry:83*i,rz:137*i,x:1.31*Math.sin(i*4),y:1.42*Math.cos(i*7),z:Math.sin(i*2),orbit:.018})),dust({burst:450,rate:0,speed:0,life:10,noise:0,spread:0,color:gold})],10);
add('Gravity Well',G,'Искривлённое дно воронки и спиральный сток.',[disk({rx:-90,y:.07,height:1.65,radius:2.34,color:lilac}),...S(3,i=>flow('Сток',lilac,{height:1.64,radius:2.1,ry:i*120,orbit:-1.16,turns:2.38,y:-.58})),mote({rx:90,shape:4,radius:2.25,tz:1.21,pull:.85,orbit:1.32})]);
add('Balance of Forces',R,'Встречные потоки между двумя полюсами.',[...S(2,i=>corona(.44,{color:ice,end:white,x:i?1.58:-1.58,spin:i?13:-13})),...S(8,i=>ribbon({rz:i%2?90:-90,ry:i*45,height:3.32,radius:.68,turns:1,orbit:i%2?.54:-.54}))]);
add('Frozen Moment',T,'Осколки с короткими остановленными следами.',S(12,i=>gem({height:.4+i*.092,x:1.6*Math.sin(i*3.7),y:1.15*Math.cos(i*4),z:Math.sin(i),radius:.09,rz:62,orbit:.017,color:gold})));
add('Soul Threads',Duh,'Раздельные каналы между двумя точками.',S(13,i=>line({color:'#61ffe8',width:.004+i*.0006,warp:0,ax:Math.sin(i)*2,bx:Math.cos(i)*2,az:1,bz:-1,orbit:.32,rz:66,height:4,ripple:.04})));
add('Gravity Collapse',G,'Сжатие горизонта и выброс остаточной пыли.',[...S(6,i=>ring({rz:i*61,rx:23+i*11,radius:1.74,width:.4,curve:[.38,1.27,.68,.04,.01],fadeOut:.35,delay:i*.08,orbit:i*.37})),mote({pull:1.55,rate:440,life:2.12}),dust({delay:3.91,burst:600,rate:0,radius:.09,speed:1.46,life:1.94,stretch:true})]);
add('Orbital Gravity Field',G,'Пересекающиеся рои на трёх разных осях.',S(5,i=>mote({radius:1+i*.25,shape:4,ry:31*i,rx:17*i,orbit:.44+i*.14,rate:150,pull:.12,life:2.3,stretch:true,opacity:.42})));
add('Spatial Fracture',P,'Радиальные ветви в нескольких плоскостях.',S(16,i=>line({height:1.79,rz:i*137,x:-.88*Math.sin(i*137*Math.PI/180),y:.88*Math.cos(i*137*Math.PI/180),rx:27*Math.sin(i),warp:.12,delay:i*.062,ripple:.041})));
add('Ethereal Veil',Duh,'Полупрозрачная ткань с волнами разной частоты.',S(4,i=>sheet({color:'#59ffce',radius:1.9,rz:57,ry:i*41,warp:.48,scrollY:-.11-i*.032,opacity:.67})));
add('Equilibrium Pulse',R,'Серебряный фронт с запаздывающими знаками.',S(4,i=>rune({rx:112,y:-.62,spin:14-i*8,radius:2.31,delay:i*.41,curve:[.03,.43,.86,1,1.2],fadeOut:.52})),4);
add('Celestial Seed',B,'Кристаллические лепестки вырастают из искры.',[corona(.24,{color:gold,end:white}),...S(11,i=>gem({height:2.54,rz:137*i,ry:i*31,radius:.12,delay:1+i*.1,orbit:.61}))]);
const silk=(i:number,d:D={})=>ribbon({name:'Серебряное волокно',color:ice,end:white,ry:i*137,orbit:.15+.016*i,delay:i*.047,...d});
const rise=(d:D={})=>dust({name:'Восхождение',y:-1.42,radius:.84,vy:.85,speed:.07,rate:90,life:3.6,noise:.18,size:.46,spread:.04,...d});
const wave=(i:number,d:D={})=>ring({name:'Фронт',width:.21,radius:2.22,rx:107,rz:0,warp:.045,delay:i*.56,fadeOut:.45,curve:[.01,.41,.8,1,1.16],...d});
const shard=(d:D={})=>layer(11,'Фрагменты',ice,{meshType:11,radius:.18,height:.46,segments:8,warp:.07,spin:52,life:4.8,size:.34,rate:18,vy:.48,speed:.03,y:-1.39,shape:3,curve:[0,.86,1,.76,0],...d});
add('Gravitational Distortion',G,'Сдвиг вертикальных сечений пространства вокруг оси.',S(13,i=>line({name:'Сечение',x:(i-6)*.27,ax:(6-i)*.27,bx:(6-i)*.23,az:.95,bz:-1.26,warp:0,width:.008,orbit:.74,ry:0,color:lilac,ripple:.031})));
add('Floating Gravity Zone',G,'Медленно поднимающиеся осколки и взвесь.',[...S(7,i=>shard({x:1.26*Math.cos(i*2.4),z:1.21*Math.sin(i*2.4),height:.36,rate:3,size:.49,spin:33,life:6,vy:.53+i*.07,force:-.064})),rise({vy:.49,orbit:.16,life:5}),...S(3,i=>wave(i,{rx:0,y:-1.4,opacity:.39}))],9);
add('Gravity Ripple',G,'Волна от точки касания и сферическое эхо.',[...S(4,i=>wave(i,{rx:0,y:-1.43})),...S(3,i=>wave(i,{ry:60*i,rx:93,opacity:.59,y:-.15,width:.089}))],4);
add('Silver Equilibrium Aura',R,'Спокойное восхождение серебра вокруг тела.',[...S(8,i=>silk(i,{radius:.85,height:3.65,width:.078,turns:.42,opacity:.81})),rise(),sheet({warp:.44,opacity:.49,scrollY:-.11}),veil('Серебряная взвесь','mist',{sy:1.21,opacity:.38,spin:5}),rune({rx:92,y:-1.54,radius:1.19,opacity:.61})],8);
add('Equilibrium Sphere',R,'Вложенные оси вращения и графитовая сердцевина.',[horizon(.47),corona(.47,{color:ice,end:white}),...S(4,i=>ring({rx:i*45,rz:i*45,radius:.89,width:.17,warp:.05,orbit:i%2?.63:-.63,color:ice,end:white}))]);
add('Guardian Manifestation',R,'Ступенчатое появление защитных пластин.',[...S(9,i=>gem({height:3.1-Math.abs(i-4)*.39,x:(i-4)*.34,z:-.66+.06*(i-4)**2,delay:Math.abs(i-4)*.31,radius:.18,color:ice,opacity:.58})),rise({rate:210}),...S(3,i=>wave(i,{rx:0,y:-1.46,color:ice,end:white}))],7);
add('Astral Mantle',R,'Плавный широкий шлейф за плечами.',S(6,i=>sheet({x:(i-2.5)*.31,z:-.53,height:2.82,radius:.51,ry:13*i-33,warp:.41,scrollY:.065,opacity:.46,rz:(i-2.5)*-8})),9);
add('Silent Resonance',R,'Тихие перистые колебания по бокам фигуры.',S(14,i=>line({warp:.004,ax:i%2?1.74:-1.74,bx:i%2?1:-1,az:i*.14,bz:-.89,ripple:.054,opacity:.28,width:.006,height:2.11+i*.11,pulse:.29,delay:.12*i})),10);
add('First Rift Seal',R,'Руны сжимают открытый шов.',[...rift.slice(0,4).map(l=>({...l,curve:[.63,1,.83,.03,0]})),...seal.slice(0,7).map(l=>({...l,delay:2+l.delay,curve:[.1,1,.94,.45,.01]}))],8);
add('Balance Ascension',R,'Печать у пола, потоки, финальный выброс.',[rune({rx:90,y:-1.49}),...S(6,i=>silk(i,{turns:2.04,radius:1.15,delay:.83+i*.29,height:3.67,orbit:.67})),rise({delay:2,vy:1.54,life:2}),...S(4,i=>wave(i,{delay:4+i*.38,color:ice,end:white}))],8);
add('Eternal Boundary',R,'Непрерывная многогранная граница.',S(8,i=>sheet({name:'Стена',radius:.67,ry:i*45,x:1.48*Math.sin(i*Math.PI/4),z:1.48*Math.cos(i*Math.PI/4),image:'fissures.png',warp:.03,opacity:.49,scrollY:.031})),9);
add('Time Reversal',T,'Фронт частиц замедляется и возвращается к точке отсчёта.',[dust({name:'Маятник',color:gold,end:gold,burst:800,rate:0,life:5,radius:1.21,shape:4,sy:1,speed:0,spread:.9,vy:3.1,force:-1.24,y:-1.52,orbit:1.54,noise:0,stretch:true,opacity:.44,curve:[1,1,1,1,1]}),glyph({rx:90,y:-1.52,radius:1.11,color:gold})],5);
add('Chrono Ring',T,'Раздельный ход шкал и стрелки.',[...S(3,i=>glyph({radius:2.39-.48*i,spin:i===1?-6:12+i*11,color:gold,end:gold,z:i*.23})),mesh('Стрелка',4,{height:1.59,radius:.062,color:gold,rz:36,z:.48,spin:-60})]);
add('Temporal Fracture',T,'Отдельные фрагменты существуют в несогласованных фазах.',S(9,i=>veil('Время','rift',{color:gold,radius:.46,height:1.84,x:(i%3-1)*1.17,y:Math.floor(i/3)-1,spin:7*i-31,delay:i*.19,energyCurve:[.18,1,.23,1,.05],warp:.26})),5);
add('Clockwork Seal',T,'Три сцепленные рунические шестерни.',[glyph({color:gold,radius:1.43,spin:22,x:-.61}),...S(2,i=>glyph({radius:.77,color:gold,spin:-41,x:1.03,y:i?.84:-.84,z:.22}))]);
add('Temporal Pulse',T,'Волны с паузой, рывком и остановкой.',S(5,i=>wave(i,{width:.18,warp:.29,rx:96+i*9,color:gold,end:'#ffe093',curve:[.01,.64,.65,1.2,1.22]})),5);
add('Plasma Core',B,'Скрученные активные очаги внутри разреженной плазмы.',[mesh('Плазма',0,{radius:1.29,image:'plasma.jpg',orbit:1.62,ripple:.044,opacity:.62}),...S(4,i=>disk({image:'plasma2.jpg',radius:1.42,ry:45*i,spin:13*i,height:.28,pulse:.21,opacity:.52}))]);
add('Solar Core',B,'Кипящая поверхность и протуберанцы.',[mesh('Звезда',0,{image:'plasma.jpg',radius:1,orbit:.32,ripple:.024,color:gold,end:'#ff6427'}),corona(1,{color:gold,end:'#ff560c'}),...S(7,i=>flow('Протуберанец',gold,{radius:1.35,rz:i*51,height:.6,width:.12,orbit:.76,turns:.7})),dust({color:gold,end:'#fa4910',speed:.61,life:1.85})]);
add('Frost Core',B,'Огранённый узел с растущими иглами.',[...S(12,i=>gem({radius:.32,height:1.8,ry:37*i,rz:73*i,delay:i*.11})),veil('Пар','mist',{warp:.72,opacity:.54}),shard({vy:-.46,y:1.2,size:.21})]);
add('Storm Orb',B,'Быстрые изменчивые дуги от центра к оболочке.',[corona(1.37,{color:blue,end:lilac,opacity:.53}),...S(14,i=>line({height:1.48,rz:i*137,x:-.64*Math.sin(i*137*Math.PI/180),y:.64*Math.cos(i*137*Math.PI/180),warp:.14,orbit:4+i*.13,pulse:.91,width:.012,ripple:.12})),veil('Пробой','arc',{spin:115,radius:1.15,height:2.41,pulse:.82})],3);
add('Spirit Orb',B,'Мягкая капля с поднимающимися тонкими хвостами.',[mesh('Капля',0,{image:'mist.jpg',radius:.98,orbit:.26,ripple:.067,sy:1.18}),...S(5,i=>silk(i,{turns:.51,radius:.62,height:2.39,y:.56,width:.115,color:'#48ffe0'})),rise({color:'#43e8c8',rate:52})]);
add('Resonance Sphere',B,'Пульсирующая сфера с расходящимися оболочками.',[mesh('Пульс',0,{image:'plasma.jpg',radius:.61,pulse:.37}),...S(4,i=>mesh('Эхо',0,{image:'fissures.png',opacity:.27,radius:1.84,curve:[.12,.37,.68,.92,1.18],delay:i*.62,fadeOut:.59,orbit:.26}))],5);
add('Dimensional Portal',P,'Вертикальный проход со смещённым внутренним тоннелем.',[disk({sy:1.32,radius:1.78,height:2.11}),disk({radius:1.15,sy:1.32,z:-.87,spin:-32,color:lilac}),...S(2,i=>ring({radius:1.58,width:.32,rz:0,rx:90,sz:1.33,orbit:i?-.77:.63}))]);
add('Dimensional Vortex',P,'Длинный воронкообразный вихрь из закрученных потоков.',S(5,i=>flow('Воронка',i%2?blue:lilac,{rx:73,ry:i*6,height:5.38,turns:2.42,orbit:.65,rotation:i*72,radius:1.82,width:.27,scrollX:-.34})));
add('Spatial Membrane',P,'Широкое колеблющееся полотно с каустическими бликами.',[sheet({image:'caustic.png',radius:2.17,height:3.17,warp:.61,ripple:.073,scrollX:.16}),sheet({radius:2.16,height:3.21,opacity:.49,warp:.69})]);
add('Boundary Between Worlds',P,'Контраст двух встречных цветовых областей и центральный шов.',[sheet({x:-1,radius:1.05,warp:.36,color:gold,end:'#ff612a'}),sheet({x:1,radius:1.05,warp:.29,color:blue,end:ice,scrollY:-.08}),...rift.slice(0,2)]);
add('Fractured Reflection',P,'Мозаика повёрнутых осколков одного светового узора.',S(16,i=>sheet({image:'astral.jpg',radius:.47,height:1.01,x:(i%4-1.5)*.97,y:(Math.floor(i/4)-1.5)*.91,z:.31*Math.sin(i),ry:31*Math.cos(i),rz:13*Math.sin(i),warp:.17,orbit:.19*Math.sin(i)})));
add('Astral Projection',Duh,'Разделение исходного силуэта и проекции.',[veil('Тело','spirit',{opacity:.44,x:-.67}),veil('Проекция','spirit',{delay:.73,x:.72,z:.46,spin:-3,alphaCurve:[0,.48,.83,1,0]}),...S(4,i=>silk(i,{rz:90,height:1.6,radius:.4}))]);
add('Spirit Dissolve',Duh,'Дух рассыпается на мерцающие точки.',[veil('Дух','spirit',{alphaCurve:[1,1,.78,0,0]}),rise({y:0,delay:2.45,burst:1200,rate:0,life:3.41,speed:.39,vy:.59,sy:1.42,noise:1.5,radius:1.06})]);
add('Ether Flow',Duh,'Длинная поперечная волна эфирной ткани.',S(4,i=>flow('Ручей','#68ffcd',{rz:90,turns:.68,orbit:.33,height:4.26,radius:.74,width:.39,ry:i*18,scrollX:-.22,warp:.11})));
add('Silent Aura',Duh,'Свет поднимается с поверхности тонкими вертикальными струями.',[rise({shape:4,rx:0,vy:.74,rate:182,color:'#85fcd1'}),...S(3,i=>sheet({image:'woven.jpg',ry:i*63,opacity:.62,scrollY:-.13,height:3.19}))]);
add('Celestial Presence',Duh,'Три расходящихся столпа и проявляющаяся фигура.',[...S(3,i=>sheet({image:'rain.jpg',height:5,radius:.52,rz:(i-1)*21,x:i-1,scrollY:-.21,color:gold})),veil('Проявление','spirit',{delay:.8,opacity:.78}),rise({color:gold})],9);
add('Living Flame',E,'Пламя над точкой с отрывающимися углями.',[...S(3,i=>veil('Жар','flame',{height:3.5,radius:1.23,warp:.27,ripple:.06,ry:i*60,shaderNoise:.82,pulse:.16})),rise({color:gold,end:'#ff3a16',vy:1.29,life:2.17,noise:1.11})]);
add('Ember Bloom',E,'Радиальный всплеск с затухающими следами.',[...S(7,i=>veil('Искры','flame',{height:2.36,radius:.43,rz:51*i,x:-.95*Math.sin(i*6.28/7),y:.95*Math.cos(i*6.28/7),fadeOut:.63})),dust({color:gold,end:'#ff4a21',life:2.43,burst:800,rate:0,radius:.12,speed:1.22,gravity:.08,stretch:true})],3);
add('Branching Lightning',E,'Зубчатый главный канал и короткие боковые пробои.',[line({height:4.44,warp:.16,width:.026,orbit:5,pulse:.67}),...S(11,i=>line({height:1.48,rz:i%2?41:-41,x:i%2?.53:-.53,y:i*.34-1.65,warp:.11,orbit:7.23,pulse:.88,delay:.041*i})),veil('Разряд','arc',{pulse:.81})],2);
add('Wind Spiral',E,'Широкий восходящий воздушный поток c пылью.',[...S(6,i=>silk(i,{width:.095,turns:1.72,orbit:2.35,height:3.11,opacity:.79})),rise({color:white,rate:345,vy:1.23,life:2.4,orbit:.87,noise:1.08,size:.34})]);
add('Crystal Garden',E,'Поле кристаллов с ростом от центра к краям.',S(24,i=>{const h=2.7-i*.09;return gem({x:.39*Math.sqrt(i)*Math.cos(i*2.4),z:.39*Math.sqrt(i)*Math.sin(i*2.4),height:h,radius:.19,y:-1.36+h/2,delay:.13*i,rz:11*Math.sin(i)})}),8);

// 2.2 IDs remain stable for favourites. Revisions are not new abilities.
export const upgradedIDs=[0,1,2,4,5,8,9,10,11,12];
export function revise(p:Project,id:number):Project{
 const key=[-1,2,1,-1,-1,8,-1,-1,3,-1,27][id];
 if(!upgradedIDs.includes(id))return p;
 const layers=key>=0?fantasy[key].layers:({
  0:[...p.layers.map(l=>({...l,opacity:l.opacity*.82})),ring({name:'Внутренняя спираль',radius:1.25,width:.67,rx:89,rz:0,warp:.15,orbit:-.27,color:blue,end:ice,z:-.32}),disk({name:'Дальняя граница',radius:1.2,height:1.38,z:-.69,color:lilac,opacity:.62,spin:-12})],
  4:[...p.layers.map(l=>({...l,opacity:l.opacity*.83})),...S(3,i=>sheet({ry:i*56,radius:.85,warp:.32,scrollY:-.07,opacity:.37})),rise({color:'#6effdb'})],
  9:[...p.layers.map((l,i)=>({...l,opacity:l.opacity*.74,sz:1.13,spin:i%2?3:-5})),shard({y:.85,radius:2.8,height:3.2,size:.009,opacity:.4,vy:-.34,rate:42}),...S(3,i=>sheet({y:-1,height:1.08,radius:2.05,scrollY:.06,opacity:.29,ry:i*59,warp:.54}))],
  11:[...S(5,i=>sheet({ry:i*53,radius:1.2,orbit:.12,scrollY:.084,warp:.56,opacity:.39,color:i%2?ice:lilac})),...p.layers.slice(0,3).map(l=>({...l,opacity:l.opacity*.4}))],
  12:[...seal,...S(4,i=>gem({x:1.45*Math.cos(i*Math.PI/2),y:1.45*Math.sin(i*Math.PI/2),height:.59,rz:45+i*90,z:.27,radius:.12}))]
 } as Record<number,Layer[]>)[id];
 return {...p,layers:layers.map((l,i)=>({...l,seed:199*i+62,duration:6-l.delay}))};
}
