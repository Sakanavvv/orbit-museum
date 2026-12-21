"""Validate ARS1 shape, indices, texcoords and split pivots without Unity or Blender."""
import struct
from pathlib import Path
import numpy as np

base=Path(__file__).resolve().parent.parent/'Assets/Exhibits/Resources/Exhibits'
def verify(key):
    attrs=np.dtype([('pos','<f4',3),('normal','i1',4),('tint','u1',4),('uv','<f4',2),('mr','u1',4)])
    vertices=[]
    total=0
    parts=set()
    with (base/(key+'.bytes')).open('rb') as f:
        assert f.read(4)==b'ARS1'
        sizes={-1:0}
        for _ in range(struct.unpack('<I',f.read(4))[0]):
            texture,length=struct.unpack('<II',f.read(8))
            tex=f.read(length)
            assert tex[:2] in (b'\xff\xd8',b'\x89P')
            sizes[texture]=length
        groups=struct.unpack('<I',f.read(4))[0]
        for _ in range(groups):
            part,tex,*offset,count,nindices=struct.unpack('<ii3fii',f.read(28))
            parts.add(part)
            assert tex in sizes
            data=np.frombuffer(f.read(count*32),attrs)
            index=np.fromfile(f,dtype='<u2' if count < 65536 else '<u4',count=nindices)
            assert index.size==nindices and index.max()<count and nindices%3==0
            pos=data['pos']+offset
            assert np.isfinite(pos).all()
            assert np.isfinite(data['uv']).all()
            assert np.min(np.linalg.norm(data['normal'].astype(float),axis=1))>120
            if tex>=0:
                assert np.max(np.ptp(data['uv'],axis=0)) > .01
            vertices.extend(pos)
            total+=nindices//3
        assert not f.read()
    assert parts==({0} if key=='rover' else {0,1,2})
    assert abs(np.min(vertices,axis=0)[1])<1e-4
    print(key,len(vertices),total,groups,'size',np.ptp(vertices,axis=0))
verify('rover')
verify('heli')
