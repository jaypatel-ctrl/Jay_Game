import os, bpy, numpy as np, math, random, json, sys
NIGHT='night' in sys.argv; SKYROT=-8; EXPORT='export' in sys.argv; SPAN=100; SPP=int(sys.argv[2]) if len(sys.argv)>2 else 32; WIDTH=int(sys.argv[3]) if len(sys.argv)>3 else 2048
TEX=os.path.abspath('tex')+'/'; random.seed(11); R=random.random; U=random.uniform; pick=random.choice
RN=random.Random(5); EYE=18.7; ROOF0=17.0
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
class M:
    def __init__(s): s.v=[];s.f=[];s.c=[]
G={}
def g(n): return G.setdefault(n,M())
def lin(h):
    h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (0,2,4))
def mul(c,k): return tuple(min(1,x*k) for x in c)
def box(n,cx,cy,z0,z1,w,d,a,col,al=0.0,bottom=False):
    m=g(n); b=len(m.v); ca,sa=math.cos(a),math.sin(a)
    for z in (z0,z1):
        for x,y in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)): m.v.append((cx+x*ca-y*sa,cy+x*sa+y*ca,z))
    m.c+= [(*col,al)]*8
    m.f+= [(b+4,b+5,b+6,b+7),(b,b+1,b+5,b+4),(b+1,b+2,b+6,b+5),(b+2,b+3,b+7,b+6),(b+3,b,b+4,b+7)]+([(b+3,b+2,b+1,b)])
def tube(n,p,q,r0,r1,col,k=8,al=0.0,cap=False):
    p,q=np.array(p,float),np.array(q,float); d=q-p; L=np.linalg.norm(d); d/=L
    u=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0)); u/=np.linalg.norm(u); w=np.cross(d,u); m=g(n)
    rings=[(p,r0),(q,r1)]
    if cap: rings=[(p-d*r0*.95,r0*.25),(p-d*r0*.6,r0*.78),(p,r0),(q,r1),(q+d*r1*.6,r1*.78),(q+d*r1*.95,r1*.25)]
    b=len(m.v)
    for c,r in rings:
        for i in range(k):
            t=2*math.pi*i/k; m.v.append(tuple(c+(u*math.cos(t)+w*math.sin(t))*r)); m.c.append((*col,al))
    for j in range(len(rings)-1):
        for i in range(k): m.f.append((b+j*k+i,b+j*k+(i+1)%k,b+(j+1)*k+(i+1)%k,b+(j+1)*k+i))
    m.f.append(tuple(b+i for i in range(k))[::-1]); m.f.append(tuple(b+(len(rings)-1)*k+i for i in range(k)))
def ball(n,c,r,col,sq=1.0): 
    m=g(n); b=len(m.v); K,J=12,8
    for j in range(J+1):
        ph=math.pi*j/J
        for i in range(K):
            t=2*math.pi*i/K; m.v.append((c[0]+r*math.sin(ph)*math.cos(t),c[1]+r*math.sin(ph)*math.sin(t),c[2]+r*sq*math.cos(ph))); m.c.append((*col,0))
    for j in range(J):
        for i in range(K): m.f.append((b+j*K+i,b+(j+1)*K+i,b+(j+1)*K+(i+1)%K,b+j*K+(i+1)%K))
def dull(h,k): c=lin(h); m=sum(c)/3; return tuple(m+(x-m)*k for x in c)
WALL=[dull(h,.8) for h in ['#cbbfa8','#b8aa90','#d8d0c0','#b59c86','#c2a996','#a9aca4','#98a4a8','#c9b48e','#aaa498','#bfb8ac','#b58f7e','#a3aa94','#dad6cb','#a89c8a','#bd9673','#8f9c9e','#cdbfa9','#9b968c','#8c8880']]
WOOD=[lin(h) for h in ['#5a3a24','#6b4a2e','#3f5a50','#2f5566','#7a5233','#4a3426']]
CLOTH=[dull(h,.72) for h in ['#a83a34','#c99a45','#3c6390','#dedbd3','#4c7450','#8a3f5e','#b8683c','#2b3640','#66507c','#3b7c7c','#d9bdc4','#e6e2d8','#8f8b84','#6f7f92']]
SKIN=[lin(h) for h in ['#8d5a3c','#a06a48','#74482f']]; HAIR=lin('#120c09')
def person(x,y,z,face=None,act=None,k=1.0):
    a=face if face is not None else U(0,6.28); ca,sa=math.cos(a),math.sin(a); s=U(.92,1.04)*k
    P=lambda u,v,h:(x+(u*ca-v*sa)*s,y+(u*sa+v*ca)*s,z+h*s)
    sk=pick(SKIN); top=pick(CLOTH); bot=pick([lin('#1f2a3a'),lin('#2e3f5c'),lin('#3a3430'),lin('#d8d0c0')]); act=act or pick(['stand','fly','point','stand','fly'])
    if R()<.35: # kurta / dress
        tube('smooth',P(0,0,.35),P(0,0,1.0),.24,.15,top,10); tube('smooth',P(-.08,0,.03),P(-.08,0,.4),.05,.06,bot); tube('smooth',P(.08,0,.03),P(.08,0,.4),.05,.06,bot)
    else:
        tube('smooth',P(-.1,.03,.04),P(-.09,0,.88),.055,.09,bot,8,0,True); tube('smooth',P(.12,-.03,.04),P(.09,0,.88),.055,.09,bot,8,0,True)
    tube('smooth',P(0,0,.95),P(0,0,1.32),.145,.17,top,10,0,True); tube('smooth',P(-.13,0,1.38),P(.13,0,1.38),.075,.075,top,8,0,True)
    tube('smooth',P(0,0,1.42),P(0,0,1.52),.05,.05,sk); ball('smooth',P(0,.01,1.62),.105*s,sk,1.18); ball('smooth',P(0,-.02,1.655),.112*s,HAIR,1.05)
    def arm(sd,el,ha): tube('smooth',P(sd*.2,0,1.37),P(*el),.055,.045,top,8,0,True); tube('smooth',P(*el),P(*ha),.042,.034,sk,8,0,True)
    if act=='fly': arm(1,(.3,.18,1.25),(.16,.4,1.55)); arm(-1,(-.32,.1,1.2),(-.12,.36,1.2))
    elif act=='point': arm(1,(.36,.12,1.55),(.45,.3,1.85)); arm(-1,(-.28,0,1.1),(-.28,.08,.86))
    elif act=='cheer': arm(1,(.36,0,1.6),(.34,.05,1.9)); arm(-1,(-.36,0,1.6),(-.34,.05,1.9))
    else: arm(1,(.28,-.02,1.12),(.26,.1,.88)); arm(-1,(-.28,-.02,1.12),(-.27,.08,.88))
def tank(x,y,z,k=1.0,col=None):
    c=col or pick([(.012,.012,.014),(.012,.012,.014),(.02,.05,.2),(.6,.6,.58)]); r=.62*k;h=1.35*k
    for i in range(4): tube('smooth',(x+(-1)**i*.4*k,y+(1 if i<2 else -1)*.4*k,z),(x+(-1)**i*.4*k,y+(1 if i<2 else -1)*.4*k,z+.45),.05,.05,(.25,.22,.2),6)
    b=z+.45
    for i in range(5): tube('smooth',(x,y,b+h*i/5),(x,y,b+h*(i+.86)/5),r,r,c,20); tube('smooth',(x,y,b+h*(i+.8)/5),(x,y,b+h*(i+1)/5),r*.965,r*.965,c,20)
    tube('smooth',(x,y,b+h),(x,y,b+h+.28*k),r,r*.35,c,20); tube('smooth',(x,y,b+h+.26*k),(x,y,b+h+.36*k),r*.32,r*.32,c,14)
