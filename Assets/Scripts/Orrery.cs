using System;
using System.Collections.Generic;
using UnityEngine;
using static UnityEngine.Mathf;

// All positions are expository. The orbit radii are compressed and starting phases are composed for legibility.
// The simulated orbital clock uses sidereal periods, not ephemerides.
public sealed class Orrery {
    public readonly GameObject root=new GameObject("Orbit / A call from Earth");
    readonly Camera cam;
    readonly Transform[] bodies=new Transform[10], satellites=new Transform[4];
    readonly Material[] surfaces=new Material[10];
    readonly Transform atlas, belt, rings, sky, stars, flare, corona, limb;
    Transform ship,disk;
    static readonly float[] rates={.61f,.3f,.15f,.065f};
    public Mesh Globe=>sphere;
    public Mesh Sprite=>quad;
    public Material Background=>sky.GetComponent<Renderer>().sharedMaterial;
    readonly Dictionary<string,Texture2D> maps=new Dictionary<string,Texture2D>();
    readonly string[] mapsByBody={"sun","mercury","venus","earth","../Luna/albedo","mars","jupiter","saturn","uranus","neptune"};
    readonly string[] rims={"F28B17","312C26","FF9958","327DF7","19191F","AF5340","A96A45","EEB374","5FC1BC","4577FF"};
    readonly double[] periods={1,87.969,224.701,365.256,27.322,686.98,4332.82,10755.699,30687.153,60190.03};
    readonly float[] radii={0,.273f,.434f,.573f,.093f,.73f,.942f,1.176f,1.39f,1.59f};
    readonly float[] size={.117f,.026f,.042f,.049f,.016f,.034f,.089f,.062f,.053f,.05f};
    readonly float[] phases={0,33,148,222,19,311,69,193,336,128};
    readonly float[] axial={0,1,-4,-23.4f,7,25,3,-24,82,-27};
    readonly Mesh sphere,quad;
    readonly Action<int,float,float,float> pin;
    public int shot=-2;
    public double days;
    public float speed;
    float zoom=1,range=1,pan,tilt,turn,pitch,age,clock,swivel;
    public bool flipped;
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static Color Hex(string hex){ColorUtility.TryParseHtmlString("#"+hex,out Color c);return c;}
    Material Paint(string shader)=>new Material(Resources.Load<Shader>("Cosmos/"+shader));
    public Texture2D Map(string name){
        if(!maps.ContainsKey(name)){
            var path=name.StartsWith("../")?name.Substring(3):"Cosmos/"+name;
            var tex=Hall.Encoded(path);tex.wrapModeU=name=="saturnring"?TextureWrapMode.Clamp:TextureWrapMode.Repeat;maps[name]=tex;
        }
        return maps[name];
    }
    Transform Group(string name,Transform parent=null){
        Transform t=new GameObject(name).transform;t.SetParent(parent??root.transform,false);return t;
    }
    Transform Shape(string name,Mesh mesh,Material mat,Transform parent=null){
        var t=Group(name,parent);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=mesh;
        var r=t.gameObject.AddComponent<MeshRenderer>();r.sharedMaterial=mat;
        r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;r.receiveShadows=false;
        return t;
    }
    // A unit globe and a flat annulus share a longitude/row tessellator.
    public static Mesh Grid(int cols,int rows,float inner=0,float outer=0){
        int n=(cols+1)*(rows+1),k=0;
        Vector3[] v=new Vector3[n];Vector2[] uv=new Vector2[n];int[] tri=new int[cols*rows*6];
        for(int j=0;j<=rows;j++)for(int i=0;i<=cols;i++){
            int a=j*(cols+1)+i,b=a+cols+1;float u=(float)i/cols,t=(float)j/rows;
            if(inner>0){
                float r=Lerp(inner,outer,t);
                v[a]=V(r*Cos(u*2*PI),0,r*Sin(u*2*PI));uv[a]=new Vector2(t,.5f);
            }else{
                v[a]=Hall.Surface(360*u-180,180*t-90);uv[a]=new Vector2(u,t);
            }
            if(j==rows||i==cols)continue;
            tri[k++]=a;tri[k++]=b;tri[k++]=a+1;tri[k++]=a+1;tri[k++]=b;tri[k++]=b+1;
        }
        var grid=new Mesh{vertices=v,normals=v,triangles=tri,uv=uv};grid.UploadMeshData(true);return grid;
    }
    Material Dust(int kind,Color tint){
        var m=Paint("Dust");m.color=tint;m.SetFloat("_Kind",kind);return m;
    }
    Transform Glow(string name,int kind,Color tint)=>Shape(name,quad,Dust(kind,tint));
    // Star and asteroid sprites share one mesh per field.
    Transform Field(int count,bool stones){
        var rng=new System.Random(stones?2025:1977);
        float Rand()=> (float)rng.NextDouble();
        var v=new Vector3[count*4];var uv=new Vector2[v.Length];var colors=new Color[v.Length];
        var idx=new int[count*6];int k=0;
        for(int j=0;j<count;j++){
            float a=Rand()*PI*2,d=.8f+.074f*Rand(),bright=Pow(Rand(),7);
            Vector3 p=stones?V(Cos(a)*d,(Rand()-.5f)*.05f,Sin(a)*d):V((Rand()-.5f)*117,(Rand()-.5f)*65,72);
            float r=stones?.0016f+.002f*bright:.022f+.076f*bright+.19f*Pow(bright,9);
            var tint=Color.Lerp(new Color(.53f,.69f,1),new Color(1,.88f,.68f),Rand());
            tint.a=(.31f+.64f*Rand())*(stones?.68f:1);
            for(int i=0;i<4;i++){
                int m=j*4+i;uv[m]=new Vector2(i%2,i/2);colors[m]=tint;
                v[m]=p+V(i%2*2-1,i/2*2-1,0)*r;
            }
            int b=j*4;idx[k++]=b;idx[k++]=b+1;idx[k++]=b+3;idx[k++]=b;idx[k++]=b+3;idx[k++]=b+2;
        }
        var field=new Mesh{vertices=v,uv=uv,colors=colors,triangles=idx};field.UploadMeshData(true);
        return Shape(stones?"Main belt":"Stars",field,Dust(1,Color.white),stones?atlas:null);
    }
    Transform ObjectOnStand(string key){
        var pivot=Group(key);
        var model=ExhibitLoader.Create(key).transform;model.SetParent(pivot,false);
        var bounds=new Bounds();bool first=true;
        foreach(Renderer r in model.GetComponentsInChildren<Renderer>()){
            r.sharedMaterial.SetVector("_Studio",key=="voyager"?new Vector4(1.64f,1.6f,1.58f,.85f):new Vector4(1.71f,1.45f,1.09f,1));
            if(first)bounds=r.bounds;else bounds.Encapsulate(r.bounds);
            first=false;
        }
        model.localPosition=key=="voyager"?-V(-3.4f,3.87f,-2.38f):-bounds.center;
        return pivot;
    }
    public Orrery(Camera camera,Action<int,float,float,float> project){
        cam=camera;pin=project;sphere=Grid(144,72);
        quad=new Mesh{vertices=new[]{V(-1,-1,0),V(1,-1,0),V(-1,1,0),V(1,1,0)},
              uv=new[]{Vector2.zero,Vector2.right,Vector2.up,Vector2.one},triangles=new[]{0,2,1,1,2,3}};
        atlas=Group("Orbital diagram");
        var skyMat=Paint("Celestial");skyMat.SetFloat("_Body",20);skyMat.mainTexture=Map("stars");
        sky=Shape("Milky Way",sphere,skyMat);sky.localScale=Vector3.one*122;
        stars=Field(14900,false);belt=Field(2500,true);
        var orbitInk=Dust(0,new Color(.53f,.69f,.95f,.41f));
        for(int j=0;j<10;j++){
            var m=surfaces[j]=Paint("Celestial");
            m.SetColor("_Sky",Hex(rims[j]));m.SetFloat("_Body",j);
            if(j==3){m.SetTexture("_Clouds",Map("earthclouds"));m.SetTexture("_Night",Map("earthnight"));}
            bodies[j]=Shape(mapsByBody[j],sphere,m);
            if(j!=0&&j!=4)Shape("Orbit "+j,Grid(320,1,radii[j]-.00096f,radii[j]+.00096f),orbitInk,atlas);
        }
        for(int j=0;j<4;j++)satellites[j]=Shape("Galilean moon "+j,sphere,surfaces[4]);
        var rock=Paint("Rings");rock.mainTexture=Map("saturnring");rings=Shape("Saturn / ice",Grid(320,1,1.16f,2.34f),rock);
        flare=Glow("Dawn",3,new Color(1,.75f,.42f,1));
        corona=Glow("Solar corona",2,new Color(1,.47f,.1f,.99f));
        limb=Glow("Atmosphere",4,new Color(.12f,.47f,1,.81f));

        Select(-2);
    }
    public void Select(int value){
        if(value==10&&!ship)ship=ObjectOnStand("voyager");
        if(value==11&&!disk)disk=ObjectOnStand("record");
        if(value==-1){for(int i=0;i<10;i++)GetMaterial(i);}
        if(value==-2||value==6)GetMaterial(4);
        if(value>=0&&value<=9)GetMaterial(value);
        if(value==-2||value==13)GetMaterial(3);
        shot=value;age=0;flipped=false;swivel=0;
        pan=tilt=turn=pitch=0;zoom=range=1;
        if(value==-1){tilt=pitch=cam.aspect<1?55:26;}
    }
    public Material GetMaterial(int id){
        var m=surfaces[id];
        if(!m.mainTexture)m.mainTexture=Map(mapsByBody[id]);
        m.SetVector("_Light",V(-.78f,.42f,-.56f));
        return m;
    }
    public void Drag(Vector2 d){
        pan+=d.x*(shot==-1?-.21f:-.32f);
        tilt=Clamp(tilt+d.y*.24f,shot==-1?8:-78,shot==-1?89:78);
    }
    public void Zoom(float v){zoom=Clamp(zoom*Exp(-v*.0012f),.55f,shot==-1?5:2.32f);}
    void Show(Transform t,bool on){if(t&&t.gameObject.activeSelf!=on)t.gameObject.SetActive(on);}
    void Place(Transform t,Vector3 pos,float radius,Quaternion rot){
        Show(t,true);t.SetPositionAndRotation(pos,rot);t.localScale=Vector3.one*radius;
    }
    Quaternion OrbitTilt(int i,float spin)=>Quaternion.Euler(0,0,axial[i])*Quaternion.Euler(i==7?-21:0,0,0)*Quaternion.Euler(0,spin,0);
    void Planet(int id,Vector3 pos,float radius,Quaternion q,Vector3 light){
        Place(bodies[id],pos,radius,q);surfaces[id].SetVector("_Light",light);
        if(id==7)Place(rings,pos,radius,q);
        if(id==0)Place(corona,pos,2.62f*radius,Quaternion.identity);
        if(id==3)Place(limb,pos,radius*1.415f,Quaternion.identity);
    }
    Vector3 Track(int i){
        float a=Deg2Rad*(phases[i]+(float)(days/periods[i]%1.0)*360);
        return V(Cos(a),0,Sin(a))*radii[i];
    }
    void Clockwork(float aspect){
        float r=Min(.918f,aspect*.575f)*range;
        var sheet=Quaternion.Euler(pitch,0,0)*Quaternion.Euler(0,turn,0);
        Place(atlas,V(0,.025f,5),r,sheet);belt.localRotation=Quaternion.Euler(0,-(float)(days%1600)*.22f,0);
        for(int i=0;i<10;i++){
            Vector3 d=sheet*(Track(i)+(i==4?Track(3):Vector3.zero))*r;
            Vector3 p=atlas.position+d;
            Planet(i,p,size[i]*r,OrbitTilt(i,clock*3),-d.normalized+V(-.24f,.44f,-.46f));
            Vector3 vp=cam.WorldToViewportPoint(p);
            pin(50+i,vp.x,1-vp.y,size[i]*r*cam.pixelHeight*2.5f/vp.z);
        }
    }
    public void Update(float dt){
        age+=dt;clock+=dt;
        float asp=cam.aspect;bool small=asp<1.08f,chart=shot==-1,home=shot==-2;
        float blend=1-Exp(-10*dt);
        range=Lerp(range,zoom,blend);turn=Lerp(turn,pan,blend);pitch=Lerp(pitch,tilt,blend);
        cam.transform.SetPositionAndRotation(Vector3.zero,Quaternion.identity);
        cam.fieldOfView=22.61986f;cam.farClipPlane=165;cam.nearClipPlane=.04f;
        sky.rotation=Quaternion.Euler(3,clock*.22f+turn*.069f+10,-26);
        stars.rotation=Quaternion.Euler(0,-3*Sin(clock*.027f)+turn*.009f%4,0);
        Show(atlas,chart);Show(flare,home);Show(ship,shot==10);Show(disk,shot==11);
        bool earth=home||shot==3||shot==13;
        Show(limb,earth||chart);Show(corona,shot==0||chart);Show(rings,shot==7||chart);
        for(int j=0;j<10;j++)Show(bodies[j],chart||shot==j||(earth&&j==3)||(home&&j==4));
        for(int j=0;j<4;j++)Show(satellites[j],shot==6);
        if(chart){days+=speed*dt;Clockwork(asp);return;}
        var look=Quaternion.Euler(pitch,turn,0);
        var keylight=V(-.82f,.42f,-.41f);
        float intro=1-.064f*Exp(-age*1.4f);
        var centre=small?V(0,.358f,5):V(.368f*asp,.021f,5);
        float scale=range*intro*(small?Min(.61f,.84f*asp):Min(1,asp*.606f));
        if(home){
            Vector3 p=small?V(.19f,.42f,5):V(asp*.665f,-.192f,5);
            float radius=(small?Min(.49f,.86f*asp):Min(1.22f,.68f*asp))*(1+.063f*Exp(-age*.28f));
            Planet(3,p,radius,look*Quaternion.Euler(14,103+clock*.82f,-16),V(-.77f,.42f,.375f));
            Place(flare,p+V(-.799f,.67f,.009f)*radius,.84f*radius,Quaternion.identity);
            Planet(4,small?V(-asp*.71f,.56f,6):V(-.115f*asp,.89f,7),small?.052f:.086f,Quaternion.Euler(0,25,0),V(-.69f,.62f,-.34f));
        }else if(shot>=0&&shot<10||shot==13){
            int i=shot==13?3:shot;
            float radius=scale*(i==7?.424f:i==6?.512f:i==0?.56f:shot==13?.48f:.696f);
            Planet(i,centre,radius,look*OrbitTilt(i,clock*(i==7?1:1.78f)+(i==3?102:5)),keylight);
            if(i==6){
                for(int j=0;j<4;j++){
                    float a=age*rates[j]+j*2.25f;
                    var delta=V(Cos(a),.145f*Sin(a)+.14f*Cos(a),Sin(a))*(1.29f+.29f*j);
                    Place(satellites[j],centre+delta*radius,radius*(.045f+.005f*j),look);
                }
            }
        }else if(shot==10){
            Place(ship,centre,.152f*scale,look*Quaternion.Euler(-14,147+Sin(clock*.18f)*9,6));
        }else if(shot==11){
            swivel=Lerp(swivel,flipped?180:0,blend*.62f);
            Place(disk,centre,4.38f*scale,look*Quaternion.Euler(-6,195+swivel,5));
        }
    }
}
