"""Prepare Moon models for OrbitMuseum. Run in Blender 5.2."""
from pathlib import Path
from collections import defaultdict
import math, struct, json
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parents[1]/'Assets/Resources/Exhibits'
OUT.mkdir(parents=True, exist_ok=True)

def get_materials(src):
    blob=src.read_bytes()
    json_len=struct.unpack_from('<I',blob,12)[0]
    scene=json.loads(blob[20:20+json_len])
    raw=blob[28+json_len:]
    textures={}
    materials={}
    for m in scene['materials']:
        p=m['pbrMetallicRoughness']
        tint=np.array(p.get('baseColorFactor',[1,1,1,1])[:3])
        metal,rough=p.get('metallicFactor',1),p.get('roughnessFactor',1)
        tex=-1
        if 'baseColorTexture' in p:
            tex=scene['textures'][p['baseColorTexture']['index']]['source']
            image=scene['images'][tex]
            view=scene['bufferViews'][image['bufferView']]
            start=view.get('byteOffset',0)
            textures[tex]=raw[start:start+view['byteLength']]
        if m['name'].startswith(('blinn1SG','blinn9SG')):
            metal=.74
            rough=.31
        elif m['name'].startswith(('blinn4SG','blinn2SG','blinn3SG')):
            metal=.46
        elif m['name'].startswith('blinn6SG'):
            tint*=.4
        srgb=np.where(tint<0.0031308,tint*12.92,1.055*tint**(1/2.4)-.055).clip(0,1)
        materials[m['name']]=(tex,[*srgb,metal,rough])
    return materials,textures

def geometry(src,materials):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src))
    scene=bpy.context.scene
    scene.frame_set(1)
    graph=bpy.context.evaluated_depsgraph_get()
    result=defaultdict(lambda:defaultdict(list))
    pivots={}
    basis=np.array([[-1,0,0],[0,0,1],[0,-1,0]],dtype=float)
    for item in scene.objects:
        if item.type!='MESH':continue
        name='Body'
        if src.stem=='lm':
            # The horizontal separation plane sits just above the gold base.
            # Keep its foot ladder, platform and handrails on the descent stage.
            if (item.name.startswith(('group51 ', 'group61 ', 'group32 ','pSphere','pCone')) or
                item.name in ('pCylinde10','pCylinder4','pCylinder5','pCylinder9','pCube2','pCube27','pCube28','pCube29','polySurfa2','polySurfa3','polySurfa4','polySurfac','pPipe1','pPipe2') or
                (item.name.startswith('group75 ') and item.name[-2:] in ('g1','g2','g3','gr','p7','p8')) or
                (item.name.startswith('group13 ') and not item.name.endswith(('p2','pC')))):
                name='Ascent'
        else:
            name=item.name.split('.')[0]
        obj=item.evaluated_get(graph)
        mesh=obj.to_mesh()
        mw=np.array(obj.matrix_world)
        linear=basis@mw[:3,:3]
        if name not in ('Body','Ascent'): pivots[name]=basis@mw[:3,3]
        verts=np.empty(len(mesh.vertices)*3,dtype='f4')
        mesh.vertices.foreach_get('co',verts)
        pos=verts.reshape(-1,3)@linear.T+basis@mw[:3,3]
        normals=np.empty(len(mesh.loops)*3,dtype='f4')
        mesh.corner_normals.foreach_get('vector',normals)
        normals=normals.reshape(-1,3)@np.linalg.inv(linear)
        normals=normals/np.maximum(1e-7,np.linalg.norm(normals,axis=1)[:,None])
        corner=np.empty(len(mesh.loops),dtype='i4')
        mesh.loops.foreach_get('vertex_index',corner)
        uv=np.zeros(len(mesh.loops)*2,dtype='f4')
        if mesh.uv_layers.active: mesh.uv_layers.active.data.foreach_get('uv',uv)
        features=np.column_stack((pos[corner],normals,uv.reshape(-1,2)))
        idx=np.empty(len(mesh.loop_triangles)*3,dtype='i4')
        mesh.loop_triangles.foreach_get('loops',idx)
        idx=idx.reshape(-1,3)
        if np.linalg.det(linear)>0: idx=idx[:,::-1]
        groups=np.empty(len(mesh.loop_triangles),dtype='i4')
        mesh.loop_triangles.foreach_get('material_index',groups)
        for mat_i in np.unique(groups):
            mat=mesh.materials[mat_i]
            if not mat: raise ValueError(item.name)
            tex,color=materials[mat.name]
            v=features[idx[groups==mat_i].reshape(-1)]
            result[name][tex].append(np.column_stack([v,np.tile(color,(len(v),1))]))
        obj.to_mesh_clear()
    return result,pivots