LAMPS=[]
CROWD=[]; ROOM=[]
RC=random.Random(77)
def hang(x,y,z0,z1,w,a,col):
    m=g('cloth'); b=len(m.v); nx,nz=12,8; p,q,k=RC.uniform(0,6),RC.uniform(5,11),RC.uniform(.03,.07); blow=RC.uniform(-.12,.2); ca,sa=math.cos(a),math.sin(a)
    for j in range(nz+1):
        t=j/nz
        for i in range(nx+1):
            u=(i/nx-.5)*w*(1-.06*t); v=k*(.35+t)*math.sin(p+q*u+1.5*t)+blow*t*t; zz=z1-(z1-z0)*t*(1+.05*math.sin(p*2+u*3))-.05*math.sin(math.pi*i/nx)
            m.v.append((x+u*ca-v*sa,y+u*sa+v*ca,zz)); m.c.append((*col,0))
    m.f+=[(b+j*(nx+1)+i,b+(j+1)*(nx+1)+i,b+(j+1)*(nx+1)+i+1,b+j*(nx+1)+i+1) for j in range(nz) for i in range(nx)]
def clutter(L,a,w,d,h,lod): # what really lies on a roof
    U=RC.uniform; R=RC.random; pick=RC.choice; grey=lin('#8d8a84')
    if R()<.5: # iron rods left for the next floor
        for su in (-1,1):
            for sv in (-1,1):
                if R()<.7:
                    x,y=L(su*(w/2-.3),sv*(d/2-.3)); hh=U(.3,1.1); box('wall',x,y,h,h+hh,.28,.28,a,grey)
                    for q in range(4): tube('smooth',(x+(-.09 if q<2 else .09),y+(-.09 if q%2 else .09),h+hh),(x+U(-.2,.2),y+U(-.2,.2),h+hh+U(.6,1.2)),.012,.012,(.16,.07,.04),4)
    if lod>2: return
    for i in range(RC.randint(2,7)):
        u,v=U(-w/2+.7,w/2-.7),U(-d/2+.6,d/2-.6); x,y=L(u,v); k=R(); b=a+U(-.6,.6)
        if k<.2: # bricks in a heap
            for q in range(RC.randint(8,22)): box('brick',x+U(-.45,.45),y+U(-.3,.3),h+U(0,.25),h+U(.27,.36),.23,.11,b+U(-.7,.7),lin('#9a5a42'))
        elif k<.36: # tarpaulin or tin sheet lying flat, with stones on it
            box('sheet',x,y,h+.05,h+.09,U(1.2,2.4),U(.9,1.8),b,pick([dull('#3f6f9c',.8),dull('#8d9496',.7),dull('#7b5a48',.8),dull('#567a68',.7)]))
            for q in range(4): box('stone',x+U(-.6,.6),y+U(-.5,.5),h+.09,h+U(.16,.25),U(.12,.25),U(.1,.2),U(0,3),grey)
        elif k<.5: tube('smooth',(x,y,h),(x,y,h+.32),.13,.17,dull(pick(['#3b6ea5','#a34038','#39715a','#c7c2b6']),.8),12)
        elif k<.6: # plastic chair
            c=dull(pick(['#b9b4aa','#8c3a34','#3d6590']),.8); box('smooth',x,y,h+.4,h+.45,.45,.45,b,c); box('smooth',x+.2*math.sin(b),y-.2*math.cos(b),h+.45,h+.88,.45,.05,b,c)
            for q in range(4): qx,qy=(-.2 if q<2 else .2),(-.2 if q%2 else .2); tube('smooth',(x+qx,y+qy,h),(x+qx*.9,y+qy*.9,h+.4),.025,.025,c,5)
        elif k<.72: # cooler box or outdoor unit
            box('wall',x,y,h,h+.15,.9,.5,b,grey); box('sheet',x,y,h+.15,h+U(.75,1.05),.85,.38,b,dull('#b7b5ac',.6))
        elif k<.86: # timber and pipes leaning on the parapet
            for q in range(RC.randint(2,6)): e=L(u+U(-.5,.5),v); t=L(u+U(-.7,.7),v+U(.4,1.0)); tube('wood',(*e,h),(*t,h+U(.7,1.6)),.035,.035,pick([(.25,.15,.08),(.32,.3,.28),(.18,.1,.06)]),6)
        else: tube('smooth',(x,y,h+.04),(x+U(-2,2),y+U(-1.5,1.5),h+.04),.03,.03,(.55,.54,.5),6)
    p0=L(w/2-.15,-d/2+.2); tube('smooth',(*p0,h),(*p0,h+U(1.6,3.2)),.03,.025,(.3,.28,.26),6)

