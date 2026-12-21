"""Far Skiff / 07. Original crewed fast survey craft for OrbitMuseum.
Run with Blender 5.2. Coordinates are in metres in Unity local space.
"""
import bpy
from pathlib import Path
from math import pi,cos,sin,sqrt
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
import numpy as np
import struct

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'Assets/Resources/Flight/FarSkiff.bytes'
TMP=ROOT/'.work/skiff'
TMP.mkdir(exist_ok=True,parents=True)
OUT.parent.mkdir(exist_ok=True,parents=True)
# 0 ceramic, 1 exposed alloy, 2 canopy, 3 indicator, 4 nozzle, 5 turbine rim
ivory=('F3EEE0',0)
light=('E0E0D7',0)
pearl=('FCF7E9',0)
smoke=('9FAEB2',0)
amber=('FFA021',0)
ochre=('DD6110',0)
charcoal=('202832',1)
shadow=('101720',1)
iron=('3D4957',1)
alloy=('74828B',1)
gold=('C17F41',1)
glass=('0D283D',2)
ice=('A9F4FF',3)
navA=('FF5055',3)
navB=('59FFD4',3)
signal=('FFC155',3)
core=('6CF2FF',4)
aura=('3589FF',5)
verts=[]
faces=[]
V=Vector
X=V((1.,0.,0.));Y=V((0.,1.,0.));Z=V((0.,0.,1.))

def face(points,m,normals=None):
    points=list(map(V,points))
    normal=(points[1]-points[0]).cross(points[2]-points[0])
    if normal.length<1.e-10:return
    normal.normalize()
    offset=len(verts)
    for i,p in enumerate(points):
        n=normals[i] if normals is not None else normal
        verts.append((*p,*n,*bytes.fromhex(m[0]),m[1]))
    for i in range(1,len(points)-1):faces.append([offset,offset+i+1,offset+i])

def strip(a,b,m,na=None,nb=None,closed=True):
    for i in range(len(a) if closed else len(a)-1):
        j=(i+1)%len(a)
        mat=m[i%len(m)] if isinstance(m,list) else m
        n=[na[i],na[j],nb[j],nb[i]] if na is not None else None
        face([a[i],a[j],b[j],b[i]],mat,n)

