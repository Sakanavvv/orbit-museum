"""Convert NASA Voyager Probe (B) and a two-sided Golden Record study to ARS1.
Run in Blender 5.2 with its stock glTF importer. All textures remain unedited.
"""
from pathlib import Path
import bpy, json, math, struct
import numpy as np
from collections import defaultdict
BASE=Path(__file__).resolve().parent
OUT=BASE.parents[1]/'Assets/Resources/Cosmos'
OUT.mkdir(exist_ok=True,parents=True)
TMP=BASE.parents[1]/'.work/voyager'
TMP.mkdir(exist_ok=True,parents=True)
FMT=np.dtype([('pos','<f4',3),('normal','i1',4),('tint','u1',4),('uv','<f4',2),('mr','u1',4)])
assert FMT.itemsize==32

def pack(name,textures,batches):
    # Data columns: position, normal, UV, sRGB tint, metallic & roughness.
    target=OUT/(name+'.bytes')
    tmp=TMP/(name+'.build')
    with tmp.open('wb') as f:
        f.write(struct.pack('<4sI',b'ARS1',len(textures)))
        for i,raw in textures.items():
            f.write(struct.pack('<II',i,len(raw)))
            f.write(raw)
        f.write(struct.pack('<I',len(batches)))
        for tex,points,indices in batches:
            assert np.isfinite(points).all()
            indices=indices.flatten()
            count=len(points)
            assert indices.max()<count and indices.min()>=0 and indices.size%3==0
            f.write(struct.pack('<ii3fii',0,tex,0.,0.,0.,count,len(indices)))
            data=np.zeros(count,dtype=FMT)
            data['pos']=points[:,:3]
            normals=points[:,3:6]
            invalid=np.linalg.norm(normals,axis=1)<.01
            normals[invalid]=[0.,0.,1.]
            data['normal'][:,:3]=(normals*127).round().clip(-127,127)
            data['uv']=points[:,6:8]
            data['tint'][:,:3]=(points[:,8:11]*255).round().clip(0,255)
            data['tint'][:,3]=255
            data['mr'][:,:2]=(points[:,11:13]*255).round().clip(0,255)
            f.write(data.tobytes())
            f.write(indices.astype('<u2' if count<65536 else '<u4').tobytes())
            print('batch',name,tex,count,len(indices)//3)
    tmp.replace(target)

def voyager():
    glb=BASE/'voyager.glb'
    blob=glb.read_bytes()
    length=struct.unpack_from('<I',blob,12)[0]
    raw=blob[28+length:]
    gltf=json.loads(blob[20:20+length])
    images,materials={},{}
    for m in gltf['materials']:
        p=m['pbrMetallicRoughness']
        tex=gltf['textures'][p['baseColorTexture']['index']]['source']
        img=gltf['images'][tex]
        view=gltf['bufferViews'][img['bufferView']]
        start=view.get('byteOffset',0)
        images[tex]=raw[start:start+view['byteLength']]
        assert images[tex][:4]==b'\x89PNG'
        tint=[.62,.61,.57] if m['name'].endswith('_dark') else [1.,1.,1.]
        materials[m['name']]=(tex,tint+[.23,.52])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    # The original's parabolic antenna faces Blender +Z. Reorient so Unity +Z
    # faces the viewer, and the magnetometer boom lies along the width axis.
    basis=np.array([[0,-1,0],[-1,0,0],[0,0,1]],float)
    result=defaultdict(list)
    graph=bpy.context.evaluated_depsgraph_get()
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.name=='_root': continue
        ob=obj.evaluated_get(graph)
        mesh=ob.to_mesh()
        matrix=np.array(ob.matrix_world)
        scale=basis@matrix[:3,:3]
        tr=basis@matrix[:3,3]
        vs=np.empty(len(mesh.vertices)*3,'f4')
        mesh.vertices.foreach_get('co',vs)
        v=vs.reshape(-1,3)@scale.T+tr
        normals=np.empty(len(mesh.loops)*3,'f4')
        mesh.corner_normals.foreach_get('vector',normals)
        ns=normals.reshape(-1,3)@np.linalg.inv(scale)
        ns/=np.maximum(1.e-8,np.linalg.norm(ns,axis=1)[:,None])
        uv=np.zeros(len(mesh.loops)*2,'f4')
        mesh.uv_layers.active.data.foreach_get('uv',uv)
        lookup=np.empty(len(mesh.loops),'i4')
        mesh.loops.foreach_get('vertex_index',lookup)
        idx=np.empty(len(mesh.loop_triangles)*3,'i4')
        mesh.loop_triangles.foreach_get('loops',idx)
        if np.linalg.det(scale)>0:idx=idx.reshape(-1,3)[:,::-1].flatten()
        assert len(mesh.materials)==1
        tex,tint=materials[mesh.materials[0].name]
        result[tex].append(np.column_stack([v[lookup],ns,uv.reshape(-1,2),np.tile(tint,(len(ns),1))])[idx])
        ob.to_mesh_clear()

    allpoints=np.vstack([p for parts in result.values() for p in parts])[:,:3]
    top=allpoints.max(0);low=allpoints.min(0)
    pivot=(top+low)*.5;pivot[1]=low[1]
    print('Size',top-low,'Pivot',pivot,'HGA',np.array([0,0,1.10])-pivot)
    print('Long boom tip',allpoints[allpoints[:,0].argmax()]-pivot)
    batches=[]
    for tex,arr in result.items():
        points,idx=np.unique(np.vstack(arr).round(6),axis=0,return_inverse=True)
        points[:,:3]-=pivot
        batches.append((tex,points,idx))
    pack('voyager',images,batches)

def record():
    # Didactic pairing: the record itself on +Z, its separate protective
    # cover on -Z. Groove spacing is illustrative and encodes no audio.
    textures={0:(BASE/'record.jpg').read_bytes(),1:(BASE/'cover.jpg').read_bytes()}
    rad=.1524
    sidelen=176
    angle=np.arange(sidelen)*math.tau/sidelen
    cs,sn=np.cos(angle),np.sin(angle)
    def ring_batch(tex,side,profile):
        rows=[]
        # Pixel-centred UV calibration avoids resampling NASA's source JPEGs.
        if side==1:center=(969/1975,1-973/1971);extent=(951/1975,932/1971)
        else:center=(1193/2389,1-1190/2389);extent=(1054/2389,1050/2389)
        for r,z,tilt,tint,metal,rough in profile:
            positions=np.column_stack([-side*cs*r,rad+sn*r,np.full(sidelen,z)])
            normals=np.column_stack([-side*cs*math.sin(tilt),sn*math.sin(tilt),np.full(sidelen,side*math.cos(tilt))])
            uv=np.column_stack([center[0]+cs*extent[0]*r/rad,center[1]+sn*extent[1]*r/rad])
            rows.append(np.column_stack([positions,normals,uv,np.tile([*tint,metal,rough],(sidelen,1))]))
        idx=[]
        for j in range(len(profile)-1):
            for i in range(sidelen):
                a=j*sidelen+i;b=j*sidelen+(i+1)%sidelen
                idx.extend((a,b,b+sidelen,a,b+sidelen,a+sidelen))
        return (tex,np.vstack(rows),np.array(idx))

    # Radial profile with a recessed label, inner and outer margins, 73 small
    # crests on each diameter, fine changes of normal and raised protective lip.
    ivory=(1.,1.,1.)
    bronze=(.91,.64,.28)
    gold=(1.,.81,.42)
    ring=[(.0035,.00155,-1.3,ivory,.78,.39),(.00397,.0021,-.15,ivory,.69,.32),
          (.048,.00208,0,ivory,.08,.68),(.051,.00209,0,ivory,.09,.64),
          (.0514,.00196,.54,ivory,.35,.29),(.068,.00196,0,ivory,.16,.6),
          (.0727,.00203,-.04,ivory,.22,.48)]
    for j in range(73):
        r=.073+j*.001
        ring.extend([(r,.00199,.146, (.903,.89,.83),.63,.35),
                     (r+.00036,.00204,-.109,ivory,.54,.28)])
    ring.extend([(.146,.002065,0,ivory,.46,.38),(.1508,.00216,0,ivory,.43,.37)])
    sleeve=[(.0035,-.00154,-1.25,ivory,.63,.28),(.0041,-.0022,-.41,ivory,.4,.29),
            (.005,-.00224,-.12,ivory,.27,.41),(.006,-.00211,0,ivory,.11,.62),
            (.1498,-.00211,0,ivory,.11,.62),(.1508,-.00216,0,ivory,.12,.55)]
    rim=[(.1508,.00216,0,gold,.87,.23),(.15185,.00215,.48,gold,.8,.36),
         (rad,.00142,1.44,bronze,.76,.36),(rad,.00035,1.57,gold,.86,.24),
         (.1520,-.00005,1.57,bronze,.67,.52),(rad,-.00036,1.57,gold,.86,.24),
         (rad,-.00151,1.69,bronze,.76,.36),(.15187,-.0021,2.71,gold,.79,.33),
         (.1508,-.00216,math.pi,gold,.86,.23)]
    bore=[(.0035,-.00154,-math.pi/2,bronze,.58,.36),(.0035,.00155,-math.pi/2,bronze,.58,.36)]
    edge=ring_batch(-1,1,rim)
    hole=ring_batch(-1,1,bore)
    metal=(-1,np.vstack([edge[1],hole[1]]),np.concatenate([edge[2],len(edge[1])+hole[2]]))
    pack('record',textures,[ring_batch(0,1,ring),ring_batch(1,-1,sleeve),metal])
record()
voyager()