TEAK=[lin(h) for h in ['#5b3820','#6d4426','#4a2c1a','#7b4f2c']]; PAINT=[lin(h) for h in ['#2f6b5e','#2b5f86','#8c3b2a','#3f7a4a','#b07a2a','#6d4426']]
def polfront(L,a,w,d,h): # a carved timber front of an old pol house
    wd=pick(TEAK); pt=pick(PAINT); v0=-d/2; n=max(3,round(w/1.55)); st=w/n; fl=3.0
    def B(u,v,z0,z1,ww,dd,c,m='wood'): x,y=L(u,v); box(m,x,y,z0,z1,ww,dd,a,c)
    def TB(u,v,z0,z1,r0,r1,c,k=8): x,y=L(u,v); tube('wood',(x,y,z0),(x,y,z1),r0,r1,c,k)
    def baluster(u,v,z,hh,c): TB(u,v,z,z+hh*.25,.03,.055,c,6); TB(u,v,z+hh*.25,z+hh*.5,.055,.03,c,6); TB(u,v,z+hh*.5,z+hh*.8,.03,.05,c,6); TB(u,v,z+hh*.8,z+hh,.05,.03,c,6)
    def column(u,v,z,hh,c,k=1.0):
        B(u,v,z,z+.22,.26*k,.26*k,c); TB(u,v,z+.22,z+.42,.12*k,.075*k,c); TB(u,v,z+.42,z+hh-.55,.085*k,.07*k,c); TB(u,v,z+hh-.62,z+hh-.5,.12*k,.12*k,mul(c,1.3)); B(u,v,z+hh-.5,z+hh-.3,.22*k,.22*k,c)
        for i in range(3): B(u,v,z+hh-.3+i*.1,z+hh-.2+i*.1,(.36+i*.24)*k,.2*k,mul(c,1.1+.12*i))
    def arch(u,v,z,ww,hh,c): # scalloped arch made of small blocks
        for i in range(13):
            t=math.pi*i/12; e=.05*abs(math.sin(t*3)); B(u-math.cos(t)*(ww/2-.05-e),v,z+hh-ww*.42+math.sin(t)*(ww*.42-e)-.09,z+hh-ww*.42+math.sin(t)*(ww*.42-e)+.06,.16,.12,c)
    f=0; z=h-fl
    while z>-1 and f<3:
        B(0,v0-.1,z-.16,z+.1,w+.16,.34,wd); B(0,v0-.2,z+.1,z+.17,w+.26,.46,mul(wd,1.35)); 
        for i in range(int(w/.2)): B(-w/2+.1+i*.2,v0-.3,z-.12,z+.02,.1,.1,mul(wd,1.5))
        balc=f==0 or R()<.45; v=v0-(1.15 if balc else .12)
        for i in range(n):
            u=-w/2+st*(i+.5); ww=st-.42; lit=1.0 if R()<.45 else 0.0; warm=pick([(1,.62,.25),(1,.72,.4),(1,.55,.2)]); x,y=L(u,v0-.03); box('glass',x,y,z+.18,z+2.2,ww,.05,a,warm if lit else (.02,.02,.02),lit)
            for q in (-1,1): B(u+q*ww/2,v0-.07,z+.15,z+2.3,.1,.14,wd)
            B(u,v0-.07,z+2.2,z+2.34,ww+.2,.18,mul(wd,1.3)); arch(u,v0-.09,z+.18,ww,2.02,mul(wd,1.2))
            if R()<.75: # shutter leaves with panels
                for q in (-1,1):
                    op=R()<.5; uu=u+q*(ww/2+(.02 if op else -ww/4)); vv=v0-(.28 if op else .1); aa=(.04,.44) if op else (ww/2-.04,.05); B(uu,vv,z+.2,z+1.55,aa[0],aa[1],pt)
                    if not op:
                        for k in range(3): B(uu,vv-.03,z+.3+k*.42,z+.62+k*.42,ww/2-.18,.03,mul(pt,1.35))
        if balc:
            B(0,v0-.62,z-.02,z+.1,w*.98,1.2,mul(wd,.9)); 
            for i in range(n+1):
                u=-w/2+.12+(w-.24)*i/n; column(u,v,z+.1,2.55,wd,.85); x,y=L(u,v0-.05); x2,y2=L(u,v+.1)
                for k in range(4): p,q=k/4,(k+1)/4; cv=lambda t:(z-.95+.93*t**.6,v0-.05-(1.05)*t**1.7); (za,va),(zb,vb)=cv(p),cv(q); xa,ya=L(u,va); xb,yb=L(u,vb); tube('wood',(xa,ya,za),(xb,yb,zb),.075,.075,mul(wd,1.2),6)
            B(0,v,z+.9,z+.99,w*.99,.13,mul(wd,1.2)); B(0,v,z+.16,z+.24,w*.99,.1,wd); m=int(w/.17)
            for i in range(m): baluster(-w/2+.1+i*(w-.2)/(m-1),v,z+.22,.7,pt if i%2 else mul(pt,1.25))
            for i in range(n): arch(-w/2+.12+(w-.24)*(i+.5)/n,v,z+.1,st-.2,2.55,mul(wd,1.25))
            # small tiled roof over the balcony
            g0=g('tile'); b=len(g0.v)
            for u,vv,zz in ((-w/2-.2,v-.45,z+2.55),(w/2+.2,v-.45,z+2.55),(w/2+.2,v0,z+2.98),(-w/2-.2,v0,z+2.98)): x,y=L(u,vv); g0.v.append((x,y,zz)); g0.c.append((1,1,1,0))
            g0.f.append((b,b+1,b+2,b+3)); B(0,v-.44,z+2.42,z+2.55,w+.4,.05,mul(wd,1.4))
            for i in range(int(w/.24)): u=-w/2-.1+i*.24; B(u,v-.44,z+2.3,z+2.42,.12,.04,mul(wd,1.4))
            if R()<.7:
                for i in range(random.randint(1,2)): x,y=L(U(-w/2+.5,w/2-.5),v+.4); person(x,y,z+.1,a+math.pi,'stand')
            if R()<.5: x,y=L(U(-w/3,w/3),v-.04); box('cloth',x,y,z+.2,z+1.02,.7,.05,a,pick(CLOTH))
        z-=fl; f+=1
