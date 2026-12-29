import OpenEXR,numpy as np,sys
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom
n=sys.argv[1]; night=n=='night'; f=OpenEXR.File(n+'.exr'); ch={}
for p in f.parts:
    for k,v in p.channels.items(): ch[k]=v.pixels
key=lambda s:[k for k in ch if s in k][0]
C=ch.get(key('Combined')); 
if C.ndim==2: C=np.stack([ch[[k for k in ch if 'Combined.'+q in k][0]] for q in 'RGBA'],2)
Z=ch[key('Depth')]; Z=Z if Z.ndim==2 else Z[...,0]
C=C.astype(np.float32); h,w=C.shape[:2]; ppd=w/200; al=C[...,3:4]; rgb=C[...,:3]
TOP=70; sh=round((TOP-20)*ppd); H=h+sh
el=(TOP-(np.arange(H)+.5)/ppd)[:,None]; az=((np.arange(w)+.5)/ppd-100)[None,:]
E=np.radians(np.clip(el,.0,90)); A=np.radians(az)
def L(*c): return np.array(c,np.float32)
s=np.clip(np.sin(E),0,1)
rng=np.random.default_rng(5)
def fbm(u,v,o=6):
    r=0;a=1;t=0
    for i in range(o):
        g=rng.random((256,256)).astype(np.float32); x=u*2**i; y=v*2**i; xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);q=lambda a,b:g[a%256,b%256]
        r=r+a*((q(xi,yi)*(1-fx)+q(xi+1,yi)*fx)*(1-fy)+(q(xi,yi+1)*(1-fx)+q(xi+1,yi+1)*fx)*fy); t+=a;a*=.46
    return r/t
dd=1/(s+.16); u=dd*np.sin(A)*np.cos(E); v=dd*np.cos(A)*np.cos(E)
sunaz=np.radians(-140); se=np.radians(34); cosang=np.sin(E)*np.sin(se)+np.cos(E)*np.cos(se)*np.cos(A-sunaz)
if not night:
    from scipy.ndimage import map_coordinates # the photographed sky; the middle of the view looks at its azimuth -82
    src=np.load('tex/kloofendal_48d_partly_cloudy.npy'); sh0,sw0=src.shape[:2]; src=np.minimum(src,12)
    yy=np.broadcast_to((90-np.degrees(E))/180*sh0-.5,(H,w)); xx=np.broadcast_to(((az-82+180)/360*sw0-.5)%sw0,(H,w)); sky=np.stack([map_coordinates(src[...,k],[yy,xx],order=3,mode='nearest') for k in range(3)],2).astype(np.float32); sky=np.maximum(sky,0)
    lu=sky.mean(2,keepdims=True); sky=(lu+(sky-lu)*1.02)*L(.98,1.05,.95)*1.36; cloud=np.clip((lu-.55)/.5,0,1); sky*=1+cloud*((fbm(az*.9+50,-el*1.3,5)-.5)*.16)[...,None]
    low=np.exp(-np.clip(el,0,90)/7.5)[...,None]*.72; sky=sky*(1-low)+L(.80,.775,.73)*low # winter dust over the city
    haze=L(.72,.70,.665); K=820; exp=.92
else:
    zen,hor=L(.004,.007,.018),L(.042,.040,.062); t=(s**.5)[...,None]; sky=np.broadcast_to(hor*(1-t)+zen*t,(H,w,3)).copy(); sky+=(L(.17,.095,.045)*np.exp(-s*8)[...,None])
    f1=fbm(u*1.0+9,v*1.5+3); cov=np.clip((f1-.52)/.2,0,1)[...,None]*np.clip(s/.2,0,1)[...,None]; sky=sky*(1-cov*.5)+L(.028,.032,.058)*cov*.5
    for i in range(420):
        y=int(rng.integers(0,int((TOP-6)*ppd))); x=int(rng.integers(0,w-2)); b=rng.random()**5*1.1+.05; sky[y:y+(2 if b>.5 else 1),x:x+(2 if b>.5 else 1)]+=b*(1-cov[y,x,0]*.8)
    ma,me=np.radians(-20),np.radians(39); ca=np.sin(E)*np.sin(me)+np.cos(E)*np.cos(me)*np.cos(A-ma); ang=np.degrees(np.arccos(np.clip(ca,-1,1))); disk=np.clip((1.3-ang)*ppd*.8,0,1); mo=fbm(u*22,v*22,4); sky+=(L(.95,.9,.78)*(.72+.5*mo[...,None]))*disk[...,None]+L(.16,.17,.2)*np.exp(-ang/3.2)[...,None]
    haze=L(.060,.045,.042); K=620; exp=1.75
D=np.where(al[...,0]>.02,np.minimum(Z,6000),6000); fg=1-np.exp(-(D/K)**1.15); fg=np.minimum(fg,.86)[...,None]
c=np.where(al>.01,rgb/np.maximum(al,.01),0); c=c*exp
if night: gl=c-np.minimum(c,.5); bl=sum(gaussian_filter(gl,(q*ppd,q*ppd,0)) for q in (.12,.4)); 
hz=haze+(L(.16,.09,.0)*np.clip(cosang[-h:],0,1)[...,None]**3 if not night else 0)
c=c*(1-fg)+hz*fg; out=sky; base=out[-h:]; out[-h:]=base*(1-al)+c*al
if night: out[-h:]+=bl*.55
x=out*(.92 if night else 1.06); t=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1) if night else x*(1+x/3.6)/(1+x*.92)
lum=t.mean(2,keepdims=True); t=np.clip(lum+(t-lum)*(1.06 if not night else 1.05),0,1)
o=np.clip(t,0,1)**(1/2.2); 
if not night: o=np.clip(o+(o-.5)*.14*(1-np.abs(2*o-1)),0,1)
o+=np.random.default_rng(1).normal(0,.004,o.shape[:2])[...,None]
lum=o.mean(2); soft=gaussian_filter(lum,1.1); o+=((lum-soft)*.55)[...,None] # the crispness of a phone camera
g1=gaussian_filter(np.random.default_rng(2).normal(0,1,o.shape[:2]).astype(np.float32),.7); o+=(g1*.011*(1.2-np.clip(o.mean(2),0,1)))[...,None]
im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)); im.save(n+'.png'); print(im.size)

if sys.argv[1]=='night': # the night sky is much darker towards the top; lamps, moon and stars keep their light
    from PIL import Image; import numpy as np
    a=np.asarray(Image.open('night.png').convert('RGB')); el=70-115*np.arange(a.shape[0])/a.shape[0]; f=np.interp(el,[-3,3,14,30,60],[1,.86,.52,.36,.30]); s=np.clip((a.max(2)/255.-.30)/.6,0,1); s=s*s*(3-2*s); k=f[:,None]+(1-f[:,None])*s
    Image.fromarray((a*k[:,:,None]).astype(np.uint8)).save('night.png')
