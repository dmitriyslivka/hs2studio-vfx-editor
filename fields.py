"""Deterministic RGBA textures, Python 3 standard library only."""
from math import sin,cos,pi,exp,sqrt,floor
from random import Random
import struct,zlib
from pathlib import Path
rng=Random(701)
field=[[rng.random() for x in range(256)] for y in range(256)]
def mix(a,b,t):return a+(b-a)*t*t*(3-2*t)
def noise(x,y,n):
    x*=n;y*=n;i=floor(x);j=floor(y);u=x-i;v=y-j
    a,b=field[j%n],field[(j+1)%n]
    return mix(mix(a[i%n],a[(i+1)%n],u),mix(b[i%n],b[(i+1)%n],u),v)
def fb(x,y):return sum(noise(x,y,4<<k)*(.5**(k+1)) for k in range(6))
def sat(x):return min(1,max(0,x))
def chunk(tag,b):return struct.pack('>I',len(b))+tag+b+struct.pack('>I',zlib.crc32(tag+b))
def write(name,n,rows):
    data=b''.join(b'\0'+bytes(row) for row in rows)
    Path('public/'+name+'.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',n,n,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))
def render(n):
    names=['cinder','smog','tongue','flake'] if n==256 else ['caustic','fissures']
    planes={key:[] for key in names}
    for j in range(n):
        row={key:bytearray() for key in names}
        for i in range(n):
            x,y=i/n,j/n;u,v=x*2-1,y*2-1
            g=fb(x,y);f=fb(x+.22*g,y-.16*g);r=sqrt(u*u+v*v)
            def put(name,a,b=1):row[name].extend([round(255*sat(b))]*3+[round(255*sat(a))])
            if n==256:
                put('cinder',exp(-16*abs(u+.16*v+.08*(f-.5))-4*v*v)*sat(5-5*r))
                put('smog',sat(1-r*r)**2*sat((f-.24)*2.7),.48+g*.67)
                q=u+.14*sin(8*v+g*5)+.4*(f-.5)
                put('tongue',sat(1-r**3)*sat(3*y-4*abs(q)+3*(f-.5))*sat(6-6*y),.65+.6*f)
                put('flake',sat(1-abs(u*4+v)-abs(v))*sat(6-6*r))
            else:
                X=6*(x+.18*f);Y=6*(y-.1*g);d=[]
                for ix in range(floor(X)-1,floor(X)+2):
                    for iy in range(floor(Y)-1,floor(Y)+2):
                        d.append((X-ix-field[iy%6][ix%6])**2+(Y-iy-field[ix%6][iy%6+8])**2)
                d.sort();edge=sqrt(d[1])-sqrt(d[0]);put('fissures',.13+exp(-58*edge)*sat(g*1.6),.67+.5*f)
                put('caustic',.08+.33*g+.72*exp(-16*edge),.43+.7*f)
        for key in names:planes[key].append(row[key])
    for key in names:write(key,n,planes[key])
render(256);render(512)