def house(cx,cy,w,d,a,h,dist,lod,special=False,hero=None):
    R=random.random; pick=random.choice
    ca,sa=math.cos(a),math.sin(a); L=lambda u,v:(cx+u*ca-v*sa,cy+u*sa+v*ca)
    col=mul(pick(WALL),U(.72,1.0)); mat='brick' if R()<.36 and lod<3 else 'wall'
    hid=RC.random(); box(mat,cx,cy,0,h,w,d,a,col,hid)
    old=R()<(.42 if dist<130 else .25) and lod<3 and not special
    if hero is not None: old=hero
    if old: # clay-tiled pitched roof
        m=g('tile'); b=len(m.v); r=h+U(1.2,1.9); o=.45
        for u,v,z in ((-w/2-.2,-d/2-o,h-.1),(w/2+.2,-d/2-o,h-.1),(w/2+.2,0,r),(-w/2-.2,0,r),(w/2+.2,d/2+o,h-.1),(-w/2-.2,d/2+o,h-.1)): x,y=L(u,v); m.v.append((x,y,z)); m.c.append((1,1,1,hid))
        m.f+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4,b+5)]
        m=g(mat); b=len(m.v)
        for sd in (-1,1):
            for u,v,z in ((sd*w/2,-d/2,h),(sd*w/2,d/2,h),(sd*w/2,0,r-.05)): x,y=L(u,v); m.v.append((x,y,z)); m.c.append((*col,hid))
        m.f+=[(b,b+1,b+2),(b+3,b+4,b+5)]
    else:
        fl=mul(pick([lin('#b9a78f'),lin('#a99a88'),lin('#c4b39b'),lin('#a5604a'),lin('#cfc6b6')]),U(.7,1)); box('floor',cx,cy,h,h+.03,w-.1,d-.1,a,fl,hid)
        ph=.16 if special else U(.75,1.05); pc=mul(col,U(.9,1.15)); jali=R()<.25 and lod<2 and not special
        for (u,v,ww,dd) in ((0,-d/2+.07,w,.14),(0,d/2-.07,w,.14),(-w/2+.07,0,.14,d-.28),(w/2-.07,0,.14,d-.28)):
            x,y=L(u,v); hh=ph if v<=0 or not special else .8
            if jali and v<0:
                box('wall',x,y,h,h+.18,ww,dd,a,pc); n=int(ww/.22)
                for i in range(n): q=L(-w/2+.11+i*.22,v); box('wall',q[0],q[1],h+.18,h+ph-.1,.07,.09,a,pc)
                box('wall',x,y,h+ph-.1,h+ph,ww+.06,.2,a,mul(pc,1.1))
            else: box('wall',x,y,h,h+hh,ww,dd,a,pc,(hid*7)%1); box('wall',x,y,h+hh,h+hh+.07,ww+(.1 if ww>dd else 0.1),dd+.1,a,mul(pc,1.15))
        if lod<3 and not special:
            if R()<.6 and w>4: # stair cabin
                mw,md=U(2.1,2.9),U(2.2,3.2); u=pick((-1,1))*(w/2-mw/2-.1); v=d/2-md/2-.1; x,y=L(u,v); mh=U(2.2,2.7); mc=mul(col,U(.85,1.2)); box('wall',x,y,h,h+mh,mw,md,a,mc,(hid*5)%1); box('wall',x,y,h+mh,h+mh+.12,mw+.5,md+.5,a,mul(mc,.95))
                x2,y2=L(u,v-md/2-.02); box('wood',x2,y2,h+.05,h+1.95,.85,.06,a,pick(WOOD))
                if R()<.75: x3,y3=L(u+U(-.3,.3),v); tank(x3,y3,h+mh+.12,U(.75,1.05))
            elif R()<.6: x,y=L(U(-w/3,w/3),d/2-1.2); tank(x,y,h,U(.8,1.1))
            if R()<.12 and w>4.5: # sheet shed
                x,y=L(-w/4,d/5); 
                for su in (-1,1):
                    for sv in (-1,1): q=L(-w/4+su*w*.2,d/5+sv*1.2); tube('smooth',(q[0],q[1],h),(q[0],q[1],h+2.2),.04,.04,(.2,.2,.2),6)
                box('sheet',x,y,h+2.2,h+2.25,w*.46,2.9,a,pick([lin('#5b86a8'),lin('#9aa3a6'),lin('#8a4b35')]))
            if R()<.22: # washing line
                v=U(-d/4,d/6); p,q=L(-w/2+.4,v),L(w/2-.4,v); tube('smooth',(*p,h),(*p,h+2),.03,.03,(.2,.18,.16),6); tube('smooth',(*q,h),(*q,h+2),.03,.03,(.2,.18,.16),6); u=-w/2+.8
                while u<w/2-1.0:
                    cw=U(.5,1.1); x,y=L(u+cw/2,v); hang(x,y,h+U(.7,1.2),h+1.95,cw,a+U(-.08,.08),pick(CLOTH)); u+=cw+U(.05,.3)
            if R()<.25: # dish
                x,y=L(U(-w/3,w/3),-d/2+.4); tube('smooth',(x,y,h+.8),(x,y,h+1.5),.025,.025,(.3,.3,.3),6); tube('smooth',(x,y,h+1.55),(x+.1,y-.13,h+1.68),.06,.42,(.62,.62,.6),18)
            if R()<.2: x,y=L(U(-w/3,w/3),U(-d/3,0)); H=U(3,5); tube('smooth',(x,y,h),(x+U(-.4,.4),y,h+H),.035,.02,(.35,.25,.13),6)
            if R()<.3:
                for i in range(random.randint(2,5)): x,y=L(U(-w/2+.4,w/2-.4),-d/2+.35); tube('smooth',(x,y,h),(x,y,h+.3),.12,.16,lin('#a5553a'),10); ball('leafball',(x,y,h+.5),U(.18,.32),lin('#4d6b2a'))
        if lod<4: clutter(L,a,w,d,h+.03,lod)
        n=0 if special else (0 if R()<.2 else random.randint(2,7) if lod<2 else random.randint(0,3) if lod<3 else 0)
        for i in range(n):
            x,y=L(U(-w/2+.5,w/2-.5),U(-d/2+.4,d/3)); person(x,y,h+.03)
    # facades that can be seen
    for sd,(nx,ny,span,off) in enumerate(((0,-1,w,d/2),(1,0,d,w/2),(-1,0,d,w/2))):
        if sd==0 and hero is not None: polfront(L,a,w,d,h); continue
        wx,wy=nx*ca-ny*sa,nx*sa+ny*ca; fx,fy=cx+wx*off,cy+wy*off
        if wx*-fx+wy*-fy<=0: continue
        fa=a+(0 if sd==0 else math.pi/2); T=lambda u,o:(fx-wy*u*1+wx*o,fy+wx*u+wy*o)
        floors=max(1,int(h/3.05)); wood=pick(WOOD); fr=mul(col,1.25); nw=max(1,int(span/U(1.7,2.6))); balc=R()<.4 and lod<2; ww=U(.8,1.15); lit0=R()
        for f in range(floors):
            z=h-3.05*(f+1)+.9
            if z<0 or (dist<60 and z<3): continue
            if lod<3 and R()<.7: x,y=T(0,.03); box('wall',x,y,z-.95,z-.83,span,.1,fa,mul(col,1.1))
            isb=balc and R()<.7
            for i in range(nw):
                u=(i+.5)/nw*span-span/2
                if R()<.12: continue
                x,y=T(u,.03); lit=1.0 if R()<.42 else 0.0
                gl=(.02,.022,.025); warm=pick([(1,.62,.25),(1,.75,.42),(1,.55,.2),(.75,.88,1)])
                door=isb and i%2==0; zz=z-.75 if door else z
                if lod<3: box('wood' if lod<2 else 'wall',x,y,zz-.07,z+1.32,ww+.16,.1,fa,wood if R()<.6 else fr)
                x,y=T(u,.07); lit=lit if not NIGHT or lod<2 or RN.random()<.45 else 0.0; box('glass',x,y,zz,z+1.25,ww,.06,fa,warm if lit else gl,lit)
                if lod<2:
                    x,y=T(u,.11); box('wood',x,y,zz,z+1.25,.05,.05,fa,wood); box('wood',x,y,z+.62,z+.67,ww,.05,fa,wood)
                    if R()<.3 and not door: # open shutters
                        for q in (-1,1): x,y=T(u+q*(ww/2+.02),.3); box('wood',x,y,z,z+1.25,.04,.5,fa,wood)
                    if R()<.6: x,y=T(u,.3); box('wall',x,y,z+1.4,z+1.47,ww+.5,.6,fa,mul(col,.95))
                    if R()<.1: x,y=T(u+ww/2+.45,.22); box('sheet',x,y,z+.1,z+.65,.75,.35,fa,(.62,.62,.6))
                    if not door and R()<.35: # window grille
                        for q in range(5): x,y=T(u-ww/2+ww*q/4,.14); box('smooth',x,y,z,z+1.25,.018,.018,fa,(.08,.07,.07))
            if isb:
                x,y=T(0,.5); box('wall',x,y,z-.95,z-.82,span*.94,1.0,fa,mul(col,1.05)); x,y=T(0,.96); box('wood',x,y,z+.0,z+.06,span*.94,.06,fa,wood)
                for i in range(int(span*.94/.16)): x,y=T(-span*.47+i*.16,.96); box('wood',x,y,z-.82,z,.03,.03,fa,wood)
        if lod<2 and R()<.5: x,y=T(span/2-.25,.08); tube('smooth',(x,y,0),(x,y,h),.055,.055,pick([(.3,.3,.3),(.1,.08,.07),(.5,.48,.42)]),6)
    if NIGHT and dist<150 and lod<3: # bare bulbs and tube lights that wash the walls and roofs
        for q in range(2 if dist<70 else 1):
            if RN.random()<(.72 if dist<70 else .55):
                c=RN.choice([(1,.62,.28),(1,.70,.38),(1,.78,.5),(.82,.92,1)]); u=RN.uniform(-w*.4,w*.4)
                if q==0: x,y=L(u,-d/2-1.15); z=h-RN.uniform(.5,1.0)-(0 if RN.random()<.6 else 2.9)
                else: x,y=L(u,d*.18); z=h+2.1
                if z>1: LAMPS.append((x,y,z,c,RN.uniform(800,1500)*(1 if dist<70 else 2.2))); ball('bulb',(x,y,z+.06),.06,c)
    if NIGHT and lod<3 and not old: # string lights along the front parapet
        R=RN.random; pick=RN.choice
        if R()<.45:
            c=pick([(1,.2,.12),(1,.72,.2),(.25,1,.45),(.25,.6,1),None]); 
            for i in range(int(w/.45)):
                x,y=L(-w/2+.2+i*.45,-d/2-.08); ball('bulb',(x,y,h+(.75 if not special else .1)-.12*abs(math.sin(i*.7))),.045 if dist<60 else .07,c or pick([(1,.2,.12),(1,.72,.2),(.25,1,.45),(.25,.6,1)]))
