import numpy as np
from scipy.ndimage import map_coordinates as lookup
from PIL import Image
rng=np.random.default_rng(239)
def noise(a,b,n,m):
    return lookup(rng.standard_normal((n,m)).astype('f'),[a*n,b*m],mode='grid-wrap',order=1)
def fb(a,b,n,m):return sum(noise(a,b,n*2**i,m*2**i)*.62**i for i in range(5))
def save(name,l):
    image=Image.fromarray(np.uint8(np.clip(l,0,1)*255));image.save('public/'+name+'.jpg',quality=96)
y,x=np.mgrid[-1:1:1280j,-1:1:1280j].astype('f');r=np.hypot(x,y);a=np.arctan2(y,x)/(2*np.pi);d=r*3.18-1
u=a-d*.25;v=d+.03*fb(u,d*.1,9,12)*np.minimum(1,np.abs(d)*6)
z=fb(u,v,11,19); f=fb(u,v+.008*z,6,64)
e=np.exp
l=(.48+.19*z+.14*f)*e(-abs(v)*3.8)+(.13+.1*fb(u,v,15,6))*e(-abs(d)*1.6)
for i in range(45):
    h=rng.uniform(0,1)**2*1.65+.016;w=rng.uniform(.002,.011);b=a+rng.random();dist=d-h*(1+.22*np.sin(b*6.283185))
    l+=rng.uniform(.25,.91)*e(-abs(dist)/w-3*(1+np.sin(6.283185*b)))
l+=1.4*e(-abs(d)*64)+.36*e(-abs(d-.045)*25)
l*=np.clip((1-r)*6,0,1)*np.clip((d+.07)*15,0,1)
save('corona',l)
u=(x+1)/2; v=(y+1)/2;t=v-.43
j=t+.025*fb(u,v,6,3);z=fb(u+j*.22,j,9,52)
l=(.53+.28*z+.17*fb(u,j,6,120))*e(-abs(t)*5)+.33*e(-abs(j)*26)
for i in range(58):
    h=rng.uniform(.1,.95);w=rng.uniform(.001,.005);b=u+rng.random();dist=v-h+.016*np.sin(b*6.283185)
    l+=rng.uniform(.3,1.2)*e(-abs(dist)/w-1.8*(1+np.sin(6.283185*b)))
save('accretion',l*np.clip(8*np.minimum(v,1-v),0,1))
save('rain',np.maximum(0,fb(u,v,95,3)-.7)**2*.3*np.sin(v*np.pi)**2)
save('woven',(.35+.21*fb(u+.13*np.sin(v*9),v,72,2))*np.sin(v*np.pi)**2)
# Remove amber light from the engraved plate without clipping its shadows.
Image.open('public/seal.jpg').convert('L').save('public/silver-seal.jpg',quality=97)
