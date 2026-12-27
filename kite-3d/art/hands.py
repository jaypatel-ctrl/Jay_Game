# Sculpts the two hands (centimetres): rounded limbs are fused into one skin, smoothed, and shaded with baked occlusion.
import bpy, numpy as np, math, json, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
def limb(vs,fs,pts):
    pts=[(Vector(p),r) for p,r in pts]; K=16
    for (p,r0),(q,r1) in zip(pts,pts[1:]):
        d=(q-p); L=d.length; d.normalize(); u=d.cross(Vector((.31,.2,.93))).normalized(); w=d.cross(u); b=len(vs); rings=[]
        for t in (-90,-60,-30,0): a=math.radians(t); rings.append((p+d*(r0*math.sin(a)),r0*math.cos(a)))
        for t in (0,30,60,90): a=math.radians(t); rings.append((q+d*(r1*math.sin(a)),r1*math.cos(a)))
        for c,r in rings:
            for i in range(K): t=2*math.pi*i/K; vs.append(c+(u*math.cos(t)+w*math.sin(t))*max(r,.001))
        for j in range(len(rings)-1):
            for i in range(K): fs.append((b+j*K+i,b+j*K+(i+1)%K,b+(j+1)*K+(i+1)%K,b+(j+1)*K+i))
def fuse(limbs,vox,tris,smooth):
    vs,fs=[],[]
    for l in limbs: limb(vs,fs,l)
    me=bpy.data.meshes.new('h'); me.from_pydata([tuple(v) for v in vs],[],fs); o=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=smooth
    n=len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)*2; m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/n); m.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e.calc_loop_triangles()
    return np.array([v.co for v in e.vertices]),np.array([t.vertices for t in e.loop_triangles]),np.array([v.normal for v in e.vertices])
# A right fist seen by its owner. x right, y away from the eye, z up. The string (or the reel handle) runs along z through (-2.6, 3.2).
def fist(grip):
    L=[[((1.0,-3.6,2.0),1.75),((1.5,3.4,2.7),1.35)],[((1.1,-3.8,.6),1.8),((1.7,3.7,.9),1.3)],[((1.0,-3.8,-.8),1.75),((1.6,3.4,-.9),1.25)],[((.8,-3.6,-1.9),1.55),((1.2,2.8,-2.6),1.15)],[((-.6,-2.6,.4),1.7),((-.9,1.4,-1.5),1.4)]]
    g=grip
    for z0,z1,ln,r in ((2.75,2.95,1.0,.92),(.95,1.0,1.08,.95),(-.95,-.95,1.0,.9),(-2.65,-2.75,.84,.78)):
        k=(1.6,3.5,z0); a=(.2-g*.2,3.5+2.9*ln,z1+.1); b=(-3.3-g*.7,3.5+2.7*ln-.3,z1); c=(-3.9-g*.5,3.5+.6*ln,z1-.05); d=(-2.7-g*.2,2.3,z1-.05)
        if g<0: a=(1.1,3.5+2.9*ln,z1*1.12+.25); b=(-.6,3.5+4.9*ln,z1*1.16+.2); c=(-2.0,3.5+5.7*ln,z1*1.16+.1); d=(-3.1,3.5+5.9*ln,z1*1.14) # fingers let go of the string
        L.append([(k,r*1.12),(a,r*1.02),(b,r*.93),(c,r*.85),(d,r*.74)])
    if g<0: th=[((-.4,-3.0,2.0),1.6),((-3.2,-.2,3.4),1.18),((-4.8,2.4,4.7),1.0),((-5.0,4.9,5.3),.78)]
    elif g<.5: th=[((-.4,-3.0,2.0),1.6),((-3.0,.2,3.5),1.18),((-3.9,3.0,4.6),1.0),((-2.7,5.3,4.9),.78)]
    else: th=[((-.4,-3.0,1.8),1.6),((-3.6,-.2,2.9),1.2),((-5.0,2.8,2.9),1.0),((-4.4,5.6,2.4),.8)]
    L.append(th); L.append([((.6,-3.6,.2),2.25),((.4,-7.4,-.5),2.15),((.6,-14,-1.6),2.7),((1.2,-24,-3.4),3.5)])
    return L,th