# ---- city plan ----
SP=[(-27,27),(-9,36),(10,24),(24,40),(1.5,58)] # yaw, distance of open roofs for moving people
sp=[]
for yw,ds in SP:
    x,y=ds*math.sin(math.radians(yw)),ds*math.cos(math.radians(yw)); sp.append((x,y,ds))
sites=[]
def free(x,y,r): return all((x-q[0])**2+(y-q[1])**2>(r+q[2])**2 for q in sites)
LAND=[(-62,150,9),(75,205,17),(-150,260,12),(170,330,12),(30,320,14)]
for q in LAND: sites.append(q)
bw=10.5
for (x,y,ds),(yw,_) in zip(sp,SP):
    a=-math.radians(yw)*.8; w,d,h=U(8,9.5),U(8,9),(10.2 if ds<30 else 10.6)-.0; h=[10.2,11.2,9.6,11.4,12.2][len(CROWD)]
    house(x,y,w,d,a,h,ds,1,True); sites.append((x,y,5.3)); 
    ca,sa=math.cos(a),math.sin(a); L=lambda u,v:(x+u*ca-v*sa,y+u*sa+v*ca)
    ROOM.append(dict(x=x,y=y,w=w,d=d,a=a,h=h+.03)); pl,pr=L(-w/2+.8,0),L(w/2-.8,0); di=math.hypot(x,y); CROWD.append(dict(y0=math.degrees(math.atan2(*pl)),y1=math.degrees(math.atan2(*pr)),e=math.degrees(math.atan2(h+.03-EYE,di)),d=di))
    # nothing may stand in front of these roofs higher than their floor
def cap(x,y):
    yw=math.degrees(math.atan2(x,y)); d=math.hypot(x,y); m=99
    for (q,ds) in SP:
        if d<ds and abs(yw-q)<math.degrees(6.5/ds)+math.degrees(5/d): m=min(m,EYE-(EYE-9.4)*d/ds-1.7)
    return m
HERO=[(-88,15,15.4,1),(-70,14.5,14.6,0),(-53,17,15.6,1),(-41,25,15.2,0),(-29,40,15.6,1),(-18.5,46,15.9,1),(-9,49,16.2,0),(.5,17,9.3,1),(10,37,15.3,1),(17.5,47,16.0,0),(25,54,16.3,1),(33.5,25,14.6,1),(45,18.5,15.4,0),(60,15,14.8,1),(77,15,15.6,1),(-21,16,8.6,1),(23,17,8.7,1),(94,17,14.8,0),(3.5,74,16.6,1),(-14,72,16.8,1)]
for yw,ds,h,tl in HERO:
    x,y=ds*math.sin(math.radians(yw)),ds*math.cos(math.radians(yw)); w,d=U(7.2,9),U(6.5,8); house(x,y,w,d,-math.radians(yw)*.92,h,ds,1,False,bool(tl)); sites.append((x,y,4.4))
count=0
bx=-520
rows=[]
y=6
while y<640:
    big=y>230
    dp=U(9,12.5)*(1.35 if big else 1); x=-640 if y>60 else -330; x+=U(0,8)
    while x<(640 if y>60 else 330):
        w=U(4.4,8.2)*(1.6 if big else 1); 
        dist=math.hypot(x+w/2,y); ang=abs(math.degrees(math.atan2(x+w/2,y)))
        if ang>108 or dist<8 or dist>660: x+=w; continue
        warp=.22*math.sin(x*.013+y*.007)+.12*math.sin(y*.031+1); px=x+w/2+9*math.sin(y*.05); py=y+16*math.sin(x*.012)+U(-.8,.8)
        dist=math.hypot(px,py)
        if dist<9 or py<4 or not free(px,py,w*.42): x+=w; continue
        lod=1 if dist<75 else 2 if dist<210 else 3
        fl=random.choices((2,3,4),(3,6,3))[0]; h=fl*3.05+U(.2,1.2)
        if dist<40: h=min(h,U(8.0,11.8))
        elif dist<120: h=min(h,U(9.5,14.6))
        elif R()<.05: h=U(15,22)
        if dist>230: h*=U(.95,1.4)
        if dist>330 and R()<.06: h=U(24,42)
        h=min(h,cap(px,py))
        if h>2.5: house(px,py,w*(.99 if R()<.8 else .9),dp,warp,h,dist,lod); count+=1
        x+=w+(U(1.8,3.2) if R()<.13 else 0)
    y+=dp+(U(2.2,4) if R()<.55 else .1)
print('houses',count,flush=True)
# ---- landmarks: twin minarets, temple, mill chimneys, towers ----
SAND=lin('#c79a6b'); 
def minaret(x,y,H,k=1.0):
    z=0; 
    for i,(r,hh) in enumerate(((1.9,.34),(1.6,.24),(1.35,.2),(1.1,.12))):
        tube('stone',(x,y,z),(x,y,z+H*hh),r*k,r*k*.93,SAND,24); z+=H*hh
        for q in range(4): tube('stone',(x,y,z-1.0+q*.25),(x,y,z-.75+q*.25),r*k*(1.0+q*.13),r*k*(1.05+q*.13),mul(SAND,1.08),24)
        for q in range(20): t=q*math.pi/10; tube('stone',(x+math.cos(t)*r*k*1.4,y+math.sin(t)*r*k*1.4,z),(x+math.cos(t)*r*k*1.4,y+math.sin(t)*r*k*1.4,z+.8),.07,.07,SAND,5)
        tube('stone',(x,y,z+.8),(x,y,z+.9),r*k*1.46,r*k*1.46,SAND,24)
    tube('stone',(x,y,z),(x,y,z+H*.08),k*.95,k*.12,SAND,20); ball('stone',(x,y,z+H*.09),.3*k,SAND); 
lx,ly,_=LAND[0]; box('stone',lx,ly+3,0,15,15,9,.15,SAND); minaret(lx-6,ly-1,31); minaret(lx+7,ly+1,31)
for i in range(3): ball('stone',(lx-4+i*4.3,ly+3,15),1.9,SAND,1.1)
def shikhar(x,y,z,H,r,col):
    for sz in range(26):
        t=sz/26; rr=r*(1-t**1.7*.86); rr2=r*(1-((sz+1)/26)**1.7*.86)
        for a,k in ((0,1),(math.pi/4,.93)): box('stone',x,y,z+H*t,z+H*(t+1/26)*.999,2*rr*k*(1 if sz%2 else .955),2*rr*k*(1 if sz%2 else .955),a,col)
    tube('stone',(x,y,z+H),(x,y,z+H+.5),r*.3,r*.34,col,20); ball('gold',(x,y,z+H+1),r*.17,(.8,.5,.12)); tube('gold',(x,y,z+H+1.3),(x,y,z+H+2.2),r*.05,.02,(.8,.5,.12))
