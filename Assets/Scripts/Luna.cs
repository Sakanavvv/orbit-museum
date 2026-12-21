using UnityEngine;
using UnityEngine.Rendering;
using static UnityEngine.Mathf;
public sealed partial class Hall {
    public static Vector3 LM=P(-3.8f,.414f,1), LRV=P(6.8f,.717f,-1), Moon=P(6,7.2f,10);
    public const float Radius=3.7f;
    Material Silver(string hex,int kind){
        ColorUtility.TryParseHtmlString("#"+hex,out var c);
        var m=new Material(Resources.Load<Shader>("Luna/LunarHall")){name="Luna "+hex,color=c};m.SetFloat("_Kind",kind);return m;
    }
    // Local -Z is longitude zero, east points right. Mesh UV and landing pins share this projection.
    public static Vector3 Surface(float lon,float lat) {
        float t=lon*Deg2Rad,a=lat*Deg2Rad;
        return P(Sin(t)*Cos(a),Sin(a),-Cos(t)*Cos(a));
    }
    void LunarGlobe(){
        const int nx=160,ny=80;
        var pos=new Vector3[(nx+1)*(ny+1)];var uv=new Vector2[pos.Length];
        var idx=new int[6*nx*ny];int k=0;
        for(int j=0;j<=ny;j++)for(int i=0;i<=nx;i++){
            int a=j*(nx+1)+i,b=a+nx+1;
            var t=uv[a]=new Vector2((float)i/nx,(float)j/ny);
            pos[a]=Surface(t.x*360-180,t.y*180-90);
            if(i==nx||j==ny)continue;
            idx[k++]=a;idx[k++]=b;idx[k++]=a+1;
            idx[k++]=a+1;idx[k++]=b;idx[k++]=b+1;
        }
        var mesh=new Mesh{vertices=pos,normals=pos,uv=uv,triangles=idx};
        var m=new Material(Resources.Load<Shader>("Luna/MoonSurface"));
        m.mainTexture=Encoded("Luna/albedo");m.SetTexture("_Bump",Encoded("Luna/elevation"));
        planet=Draw("Moon / LROC + LOLA",mesh,m).transform;planet.position=Moon;planet.localScale=Vector3.one*Radius;
    }
    void Pad(Vector3 c,float r){
        float x=c.x,z=c.z,h=c.y-.011f;
        Disc(black,x,h*.46f,z,r-.21f,h*.91f);
        Disc(led,x,h-.13f,z,r-.06f,.052f);
        Disc(zinc,x,h-.064f,z,r,.088f);
        Disc(cream,x,h-.01f,z,r-.034f,.041f);
        Loop(white,x,h+.011f,z,r-.18f,.022f,.008f);
        Loop(led,x,.01f,z,r+.33f,.026f,.012f);
        Loop(zinc,x,.01f,z,r+.58f,.02f,.01f);
        for(int j=0;j<120;j++){float a=j*3*Deg2Rad;
            Box(j%10==0?ember:zinc,x+Sin(a)*(r-.29f),h+.016f,z+Cos(a)*(r-.29f),.018f,.009f,j%10==0?.21f:.079f,j*3);}
    }
    void Luna(){
        house=new GameObject("Luna / Tranquility Hall").transform;
        slate=Silver("0D1926",1);black=Silver("0A101B",3);zinc=Silver("69788D",3);
        white=mat("F2F7FF",4);led=mat("83DFFF",4);ember=mat("F6B867",4);
        cream=Silver("96A4B3",2);
        Box(Silver("273748",0),0,-.121f,0,36,.24f,36);
        Box(Silver("020717",5),0,14.3f,0,37,.4f,37);
        // Cantilever ribs support the open planetarium skylight.
        for(int n=0;n<4;n++){
            float a=n*90;Quaternion r=Quaternion.Euler(0,a,0);
            void Beam(Material m,float x,float y,float z,float w,float h,float d){
                Shape(PrimitiveType.Cube,m,r*P(x,y,z),P(w,h,d),a);
            }
            Beam(slate,0,7,18.2f,36.5f,14,.4f);
            Beam(led,0,.17f,17.65f,35.3f,.038f,.055f);
            Beam(led,0,11.72f,17.59f,35.24f,.052f,.1f);
            Beam(black,0,12.3f,17.57f,36,.94f,.46f);
            for(int i=-8;i<=8;i++){
                Beam(black,i*2,6.25f,17.83f,.12f,12.5f,.41f);
                if(i%2==0){
                    Beam(zinc,i*2,6.32f,17.54f,.19f,12.55f,.48f);
                    Beam(led,i*2-.1f,6.32f,17.29f,.022f,11.82f,.068f);
                }
            }
            for(int s=-1;s<=1;s+=2)for(int i=0;i<14;i++)
                Beam(zinc,s*(14+i*.252f),5.9f,17.15f,.076f,11.45f,.44f);
        }
        for(int i=0;i<48;i++){
            float a=7.5f*i*Deg2Rad;
            Box(black,Sin(a)*15.05f,12.34f,Cos(a)*15.05f,.34f,.69f,15,7.5f*i);
            Box(i%2==1?zinc:led,Sin(a)*14.47f,11.98f,Cos(a)*14.47f,.042f,.023f,5.71f,7.5f*i);
        }
        for(int i=0;i<2;i++){
            float r=i==0?7.45f:11.5f;Loop(zinc,0,12.2f,0,r,.48f,.6f,144);
            Loop(white,0,11.894f,0,r,.24f,.04f,144);
            Loop(led,0,12.24f,0,r-.26f,.046f,.08f,144);
        }
        Pad(LM,5.5f);Pad(LRV,2.67f);
        Loop(zinc,6,.01f,10,3.65f,.053f,.023f);
        Loop(led,6,.021f,10,3.39f,.033f,.017f);
        Label("L1",P(-6.59f,1.04f,-3.68f),2.12f,11,true,-10);
        Box(zinc,-6.57f,.48f,-3.61f,.18f,.94f,.16f);
        Label("L2",P(8.62f,.98f,-2.99f),1.94f,-31,true,-14);
        Box(zinc,8.59f,.54f,-2.93f,.18f,.98f,.16f);
        Label("L3",P(6,1.32f,16.67f),3.02f,0,true);
        Label("Luna/pano",P(1.59f,4.97f,16.99f),23.99f,0,true);
        Label("Apollo",P(-2.18f,9.88f,16.99f),15.65f,0,true);
        Label("Luna",P(-12.24f,5.75f,16.64f),5.9f,0,true);
        Label("Luna/boot",P(-16.78f,5.7f,2),10.7f,-90,true);
        Label("First",P(-16.67f,1.14f,2),10.69f,-90,true);
        Label("Luna/lm",P(-16.78f,5.15f,-9.19f),8.01f,-90,true);
        Label("Luna/rover",P(-16.78f,5.1f,11.82f),7.62f,-90,true);
        Label("Luna/earthrise",P(16.78f,6.22f,2.6f),9.42f,90,true);
        Label("Earth",P(16.67f,1.02f,2.6f),9.62f,90,true);
        Label("Luna/apollo17",P(16.78f,5.43f,-8.57f),11.34f,90,true);
        Label("Luna",P(16.78f,5.6f,11.34f),4.28f,90,true);
        Label("Luna/pano",P(0,5.66f,-16.76f),28f,180,true);
        Label("Apollo",P(0,10.2f,-16.6f),14.28f,180,true);
        LunarGlobe();
        foreach(var entry in groups){
            var batch=new Mesh{name=entry.Key.name,indexFormat=IndexFormat.UInt32};
            batch.CombineMeshes(entry.Value.ToArray(),true,true);Draw(entry.Key.name,batch,entry.Key);
        }
        groups.Clear();
        Lamp("Daylight",P(53,-32,0),new Color(.87f,.93f,1),1.17f);
        Lamp("Rim",P(37,136,0),new Color(1,.83f,.62f),.4f);
    }
}
