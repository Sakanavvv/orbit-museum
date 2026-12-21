using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using static UnityEngine.Mathf;

// One walkable observatory. Static geometry is baked once, each joint gets one mesh.
// Dimensions, spin rates, magnetic loops and orbit diagrams are illustrative.
public sealed class PlanetHall {
    public readonly GameObject root = new GameObject("Orbit / Planet observatory");
    readonly Camera cam;
    readonly Action<int,float,float,float> pin;
    readonly Func<int,Material> planet;
    readonly Material finish, sky, floor;
    readonly Mesh globe;
    readonly Transform primary;
    readonly MeshRenderer face;
    Transform saturnRing;
    readonly Model[] cache = new Model[10];
    readonly Vector3[] stands = { Vector3.zero, V(0,2.84f,2.8f), V(-5,2.36f,0), V(5,2.36f,0) };
    readonly bool[] active={false,true,true,true};
    readonly string[] hues={"FF9840","B3CDE1","FFBD69","50C9F9","","","F49C71","FFD78D","65EDD8","779BFF"};
    readonly float[] axial={7,0,3,-23.4f,0,0,3,-26,98,-28};
    static readonly Vector3 O=Vector3.zero, X=Vector3.right, Y=Vector3.up, Z=Vector3.forward;
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static Vector3 R(float a)=>X*Cos(a)+Z*Sin(a);
    static Quaternion Q(float x,float y,float z)=>Quaternion.Euler(x,y,z);
    // Alpha is a surface identifier, not an opacity channel.
    static readonly Color32 ink=C(19,30,47), alloy=C(95,114,132), white=C(215,222,224), gold=C(219,154,68),
        lamp=C(255,238,194,80), neon=C(255,255,255,150), panel=C(23,58,125), red=C(252,99,39,80),
        ice=C(117,209,246,80), amber=C(255,181,69,80), dust=C(109,97,90), pool=C(32,127,175);
    static Color32 C(byte r,byte g,byte b,byte a=255)=>new Color32(r,g,b,a);