lx,ly,_=LAND[1]; WH=lin('#e8dccb'); box('stone',lx,ly,0,13,24,22,-.2,WH); shikhar(lx,ly+3,13,19,5.2,WH)
for dx,dy in ((-8,-3),(8,-3),(-8,8),(8,8)): shikhar(lx+dx,ly+dy,13,8.5,2.4,WH)
tube('smooth',(lx,ly+3,32),(lx,ly+3,40),.12,.08,(.5,.4,.3)); 
m=g('flag'); b=len(m.v)
for i in range(9):
    for q in (0,1): m.v.append((lx+i*.75,ly+3+math.sin(i*.9)*.45,40-(.1 if q==0 else 2.6)-i*.14*(1 if q==0 else -.6))); m.c.append((.85,.17,.02,0))
m.f+=[(b+2*i,b+2*i+2,b+2*i+3,b+2*i+1) for i in range(8)]
for (lx,ly,_),H in ((LAND[2],52),(LAND[3],58)):
    for q in range(12): tube('brick',(lx,ly,H*q/12),(lx,ly,H*(q+1)/12),2.6-1.2*q/12,2.6-1.2*(q+1)/12,lin('#a8654a'),20)
    tube('brick',(lx,ly,H-2),(lx,ly,H),1.8,1.9,lin('#8a4d38'),20)
def mast(x,y,z,H):
    for i in range(3):
        t=i*2.094; tube('smooth',(x+math.cos(t)*1.1,y+math.sin(t)*1.1,z),(x+math.cos(t)*.35,y+math.sin(t)*.35,z+H),.07,.06,(.45,.12,.1),5)
    n=int(H/1.4)
    for q in range(n):
        r0,r1=1.1-.75*q/n,1.1-.75*(q+1)/n
        for i in range(3): t,s=i*2.094,(i+1)*2.094; tube('smooth',(x+math.cos(t)*r0,y+math.sin(t)*r0,z+H*q/n),(x+math.cos(s)*r1,y+math.sin(s)*r1,z+H*(q+1)/n),.04,.04,(.6,.58,.55) if q%4<2 else (.45,.1,.08),4)
    for i in range(6): t=i*1.047; box('sheet',x+math.cos(t)*.8,y+math.sin(t)*.8,z+H-2.6,z+H-.7,.3,.12,t+1.57,(.75,.75,.75))
for x,y,h,H in ((-105,190,12,20),(48,130,12,17),(120,150,12,19),(-20,270,12,24),(-190,140,12,20),(210,190,12,22)): mast(x,y,h,H)
# far towers across the river
for i in range(170):
    t=math.radians(U(-104,104)); d=U(820,1500); H=random.choices((18,35,60,85),(5,4,2,.7))[0]*U(.8,1.2); w=U(16,34); x,y=d*math.sin(t),d*math.cos(t); c=mul(pick(WALL),.95); box('wall',x,y,0,H,w,w*.7,U(-.5,.5),c)
    a=-t
    for f in range(int(H/6)): box('glass',x-math.sin(-t)*0-(w*.36)*math.sin(t),y-(w*.36)*math.cos(t),f*6+2,f*6+4,w*.8,.5,-t,(1,.7,.35),1.0 if R()<.5 else 0.0)
# own terrace
pc=lin('#b3a690'); FY=2.0
box('floor',0,0,ROOF0-.3,ROOF0,30,2*FY,0,lin('#a89a88'),.3); box('wall',0,-14,0,ROOF0-.31,30,31,0,pc); box('wall',0,FY,ROOF0,ROOF0+.72,30,.2,0,pc,.3); box('wall',0,FY,ROOF0+.72,ROOF0+.8,30,.34,0,mul(pc,1.12))
for i in range(-7,8): box('wall',i*2.0+1,FY-.13,ROOF0,ROOF0+.72,.28,.1,0,mul(pc,1.05))
# overhead cables from the street
def cable(p,q,s):
    P=[np.array(p)*(1-t)+np.array(q)*t-np.array((0,0,s*4*t*(1-t))) for t in np.linspace(0,1,15)]
    for i in range(14): tube('smooth',P[i],P[i+1],.018,.018,(.02,.02,.02),4)
for i in range(16): t=math.radians(U(-70,70)); d=U(16,60); x,y=d*math.sin(t),d*math.cos(t); a=U(-.6,.6); l=U(8,18); cable((x-l*math.cos(a),y-l*math.sin(a),U(8.5,10.6)),(x+l*math.cos(a),y+l*math.sin(a),U(8.5,10.6)),U(.4,1.2))
for i in range(46): # and from roof to roof
    t=math.radians(RC.uniform(-80,80)); dd=RC.uniform(20,75); x,y=dd*math.sin(t),dd*math.cos(t); a=RC.uniform(-.8,.8); l=RC.uniform(7,20); zz=RC.uniform(11,15.4); cable((x-l*math.cos(a),y-l*math.sin(a),zz),(x+l*math.cos(a),y+l*math.sin(a),zz+RC.uniform(-1.2,1.2)),RC.uniform(.3,1.3))
