"""Casque audio, pièce par pièce. Relancer : blender -b --factory-startup -P modele/casque.py, puis npm run modele
Axe des oreilles = X, haut = Z, avant = -Y. Les pièces d'oreille sont construites
côté droit (suffixe _D) ; le côté gauche (_G) partage le maillage, en miroir."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix
HERE=os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
col=bpy.context.scene.collection
pi=math.pi

# ---------- textures ----------
def image_normale(nom,h,force):
    n=h.shape[0]
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*force; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*force
    v=np.stack([-dx,-dy,np.ones_like(h)],-1); v/=np.linalg.norm(v,axis=-1,keepdims=True)
    px=np.ones((n,n,4),np.float32); px[...,:3]=v*.5+.5
    im=bpy.data.images.new(nom,n,n); im.colorspace_settings.name='Non-Color'
    im.pixels.foreach_set(px.ravel()); im.pack(); return im
def cuir(n=512,c=30):
    rng=np.random.default_rng(4); J=rng.random((c,c,2))
    y,x=np.mgrid[0:n,0:n]/n*c; cx=x.astype(int); cy=y.astype(int)
    d=[]
    for i in range(-2,3):
        for j in range(-2,3):
            p=J[(cy+j)%c,(cx+i)%c]; d.append(np.hypot(cx+i+p[...,0]-x,cy+j+p[...,1]-y))
    d=np.sort(np.stack(d),0); return np.clip((d[1]-d[0])/.45,0,1)**.6
def tissu(n=256,c=16):
    y,x=np.mgrid[0:n,0:n]/n*c*2*pi
    return np.where(np.sin(x/2)*np.sin(y/2)>0,np.abs(np.sin(x)),np.abs(np.sin(y)))
IM_CUIR=image_normale("cuir",cuir(),2.2); IM_TISSU=image_normale("tissu",tissu(),2.0)

def mat(nom,c,metal=0,rug=.5,im=None,f=1,emi=0):
    m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree
    b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rug
    if emi: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emi
    if im:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=im
        k=nt.nodes.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value=f
        nt.links.new(t.outputs['Color'],k.inputs['Color']); nt.links.new(k.outputs['Normal'],b.inputs['Normal'])
    return m
M=dict(
 coque=mat("coque",(.016,.030,.085),0,.42), alu=mat("alu",(.78,.79,.80),1,.28), acier=mat("acier",(.60,.61,.63),1,.22),
 cuir=mat("cuir",(.030,.036,.060),0,.55,IM_CUIR,.7), noir=mat("noir",(.018,.019,.024),0,.5),
 tissu=mat("tissu",(.035,.038,.05),0,.9,IM_TISSU,.9), accent=mat("accent",(1,.47,.01),0,.45),
 mousse=mat("mousse",(1,.50,.03),0,.95), cuivre=mat("cuivre",(.95,.42,.20),1,.25), chrome=mat("chrome",(.9,.9,.92),1,.08),
 membrane=mat("membrane",(.86,.80,.68),0,.35), pcb=mat("pcb",(.005,.13,.10),0,.4), or_=mat("or",(1,.68,.25),1,.25),
 puce=mat("puce",(.02,.02,.022),0,.35), pile=mat("pile",(.72,.74,.76),.85,.38), rouge=mat("rouge",(.75,.03,.02),0,.4), led=mat("led",(1,.47,.01),0,.4,emi=1))

# ---------- outils ----------
def arrondi(pts,n=5):
    """pts = [(x, r, rayon)] : polygone fermé dont les coins sont arrondis."""
    out=[];N=len(pts)
    for i in range(N):
        p=np.array(pts[i][:2],float); R=pts[i][2] if len(pts[i])>2 else 0
        a=np.array(pts[i-1][:2],float)-p; b=np.array(pts[(i+1)%N][:2],float)-p
        la,lb=np.linalg.norm(a),np.linalg.norm(b)
        if R<=0: out.append(tuple(p)); continue
        a/=la;b/=lb; ang=math.acos(np.clip(a@b,-1,1)); t=min(R/math.tan(ang/2),la*.49,lb*.49)
        A,B=p+a*t,p+b*t
        for k in range(n+1):
            s=k/n; out.append(tuple((1-s)**2*A+2*s*(1-s)*p+s*s*B))
    return out
class Piece:
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.m=[];s.mats=[]
    def slot(s,m):
        m=M[m]
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def grille(s,P,UV,m,cu,cv):
        """P[nu][nv] ; cu/cv = refermé dans ce sens."""
        nu,nv=P.shape[:2]; b=len(s.v); s.v+=P.reshape(-1,3).tolist(); k=s.slot(m)
        for i in range(nu if cu else nu-1):
            for j in range(nv if cv else nv-1):
                i2,j2=(i+1)%nu,(j+1)%nv
                s.f.append([b+i*nv+j,b+i2*nv+j,b+i2*nv+j2,b+i*nv+j2]); s.m.append(k)
                s.uv.append([UV(i,j),UV(i+1,j),UV(i+1,j+1),UV(i,j+1)])
        return b
    def tour(s,prof,m,seg=96,sy=1,ferme=True,defo=None,tex=3.):
        """Révolution autour de X. prof=[(x,r)] ; sy = aplatissement en Y, constant ou f(x,r)."""
        pr=np.array(prof,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[pr,pr[:1]],axis=0),axis=1))]
        R=pr[:,1].max(); P=np.zeros((seg,len(pr),3)); 
        for i in range(seg):
            a=2*pi*i/seg
            for j,(x,r) in enumerate(pr):
                if defo: x,r=defo(x,r,a)
                P[i,j]=(x,r*math.cos(a)*(sy(x,r) if callable(sy) else sy),r*math.sin(a))
        rep=max(1,round(2*pi*R*tex)); s.grille(P,lambda i,j:(i/seg*rep,L[j]*tex),m,True,ferme)
        return s
    def balaye(s,C,N,B,sec,m,larg=None,tex=3.):
        """Balayage : centres C, repères N/B, section [(n,b)] ; larg(i)=(échelle n, échelle b, décalage n)."""
        sec=np.array(sec); n=len(C); P=np.zeros((n,len(sec),3)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
        S=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[sec,sec[:1]],axis=0),axis=1))]
        for i in range(n):
            a,b,o=larg(i/(n-1)) if larg else (1,1,0)
            P[i]=C[i]+np.outer(sec[:,0]*a+o,N[i])+np.outer(sec[:,1]*b,B[i])
        b0=s.grille(P,lambda i,j:(L[min(i,n-1)]*tex,S[j]*tex),m,False,True); k=s.slot(m); q=len(sec)
        for f in (list(range(b0,b0+q)),list(range(b0+(n-1)*q,b0+n*q))[::-1]):
            s.f.append(f); s.m.append(k); s.uv.append([(0,0)]*q)
        return s
    def boite(s,c,d,m,r=.006,rot=0):
        """Boîte arrondie, dimensions (x,y,z), pivotée autour de X."""
        c=np.array(c); w,h=d[1]/2,d[2]/2; e=min(r,w*.9,h*.9); sec=rrect(d[1],d[2],e*1.6,3)
        cr,sr=math.cos(rot),math.sin(rot); X=d[0]/2; rr=min(r,X*.9); st=[(-X,1-rr/min(w,h)),(-X+rr,1),(X-rr,1),(X,1-rr/min(w,h))]
        C=np.array([c+[x,0,0] for x,_ in st]); N=[np.array([0,cr,sr])]*4; B=[np.array([0,-sr,cr])]*4
        return s.balaye(C,N,B,sec,m,lambda t:(st[round(t*3)][1],)*2+(0,))
    def cyl(s,a,b,r,m,seg=24,ch=.004,dents=0):
        a,b=np.array(a,float),np.array(b,float); T=(b-a);l=np.linalg.norm(T);T/=l
        u=np.cross(T,[0,0,1] if abs(T[2])<.9 else [1,0,0]);u/=np.linalg.norm(u);w=np.cross(T,u)
        sec=[(r*(1-(.07 if dents and i%4>1 else 0))*math.cos(2*pi*i/seg),r*(1-(.07 if dents and i%4>1 else 0))*math.sin(2*pi*i/seg)) for i in range(seg)]
        k=1-ch/r; st=[(0,k),(ch,1),(l-ch,1),(l,k)]
        return s.balaye(np.array([a+T*t for t,_ in st]),[u]*4,[w]*4,sec,m,lambda t:(st[round(t*3)][1],)*2+(0,))
    def objet(s,nom,angle=38):
        me=bpy.data.meshes.new(nom); me.from_pydata(s.v,[],s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set("material_index",s.m)
        uv=me.uv_layers.new(name="UVMap"); uv.data.foreach_set("uv",np.array([c for f in s.uv for c in f],np.float32).ravel())
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
        bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle))
        o=bpy.data.objects.new(nom,me); col.objects.link(o); return o
def rrect(w,h,r,n=5):
    q=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,pi/2),(-w/2+r,-h/2+r,pi),(w/2-r,-h/2+r,1.5*pi)):
        q+=[(cx+r*math.cos(a0+k/n*pi/2),cy+r*math.sin(a0+k/n*pi/2)) for k in range(n+1)]
    return q
def paire(o):
    """Côté droit + miroir gauche sur le même maillage."""
    n=o.name; o.name=n+"_D"; g=bpy.data.objects.new(n+"_G",o.data); g.scale=(-1,1,1); col.objects.link(g)

# ---------- arceau ----------
def arc(a0,a1,n,A=.95,H=1.02,Z=.75):
    t=np.radians(np.linspace(a0,a1,n)); C=np.stack([A*np.cos(t),0*t,Z+H*np.sin(t)],1)
    N=np.stack([np.cos(t)/A,0*t,np.sin(t)/H],1); N/=np.linalg.norm(N,axis=1,keepdims=True)
    return C,N,np.tile([0.,1,0],(n,1))
p=Piece(); p.balaye(*arc(2,178,97),rrect(.022,.15,.010,3),"acier")
for s in (1,-1):
    p.balaye(np.array([[s*.95,0,z] for z in (.64,.652,.90,.93)]),[np.array([1.,0,0])]*4,[np.array([0,1.,0])]*4,rrect(.075,.20,.034),"coque",lambda t:((.8,.92,0),(1,1,0),(1,1,0),(.72,.9,0))[round(t*3)])
    p.boite((s*.989,0,.79),(.006,.022,.15),"accent",.0025)
p.objet("arceau")
fin=lambda t:min(1,(math.sin(pi*t)*9)**.5) if 0<t<1 else .35
p=Piece(); p.balaye(*arc(20,160,121),rrect(.042,.25,.020,5),"cuir",lambda t:(max(.5,fin(t)),.80+.20*fin(t)-.10*abs(2*t-1)**3,.030))
for y in (-.105,.105):   # surpiqûres
    C,N,B=arc(24,156,122); 
    for i in range(0,121,2):
        t=(4+132*i/121)/140; w=y*(1-.10*abs(2*t-1)**3); a=C[i]+N[i]*.0515+B[i]*w; b=C[i+1]+N[i+1]*.0515+B[i+1]*w
        p.cyl(a,b,.0032,"accent",6,.001)
p.objet("housse")
def bourrelet(t):
    k=abs(math.sin(pi*t*7))**.45; return (.42+.62*k,(.90+.10*k),-.055-.004*k)
p=Piece(); p.balaye(*arc(33,147,211),rrect(.085,.235,.040,6),"cuir",bourrelet); p.objet("coussin_arceau")

# ---------- oreille ----------
OV=.86
p=Piece()   # glissière
p.balaye(np.array([[.95,0,z] for z in (.47,.475,.985,.99)]),[np.array([1.,0,0])]*4,[np.array([0,1.,0])]*4,rrect(.020,.075,.008,3),"alu",lambda t:((.7,.92,0),(1,1,0),(1,1,0),(.7,.92,0))[round(t*3)])
for i in range(9): p.boite((.9605,0,.60+i*.035),(.003,.034 if i%4 else .052,.005),"noir",.001)
paire(p.objet("glissiere"))
p=Piece()   # étrier
t=np.linspace(-.12,pi+.12,65); C=np.stack([0*t+.95,.447*np.cos(t),.505*np.sin(t)],1); N=np.stack([0*t,np.cos(t)/.447,np.sin(t)/.505],1); N/=np.linalg.norm(N,axis=1,keepdims=True)
p.balaye(C,N,np.tile([1.,0,0],(65,1)),rrect(.030,.085,.013,4),"alu",lambda s:(1,.72+.5*math.sin(pi*s)**.5*.56,0))
for s in (1,-1): p.cyl((.95,s*.385,0),(.95,s*.472,0),.036,"alu",32,.006); p.cyl((.95,s*.470,0),(.95,s*.477,0),.018,"noir",6,.001)
p.balaye(np.array([[.95,0,z] for z in (.495,.505,.575,.585)]),[np.array([1.,0,0])]*4,[np.array([0,1.,0])]*4,rrect(.056,.125,.024,4),"alu",lambda t:((1,1,0),(1,1,0),(1,1,0),(.82,.92,0))[round(t*3)])
paire(p.objet("etrier"))
ov=lambda x,r:OV+(1-OV)*np.clip((x-.93)/.14,0,1)**1.5
p=Piece(); p.tour(arrondi([(.822,.452,.006),(.985,.450,.10),(1.078,.345,.03),(1.082,.302,.006),(1.052,.302,.004),(1.050,.335,.03),(.970,.424,.09),(.822,.430,.004)],6),"coque",112,ov)
p.tour(arrondi([(.838,.4565,.003),(.850,.4565,.003),(.850,.44,0),(.838,.44,0)],3),"alu",128,OV)
for a in (.6,pi-.6,pi+.6,-.6): c=(.385*math.cos(a)*OV,.385*math.sin(a)); p.cyl((.845,*c),(.93,*c),.016,"noir",16)
paire(p.objet("coque"))
p=Piece()   # capot
p.tour([(1.056,0),(1.056,.20),(1.056,.292)]+arrondi([(1.060,.2965,.003),(1.094,.2965,.012),(1.100,.278,.004),(1.088,.262,.01)],4)[0:]+[(1.081-.004*math.cos(i/14*pi/2)+(.0012 if i%2 else 0),.25*(1-i/14)) for i in range(15)],"alu",128,1,False)
p.tour(arrondi([(1.080,.2615,.002),(1.0915,.2615,.002),(1.0915,.2525,.002),(1.080,.2525,.002)],2),"accent",128)
p.cyl((1.075,0,-.205),(1.0835,0,-.205),.0085,"led",20,.002)
paire(p.objet("capot",25))
p=Piece()   # mousse alvéolée
g=[(.975,0)]+[(.975,.27*i/26) for i in range(1,27)]+[(1.0,.27)]+[(1.0,.27*i/26) for i in range(25,-1,-1)]
def oeuf(x,r,a):
    if x<.99 or r>.262: return x,r
    return x+.013*math.cos(r*math.cos(a)*75)*math.cos(r*math.sin(a)*75)-.004,r
p.tour(g,"mousse",120,1,False,oeuf); paire(p.objet("mousse",80))
p=Piece()   # moteur : saladier + aimant
p.tour(arrondi([(.848,.168,.003),(.848,.212,.004),(.866,.212,.004),(.866,.168,.003)],3),"noir",96)
p.tour(arrondi([(.915,.0,0),(.915,.118,.004),(.930,.118,.004),(.930,0,0)],3),"noir",64)
for i in range(6):
    a=i*pi/3+.3; d=np.array([0,math.cos(a),math.sin(a)]); w=np.array([0,-math.sin(a),math.cos(a)])
    C=np.array([[.857,0,0]+d*.19,[.885,0,0]+d*.178,[.915,0,0]+d*.140,[.9225,0,0]+d*.105])
    T=np.gradient(C,axis=0); N=np.cross(T,w); N/=np.linalg.norm(N,axis=1,keepdims=True); p.balaye(C,N,np.tile(w,(4,1)),rrect(.011,.038,.004,2),"noir")
p.tour(arrondi([(.930,.028,.003),(.930,.098,.006),(.968,.098,.008),(.968,.028,.004)],4),"chrome",96)
p.tour(arrondi([(.900,0,0),(.900,.058,.003),(.916,.058,.0),(.916,0,0)],3),"chrome",64)
paire(p.objet("aimant"))
p=Piece()   # bobine
sp=[(.868+i*.0021,.0755+(.0016 if i%2 else 0)) for i in range(27)]
p.tour([(.862,.070),(.862,.0745)]+sp+[(.926,.0745),(.926,.070)],"cuivre",96)
p.tour(arrondi([(.856,.0675,.001),(.856,.0725,.001),(.932,.0725,.001),(.932,.0675,.001)],2),"or_",96)
paire(p.objet("bobine",60))
p=Piece()   # membrane
pr=[(.848-.030*math.cos(r/.072*pi/2),r) for r in np.linspace(0,.072,14)]+[(.850-.026*max(0,math.sin((r-.076)/.092*pi))**.8,r) for r in np.linspace(.076,.168,26)]
def nerv(x,r,a): return (x+.0035*math.sin(a*36+(r-.12)*28)*math.sin((r-.076)/.092*pi) if .078<r<.166 else x),r
p.tour(pr,"membrane",180,1,False,nerv); p.tour(arrondi([(.846,.166,.001),(.846,.196,.002),(.852,.196,.002),(.852,.166,.001)],2),"cuivre",96); paire(p.objet("membrane",70))
p=Piece()   # baffle percé (booléen)
p.tour(arrondi([(.818,.0,0),(.818,.440,.004),(.838,.440,.004),(.838,0,0)],3),"noir",128,OV); o=p.objet("baffle")
q=Piece(); q.cyl((.79,0,0),(.87,0,0),.176,"noir",96,.001)
for R,n,d in ((.232,28,.0105),(.275,34,.0105),(.318,40,.0105)):
    for i in range(n): a=2*pi*(i+.5*(n%4==2))/n; c=(R*math.cos(a)*(OV+.06),R*math.sin(a)); q.cyl((.79,*c),(.87,*c),d,"noir",10,.001)
q=q.objet("outil"); b=o.modifiers.new("b",'BOOLEAN'); b.object=q; b.solver='EXACT'
bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
o.modifiers.clear(); o.data=me; me.name="baffle"; bpy.data.objects.remove(q); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
p=Piece(); p.tour(arrondi([(.812,.176,.002),(.812,.190,.003),(.822,.190,0),(.822,.176,0)],2),"alu",96); 
for a in (.6,pi-.6,pi+.6,-.6): c=(.385*math.cos(a)*OV,.385*math.sin(a)); p.cyl((.811,*c),(.822,*c),.017,"acier",20,.003); p.boite((.8105,*c),(.002,.022,.004),"puce",.0008,a)
k=p.objet("vis")
bpy.ops.object.select_all(action='DESELECT'); k.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join(); paire(o)
p=Piece()   # grille en tissu
p.tour([(.800-.012*(1-(r/.262)**2),r) for r in np.linspace(0,.262,12)]+[(.806,.262),(.806,0)],"tissu",96,OV,False,tex=5)
p.tour(arrondi([(.794,.255,.003),(.794,.272,.003),(.809,.272,.003),(.809,.255,.003)],3),"accent",128,OV); paire(p.objet("grille"))
p=Piece()   # coussinet
e=2.5; sc=[(.690-.122*np.sign(math.cos(a))*abs(math.cos(a))**(2/e),.356+.108*np.sign(math.sin(a))*abs(math.sin(a))**(2/e)) for a in np.linspace(0,2*pi,41)[:-1]]
rng=np.random.default_rng(2); ph=rng.random(6)*6.28
def plis(x,r,a):
    k=sum(math.sin(a*f+q) for f,q in zip((5,9,14,23,31,44),ph))/6; w=max(0,(.42-r)/.17)
    return x+.004*k*w,r+.0045*k*w
p.tour(sc,"cuir",192,OV,True,plis)
p.tour(arrondi([(.796,.262,.003),(.796,.452,.004),(.814,.452,.004),(.814,.262,.003)],3),"noir",128,OV)
p.tour([(.783+.0065*math.cos(a),.456+.0065*math.sin(a)) for a in np.linspace(0,2*pi,9)[:-1]],"cuir",128,OV); paire(p.objet("coussinet",60))

# ---------- d'un seul côté ----------
p=Piece()   # circuit (droite)
p.tour(arrondi([(1.004,0,0),(1.004,.262,.001),(1.015,.262,.001),(1.015,0,0)],2),"pcb",96)
X=1.015
B=lambda y,z,w,h,e,m,rot=0:p.boite((X+e/2,y,z),(e,w,h),m,.0025,rot)
B(0,.02,.105,.105,.014,"puce"); B(-.135,.075,.085,.12,.018,"alu"); B(.13,.10,.055,.055,.010,"puce"); B(.135,-.01,.06,.045,.022,"puce"); B(0,-.215,.085,.055,.026,"acier"); B(-.12,-.08,.07,.05,.012,"puce"); B(.10,-.13,.07,.03,.02,"membrane")
p.cyl((X+.013,-.036,.056),(X+.0148,-.036,.056),.005,"alu",12,.0005)
for s in (-1,1):
    for i in range(9):
        B(s*.061,.02-.04+i*.01,.014,.0045,.004,"or_"); B(-.04+i*.01,.02+s*.061,.0045,.014,.004,"or_")
rng=np.random.default_rng(7)
for (y,z) in [(-.06,.13),(-.03,.13),(0,.13),(.03,.13),(.06,.17),(-.06,.19),(-.02,.19),(.02,.19),(.07,-.07),(.04,-.07),(.01,-.07),(-.02,-.07),(-.05,-.11),(-.02,-.13),(.02,-.13),(.19,.05),(.19,.08),(.2,-.06),(-.19,-.03),(-.2,.0),(-.17,-.13),(.17,-.09)]:
    B(y,z,.020,.011,.008,"cuivre" if rng.random()<.35 else "membrane",0 if rng.random()<.5 else pi/2)
    
for i in range(5):       # pistes
    r=.236-.0085*i
    a=np.linspace(.5+.05*i,2.5-.07*i,40); C=np.stack([0*a+X+.0006,r*np.cos(a),r*np.sin(a)],1); N=np.stack([0*a,np.cos(a),np.sin(a)],1)
    p.balaye(C,N,np.tile([1.,0,0],(40,1)),[(.0016,.0006),(-.0016,.0006),(-.0016,-.0006),(.0016,-.0006)],"or_")
for a in (.1,pi-.1,-1.0,pi+1.0): c=(.24*math.cos(a),.24*math.sin(a)); p.cyl((X-.001,*c),(X+.0015,*c),.013,"or_",20,.0005); p.cyl((X+.001,*c),(X+.002,*c),.007,"puce",16,.0004)
p.objet("circuit_D")
p=Piece()   # batterie (gauche)
p.boite((-1.012,0,0),(.050,.37,.25),"pile",.012); p.boite((-1.012,0,.128),(.022,.35,.030),"mousse",.004)
p.boite((-1.0385,-.02,-.02),(.002,.22,.11),"puce",.0008); p.boite((-1.040,-.07,.005),(.001,.09,.012),"alu",.0004); p.boite((-1.040,-.055,-.02),(.001,.12,.007),"alu",.0004); p.boite((-1.040,-.065,-.04),(.001,.10,.007),"alu",.0004); p.boite((-1.040,.06,-.02),(.001,.03,.05),"accent",.0004)
for j,m in ((0,"rouge"),(1,"puce")):
    s=np.linspace(0,1,24); C=np.stack([-1.012-.02*np.sin(s*pi),.10+j*.022+.05*s,.14+.055*np.sin(s*2.2)],1)
    T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.cross(T,[1,0,0]);N/=np.linalg.norm(N,axis=1,keepdims=True)
    p.balaye(C,N,np.cross(T,N),[(.0065*math.cos(k*pi/4),.0065*math.sin(k*pi/4)) for k in range(8)],m)
p.objet("batterie_G")
p=Piece(); a=-.72; d=np.array([0,-math.cos(a)*OV,math.sin(a)]); d/=np.linalg.norm(d)
p.cyl(np.array([.915,0,0])+d*.385,np.array([.915,0,0])+d*.425,.030,"noir",24); p.cyl(np.array([.915,0,0])+d*.424,np.array([.915,0,0])+d*.472,.040,"alu",96,.005,dents=1); p.cyl(np.array([.915,0,0])+d*.471,np.array([.915,0,0])+d*.4735,.026,"accent",32,.001)
p.objet("molette_D",30)

bpy.context.view_layer.update()
for o in col.objects:
    o.data.calc_loop_triangles()
    z=[o.matrix_world@v.co for v in o.data.vertices]; print("PIECE",o.name,len(o.data.loop_triangles),[tuple(round(f(q[i] for q in z),3) for f in (min,max)) for i in range(3)])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,"casque.blend"))
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,"casque.glb"),export_format='GLB',export_yup=True,export_apply=False,export_animations=False)