def beam(a,b,width,thick,m,up=Y):
    a,b=V(a),V(b)
    d=(b-a).normalized()
    if abs(d.dot(up))>.995:up=X
    r=d.cross(up).normalized();u=r.cross(d).normalized()
    profile=[(r*i*width+u*j*thick)*.5 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    first=[a+p for p in profile];last=[b+p for p in profile]
    strip(first,last,m);face(first,m);face(last,m)

def hoop(center,pairs,sides=28,lo=0.,hi=2*pi):
    """Machined axial profiles. Pair entries give z, radius and facet finish."""
    def turn(z,r,k):
        a=lo+(hi-lo)*k/sides
        return V((center[0]+r*cos(a),center[1]+r*sin(a),z))
    for (za,ra,m),(zb,rb,_) in zip(pairs,pairs[1:]):
        pa=[turn(za,ra,k) for k in range(sides+1)]
        pb=[turn(zb,rb,k) for k in range(sides+1)]
        nn=[V(((zb-za)*cos(lo+(hi-lo)*k/sides),(zb-za)*sin(lo+(hi-lo)*k/sides),ra-rb)).normalized() for k in range(sides+1)]
        if min(ra,rb)<1.e-7:
            face(pa[:-1] if ra>rb else pb[:-1],m)
        else:strip(pa,pb,m,nn,nn,closed=False)

def fuselage(rows,finish,profile=None,close=True):
    if profile is None:profile=[(-.60,1),(.60,1),(.95,.60),(1,.08),(.71,-.78),(.38,-1),(-.38,-1),(-.71,-.78),(-1,.08),(-.95,.6)]
    sections=[[V((x+i*w,y+j*h,z)) for i,j in profile] for z,x,y,w,h in rows]
    for a,b in zip(sections,sections[1:]):strip(a,b,finish)
    if close: face(sections[0],finish[0]);face(sections[-1],finish[0])

def panel(points,top,bottom,depth,edge,lip=.035):
    """Convex skin plate with narrow turned-down chamfer."""
    poly=list(map(V,points)); c=sum(poly,V((0,0,0)))/len(poly)
    crown=[p.lerp(c,lip) for p in poly]
    shoulder=[p-Y*min(depth*.4,.019) for p in poly]
    underside=[p-Y*depth for p in poly]
    strip(crown,shoulder,edge)
    strip(shoulder,underside,bottom)
    face(crown,top);face(underside,bottom)

# Central keel with chamfered service bays.
body=[(-1.66,.25,.143),(-1.33,.435,.244),(-.55,.51,.31),(.03,.526,.33),
      (.75,.451,.28),(1.38,.33,.213),(1.9,.17,.111),(2.071,.073,.056)]
def stations(rows,shift=0,thick=0):return [(z,0.,.026+shift,w+thick,h+thick) for z,w,h in rows]
fuselage(stations(body),[charcoal,iron,iron,shadow,iron,iron,iron,shadow,iron,iron])
def at(z):
    for (a,b,c),(d,e,f) in zip(body,body[1:]):
        if a<=z<=d:
            k=(z-a)/(d-a)
            return (z,b+k*(e-b),c+k*(f-c))
for i,(start,end) in enumerate([(-1.632,-1.34),(-1.322,-.56),(-.54,.024),(.037,.729),(.742,1.365),(1.38,1.803),(1.809,1.936)]):
    t=[at(start),at(end)]
    m=[smoke,ivory,light,ivory,pearl,ivory,amber][i]
    fuselage(stations(t,0,.013),[m,m,light,smoke,iron,iron,iron,smoke,light,m])
# White nose sensor block and forward ranging stripe.
fuselage([(1.947,0,.025,.145,.107),(2.04,0,.024,.1,.071),(2.076,0,.024,.064,.046)],
         [charcoal,iron,alloy,iron,charcoal,iron,charcoal,iron,alloy,iron])
for s in (-1,1):
    beam((s*.025,.021,2.079),(s*.064,.021,2.079),.009,.012,ice,Z)
    beam((s*.318,.184,1.035),(s*.108,.109,1.888),.026,.018,amber)
# Wraparound glazed canopy and its two dark pressure seals.
arch=[(-1,.06),(-.944,.34),(-.78,.66),(-.48,.901),(-.21,1),(.21,1),(.48,.901),(.78,.66),(.944,.34),(1,.06),(.78,-.21),(-.78,-.21)]
hood=[(-.454,0,.276,.24,.125),(-.222,0,.287,.323,.267),(.19,0,.292,.354,.315),
      (.574,0,.27,.325,.272),(.962,0,.232,.266,.177),(1.323,0,.194,.121,.062),(1.375,0,.19,.04,.04)]
def shield(dz,dw,m):
    sections=[];norm=[]
    for j,(z,x,y,w,h) in enumerate(hood):
        sections.append([V((x+i*(w+dw),y+k*h+dz,z)) for i,k in arch])
        tilt=[-.53,-.38,-.071,.15,.36,.51,.53][j]
        norm.append([V((i,k,tilt)).normalized() for i,k in arch])
    for j,(a,b) in enumerate(zip(sections,sections[1:])):
        strip(a,b,m,norm[j],norm[j+1])
    face(sections[0],charcoal);face(sections[-1],charcoal)
shield(-.036,.027,iron);shield(0,.0,glass)
for idx in (1,3):
    z,x,y,w,h=hood[idx]
    fuselage([(z-.011,x,y,w+.006,h+.009),(z+.011,x,y,w+.006,h+.009)],[charcoal],arch,False)
for s in (-1,1):
    for i in range(len(hood)-1):
        z,x,y,w,h=hood[i]; zz,xx,yy,ww,hh=hood[i+1]
        beam((s*w,y+.031,z),(s*ww,yy+.031,zz),.022,.019,amber if s>0 else ivory)
# Dorsal spine and heat exchanger behind glass.
fuselage([(-1.629,0,.14,.17,.108),(-1.119,0,.273,.273,.1),(-.539,0,.316,.314,.102),(-.26,0,.337,.314,.195)],
         [ivory,pearl,smoke,charcoal,iron,charcoal,iron,charcoal,smoke,pearl])
panel([(-.154,.394,-.992),(.154,.394,-.992),(.187,.432,-.521),(-.187,.432,-.521)],shadow,charcoal,.023,iron)
for i in range(7):
    y=.403+.005*i;z=-.954+.062*i;w=.131+i*.005
    beam((-w,y,z),(w,y,z),.031,.023,alloy)
for s in (-1,1):
    beam((s*.079,.258,-1.628),(s*.043,.371,-1.155),.036,.016,amber)
    beam((s*.137,.238,-1.654),(s*.021,.238,-1.654),.013,.025,ice)
    beam((s*.213,.074,-1.667),(s*.052,.074,-1.667),.019,.032,signal)

# Wings: dark carbon spar, split upper skins, slotted elevons and white tips.
def airfoil(x,z):
    return .116-.089*(x-.54)+.018*z
for s in [-1,1]:
    def wing(coords,h,m,edge=smoke,d=.055,t=.036):
        panel([(s*x,airfoil(x,z)+h,z) for x,z in coords],m,charcoal,d,edge,t)
    wing([(.55,.986),(.98,.535),(2.175,-1.116),(2.35,-1.637),(2.13,-1.719),(.60,-1.309)],0,iron,alloy,.132)
    wing([(.812,.58),(1.043,.355),(1.895,-.863),(1.608,-.784),(.878,-.003)],.042,pearl,smoke,.061)
    wing([(.865,-.057),(1.604,-.823),(1.865,-.89),(2.023,-1.108),(.897,-.817)],.035,light,smoke)
    wing([(.89,-.851),(1.393,-.976),(1.324,-1.419),(.92,-1.302)],.028,iron,alloy)
    wing([(1.416,-.98),(1.974,-1.132),(2.089,-1.606),(1.357,-1.421)],.028,ivory,smoke)
    wing([(2.005,-1.143),(2.183,-1.192),(2.319,-1.605),(2.111,-1.616)],.038,light,smoke)
    wing([(1.837,-.893),(1.406,-.264),(1.529,-.422),(2.034,-1.065)],.051,amber,ochre,.024)
    wing([(1.924,-.807),(2.01,-.925),(1.88,-1.109),(1.77,-1.082)],.06,amber,amber,.02)
    wing([(1.729,-.659),(1.785,-.73),(1.618,-.887),(1.554,-.87)],.061,amber,ochre,.023)
    wing([(.833,.741),(1.079,.344),(1.688,-.498),(.798,.464)],.018,amber,ochre,.025)
    wing([(1.383,-1.324),(1.996,-1.465),(2.026,-1.59),(1.371,-1.422)],.041,smoke,smoke,.026)
    wing([(1.054,-.328),(1.291,-.58),(1.07,-.552)],.061,charcoal,charcoal,.01)
    for k in range(3):
        x=1.09+.053*k
        beam((s*x,airfoil(x,-.54)+.067,-.53),(s*x,airfoil(x,-.48)+.067,-.442-.037*k),.012,.007,amber)
    # Compact inboard accelerator grid.
    for j in range(6):
        z=-.96-j*.062
        beam((s*1.003,airfoil(1.003,z)+.05,z),(s*1.299,airfoil(1.299,z-.069)+.05,z-.069),.031,.023,alloy)
    # Wing-tip beacon, trailing edge hinge and registration strokes.
    A=navA if s<0 else navB
    beam((s*2.138,-.028,-1.641),(s*2.291,-.038,-1.64),.047,.04,A)
    beam((s*1.438,.02,-1.556),(s*1.739,-.01,-1.638),.036,.023,alloy)
    for i in range(4):
        x=1.49+.067*i
        beam((s*x,airfoil(x,-1.34)+.061,-1.319),(s*(x+.038),airfoil(x,-1.19)+.061,-1.211),.034,.012,amber if i<2 else charcoal)
    # Small balance planes flank the long pointed bow.
    wing([(.303,1.61),(.795,.902),(.758,.729),(.31,.87)],-.084,charcoal,iron,.071)
    wing([(.332,1.508),(.736,.918),(.717,.801),(.31,.936)],-.054,ivory,smoke,.06)
    wing([(.668,.973),(.716,.907),(.701,.816),(.604,.835)],-.043,amber,ochre,.017)
    # Two oblique tail fins sliced into white ceramic and a honey-coloured cap.
    def fin(poly,offset,m,e=.035):
        # Coordinates are aft and height. Width grows with height.
        hull=[V((s*(.919+.556*y+offset),y,z)) for z,y in poly]
        back=[p-X*(s*e) for p in hull]
        face(hull,m);face(back,m);strip(hull,back,iron)
    fin([(-.177,.066),(-1.125,.721),(-1.716,.748),(-1.452,.024)],.0,shadow,.083)
    fin([(-.269,.093),(-1.109,.679),(-1.575,.701),(-1.342,.142)],.012,ivory,.103)
    fin([(-1.111,.677),(-1.125,.742),(-1.672,.762),(-1.636,.679)],.024,amber,.123)
    fin([(-1.029,.468),(-1.25,.669),(-1.541,.67),(-1.451,.475)],.019,iron,.117)
    fin([(-.656,.218),(-1.056,.577),(-1.109,.571),(-.766,.218)],.023,amber,.137)
    beam((s*1.319,.709,-1.658),(s*.963,.113,-1.444),.021,.022,alloy)
    beam((s*1.328,.735,-1.702),(s*1.264,.651,-1.664),.016,.029,A)
    # Underslung skids tapered to match the tail.
    fin([(-.812,-.018),(-1.42,-.019),(-1.751,-.439),(-1.56,-.429)],.087,iron,.07)
    fin([(-1.156,-.138),(-1.417,-.147),(-1.692,-.414),(-1.546,-.376)],.093,amber,.087)

# Twin variable power nozzles and long tapered engine nacelles.
profile=[(cos((j+.5)*2*pi/12),sin((j+.5)*2*pi/12)) for j in range(12)]
for s in (-1,1):
    cx=s*.65; cy=-.029
    def shell(rows,palette):
        fuselage([(z,s*x,cy+y,w,h) for z,x,y,w,h in rows],palette,profile)
    shell([(-1.799,.65,0.,.326,.318),(-1.363,.65,.008,.397,.391),(-.159,.63,.02,.353,.301),(.958,.5,.014,.181,.157)],
          [charcoal,iron,iron,iron,charcoal,shadow,iron,iron,iron,iron,shadow,shadow])
    shell([(-1.667,.65,.006,.378,.372),(-1.40,.65,.006,.423,.412)], [smoke,light,ivory,light,smoke,iron,iron,iron,iron,charcoal,smoke,light])
    shell([(-1.379,.65,.01,.425,.413),(-1.23,.65,.01,.418,.401)], [ochre,amber,amber,amber,ochre,iron,iron,charcoal,iron,iron,amber,amber])
    shell([(-1.21,.65,.012,.417,.398),(-.614,.648,.018,.404,.378)], [light,ivory,pearl,ivory,light,iron,smoke,iron,iron,iron,ivory,light])
    shell([(-.604,.648,.021,.401,.37),(-.19,.63,.02,.385,.338),(.39,.571,.022,.31,.287)],
          [smoke,ivory,light,ivory,light,iron,iron,charcoal,iron,alloy,smoke,light])
    shell([(.406,.57,.024,.306,.284),(.89,.51,.022,.212,.197),(1.234,.412,.009,.103,.098)],
          [smoke,pearl,ivory,pearl,ivory,iron,smoke,iron,iron,iron,smoke,light])
    # Flush top intake, per-engine witness stripe and cobalt nacelle pinlights.
    for i in range(5):
        z=-1.133+i*.097
        y=.378-.036*(z+1)
        beam((cx-.088,y,z),(cx+.088,y,z),.066,.026,charcoal)
        beam((cx-.077,y+.014,z+.025),(cx+.077,y+.014,z+.025),.014,.009,alloy)
    beam((s*.644,.369,-.55),(s*.58,.285,.31),.039,.013,amber)
    beam((s*.572,.278,.375),(s*.434,.115,1.134),.034,.018,ochre)
    beam((s*.524,.309,-1.629),(s*.507,.36,-1.435),.029,.015,charcoal)
    hoop((cx,cy),[(-1.66,.32,shadow),(-1.838,.351,shadow),(-1.908,.329,alloy),(-1.929,.313,iron),
               (-2.016,.294,alloy),(-2.042,.287,shadow),(-2.042,.226,iron),
               (-2.001,.206,aura),(-2.0,.197,iron),(-1.965,.18,core),(-1.965,.0,core)],32)
    for j in range(16):
        a=j*pi/8
        hoop((cx,cy),[(-1.725,.355,iron),(-1.784,.364,smoke if j%4 else gold),(-1.904,.351,alloy),
                      (-2.026,.313,iron),(-2.052,.293,alloy),(-2.052,.241,iron),(-2.011,.226,iron)],2,a+.011,a+pi/8-.011)
    hoop((cx,cy),[(-1.82,.358,shadow),(-1.824,.37,alloy),(-1.858,.369,shadow),(-1.859,.358,shadow)],32)
    for j in range(12):
        a=j*pi/6
        hoop((cx,cy),[(-1.868,.361,aura),(-1.893,.355,aura)],3,a+.028,a+pi/6-.028)
    hoop((cx,cy),[(-2.047,.239,aura),(-2.048,.213,core),(-2.048,.195,ice)],32)

def bake():
    data,idx=np.unique(np.array(verts).round(6),axis=0,return_inverse=True)
    indices=idx.reshape(-1)[np.array(faces)]
    assert len(data)<65536 and np.isfinite(data).all()
    positions,normals=data[:,:3],data[:,3:6]
    # Short cosine-weighted hemisphere samples darken seams and the nozzles.
    tree=BVHTree.FromPolygons(positions.tolist(),indices.tolist(),all_triangles=True)
    ao=np.ones(len(positions))
    order=np.arange(13)
    az=order*pi*(3-sqrt(5))
    r=np.sqrt((order+.5)/len(order))
    disk=[V(v) for v in zip(r*np.sin(az),r*np.cos(az),np.sqrt(1-r*r))]
    for i,(p,n) in enumerate(zip(positions,normals)):
        if data[i,9]>1:continue
        n=V(n);position=V(p)
        def occlusion(orient):
            rotation=Z.rotation_difference(orient)
            origin=position+orient*.003
            values=[tree.ray_cast(origin,rotation@d,.236)[3] for d in disk]
            return sum(1-v/.236 for v in values if v is not None)
        ao[i]=1-.63*min(occlusion(n),occlusion(-n))/len(order)
    dtype=np.dtype([('p','<f4',3),('n','i1',3),('kind','u1'),('rgba','u1',4)])
    stride=dtype.itemsize;assert stride==20
    binary=np.zeros(len(data),dtype=dtype)
    binary['p']=positions-(positions.max(0)+positions.min(0))*0.5
    binary['n']=(normals*127).round().clip(-127,127)
    binary['kind']=data[:,9]
    binary['rgba'][:,:3]=data[:,6:9]
    binary['rgba'][:,3]=(ao*255).round().clip(0,255)
    raw=struct.pack('<4sii',b'SKF1',len(data),indices.size)+binary.tobytes()+indices.astype('<u2').tobytes()
    print('Skiff',len(raw),'bytes',len(data),'vertices',len(indices),'triangles',positions.min(0),positions.max(0),flush=True)
    temp=TMP/'Skiff.data'
    temp.write_bytes(raw)
    temp.replace(OUT)
bake()