# ---- meshes and materials ----
def nodes(mat): mat.use_nodes=True; nt=mat.node_tree; nt.nodes.clear(); return nt
def material(n):
    mt=bpy.data.materials.new(n); nt=nodes(mt); N=nt.nodes.new; K=nt.links.new
    out=N('ShaderNodeOutputMaterial'); bs=N('ShaderNodeBsdfPrincipled'); K(bs.outputs[0],out.inputs[0]); at=N('ShaderNodeAttribute'); at.attribute_name='Col'; geo=N('ShaderNodeNewGeometry'); uv=N('ShaderNodeUVMap')
    def noise(scale,det=5,vec=None,st=None):
        t=N('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=det
        v=vec or geo.outputs['Position']
        if st: mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; K(v,mp.inputs[0]); v=mp.outputs[0]
        K(v,t.inputs['Vector']); return t.outputs[0]
    def ramp(f,a,b,c0,c1): r=N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=a; r.color_ramp.elements[1].position=b; r.color_ramp.elements[0].color=(*c0,1); r.color_ramp.elements[1].color=(*c1,1); K(f,r.inputs[0]); return r.outputs[0]
    def mult(a,b,f=1.0): m=N('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type='MULTIPLY'; m.inputs[0].default_value=f; K(a,m.inputs[6]); K(b,m.inputs[7]); return m.outputs[2]
    rough=.9; colr=at.outputs['Color']
    def blend(f,a,b): m=N('ShaderNodeMix'); m.data_type='RGBA'; K(f,m.inputs[0]); K(a,m.inputs[6]); K(b,m.inputs[7]); return m.outputs[2]
    def math_(op,a,b): m=N('ShaderNodeMath'); m.operation=op; K(a,m.inputs[0]) if not isinstance(a,float) else setattr(m.inputs[0],'default_value',a); K(b,m.inputs[1]) if not isinstance(b,float) else setattr(m.inputs[1],'default_value',b); return m.outputs[0]
    def shifted(size,turn=0.0): # each house sees another part of the photo
        mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,1/size,1); mp.inputs['Rotation'].default_value=(0,0,turn); K(uv.outputs[0],mp.inputs[0]); c=N('ShaderNodeCombineXYZ'); K(math_('MULTIPLY',at.outputs['Alpha'],37.3),c.inputs[0]); K(math_('MULTIPLY',at.outputs['Alpha'],71.7),c.inputs[1]); ad=N('ShaderNodeVectorMath'); K(mp.outputs[0],ad.inputs[0]); K(c.outputs[0],ad.inputs[1]); return ad.outputs[0]
    def photo(name,vec,dat=False):
        t=N('ShaderNodeTexImage'); p=TEX+name; t.image=bpy.data.images.load(p,check_existing=True); t.image.colorspace_settings.name='Non-Color' if dat else 'sRGB'; K(vec,t.inputs[0]); return t.outputs[0]
    def scan(name,size,turn=0.0):
        v=shifted(size,turn); f=(name+'_2K-JPG_Color.jpg',name+'_2K-JPG_NormalGL.jpg') if name.startswith('Painted') else (name+'_diff_2k.jpg',name+'_nor_gl_2k.jpg'); return photo(f[0],v),photo(f[1],v,True)
    def choose(L_): # by the house's number
        c,nn=L_[0]
        for i,(c2,n2) in enumerate(L_[1:],1): f=math_('GREATER_THAN',at.outputs['Alpha'],i/len(L_)); c=blend(f,c,c2); nn=blend(f,nn,n2)
        return c,nn
    def relief(nn,k): m=N('ShaderNodeNormalMap'); m.uv_map='UVMap'; m.inputs['Strength'].default_value=k; K(nn,m.inputs['Color']); K(m.outputs[0],bs.inputs['Normal'])
    def tone(c,sat,val): h=N('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=val; K(c,h.inputs['Color']); return h.outputs[0]
    P='PaintedPlaster'; tint=tone(colr,1.1,2.35); big=ramp(noise(.35,6),.32,.7,(.6,.56,.52),(1.08,1.06,1.03)); rain=ramp(noise(1.0,8,None,(3.0,3.0,.15)),.36,.56,(.34,.32,.3),(1,1,1))
    if n=='wall':
        c,nn=choose([scan(P+'015',2.6),scan(P+'017',2.4),scan(P+'015',3.4),scan('concrete_wall_003',3.0),scan(P+'014',3.0),scan(P+'016',3.0),scan(P+'010',2.6)]); colr=mult(mult(mult(c,tint),big),rain,.6); relief(nn,1.0)
    elif n=='brick': c,nn=choose([scan('red_bricks_04',2.0),scan('worn_brick_wall',2.6),scan('red_bricks_04',2.4),scan(P+'016',2.4)]); colr=mult(mult(tone(c,.72,1.0),big),rain,.7); relief(nn,1.2)
    elif n=='floor': c,nn=scan('concrete_floor_02',3.2); colr=mult(mult(tone(c,.8,2.0),tone(colr,.75,1.9)),big,.7); relief(nn,.8)
    elif n=='stone': c,nn=scan('concrete_wall_003',3.0); colr=mult(mult(tone(c,.7,1.25),tint,.8),big,.6); relief(nn,.8)
    elif n=='tile': c,nn=choose([scan('roof_09',2.0),scan('clay_roof_tiles',2.6),scan('clay_roof_tiles_02',2.6),scan('roof_09',2.3)]); colr=mult(mult(tone(c,.74,1.1),ramp(noise(.6,8),.33,.66,(.45,.42,.38),(1.1,1.08,1.05))),ramp(noise(3,6),.3,.6,(.7,.68,.66),(1.05,1.05,1.05))); relief(nn,1.5); rough=.8
    elif n=='sheet': c,nn=choose([scan('corrugated_iron_02',1.6),scan('corrugated_iron_02',1.6)]); c2,_=scan('rusty_corrugated_iron',1.6); colr=blend(ramp(noise(.8,8),.5,.66,(0,0,0),(1,1,1)),mult(tone(c,.8,2.2),tone(colr,1.0,1.7),.8),tone(c2,.8,1.3)); relief(nn,1.0); rough=.55
    elif n=='wood': c,nn=scan('weathered_planks',1.1); colr=mult(tone(c,.5,4.6),tone(colr,1.0,1.35),.92); colr=mult(colr,ramp(noise(3,6),.32,.66,(.55,.52,.5),(1.15,1.15,1.15))); relief(nn,.6); rough=.65
    if n=='gold': rough=.25; bs.inputs['Metallic'].default_value=1
    if n=='smooth': rough=.62
    if n in('cloth','flag'): colr=mult(colr,ramp(noise(5,3,None,(3,3,.3)),.3,.7,(.8,.8,.8),(1.1,1.1,1.1)))
    if n not in('glass','bulb','gold','flag'): # dust and dirt gather in every corner
        ao=N('ShaderNodeAmbientOcclusion'); ao.samples=3; ao.inputs['Distance'].default_value=.9; colr=mult(colr,ramp(ao.outputs['AO'],.3,.95,(.4,.35,.3),(1,1,1)),.85)
    K(colr,bs.inputs['Base Color'])
    if n=='glass':
        rough=.12
        if NIGHT:
            K(at.outputs['Color'],bs.inputs['Emission Color']); mm=N('ShaderNodeMath'); mm.operation='MULTIPLY'; K(at.outputs['Alpha'],mm.inputs[0]); mm.inputs[1].default_value=1.5; K(mm.outputs[0],bs.inputs['Emission Strength'])
        else:
            m=N('ShaderNodeMix'); m.data_type='RGBA'; K(at.outputs['Alpha'],m.inputs[0]); m.inputs[6].default_value=(.02,.025,.03,1); m.inputs[7].default_value=(.045,.04,.035,1); K(m.outputs[2],bs.inputs['Base Color'])
    if n=='bulb': K(at.outputs['Color'],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=16
    bs.inputs['Roughness'].default_value=rough; return mt
for n,m in G.items():
    me=bpy.data.meshes.new(n); me.from_pydata(m.v,[],m.f); 
    ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',np.array(m.c,np.float32).ravel())
    V=np.array(m.v,np.float32); nl=len(me.loops); li=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',li); npo=len(me.polygons); lt=np.empty(npo,np.int32); me.polygons.foreach_get('loop_total',lt); no=np.empty(npo*3,np.float32); me.polygons.foreach_get('normal',no); no=no.reshape(-1,3); pn=np.repeat(no,lt,0); P=V[li]
    ln=np.hypot(pn[:,0],pn[:,1])+1e-6; tx,ty=-pn[:,1]/ln,pn[:,0]/ln; side=P[:,0]*tx+P[:,1]*ty; flat=np.abs(pn[:,2])>.95
    down=np.hypot(P[:,2],P[:,0]*pn[:,0]/ln+P[:,1]*pn[:,1]/ln) if n=='tile' else P[:,2]
    uvs=np.stack([np.where(flat,P[:,0],side),np.where(flat,P[:,1],down)],1); ul=me.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv',uvs.astype(np.float32).ravel())
    if n in('smooth','leafball','stone','bulb','cloth'): 
        if n!='stone': me.polygons.foreach_set('use_smooth',np.ones(npo,bool))
    me.materials.append(material(n)); o=bpy.data.objects.new(n,me); S.collection.objects.link(o); print(n,len(m.f),flush=True)
# trees: clouds of leaves
def tree(seed,H,Rr):
    rs=np.random.default_rng(seed); blobs=[(rs.uniform(-.5,.5)*Rr,rs.uniform(-.5,.5)*Rr,H-Rr*rs.uniform(.3,1.0),Rr*rs.uniform(.45,.7)) for _ in range(9)]; vs=[];n=9000
    for i in range(n):
        b=blobs[i%9]; d=rs.normal(size=3); d/=np.linalg.norm(d); p=np.array(b[:3])+d*b[3]*rs.uniform(.72,1.03); u=np.cross(d+rs.normal(size=3)*.6,(.3,.2,1)); u/=np.linalg.norm(u); w=np.cross(d+rs.normal(size=3)*.5,u); w/=np.linalg.norm(w)+1e-6; s=rs.uniform(.1,.2); vs+= [p-u*s,p-w*s*.6,p+u*s,p+w*s*.6]
    me=bpy.data.meshes.new('t'); me.from_pydata([tuple(v) for v in vs],[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(n)]); mt=bpy.data.materials.new('leaf'); nt=nodes(mt); o=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); t=nt.nodes.new('ShaderNodeBsdfTranslucent'); m=nt.nodes.new('ShaderNodeMixShader'); m.inputs[0].default_value=.35; c=random.choice([(.07,.095,.035),(.09,.11,.04),(.05,.075,.03)]); d.inputs[0].default_value=(*c,1); t.inputs[0].default_value=(c[0]*1.7,c[1]*1.7,c[2],1); nt.links.new(d.outputs[0],m.inputs[1]); nt.links.new(t.outputs[0],m.inputs[2]); nt.links.new(m.outputs[0],o.inputs[0]); me.materials.append(mt); return me
TR=[tree(i,8,3.2) for i in range(4)]
for i in range(760):
    t=math.radians(U(-104,104)); d=U(34,640)**1.0; x,y=d*math.sin(t),d*math.cos(t); H=U(10,15.5) if d>70 else U(8,10.5); 
    if d<62 and cap(x,y)<98: continue
    o=bpy.data.objects.new('t',pick(TR)); o.location=(x,y,H-8*(H/9)); o.scale=(H/9*U(.9,1.4),)*2+(H/9,); o.rotation_euler[2]=U(0,6); S.collection.objects.link(o)
me=bpy.data.meshes.new('ground'); me.from_pydata([(-4000,-50,0),(4000,-50,0),(4000,4000,0),(-4000,4000,0)],[],[(0,1,2,3)]); mt=bpy.data.materials.new('gr'); nt=nodes(mt); o=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(.2,.165,.12,1); nt.links.new(d.outputs[0],o.inputs[0]); me.materials.append(mt); S.collection.objects.link(bpy.data.objects.new('g',me))
# ---- light, camera, render ----
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; bgn=wd.node_tree.nodes['Background'] if 'Background' in wd.node_tree.nodes else None
if bgn is None: nt=wd.node_tree; bgn=nt.nodes.new('ShaderNodeBackground'); o=nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bgn.outputs[0],o.inputs[0])
su=bpy.data.lights.new('s','SUN'); so=bpy.data.objects.new('s',su); S.collection.objects.link(so)
for x,y,z,c,p in LAMPS: l=bpy.data.lights.new('b','POINT'); l.energy=p; l.color=c; l.shadow_soft_size=.08; o=bpy.data.objects.new('b',l); o.location=(x,y,z-.05); S.collection.objects.link(o)
print('lamps',len(LAMPS))
if NIGHT: bgn.inputs[0].default_value=(.09,.14,.36,1); bgn.inputs[1].default_value=.36; su.energy=.3; su.color=(.55,.68,1); su.angle=.02; so.rotation_euler=(math.radians(50),0,math.radians(35))
else:
    A=np.load(TEX+'kloofendal_48d_partly_cloudy.npy'); hh,ww=A.shape[:2]; A=np.minimum(A,6.0)*np.array((1.06,1.0,.9),np.float32); im=bpy.data.images.new('sky',ww,hh,float_buffer=True,alpha=False); im.pixels.foreach_set(np.concatenate([A[::-1],np.ones((hh,ww,1),np.float32)],2).astype(np.float32).ravel())
    nt=wd.node_tree; e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=im; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(SKYROT)); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],bgn.inputs[0]); bgn.inputs[1].default_value=1.0
    su.energy=6.0; su.color=(1,.88,.7); su.angle=.012; so.rotation_euler=(math.radians(90-37),0,math.radians(180-146))
