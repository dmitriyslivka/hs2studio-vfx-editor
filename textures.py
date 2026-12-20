import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image, ImageDraw
rng=np.random.default_rng(73249)
h,w=512,2048
y,x=np.mgrid[:h,:w]/np.array([h,w])[:,None,None]
def field(u,v,n,m):return map_coordinates(rng.normal(size=(m,n)),[v*m,u*n],mode='grid-wrap')
def fb(u,v,n,m):return sum(field(u,v,n*2**i,m*2**i)*.66**i for i in range(6))
a=y-.5
u=x+a*.29+.17*a*a
v=y+.032*fb(u,y,6,5)+.009*fb(u,y,15,9)
t=fb(u,v,13,25); z=fb(u,v,6,92)
edge=np.exp(-np.abs(a)*9)
b=np.exp(t*.57+z*.32)*edge*.34+np.exp(-abs(a+.009*t)*49)*1.45
for j in range(31):
 d=rng.normal(0,.113); r=a-d+.018*field(x,y*0,6,1)+.004*t
 b+=np.exp(-abs(r)*rng.uniform(180,850))*np.maximum(0,field(x,y,8,2)+.45)*.9
b*=np.minimum(1,(.5-abs(a))*12)
c=np.stack([.63+.22*np.sin(x*18.85+t*.3),.32+.16*np.cos(x*12.566+z*.3),x*0+1.38],-1)
rgb=255*np.clip(c*b[:,:,None],0,1)
Image.fromarray(rgb.astype('uint8')).save('public/vortex.jpg',quality=95,subsampling=0)
Image.fromarray((255*np.clip(b,0,1)).astype('uint8')).save('public/silk.jpg',quality=95)
im=Image.new('L',(w,h)); d=ImageDraw.Draw(im)
for i in range(32):
 X=i*64+32
 d.line((X,154,X,358),240,3)
 for j in range(4):
  Y=160+j*48; dx=rng.choice([-24,24]); d.line((X,Y,X+dx,Y+36,X,Y+72),235,2)
  if rng.random()<.4:d.ellipse((X-dx-3,Y-4,X-dx+3,Y+4),255)
for i in [70,90,125,392,422,442]:d.line((0,i,w,i),255,4)
for i in range(0,w,8):d.line((i,60,i,23 if i%64 else 0),200,2)
m=np.asarray(im).astype(float);Image.fromarray(np.clip(m+gaussian_filter(m,5),0,255).astype('uint8')).save('public/glyph.png')