out={}
for name,g in (('right',0),('open',-1)):
    L,th=fist(g); V,F,N=fuse(L,.2,5200,5); n0=len(V)
    bvh=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(i) for i in f) for f in F]); rng=np.random.default_rng(1); D=rng.normal(size=(56,3)); D/=np.linalg.norm(D,axis=1)[:,None]; col=np.zeros((n0,3))
    skin=np.array([.80,.545,.40]); deep=np.array([.40,.20,.15]); red=np.array([.86,.50,.40])
    for i in range(n0):
        n=N[i]; hit=0; tot=0
        for d in D:
            c=float(d@n)
            if c<=.05: continue
            tot+=c; h=bvh.ray_cast(Vector(V[i]+n*.06),Vector(d),3.2)
            if h[0] is not None: hit+=c*(1-h[3]/3.2*.6)
        ao=max(0,1-hit/max(tot,.01)*1.15); p=V[i]
        kn=min(np.linalg.norm(p-np.array(q)) for q in [(1.9,3.6,2.9),(2.1,3.9,1.0),(2.0,3.6,-.95),(1.6,3.0,-2.6)]); warm=max(0,1-kn/2.2)*.55
        tip=min(np.linalg.norm(p-np.array(l[-1][0])) for l in L[5:10]); warm=max(warm,max(0,1-tip/1.8)*.5); c=skin*(1-warm)+red*warm; col[i]=deep*(1-ao)+c*ao
    parts=[(V,F,N,col)]
    # thumb nail
    a,b=np.array(th[-2][0],float),np.array(th[-1][0],float); ax=(b-a)/np.linalg.norm(b-a); up=np.array((-.25,-.55,.8)) if g<.5 else np.array((-.75,-.3,.58)); up=up-ax*(up@ax); up/=np.linalg.norm(up); sd=np.cross(ax,up); ce=b+ax*.12+up*(th[-1][1]-.13)
    vs=[];ns=[]
    for r in (0,.55,1):
        for i in range(14): t=2*math.pi*i/14; e=ax*math.cos(t)*.66*r+sd*math.sin(t)*.5*r; vs.append(ce+e+up*(.16-.2*r*r)); nn=up+e*.7; ns.append(nn/np.linalg.norm(nn))
    fs=[]
    for j in (0,1):
        for i in range(14): p,q,r,s=j*14+i,j*14+(i+1)%14,(j+1)*14+(i+1)%14,(j+1)*14+i; fs+= [(p,q,r),(p,r,s)]
    parts.append((np.array(vs),np.array(fs),np.array(ns),np.tile((.95,.76,.68),(len(vs),1))))
    # sleeve with folds, and a thread or a bangle on the wrist
    def tube(ps,K,colf,wob=0):
        vs=[];ns=[];cs=[];fs=[]
        for j,(p,r) in enumerate(ps):
            for i in range(K):
                t=2*math.pi*i/K; w=1+wob*(math.sin(3*t+j*1.7)+.6*math.sin(5*t-j*2.3)); q=np.array((math.cos(t),0,math.sin(t))); vs.append(np.array(p)+q*r*w); ns.append(q); cs.append(colf(j,t))
        for j in range(len(ps)-1):
            for i in range(K): a,b,c,d=j*K+i,j*K+(i+1)%K,(j+1)*K+(i+1)%K,(j+1)*K+i; fs+=[(a,b,c),(a,c,d)]
        return np.array(vs),np.array(fs),np.array(ns),np.array(cs)
    base=np.array((.93,.88,.78)) if g<.5 else np.array((.93,.88,.78)); path=lambda y:(.6+max(0,-y-14)*.06,y,-1.6-max(0,-y-14)*.18)
    ps=[(path(-12.6),2.9)]+[(path(-12.6),3.75),(path(-12.9),3.95),(path(-14),3.95),(path(-14.2),3.8)]+[(path(-15.3-i*1.3),3.95+i*.13) for i in range(12)]
    parts.append(tube(ps,30,lambda j,t:(np.array((.55,.45,.4)) if j==0 else np.array((.80,.22,.16)) if 1<=j<=3 else base*(.86+.14*math.sin(3*t+j*1.7))),.02))
    parts.append(tube([((.42,-6.9,-.42),2.3),((.42,-7.1,-.44),2.46),((.42,-7.5,-.5),2.46),((.42,-7.7,-.52),2.3)],26,lambda j,t:np.array((.78,.10,.10)) if (int(t*8)%3) else np.array((.95,.70,.16))))
    v=[];f=[];n=[];c=[];o=0
    for a,b,d,e in parts: v.append(a);f.append(b+o);n.append(d);c.append(e);o+=len(a)
    v=np.concatenate(v);f=np.concatenate(f);n=np.concatenate(n);c=np.concatenate(c)
    if g>.5: v[:,0]*=-1; n[:,0]*=-1; f=f[:,::-1]
    v=np.stack([v[:,0],v[:,2],-v[:,1]],1); n=np.stack([n[:,0],n[:,2],-n[:,1]],1)
    print(name,len(v),len(f)); np.round(v*600).astype(np.int16).tofile(f'{name}_pos.bin'); np.round(n*127).clip(-127,127).astype(np.int8).tofile(f'{name}_nor.bin'); (c.clip(0,1)*255).astype(np.uint8).tofile(f'{name}_col.bin'); f.astype(np.uint16).tofile(f'{name}_idx.bin')
