using UnityEngine;
using UnityEngine.Rendering;
using System.Collections.Generic;
using System.IO;
using static UnityEngine.Mathf;

// Dimensions in metres. Structural details are batched once per material on load.
public sealed partial class Hall {
    public static Vector3 Rover = new Vector3(-1.65f,.432f,1.05f), Heli = new Vector3(4.25f,1.062f,-.55f);
    public Transform planet;
    static Vector3 P(float x,float y,float z)=>new Vector3(x,y,z);
    Dictionary<Material,List<CombineInstance>> groups = new Dictionary<Material,List<CombineInstance>>();
    Dictionary<PrimitiveType,Mesh> meshes=new Dictionary<PrimitiveType,Mesh>();
    Dictionary<string,Material> mats=new Dictionary<string,Material>();
    public Transform house;
    Material mat(string hex,int kind){
        string id=hex+kind;
        if(!mats.ContainsKey(id)){
            ColorUtility.TryParseHtmlString("#"+hex,out var c);
            var m=new Material(Resources.Load<Shader>("Atelier")){color=c,name=id};
            m.SetFloat("_Kind",kind);mats[id]=m;
        }
        return mats[id];
    }
    Mesh Get(PrimitiveType shape){
        if(!meshes.ContainsKey(shape)){
            var g=GameObject.CreatePrimitive(shape);
            meshes[shape]=g.GetComponent<MeshFilter>().sharedMesh;
            g.SetActive(false);Object.Destroy(g);
        } return meshes[shape];
    }
    void Shape(PrimitiveType t,Material m,Vector3 position, Vector3 size,float y=0,float x=0){
        if(!groups.ContainsKey(m))groups[m]=new List<CombineInstance>();
        groups[m].Add(new CombineInstance{mesh=Get(t), transform=Matrix4x4.TRS(position,Quaternion.Euler(x,y,0),size)});
    }
    GameObject Draw(string name,Mesh mesh,Material mat){
        GameObject g = new GameObject(name,typeof(MeshFilter),typeof(MeshRenderer));g.transform.parent=house;
        g.GetComponent<MeshFilter>().sharedMesh=mesh;var mr=g.GetComponent<MeshRenderer>();
        mr.sharedMaterial=mat;mr.shadowCastingMode=ShadowCastingMode.Off;mr.receiveShadows=false;return g;
    }
    Material slate, zinc, oak, black, cream, ember, led, white, copper;
    void Box(Material m,float x,float y,float z,float w,float h,float d,float angle=0)=>Shape(PrimitiveType.Cube,m,P(x,y,z),P(w,h,d),angle);
    void Disc(Material m, float x,float y,float z,float r,float h)=>Shape(PrimitiveType.Cylinder,m,P(x,y,z),P(2*r,h/2,2*r));
    void Loop(Material m,float x,float y,float z,float r,float w,float h,int count=96){
        for(int i=0;i<count;i++){float a=i*2*PI/count;Box(m,x+Sin(a)*r,y,z+Cos(a)*r,2*r*Tan(PI/count)+.007f,h,w,a*Rad2Deg);}
    }
    static readonly Dictionary<string,Texture2D> library=new Dictionary<string,Texture2D>();
    public static Texture2D Encoded(string id){
        if(library.TryGetValue(id,out Texture2D existing))return existing;
        var image=new Texture2D(2,2,TextureFormat.RGB24,true);
        image.LoadImage(OrbitData.Image(id),true); image.wrapMode=TextureWrapMode.Clamp;
        image.anisoLevel=3;image.filterMode=FilterMode.Trilinear;library.Add(id,image);return image;
    }
    void Label(string id,Vector3 p,float w,float yaw=0,bool frame=false, float pitch=0) {
        var image=id.Contains("/") ? Encoded(id): Encoded("Text/"+id);
        var m=new Material(Resources.Load<Shader>("Atelier")){mainTexture=image,name=id};
        m.SetFloat("_Kind",id=="Plates/pano"?6:4);
        float h=w*image.height/image.width;
        if(frame) {
            var b=p+Quaternion.Euler(pitch,yaw,0)*Vector3.forward*.07f;
            Shape(PrimitiveType.Cube,black,b,P(w+.17f,h+.17f,.13f),yaw,pitch);
        }
        Shape(PrimitiveType.Quad,m,p,P(w,h,1),yaw,pitch);
    }
    void Stand(float x,float z,float r,float h) {
        Disc(black,x,h*.42f,z,r-.18f,h*.84f);
        Disc(led,x,h-.151f,z,r-.12f,.035f);
        Disc(zinc,x,h-.084f,z,r,.118f);
        Disc(black,x,h-.015f,z,r,.03f);
        Disc(cream,x,h,z,r-.035f,.022f);
        Loop(copper,x,h+.013f,z,r-.17f,.015f,.003f);
        Loop(zinc,x,h+.013f,z,r-.28f,.009f,.003f);
        Loop(ember,x,.009f,z,r+.28f,.036f,.012f);
        for(int i=0;i<72;i++){
            float a=i*5*Deg2Rad;
            Box(i%9==0?ember:zinc,x+Sin(a)*(r-.09f),h+.013f,z+Cos(a)*(r-.09f),.014f,.006f,i%9==0?.125f:.06f,i*5);
        }
        // A suspended annular luminaire and three slim hangers.
        float k=r+.24f,top=r>2?5.79f:5.21f;
        Loop(black,x,top,z,k,.24f,.23f);
        Loop(white,x,top-.119f,z,k,.19f,.018f);
        Loop(zinc,x,top+.117f,z,k,.245f,.03f);
        for(int j=0;j<3;j++)Box(black,x+k*Sin(j*2*PI/3), (top+7)*.5f,z+k*Cos(j*2*PI/3),.028f,7-top,.028f);
    }
    void Globe(){
        var rd=new BinaryReader(new MemoryStream(Resources.Load<TextAsset>("Globe/shape").bytes));
        var pts=new Vector3[2034];var uv=new Vector2[pts.Length];var tris=new int[9216];
        for(int i=0;i<pts.Length;i++)pts[i]=P(-rd.ReadSingle(),rd.ReadSingle(),rd.ReadSingle())*.0037f;
        rd.BaseStream.Seek(48816,SeekOrigin.Begin);
        for(int i=0;i<pts.Length;i++)uv[i]=new Vector2(rd.ReadSingle(),1-rd.ReadSingle());
        for(int i=0;i<tris.Length;i++)tris[i]=rd.ReadUInt16();
        System.Array.Reverse(tris);
        var sphere=new Mesh{vertices=pts,uv=uv,triangles=tris};sphere.normals=System.Array.ConvertAll(pts,q=>q.normalized);
        var mt=mat("ffffff",5);mt.mainTexture=Encoded("Globe/planet");
        planet=Draw("Mars · NASA / JPL",sphere,mt).transform;planet.position=P(6.04f,4.36f,6.04f);
        planet.localEulerAngles=P(-8,20,17);
        Box(black,6.04f,6.48f,6.04f,.04f,1.3f,.04f);
        Loop(zinc,6.04f,.02f,6.04f,1.9f,.02f,.015f);
    }
    public Hall(bool lunar=false){
        if(lunar){Luna();return;}
        house=new GameObject("Ares / Architecture").transform;
        slate=mat("35393B",1); zinc=mat("74787B",3); oak=mat("9C6543",2); black=mat("161A1E",1);
        white=mat("FFF4DA",4); led=mat("FFC28A",4); ember=mat("EF642F",4);
        copper=mat("BA7246",3);cream=mat("CFB8A0",3);
        Box(mat("46474B",0),0,-.1f,0,22,.2f,22);
        Box(black,0,7.11f,0,22,.2f,22);
        for(int side=-1;side<=1;side+=2){
            Box(slate,0,3.5f,11.14f*side,22.4f,7,.28f);
            Box(black,11.13f*side,3.5f,0,.26f,7,22);
            for(int j=0;j<2;j++){
                float y=j==0?.125f:6.47f;
                Box(led,0,y,10.79f*side,21.6f,.029f,.03f);
                Box(led,10.79f*side,y,0,.03f,.029f,21.6f);
            }
            for(int j=0;j<12;j++){
                Box(black,side*(.91f*j+.46f),6.76f,0,.11f,.5f,22);
                Box(zinc,0,6.63f,side*(.91f*j+.4f),21.8f,.05f,.04f);
            }
            for(int j=0;j<19;j++){
                Box(oak,side*(10.8f-j*.127f),3.4f,10.83f,.084f,6.72f,.26f);
                Box(oak,10.82f*side,3.4f,10.7f-j*.141f,.19f,6.78f,.092f);
            }
            for(int j=0;j<8;j++){
                Box(zinc,side*9.2f,6.31f,j*2.8f-9.8f,.42f,.27f,.31f);
                Box(white,side*9.2f,6.166f,j*2.8f-9.8f,.32f,.026f,.2f);
            }
            Box(white,side*7.6f,6.46f,0,.069f,.055f,21.6f);
            Box(black,side*7.6f,6.61f,0,.21f,.25f,21.8f);
        }
        for(int i=0;i<168;i++)Box(oak,-10.8f+.129f*i,3.4f,-10.8f,.088f,6.74f,.24f);
        for(int j=0;j<2;j++){
            float side=j==1?1:-1;
            for(int i=0;i<29;i++)Box(oak,10.82f*side,3.4f,-10.68f+i*.129f,.24f,6.74f,.088f);
            for(int i=0;i<3;i++)Box(white,0,6.48f,side*(3.8f+2.8f*i),15.18f,.022f,.035f);
        }
        Stand(Rover.x,Rover.z,2.67f,.42f);Stand(Heli.x,Heli.z,1.45f,1.05f);
        // Front-facing main archive, east photographic wall, west screening area.
        Label("Plates/pano",P(0,3.22f,10.48f),16.28f,0,true);
        Label("04",P(-4.0f, .64f,10.15f),2.45f,0,true);
        Label("mars",P(-7.12f,3.38f,10.22f),3.33f,0,true);
        Label("hall",P(-1.25f,5.99f,10.16f),8.15f,0,true);
        Label("Plates/flight",P(-10.61f,3.47f,1.83f),8.14f,-90,true);
        Label("03",P(-10.5f,.7f,4.34f),2.84f,-90,true);
        Label("video",P(-10.51f,.7f,.1f),3.92f,-90,true);
        Label("mars",P(-10.4f,3.33f,-5.04f),3.5f,-90,true);
        Label("72",P(10.65f,5.3f,-.33f),6.88f,90,true);
        string[] tags={"tubes","rock","tracks","selfie"};
        for(int i=0;i<4;i++){
            Label("Plates/"+tags[i],P(10.61f,2.72f,5.94f-i*3.76f),3.41f,90,true);
            Label(tags[i],P(10.59f,1.05f,5.94f-i*3.76f),2.72f,90,true);
        }
        Label("Plates/selfie",P(3.2f,3.18f,-10.36f),8.37f,180,true);
        Label("jezero",P(-4.9f,5.27f,-10.37f),6.39f,180,true);
        string[] chronology={"viking","pathfinder","curiosity"};
        for(int f=0;f<3;f++) {
            var name=chronology[f];float x=-1.95f-f*3.23f;
            Label("Luna/"+name,P(x,2.88f,-10.4f),2.98f,180,true);
            Label("J"+name,P(x,.86f,-10.37f),2.85f,180,true);
        }
        Label("01",P(-3.13f,.77f,-1.1f),1.49f,10,true,-19);
        Label("02",P(4.2f,.71f,-2.07f),1.36f,-8,true,-10);
        Box(black,-3.13f,.36f,-1.03f,.13f,.7f,.19f);
        Globe();
        Disc(black,-6.56f,.31f,-4.92f,1.51f,.62f);
        Disc(ember,-6.56f,.59f,-4.92f,1.53f,.045f);
        Disc(mat("AC6041",7),-6.56f,.68f,-4.92f,1.57f,.12f);
        Loop(cream,-6.56f,.741f,-4.92f,1.49f,.01f,.003f,120);
        for(int k=0;k<72;k++){
            float a=5*k*Deg2Rad;
            Box(k%6==0?white:copper,-6.56f+Sin(a)*1.435f,.743f,-4.92f+Cos(a)*1.435f,.009f,.003f,k%6==0?.077f:.029f,k*5);
        }
        var rng=new System.Random(2021);
        for(int i=0;i<62;i++){
            float a=(float)rng.NextDouble()*PI*2;
            float r=.65f+(float)rng.NextDouble()*.62f;
            float w=.017f+.105f*Pow((float)rng.NextDouble(),3);
            Shape(PrimitiveType.Sphere,i%3==0?mat("845347",3):mat("7E4331",3),P(-6.56f+Sin(a)*r,.739f,-4.92f+Cos(a)*r),P(w,.73f*w,1.2f*w),a*Rad2Deg,31);
        }
        Loop(ember,-6.56f,.015f,-4.92f,1.76f,.023f,.023f);
        Label("EDL",P(-5.04f,.65f,-5.49f),1.29f,-65,true,-13);
        foreach(var entry in groups){
            var merged=new Mesh{name=entry.Key.name,indexFormat=IndexFormat.UInt32};
            merged.CombineMeshes(entry.Value.ToArray(),true,true);
            Draw(entry.Key.name,merged,entry.Key);
        }
        groups.Clear();
        RenderSettings.ambientMode=AmbientMode.Trilight;
        RenderSettings.ambientSkyColor=new Color(.65f,.72f,.8f);
        RenderSettings.ambientEquatorColor=new Color(.48f,.47f,.42f);
        RenderSettings.ambientGroundColor=new Color(.27f,.25f,.23f);
        Lamp("Softbox",P(53,-32,0),new Color(1,.92f,.83f),1.12f);
        Lamp("Fill",P(40,136,0),new Color(.73f,.86f,1),.38f);
    }
    void Lamp(string id,Vector3 r,Color color,float value){
        var l=new GameObject(id).AddComponent<Light>();l.transform.SetParent(house);
        l.type=LightType.Directional;l.transform.eulerAngles=r;l.color=color;l.intensity=value;
    }
}