def ambient(pos,normals,index,distance):
    # Short, cosine-weighted hemisphere samples give contact shading inside
    # the suspension and under the chassis. Use a single BVH for the vehicle.
    tree=BVHTree.FromPolygons(pos.tolist(),index.reshape(-1,3).tolist(),all_triangles=True)
    ao=np.ones(len(pos))
    samples=12
    az=np.arange(samples)*math.pi*(3-math.sqrt(5))
    r=np.sqrt((np.arange(samples)+.5)/samples)
    disk=[Vector(v) for v in zip(r*np.sin(az),r*np.cos(az),np.sqrt(1-r**2))]
    up=Vector((0,0,1))
    for i,(p,n) in enumerate(zip(pos,normals)):
        n=Vector(n)
        if n.length<.1:continue
        rotation=up.rotation_difference(n)
        origin=Vector(p)+n*(distance*.003)
        occlusion=0
        for d in disk:
            hit=tree.ray_cast(origin,rotation@d,distance)[3]
            if hit is not None: occlusion+=(1-hit/distance)
        ao[i]=1-occlusion*.64/samples
    return ao

def bake(src):
    materials,textures=get_materials(src)
    parts,pivots=geometry(src,materials)
    verts=[];groups=[];triangles=[]
    base=0
    for name,batches in parts.items():
        for tex,batch in batches.items():
            v,idx=np.unique(np.vstack(batch).round(6),axis=0,return_inverse=True)
            verts.append(v);groups.append((name,tex,len(v),idx.reshape(-1)))
            triangles.append(base+idx.reshape(-1));base+=len(v)
    verts=np.vstack(verts)
    assert np.isfinite(verts).all()
    pos=verts[:,:3]
    bmin=pos.min(0);bmax=pos.max(0)
    if src.stem=='lm':
        # Align the educational mesh with the landing footprint & height
        # specified in NASA's Apollo 17 Press Kit. Normals follow the inverse.
        scale=np.array([9.5,7.,9.5])/(bmax-bmin)
        pos*=scale
        verts[:,3:6]/=scale
        verts[:,3:6]/=np.maximum(1e-7,np.linalg.norm(verts[:,3:6],axis=1)[:,None])
        bmin=pos.min(0);bmax=pos.max(0)
    center=(bmin+bmax)/2
    center[1]=bmin[1]
    if src.stem=='lrv':center[[0,2]]=0
    print('stats',src.stem,len(verts),sum(len(t) for t in triangles)//3,np.ptp(pos,axis=0),center,flush=True)
    # A degenerate face in the source model has one zero-length normal.
    # Borrow the closest valid corner so all shader interpolants stay finite.
    normal=verts[:,3:6]
    valid=np.linalg.norm(normal,axis=1)>.5
    for bad in np.where(~valid)[0]:
        distance=((pos-pos[bad])**2).sum(axis=1)
        distance[~valid]=np.inf
        normal[bad]=normal[np.argmin(distance)]
    ao=ambient(pos,normal,np.concatenate(triangles),.25 if src.stem=='lm' else .145)
    base=0
    tmp=ROOT/(src.stem+'.build')
    with tmp.open('wb') as f:
        f.write(b'ARS1')
        f.write(struct.pack('<I',len(textures)))
        for i,tex in textures.items():
            f.write(struct.pack('<II',i,len(tex)))
            f.write(tex)
        f.write(struct.pack('<I',len(groups)))
        for name,tex,count,idx in groups:
            # Body pivot at the floor. Each rotating part uses the original hub.
            pivot=center if name in ('Body','Ascent') else pivots[name]
            f.write(struct.pack('<ii3fii', ['Body','RotorTop','RotorBottom','Ascent','WheelFL','WheelFR','WheelRL','WheelRR','Dish'].index(name),tex,
                      *(pivot-center),count,len(idx)))
            sub=verts[base:base+count]
            data=np.zeros(count,dtype=[('pos','<f4',3),('normal','i1',4),('tint','u1',4),('uv','<f4',2),('mr','u1',4)])
            data['pos']=sub[:,:3]-pivot
            data['normal'][:,:3]=(sub[:,3:6]*127).round().clip(-127,127)
            data['tint'][:,:3]=(sub[:,8:11]*255).round().clip(0,255)
            data['tint'][:,3]=(ao[base:base+count]*255).round().clip(0,255)
            data['uv']=sub[:,6:8]
            data['mr'][:,:2]=(sub[:,11:13]*255).round().clip(0,255)
            assert data.dtype.itemsize==32
            f.write(data.tobytes())
            f.write(idx.astype('<u2' if count<65536 else '<u4').tobytes())
            base+=count
            print('group',name,tex,count,len(idx),pivot-center)
    target=OUT/(src.stem+'.bytes')
    if not target.exists() or target.read_bytes()!=tmp.read_bytes():
        tmp.replace(target)
    else:
        tmp.unlink()
import sys
for key in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ('lm','lrv'):
    bake(ROOT/(key+'.glb'))
