"""Original educational geometry inspired by NASA Apollo LRV reference photos.
Meter units, +Y up, +Z forward. Run in Blender's Python interpreter."""
import bpy, math
from mathutils import Vector as V, Quaternion
from collections import defaultdict
from pathlib import Path
from math import cos,sin,pi,sqrt,radians
bpy.ops.wm.read_factory_settings(use_empty=True)
base=Path(__file__).resolve().parent
mat=[]
def material(name,hexcolor,m=.3,r=.5):
    c=[(int(hexcolor[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
    a=bpy.data.materials.new(name);a.use_nodes=True
    bsdf=a.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Metallic',m),('Roughness',r),('Base Color',c)]:bsdf.inputs[k].default_value=v
    mat.append(a)
    return len(mat)-1

white=material('Off white','E4E1CE',.05,.68)
al=material('Aluminium','B7B8B7',.7,.35)
dark=material('Tension rods','474D53',.69,.4)
black=material('Radiator','191C21',.12,.76)
rubber=material('Wheel mesh backing','393537',.27,.71)
wire=material('Steel mesh','918A7C',.48,.69)
gold=material('Antenna mesh','BE9658',.6,.46)
orange=material('Orange fenders','B45B33',.28,.57)
canvas=material('Seat fabric','BEB7A3',.03,.89)
blue=material('Belt','62758C',.05,.82)
glass=material('Lens','213746',.62,.12)
red=material('Red switch','D84527',.1,.42)
yellow=material('Reflective insulation','DFB048',.63,.34)

batches=defaultdict(lambda:[[],[],[]])
centers={'Body':V((0,0,0))}
parent='Body'
def prim(verts,faces,m):
    p,f,g=batches[parent]; index=len(p)
    p.extend(V(v) for v in verts)
    f.extend(tuple(index+k for k in reversed(face)) for face in faces)
    g.extend([m]*len(faces))

def box(c,d,m,angle=0,axis=(1,0,0)):
    q=Quaternion(axis,angle);c=V(c)
    points=[c+q@V([(1 if k&(1<<t) else -1)*d[t]*.5 for t in range(3)]) for k in range(8)]
    prim(points,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)

def rod(a,b,r,m,n=8,r2=None):
    a=V(a); b=V(b); w=(b-a).normalized()
    u=w.orthogonal().normalized(); v=w.cross(u)
    sides=[u*cos(i*2*pi/n)+v*sin(i*2*pi/n) for i in range(n)]
    ring=[a+r*k for k in sides]+[b+(r if r2 is None else r2)*k for k in sides]
    prim(ring,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)

def chain(coords,r,m,n=8):
    for a,b in zip(coords,coords[1:]):rod(a,b,r,m,n)
def polar(x,y,z,r,t):return V((x,y+r*cos(t),z+r*sin(t)))

# Load-bearing rails, deck, cross-braces and tie-downs
box((0,.416,0),(1.07,.063,2.64),al)
box((0,.456,-.18),(.98,.025,1.15),dark)
for i in range(-7,8):box((i*.063,.472,-.21),(.009,.012,1.07),al)
for z in [-1.29,-.82,-.58,0,.53,.85,1.29]:
    box((0,.38,z),(1.19,.072,.051),al)
for x in [-.55,.55]:
    box((x,.419,0),(.054,.084,2.74),white)
    for j in range(20):
        box((x,.463,j*.137-1.31),(.021,.012,.021),dark)
    for z in [-.68,.68]:
        rod((x-.04,.421,z),(x+.04,.421,z),.05,dark,14)
        rod((x-.055,.421,z),(x+.055,.421,z),.024,gold,10)

# Steering, suspension and individually rotatable wheels
for sign in [-1,1]:
    for end in [-1,1]:
        x,y,z=sign*.798,.4,end*1.15
        c=V((x,y,z))
        for y0 in [.32,.5]:
            for dz in [-.23,.23]:
                rod((x*.57,y0,z+dz),c,.022,al)
                rod((x*.6,y0,z+dz),c,.01,dark)
        rod((x*.57,.51,z-.22),c,.046,dark)
        rod((x*.6,.51,z-.2),c,.032,gold)
        parent='Wheel'+('F' if end==1 else 'R')+('R' if sign==1 else 'L')
        centers[parent]=c
        rod(c+V((-.092,0,0)),c+V((.092,0,0)),.385,rubber,52)
        for side in [-1,1]:
            d=side*.091
            rod((x+d,y,z),(x+d*1.05,y,z),.26,dark,32)
            rod((x+d,y,z),(x+d*1.15,y,z),.205,al,24)
            rod((x+d,y,z),(x+d*1.2,y,z),.142,dark,24,.071)
            rod((x+d,y,z),(x+d*1.26,y,z),.06,yellow,12)
            for k in range(24):
                t=(k/24)*2*pi
                rod(polar(x+d*1.058,y,z,.248,t),polar(x+d*1.062,y,z,.385,t+.07),.0052,wire,4)
                rod(polar(x+d*1.058,y,z,.248,t),polar(x+d*1.062,y,z,.385,t-.07),.0052,wire,4)
                if k%3==0:
                    a=polar(x+d*1.1,y,z,.165,t)
                    rod(a,a+V((side*.014,0,0)),.013,dark,6)
        for k in range(40):
            a=2*pi*k/40
            b=polar(x,y,z,.392,a+.068)
            for st in [-.096,.096]:
                rod(polar(x+st,y,z,.392,a),b,.008,wire,5)
        parent='Body'
        # Dust guards with rolled edges and small fastening rivets
        guard=[]
        for j in range(19):
            t=-1.52+j*.136
            for dx in [-.118,.118]:guard.append(polar(x+dx,y,z,.461,t))
        prim(guard,[(k,k+1,k+3,k+2) for k in range(0,len(guard)-2,2)],orange)
        for k in [0,1]:chain(guard[k::2],.008,gold,5)
        for j in [0,4,8,12,16]:
            rod(guard[2*j],guard[2*j+1],.006,al,6)
        for t in [-.95,.49]:
            rod((x*.79,y,z),polar(x-sign*.11,y,z,.46,t),.017,dark)
        rod((x*.65,.65,z),(x*.89,.805,z),.024,al)

# Contoured mesh seats, handles, restraints, foot wells
for side in [-1,1]:
    x=side*.276
    for dx in [-.218,.218]:
        a=x+dx
        chain([(a,.462,.104),(a,.643,.115),(a,.607,-.418),(a,1.261,-.589)],.018,al)
        rod((a,.615,-.234),(a,.465,-.45),.016,al)
        chain([(a,.615,.01),(a,.839,-.07),(a,.84,-.31),(a,.628,-.392)],.012,al)
        rod((a,.839,-.07),(a,.84,-.31),.019,dark)
        chain([(a,.467,.27),(a,.582,.37),(a,.61,.465)],.014,white)
        rod((a,1.261,-.589),(x,1.263,-.59),.019,al)
    box((x,.623,-.142),(.42,.036,.512),canvas,-.075)
    box((x,.942,-.492),(.42,.664,.029),canvas,-.245)
    for j in range(8):
        y=.7+j*.069;z=-.402-(y-.7)*.25
        box((x,y,z),(.392,.016,.023),white,-.245)
    for dx in [-.162,.162]:
        box((x+dx,.93,-.467),(.028,.61,.015),blue,-.245)
        box((x+dx,.662,-.08),(.037,.014,.39),gold)
    box((x,.67,.025),(.39,.012,.042),blue)
    box((x,.68,.024),(.074,.018,.056),al)
    box((x,.48,.343),(.336,.026,.199),dark)
    for j in range(5):box((x,.50,.27+j*.035),(.323,.01,.016),white)
# Drive controller, instruments, dials and a small bank of switches
rod((0,.44,.29),(0,.89,.33),.031,al)
box((0,.95,.32),(.34,.248,.161),white,-.18)
box((0,.956,.229),(.313,.215,.024),black,-.18)
for x in [-.092,0,.092]:
    rod((x,.993,.224),(x,.993,.201),.042,al,20)
    rod((x,.993,.202),(x,.993,.199),.031,black,20)
    rod((x,.991,.198),(x+.013,1.01,.198),.0029,white,4)
for i in range(7):rod(((i-3)*.04,.889,.23),((i-3)*.04,.889,.204),.0093,[red,blue,white][i%3],8)
rod((0,.46,-.1),(0,.824,-.08),.019,dark)
rod((-.075,.82,-.08),(.075,.82,-.08),.029,white)
box((0,.852,-.08),(.025,.026,.026),red)
# Forward equipment boxes with insulation wraps, radiators and wiring
for side in [-1,1]:
    x=.255*side
    box((x,.559,1.0),(.47,.212,.59),white)
    box((x,.686,1.004),(.463,.045,.56),gold)
    for k in range(6):
        box((x,.716,.798+.08*k),(.419,.011,.055),canvas)
    for dx in [-.144,.144]:
        box((x+dx,.589,1.301),(.027,.2,.017),dark)
        box((x+dx,.725,1.0),(.027,.012,.597),al)
    box((x,.547,1.308),(.164,.085,.017),black)
    for n in range(4):box((x,.52+n*.017,1.321),(.141,.009,.011),al)
    chain([(x,.68,.77),(x,.732,.635),(x*.6,.623,.564),(x*.6,.444,.413)],.01,dark,6)
    box((x,.40,1.357),(.49,.061,.071),dark)
# TV camera
x=.32
rod((x,.709,1.155),(x,1.083,1.155),.034,al)
rod((x,.85,1.155),(x,1.01,1.155),.055,yellow)
box((x,1.13,1.146),(.216,.176,.284),white)
box((x,1.195,1.14),(.225,.066,.311),yellow)
rod((x,1.122,1.287),(x,1.122,1.373),.074,dark,20)
rod((x,1.122,1.372),(x,1.122,1.404),.067,al,20,.082)
rod((x,1.122,1.404),(x,1.122,1.408),.062,glass,20)
for side in [-1,1]:box((x+side*.111,1.125,1.134),(.01,.1,.178),dark)
# High-gain umbrella mesh antenna
x=-.329
rod((x,.704,.821),(x,1.75,.821),.023,al)
rod((x,.802,.821),(x,1.428,.821),.032,white)
rod((x,.915,.817),(-.01,.621,.53),.013,al)
for j in range(3):rod((x,1.206+j*.209,.821),(x,1.253+j*.209,.821),.037,dark)
parent='Dish'
hub=V((x,1.747,.821)); centers[parent]=hub
n=V((-.26,.49,.72)).normalized()
u=V((.72,0,.26)).normalized();v=n.cross(u)
def antenna(r,t):return hub+(u*cos(t)+v*sin(t))*r+n*(.129*(r/.455)**2)
rod(hub-.03*n,hub+.41*n,.016,al)
rod(hub+.4*n,hub+.457*n,.05,gold,12)
for j in range(16):
    t=j*2*pi/16
    chain([antenna(.455*k/6,t) for k in range(7)],.0078,al,5)
    if j%4==0:rod(antenna(.28,t),hub+n*.391,.0036,dark,4)
    for a in range(4):
        step=2*pi/64; angle=t+step*a
        if a:chain([antenna(.455*k/5,angle) for k in range(1,6)],.0031,gold,4)
        for k in range(1,14):
            rad=.455*k/13
            rod(antenna(rad,angle),antenna(rad,angle+step),.0035 if k<13 else .0065,gold,4)
parent='Body'
# Low-gain aerial and rear sample containers
x=.501
rod((x,.443,.664),(x,1.99,.664),.009,al)
rod((x,1.785,.664),(x,1.9,.664),.019,black)
for k in range(4):
    t=k*pi/2
    rod((x,1.884,.664),(x+.134*cos(t),1.802,.664+.134*sin(t)),.004,white,5)
for x in [-.516,.516]:
    for z in [-1.263,-.777]:
        rod((x,.458,z),(x,.863,z),.017,al)
    rod((x,.863,-1.263),(x,.863,-.777),.017,al)
for z in [-1.263,-.777]:
    rod((-.516,.863,z),(.516,.863,z),.017,al)
for i in range(3):
    x=(i-1)*.321
    box((x,.645,-1.021),(.318,.372,.439),[canvas,white,orange][i])
    box((x,.841,-1.021),(.313,.041,.44),al)
    for dx in [-.103,.103]:
        box((x+dx,.675,-1.245),(.032,.372,.021),dark)
        box((x+dx,.871,-1.021),(.032,.019,.47),dark)
for j in range(6):
    rod((-.433+j*.037,.87,-1.088),(-.433+j*.037,1.188,-1.1),.012,al)
    rod((-.433+j*.037,1.184,-1.1),(-.433+j*.037,1.257,-1.103),.016,gold)

def to_blender(vec):return (-vec[0],-vec[2],vec[1])
for name,(ps,faces,ids) in batches.items():
    mesh=bpy.data.meshes.new(name)
    center=centers[name]
    mesh.from_pydata([to_blender(v-center) for v in ps],[],faces)
    for m in mat:mesh.materials.append(m)
    for p,index in zip(mesh.polygons,ids):p.material_index=index
    mesh.update()
    obj=bpy.data.objects.new(name,mesh);obj.location=to_blender(center)
    bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=str(base/'lrv.glb'),export_format='GLB',export_animations=False)