    sealed class Model {
        public Transform parent, demo, object3, left, right, joint, moving, extra;
        public readonly Transform[] parts=new Transform[6];
        public float a=1,b=1,orbit;
    }
    // Flat panels, radial shells, struts and curved extrusions use the same vertex format.
    sealed class Batch {
        readonly List<Vector3> verts=new List<Vector3>(), normals=new List<Vector3>();
        readonly List<Color32> colors=new List<Color32>();
        readonly List<int> indices=new List<int>();
        void Put(Vector3 p,Vector3 n,Color32 c){verts.Add(p);normals.Add(n);colors.Add(c);}
        void Quad(Vector3 a,Vector3 b,Vector3 c,Vector3 d,Vector3 n,Color32 tint){
            int k=verts.Count;
            Put(a,n,tint);Put(b,n,tint);Put(c,n,tint);Put(d,n,tint);
            indices.Add(k);indices.Add(k+1);indices.Add(k+2);
            indices.Add(k);indices.Add(k+2);indices.Add(k+3);
        }
        void Side(Vector3 p,Vector3 x,Vector3 y,Vector3 z,Color32 c){
            for(int i=-1;i<=1;i+=2){
                Vector3 a=p+z*i;
                Quad(a-x-y,a+x-y,a+x+y,a-x+y,z.normalized*i,c);
            }
        }
        public void Box(Vector3 p,Vector3 size,Color32 c,float angle=0){
            var q=Q(0,angle,0);
            Vector3 x=q*X*size.x*.5f,y=Y*size.y*.5f,z=q*Z*size.z*.5f;
            Side(p,x,y,z,c);Side(p,y,z,x,c);Side(p,z,x,y,c);
        }
        public void Rod(Vector3 a,Vector3 b,float r,Color32 c,int count=8,float end=-1,bool lids=true){
            if(end<0)end=r;
            var d=(b-a).normalized;
            Vector3 x=Vector3.Cross(d,Abs(d.y)>.95f?Z:Y).normalized,y=Vector3.Cross(d,x);
            Vector3 u=x;
            for(int i=1;i<=count;i++){
                float t=i*2*PI/count;
                var v=x*Cos(t)+y*Sin(t);
                var n=((u+v).normalized*(b-a).magnitude+d*(r-end)).normalized;
                Quad(a+u*r,a+v*r,b+v*end,b+u*end,n,c);
                if(lids){
                    Quad(a,a+v*r,a+u*r,a,-d,c);
                    Quad(b,b+u*end,b+v*end,b,d,c);
                }
                u=v;
            }
        }
        public void Disc(Vector3 p,float r,float h,Color32 c,float end=-1,int count=48){
            Rod(p-Y*h*.5f,p+Y*h*.5f,r,c,count,end);
        }
        public void Arc(Vector3 p,Vector3 x,Vector3 y,float r,float w,float h,Color32 c,float start=0,float span=360,int steps=72){
            Vector3 z=Vector3.Cross(x,y).normalized*h*.5f;
            float a=start*Deg2Rad;
            Vector3 prev=x*Cos(a)+y*Sin(a);
            for(int i=1;i<=steps;i++){
                a=Deg2Rad*(start+span*i/steps);
                Vector3 next=x*Cos(a)+y*Sin(a), n=(prev+next).normalized;
                Vector3 l=p+prev*(r-w*.5f),u=p+prev*(r+w*.5f),m=p+next*(r-w*.5f),v=p+next*(r+w*.5f);
                Quad(l+z,u+z,v+z,m+z,z.normalized,c);
                Quad(l-z,u-z,v-z,m-z,-z.normalized,c);
                Quad(l+z,m+z,m-z,l-z,-n,c);Quad(u+z,v+z,v-z,u-z,n,c);
                prev=next;
            }
        }
        public void Ring(Vector3 p,float r,float width,Color32 c,int count=64){
            Arc(p,X,Z,r,width,width,c,0,360,count);
        }
        public void Petal(Vector3 a,Vector3 b,Vector3 c,Vector3 d,Color32 color){
            Quad(a,b,c,d,Vector3.Cross(d-a,b-a).normalized,color);
        }
        public void Stone(Vector3 p,float r,Color32 c){
            for(int i=0;i<5;i++){
                Vector3 a=R(i*1.256637f),b=R((i+1)*1.256637f);
                for(int j=-1;j<=1;j+=2){
                    var tip=p+Y*j*r*.93f;
                    Quad(p+a*r,p+b*r,tip,tip,(a+b+Y*j).normalized,c);
                }
            }
        }
        public Mesh Mesh(){
            var m=new Mesh{name="Pavilion / joined surfaces"};
            if(verts.Count>65535)m.indexFormat=IndexFormat.UInt32;
            m.SetVertices(verts);m.SetNormals(normals);m.SetColors(colors);m.SetTriangles(indices,0);
            m.UploadMeshData(true);
            return m;
        }
    }
    static Transform Group(Transform p,string label,Vector3 at){
        var t=new GameObject(label).transform;t.SetParent(p,false);t.localPosition=at;return t;
    }
    static Transform Shape(Transform p,string name,Mesh m,Material mat,Vector3 at){
        var t=Group(p,name,at);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=m;
        var r=t.gameObject.AddComponent<MeshRenderer>();r.sharedMaterial=mat;
        r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=false;
        return t;
    }
    Transform Join(Transform p,Batch b,Vector3 at=default)=>Shape(p,"Assembly",b.Mesh(),finish,at);
    Transform Orb(Transform p,int id,float radius,Vector3 at){
        Transform t=Shape(p,"World",globe,planet(id),at);t.localScale=Vector3.one*radius;return t;
    }
    static Mesh Grid(bool ring){
        const int cols=128;
        int rows=ring?1:64,k=0;
        var v=new Vector3[(cols+1)*(rows+1)];var uv=new Vector2[v.Length];var triangles=new int[cols*rows*6];
        for(int j=0;j<=rows;j++)for(int i=0;i<=cols;i++){
            int a=j*(cols+1)+i,b=a+cols+1;float s=(float)i/cols,t=(float)j/rows;
            v[a]=ring?R(s*PI*2)*Lerp(1.16f,2.34f,t):Hall.Surface(360*s-180,180*t-90);
            uv[a]=ring?new Vector2(t,.5f):new Vector2(s,t);
            if(i==cols||j==rows)continue;
            triangles[k++]=a;triangles[k++]=b;triangles[k++]=a+1;
            triangles[k++]=a+1;triangles[k++]=b;triangles[k++]=b+1;
        }
        var m=new Mesh{vertices=v,normals=v,triangles=triangles,uv=uv};m.UploadMeshData(true);return m;
    }
    public PlanetHall(Camera cam,Action<int,float,float,float> pin,Func<int,Material> planetMaterial){
        this.cam=cam;this.pin=pin;planet=planetMaterial;
        var shader=Resources.Load<Shader>("Pavilion/Gallery");
        finish=new Material(shader);sky=new Material(shader);floor=new Material(shader);
        sky.SetFloat("_Mode",2);floor.SetFloat("_Mode",1);
        globe=Grid(false);
        Shape(root.transform,"Celestial canopy",globe,sky,O).localScale=Vector3.one*80;
        Architecture();
        primary=Group(root.transform,"Armillary",stands[1]);
        face=Shape(primary,"Globe",globe,finish,O).GetComponent<MeshRenderer>();
    }
    void Architecture(){
        var deck=new Batch();deck.Box(V(0,-.14f,-1.8f),V(21,.28f,22.6f),ink);
        Shape(root.transform,"Obsidian deck",deck.Mesh(),floor,O);
        var b=new Batch();
        // Arched trusses frame a continuous window and turn down into narrow buttresses.
        for(int i=0;i<6;i++){
            float z=-12.8f+i*4.4f;
            var crown=V(0,1.55f,z);
            b.Arc(crown,X,Y*.79f,10.25f,.39f,.4f,ink,0,180,48);
            b.Arc(crown,X,Y*.79f,10.1f,.18f,.52f,alloy,0,180,48);
            b.Arc(crown,X,Y*.79f,9.99f,.052f,.25f,neon,0,180,48);
            for(int j=-1;j<=1;j+=2){
                b.Box(V(j*10.14f,.82f,z),V(.48f,1.72f,.64f),alloy);
                b.Box(V(j*9.88f,.82f,z),V(.046f,1.65f,.16f),neon);
            }
        }
        for(int i=-1;i<=1;i+=2){
            for(int j=0;j<3;j++){
                float a=(14+26*j)*Deg2Rad;
                b.Rod(V(i*10.29f*Cos(a),1.55f+8.13f*Sin(a),-13),V(i*10.29f*Cos(a),1.55f+8.13f*Sin(a),9.4f),j==2?.13f:.07f,alloy);
            }
            b.Box(V(i*10,.36f,-1.7f),V(.69f,.72f,22.45f),ink);
            b.Box(V(i*9.65f,.14f,-1.7f),V(.06f,.046f,22.4f),lamp);
            b.Box(V(i*10,.81f,-1.7f),V(.76f,.12f,22.45f),alloy);
            b.Box(V(i*2.1f,.008f,-8.4f),V(.026f,.012f,9.2f),gold);
            for(int j=0;j<9;j++)b.Box(V(i*2.22f,.011f,-12.34f+j),V(.05f,.015f,.34f),neon);
            float z=i>0?9.2f:-12.94f;
            b.Box(V(0,.41f,z),V(20.04f,.82f,.51f),ink);
            b.Box(V(0,.82f,z),V(20.04f,.1f,.61f),alloy);
            b.Box(V(0,.62f,z-i*.27f),V(20.04f,.033f,.04f),neon);
            for(int j=-3;j<=3;j+=2){
                float x=2.97f*j;
                b.Rod(V(x,.6f,z),V(x,1.56f+8.10f*Sqrt(1-Pow(x/10.25f,2)),z),.076f,alloy);
            }
        }
        Join(root.transform,b);
        for(int i=1;i<=3;i++){
            var p=stands[i];p.y=0;
            bool main=i==1;float r=main?2.21f:1.53f;
            b=new Batch();
            b.Disc(Y*.11f,r,.22f,ink,r-.14f,80);
            b.Disc(Y*.27f,r-.28f,.17f,alloy,r-.4f,80);
            b.Disc(Y*.42f,r-.4f,.22f,ink,r-.18f,80);
            b.Disc(Y*.58f,r-.16f,.12f,alloy,-1,80);
            b.Disc(Y*.65f,r-.26f,.038f,ink,-1,80);
            b.Ring(Y*.189f,r-.105f,.036f,neon,96);
            b.Ring(Y*.527f,r-.18f,.04f,lamp,96);
            b.Ring(Y*.675f,r-.46f,.024f,neon,80);
            b.Ring(Y*.021f,r+.27f,.03f,gold,96);
            b.Ring(Y*.014f,r+.48f,.019f,neon,96);
            for(int k=0;k<72;k++){
                float a=k*5*Deg2Rad;
                b.Box(R(a)*(r-.34f)+Y*.679f,V(.014f,.012f,k%6==0?.119f:.045f),k%6==0?lamp:alloy,90-k*5);
            }
            if(main){
                var h=V(0,2.87f,1.14f);
                b.Arc(h,X,Y,2.54f,.15f,.18f,alloy,-56,292,96);
                b.Arc(h-Z*.09f,X,Y,2.52f,.032f,.04f,neon,-56,292,96);
                b.Arc(h,X,Y,2.71f,.032f,.043f,gold,-51,282,96);
                for(int j=0;j<60;j++){
                    var a=(-54+j*4.8f)*Deg2Rad;
                    var d=X*Cos(a)+Y*Sin(a);
                    b.Rod(h+d*2.61f,h+d*(j%5==0?2.83f:2.68f),.009f,j%5==0?lamp:gold,4);
                }
            }
            Join(root.transform,b,p);
        }
    }
    Model Build(int id){
        var m=new Model();
        m.parent=Group(root.transform,"Exhibits "+id,O);
        m.demo=Group(m.parent,"Demonstrator",stands[2]);
        m.object3=Group(m.parent,"Artifact",stands[3]);
        var b=new Batch();var f=new Batch();
        switch(id){
            case 0: // loops of different radii on a curved photospheric patch
                b.Disc(-Y*.52f,1.28f,.24f,red,1.2f);
                b.Disc(-Y*.385f,1.19f,.05f,amber);
                for(int j=0;j<17;j++){
                    float r=.36f+.029f*j;
                    var p=V(.17f*Sin(j*.58f),-.36f,.06f*(j-8));
                    f.Arc(p,X,Y,r,.034f,.034f,j%4==0?lamp:j%2==0?amber:red,0,180,32);
                    b.Stone(p+X*r,.085f,gold);b.Stone(p-X*r,.085f,gold);
                }
                m.moving=Join(m.demo,f);break;
            case 1: // A radial cross section, open toward the visitor.
                for(int j=0;j<36;j++){
                    var v=R(j*PI/28);
                    var p=R((j-3.5f)*PI/28);
                    b.Rod(p*.54f-Y*.43f,p*.97f+Y*(.036f*Sin(j*2.6f)),.126f,j%3==0?alloy:dust,6,.089f);
                    b.Rod(p*.97f,p*1.21f-Y*.39f,.102f,dust,6,.18f);
                    if(j<10)b.Stone(v*.48f-Y*.4f,.065f,ice);
                }
                b.Disc(-Y*.49f,1.31f,.115f,ink);b.Disc(-Y*.404f,.53f,.055f,ice);
                f.Stone(X*1.29f,.133f,lamp);
                for(int j=-1;j<=1;j++)f.Rod(X*.065f+Z*(j*.075f),X*1.21f+Z*(j*.075f),.015f,amber);
                m.moving=Join(m.demo,f);break;
            case 2: case 3: // Out and back radar range
                b.Box(V(0,.854f,0),V(.49f,.36f,.34f),gold);
                b.Rod(Y*.71f,Y*.56f,.095f,white,24,.3f);
                b.Rod(Y*.73f,Y*.46f,.027f,alloy);
                for(int j=-1;j<=1;j+=2)ArrayWing(b,j,.245f,.87f,.19f,.31f,3);
                if(id==2){
                    for(int j=0;j<24;j++){
                        var v=R(j*.2618f);
                        b.Stone(v*.91f+Y*(.03f*Cos(j)),.183f,j%3==0?lamp:gold);
                        b.Stone(v*.68f+Y*(.08f*Sin(j)),.163f,white);
                    }
                    b.Disc(Y*-.76f,1.21f,.135f,dust);
                    for(int j=0;j<28;j++){
                        var p=R(j*2.4f)*(.17f*Sqrt(j+1));
                        b.Stone(p-Y*.67f,.13f+.12f*Abs(Sin(j)),j%2==0?gold:dust);
                    }
                }else{
                    f.Disc(O,1.16f,.12f,pool);f.Ring(Y*.063f,.48f,.021f,ice);f.Ring(Y*.063f,.91f,.017f,ice);
                    m.extra=Join(m.demo,f);
                    b.Rod(X*1.03f-Y*.93f,X*1.03f+Y*.09f,.029f,white);
                    for(int i=0;i<=10;i++)b.Rod(V(1.03f,-.9f+i*.09f,0),V(i%5==0?.86f:.95f,-.9f+i*.09f,0),.013f,amber);
                }
                f=new Batch();f.Ring(O,.245f,.039f,neon);f.Stone(O,.067f,lamp);
                m.moving=Join(m.demo,f);break;
            case 6: case 7:
                Orb(m.demo,id,id==6?.34f:.4f,O).localRotation=Q(0,0,id==6?3:-7);
                int n=id==6?4:3;
                for(int j=0;j<n;j++){
                    float r=(id==6?.57f:.63f)+j*(id==6?.248f:.286f);
                    b.Ring(O,r,.011f,alloy);
                    f=new Batch();
                    if(id==6){
                        f.Stone(X*r,.103f,j==0?gold:j==1?white:j==2?ice:dust);
                        f.Ring(X*r,.145f,.014f,neon,16);
                    }else{
                        for(int i=0;i<44;i++)f.Stone(R(i*PI/22)*r,.035f+.019f*Abs(Sin(i)),i%3==0?ice:white);
                        f.Stone(X*r,.102f,amber);
                    }
                    m.parts[j]=Join(m.demo,f);
                }
                break;
            case 8:
                b.Ring(O,1.22f,.02f,gold);
                b.Rod(-Y*1.21f,Y*1.21f,.018f,alloy);
                f.Rod(-Y*1.3f,Y*1.3f,.031f,neon);f.Stone(Y*1.32f,.091f,lamp);
                f.Ring(O,.994f,.022f,neon);f.Ring(O,1.061f,.012f,white);
                m.moving=Join(m.demo,f);Orb(m.moving,id,.72f,O);break;
            case 9:
                // The gap between old and observed positions is intentionally enlarged.
                b.Ring(O,.876f,.018f,alloy);b.Ring(O,1.31f,.014f,alloy);
                b.Ring(X*.876f,.232f,.023f,amber,40);
                b.Stone(O,.178f,lamp);
                Orb(m.demo,9,.172f,-X*1.31f);
                m.moving=Orb(m.demo,8,.172f,X*.876f);
                f.Arc(O,X,Z,.876f,.035f,.032f,neon,0,56,36);m.extra=Join(m.demo,f);
                break;
        }
        Join(m.demo,b);
        Artifact(id,m);
        return m;
    }
    static void ArrayWing(Batch b,int sign,float x,float y,float width,float depth,int cells){
        var centre=V(sign*(x+cells*width*.5f),y,0);
        b.Box(centre,V(cells*width+.025f,.057f,depth+.033f),gold);
        for(int j=0;j<cells;j++)for(int k=-1;k<=1;k+=2){
            var p=V(sign*(x+width*(j+.5f)),y,k*depth*.25f);
            b.Box(p,V(width-.016f,.081f,depth*.5f-.017f),panel);
        }
    }
    static void Dish(Batch b,Vector3 p,float r){
        var tip=p-Z*r*.84f;
        b.Rod(p,p-Z*.244f*r,.22f*r,white,40,r,false);
        b.Rod(p,p-Z*.24f*r,.218f*r,alloy,40,r*.969f,false);
        b.Arc(p-Z*.245f*r,X,Y,r,.023f,.024f,white,0,360,48);
        b.Rod(tip,tip+Z*.14f,.045f,gold,12);
        for(int j=0;j<3;j++){
            var t=j*PI*2/3;
            b.Rod(p+(X*Sin(t)+Y*Cos(t))*r*.89f-Z*.208f*r,tip,.013f,alloy);
        }
    }
    void Artifact(int id,Model m){
        var b=new Batch();var f=new Batch();
        if(id<=3||id==8){
            bool probe=id==8||id==2;
            b.Box(O,V(.58f,.59f,.52f),gold);
            b.Box(Y*.245f,V(.63f,.122f,.564f),white);
            b.Box(-Y*.29f,V(.63f,.062f,.54f),alloy);
            for(int i=-2;i<=2;i++)b.Box(V(i*.103f,-.063f,-.275f),V(.073f,.34f,.032f),i%2==0?gold:alloy);
            b.Rod(V(.214f,.28f,.214f),V(.214f,.866f,.214f),.017f,white);
            if(id==0){
                for(int j=-1;j<=1;j+=2){
                    b.Rod(V(.125f*j,.31f,0),V(.125f*j,.672f,0),.108f,alloy,16);
                    b.Rod(V(.125f*j,.673f,0),V(.125f*j,.688f,0),.082f,panel,16);
                }
                Dish(b,V(0,-.48f,0),.24f);
            }
            if(id==1){
                b.Box(V(0,.054f,-.358f),V(.736f,.87f,.07f),white);
                b.Box(V(0,.054f,-.402f),V(.65f,.81f,.02f),C(177,166,132));
                b.Rod(-Y*.29f,-Y*.59f,.116f,alloy,12,.178f);
            }
            if(id==2){Dish(b,V(0,.238f,-.308f),.716f);b.Disc(-Y*.53f,.19f,.37f,alloy,.27f);}
            if(id==3){
                b.Rod(-Y*.286f,-Y*.526f,.228f,white,20,.294f);
                b.Disc(-Y*.536f,.223f,.024f,panel);Dish(b,V(.02f,.394f,-.19f),.228f);
            }
            if(id==8){
                Dish(b,V(0,.16f,-.34f),.716f);
                b.Rod(V(.23f,-.13f,0),V(1.42f,-.48f,.12f),.023f,alloy);
                b.Rod(V(.22f,-.2f,0),V(1.42f,-.48f,.12f),.017f,white);
                b.Box(V(1.19f,-.405f,.102f),V(.1f,.12f,.104f),gold);
                b.Rod(V(-.22f,-.126f,.04f),V(-1.216f,-.42f,.04f),.03f,white);
                for(int j=0;j<9;j++){
                    var p=V(-.76f-j*.062f,-.285f-j*.018f,.04f);
                    b.Rod(p,p-X*.042f,.133f,alloy,12);
                }
                for(int j=-1;j<=1;j+=2)b.Rod(-Y*.23f,V(j*.54f,-1.13f,.18f),.011f,white);
            }else for(int j=-1;j<=1;j+=2){
                f=new Batch();
                ArrayWing(f,j,.078f,0,.19f,id==0?.72f:.54f,5);
                f.Rod(O,X*.13f*j,.034f,white);
                var wing=Join(m.object3,f,X*.31f*j);
                if(j==1)m.right=wing;else m.left=wing;
            }
            if(probe)m.joint=m.object3;
        }else if(id==6){
            b.Disc(-Y*.64f,1.14f,.16f,dust);
            b.Disc(-Y*.385f,.85f,.417f,gold,.23f);
            b.Disc(-Y*.18f,.223f,.05f,red);
            for(int i=0;i<72;i++){
                float t=i/71f,h=1.22f*Sin(PI*t*.75f);
                var p=R(i*2.4f)*(.88f*t)+Y*h;
                f.Stone(p,.04f+.041f*Abs(Cos(i)),i%4==0?lamp:i%3==0?red:amber);
            }
            m.joint=Join(m.object3,f,-Y*.165f);
        }else if(id==7){
            b.Disc(O,.336f,.245f,gold,.414f);
            b.Disc(-Y*.177f,.26f,.119f,white,.348f);
            b.Disc(Y*.134f,.423f,.067f,alloy);
            b.Disc(Y*.201f,.325f,.084f,white,.221f);
            for(int j=0;j<18;j++){
                var a=R(j*PI/9);var next=R((j+1)*PI/9);var col=j%3==0?red:white;
                f.Rod(a*.285f,a*.86f+Y*1.24f,.009f,white,4);
                for(int k=0;k<6;k++){
                    float t=k*PI/12,t1=(k+1)*PI/12;
                    var start=Y*(1.24f+.45f*Sin(t))+a*(.86f*Cos(t));
                    var end=Y*(1.24f+.45f*Sin(t1))+a*(.86f*Cos(t1));
                    var start2=start+(next-a)*(.86f*Cos(t));
                    var end2=end+(next-a)*(.86f*Cos(t1));
                    f.Petal(start,start2,end2,end,col);
                    f.Rod(start,end,.008f,alloy,4,-1,false);
                }
            }
            m.joint=Join(m.object3,f,Y*.18f);
        }else{
            for(int j=0;j<3;j++){
                var d=R(j*PI*2/3+.44f);
                b.Rod(d*.741f-Y*.977f,Y*.071f,.065f,gold);
                b.Rod(d*.723f-Y*.948f,d*.778f-Y*1.03f,.082f,alloy);
            }
            b.Disc(Y*.12f,.185f,.11f,alloy);
            b.Rod(Y*.17f,Y*.424f,.09f,gold);
            f.Rod(-X*1.09f,X*.876f,.105f,gold,28,.166f);
            f.Rod(X*.802f,X*1.019f,.193f,alloy,24);
            f.Rod(X*1.018f,X*1.034f,.151f,panel,24);
            f.Rod(-X*1.216f,-X*1.037f,.079f,ink,18);
            for(int i=0;i<4;i++)f.Rod(X*(i*.41f-.71f),X*(i*.41f-.65f),.161f,alloy,20);
            m.joint=Join(m.object3,f,Y*.419f);
        }
        Join(m.object3,b);
    }
    Model current;
    int world, focus;
    float phase, spin, yaw, pitch, inspectX, inspectY, zoom=1;
    Vector2 stick;
    Vector3 person;
    public void Open(int id){
        if(id<0||id>=10||id==4||id==5)return;
        if(current!=null)current.parent.gameObject.SetActive(false);
        world=id;
        current=cache[id]??(cache[id]=Build(id));
        current.parent.gameObject.SetActive(true);
        ColorUtility.TryParseHtmlString("#"+hues[id],out var color);
        finish.SetColor("_Accent",color);floor.SetColor("_Accent",color);sky.SetColor("_Accent",color);
        sky.SetFloat("_World",id);
        face.sharedMaterial=planet(id);
        face.transform.localScale=Vector3.one*(id==7?.948f:1.793f);
        if(id==7&&!saturnRing){
            var rings=new Material(Resources.Load<Shader>("Cosmos/Rings"));
            rings.mainTexture=Hall.Encoded("Cosmos/saturnring");
            saturnRing=Shape(face.transform,"Saturn / ice",Grid(true),rings,O);
        }
        if(saturnRing)saturnRing.gameObject.SetActive(id==7);
        spin=id==3?101:4;phase=0;
        active[1]=active[2]=active[3]=true;current.a=current.b=1;
        Focus(0);
    }
    public void Move(Vector2 v){stick=Vector2.ClampMagnitude(v,1);}
    public void Drag(Vector2 d){
        if(focus==0){yaw-=d.x*.16f;pitch=Clamp(pitch-d.y*.16f,-67,62);}
        else{inspectY-=d.x*.34f;inspectX=Clamp(inspectX+d.y*.29f,-81,81);}
    }
    public void Zoom(float v){zoom=Clamp(zoom*Exp(-v*.0014f),.74f,focus==0?1.46f:2.23f);}
    public void Focus(int n){
        if(n>3||n< -1)return;
        focus=Max(0,n);zoom=1;inspectX=inspectY=0;stick=Vector2.zero;
        if(n==0){yaw=0;pitch=-3;person=V(0,1.83f,-10);}
        if(n>0)active[n]=true;
    }
    public void Action(int value){if(focus>0)active[focus]=value!=0;}
    void Animate(float dt){
        var m=current;
        phase+=dt;
        if(active[1])spin+=dt*(world==2?-11:11);
        if(world==3)m.orbit+=dt*(1.23f/(1.23f-.524f*m.a));
        else if(active[2])m.orbit+=dt;
        m.a=MoveTowards(m.a,active[2]?1:0,dt*1.16f);
        m.b=MoveTowards(m.b,active[3]?1:0,dt*1.18f);
        float a=SmoothStep(0,1,m.a),b=SmoothStep(0,1,m.b);
        var drag=Q(inspectX,inspectY,0);
        primary.localRotation=focus==1?drag:Quaternion.identity;
        face.transform.localRotation=Q(0,0,axial[world])*Q(world==7?-20:0,0,0)*Q(0,spin,0);
        float tilt=world==6||world==7||world==9?-36:world==1?-18:-8;
        m.demo.localRotation=(focus==2?drag:Quaternion.identity)*Q(tilt,world==1?-12:0,0);
        var mount=(focus==3?drag:Quaternion.identity)*Q(-9,world==9?28:world==6||world==7?0:-15,0);
        m.object3.localRotation=mount;
        if(world<=3){
            float fold=world==2?0:84*(1-b);
            m.left.localRotation=Q(-57,0,-fold);
            m.right.localRotation=Q(-57,0,fold);
        }
        switch(world){
            case 0:
                float scale=.68f+.98f*a;
                m.moving.localScale=V(1,scale,1);m.moving.localPosition=Y*(.36f*(scale-1));
                break;
            case 1:
                m.moving.localRotation=Q(0,0,7+59*a);
                // At a grazing angle the rim intercepts the ray before it reaches the ice.
                m.moving.localPosition=Y*Lerp(-.094f,-.334f,a);
                break;
            case 2: case 3:
                float height=world==3?Lerp(-.829f,-.305f,a):-.442f;
                if(world==3)m.extra.localPosition=Y*height;
                if(world==2)m.object3.localRotation=mount*Q(0,84*b,0);
                float wave=PingPong(m.orbit*1.35f,1);
                m.moving.localPosition=Y*Lerp(.46f,height+.062f,wave);
                m.moving.localScale=Vector3.one*((world==2?a:1)*(.44f+.89f*wave)+.001f);
                break;
            case 6: case 7:
                for(int j=0;j<(world==6?4:3);j++){
                    float omega=world==6?(j==0?70:j==1?35:j==2?17.44f:7.42f):63*Pow(.63f/(.63f+j*.286f),1.5f);
                    m.parts[j].localRotation=Q(0,(world==6?j*112:0)+m.orbit*omega,0);
                }
                if(world==6){
                    m.joint.localScale=V(b+.002f,b*(1+.071f*Sin(phase*4))+.002f,b+.002f);
                    m.joint.localRotation=Q(0,phase*21,0);
                }else{
                    m.joint.localScale=V(.12f+.88f*b,.14f+.86f*b,.12f+.88f*b);
                    m.object3.localPosition=stands[3]-Y*(.13f+.51f*b);
                }
                break;
            case 8:
                m.moving.localRotation=Q(0,0,-98*a);
                m.object3.localRotation=mount*Q(0,76*b,0);break;
            case 9:
                m.moving.localPosition=R(56*a*Deg2Rad)*.876f;
                m.extra.localScale=Vector3.one*Max(.001f,a);
                m.extra.localPosition=X*(.876f*(1-a));
                m.joint.localRotation=Q(0,0,5+b*47);
                break;
        }
    }
    public void Tick(float dt){
        if(current==null)return;
        dt=Clamp(dt,0,.079f);Animate(dt);
        float aspect=Max(.28f,cam.aspect);bool small=aspect<1.09f;
        cam.nearClipPlane=.045f;cam.farClipPlane=125;
        if(focus==0){
            person+=Q(0,yaw,0)*V(stick.x,0,stick.y)*dt*3.56f;
            person.x=Clamp(person.x,-9.12f,9.12f);person.z=Clamp(person.z,-12.01f,8.25f);
            for(int j=1;j<=3;j++){
                Vector3 d=person-stands[j];d.y=0;
                float safe=j==1?2.94f:1.97f;
                if(d.sqrMagnitude<safe*safe)person+=d.normalized*(safe-d.magnitude);
            }
            cam.transform.SetPositionAndRotation(person,Q(pitch,yaw,0));
            float span=Max(.481f,.688f/aspect);
            cam.fieldOfView=Clamp(2*Atan(span/zoom)*Rad2Deg,37,113);
            for(int j=1;j<=3;j++){
                Vector3 p=cam.WorldToViewportPoint(stands[j]+Y*(j==1?2.19f:1.64f));
                pin(j,p.x,1-p.y,p.z);
            }
        }else{
            float radius=focus==1?(world==7?2.262f:1.85f):1.48f;
            float distance=radius*3.18f;
            float span=small?Max(.64f,.44f/aspect):.471f;
            float f=span/zoom;
            var aim=Q(focus==1?4:11,0,0);
            var offset=small?Q(Atan(.4f*f)*Rad2Deg,0,0):Q(0,Atan(.2f*aspect*f)*Rad2Deg,0);
            cam.fieldOfView=2*Atan(f)*Rad2Deg;
            cam.transform.SetPositionAndRotation(stands[focus]-aim*Z*distance,aim*offset);
        }
    }
}