cd=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cd); S.collection.objects.link(co); S.camera=co; co.location=(0,0,EYE); co.rotation_euler=(math.pi/2,0,0); cd.type='PANO'; cd.clip_end=5000; cd.clip_start=.05
q=cd if hasattr(cd,'panorama_type') else cd.cycles; q.panorama_type='EQUIRECTANGULAR'; q.latitude_min=math.radians(-45); q.latitude_max=math.radians(20); q.longitude_min=math.radians(-SPAN); q.longitude_max=math.radians(SPAN)
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.03; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=3; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.sample_clamp_indirect=4
S.render.resolution_x=WIDTH; S.render.resolution_y=round(WIDTH*65/200); S.render.resolution_percentage=100; S.render.film_transparent=True; S.view_layers[0].use_pass_z=True; S.view_layers[0].use_pass_mist=False
im=S.render.image_settings
if hasattr(im,'media_type'): im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; S.render.filepath=os.path.abspath('.')+'/'+('night' if NIGHT else 'day')+'.exr'
json.dump(dict(roofs=ROOM),open('roofs.json','w'))
if EXPORT: # the near city as plain triangles; the picture is projected on them in the game
    import struct; pos={}; out=[]; tri=[]
    for n,m in G.items():
        if n in('glass','bulb','cloth','leafball','flag','gold'): continue
        V=np.array(m.v)
        for f in m.f:
            p=V[list(f)]; c=p.mean(0); dd=math.hypot(c[0],c[1])
            if dd>150 or (dd>90 and n=='wood'): continue
            nn=np.zeros(3)
            for i in range(1,len(f)-1): nn+=np.cross(p[i]-p[0],p[i+1]-p[0])
            ar=np.linalg.norm(nn)/2; lim=.14+dd*.016 if n!='smooth' else .05+dd*.004
            if ar<lim or np.dot(nn,np.array((0,0,EYE))-c)<=0: continue
            k=[]
            for q in p:
                t=tuple(np.clip(np.round(np.array((q[0],q[2]-EYE,-q[1]))*200),-32767,32767).astype(int))
                if t not in pos: pos[t]=len(out); out.append(t)
                k.append(pos[t])
            for i in range(1,len(k)-1): tri.append((k[0],k[i],k[i+1]))
    np.array(out,np.int16).tofile('near_pos.bin'); assert len(out)<65536; np.array(tri,np.uint16).tofile('near_idx.bin'); print('near',len(out),len(tri)); sys.exit()
bpy.ops.render.render(write_still=True); print('done')
