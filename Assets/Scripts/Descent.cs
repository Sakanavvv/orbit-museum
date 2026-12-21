using UnityEngine;
using static UnityEngine.Mathf;
// A mechanical cutaway. Five poses, not an attempt to infer a flight path.
public sealed class Descent {
    public static readonly Vector3 Table = new Vector3(-6.56f,.74f,-4.92f);
    Transform mount,bus,load,cables,shield,canopy,jets;
    int stage=3; float t=3,speed;
    // Follow the selected piece of hardware while keeping manual zoom available.
    float Landing => SmoothStep(0,1,InverseLerp(3.35f,4,t));
    float Chute => SmoothStep(0,1,1-Abs(t-1));
    float Entry => SmoothStep(1,0,Clamp01(t));
    float Burn => SmoothStep(0,1,1-Abs(t-2));
    public float Centre => 1.56f+.92f*Chute+1.22f*Entry+.66f*Burn-1.22f*Landing;
    public float Range => .70f+.27f*Chute-.20f*Entry-.09f*Burn-.36f*Landing;
    public float Tilt => 11*Landing;
    Transform Group(string name,Transform root){
        var item=new GameObject(name).transform;item.SetParent(root,false);return item;
    }
    Transform Model(PrimitiveType kind,Transform root,Material material,float x,float y,float z,float w,float h,float d){
        var go=GameObject.CreatePrimitive(kind);Object.Destroy(go.GetComponent<Collider>());
        go.GetComponent<MeshRenderer>().sharedMaterial=material;
        var tr=go.transform;tr.SetParent(root,false);tr.localPosition=new Vector3(x,y,z);
        tr.localScale=new Vector3(w,h,d);return tr;
    }
    // Construct curved panels with a central vent and an open band around the skirt.
    void Parachute(Material red,Material white,Material line){
        const int segments=24,cols=7,rows=13;
        var vertices=new System.Collections.Generic.List<Vector3>();
        var faces=new[]{new System.Collections.Generic.List<int>(),new System.Collections.Generic.List<int>()};
        for(int j=0;j<segments;j++){
            for(int row=0;row<rows;row++){
                float a=.117f+Min(1,row/10f)*1.4f;
                float h=.80f*Cos(a)-.18f-Max(0,row-10)*.111f;
                for(int u=0;u<cols;u++){
                    float v=u/(cols-1f),th=(j+v)*2*PI/segments;
                    float r=Sin(a)*(1.08f+.052f*Sin(PI*v))-.025f*Max(0,row-10);
                    int p=vertices.Count;
                    vertices.Add(new Vector3(Cos(th)*r,h,Sin(th)*r));
                    if(row>0&&row!=11&&u>0){
                        int colour=row<3||row==12?(j%4<2?0:1):(j/2%2);
                        faces[colour].AddRange(new[]{p-cols-1,p-cols,p,p-cols-1,p,p-1});
                    }
                }
            }
            float t=2*PI*j/segments;
            var start=new Vector3(Cos(t)*1.038f,-.175f,Sin(t)*1.038f);
            var end=new Vector3(Cos(t)*.27f,-1.91f,Sin(t)*.27f);
            Vector3 middle=(start+end)*.5f;
            var tr=Model(PrimitiveType.Cube,canopy,line,middle.x,middle.y,middle.z,.007f,(start-end).magnitude,.007f);
            tr.localRotation=Quaternion.FromToRotation(Vector3.up,start-end);
        }
        var m=new Mesh{name="Radial panels",vertices=vertices.ToArray(),subMeshCount=2};
        for(int i=0;i<2;i++)m.SetTriangles(faces[i],i);
        m.RecalculateNormals();m.RecalculateBounds();
        var surface=Group("Disk gap band",canopy).gameObject;
        surface.AddComponent<MeshFilter>().sharedMesh=m;
        surface.AddComponent<MeshRenderer>().sharedMaterials=new[]{red,white};
    }
    public Descent(Transform root,Transform rover){
        mount=Group("Perseverance / Entry, descent and landing",root);
        mount.localPosition=Table;mount.localEulerAngles=Vector3.up*(-55);
        bus=Group("Propulsive descent",mount);
        jets=Group("Engines",bus);
        var mt=Resources.Load<Shader>("Atelier");
        Material Finish(string hex,int kind=3){ColorUtility.TryParseHtmlString("#"+hex,out var c);
            var m=new Material(mt){color=c};m.SetFloat("_Kind",kind);return m;}
        var brass=Finish("EDA044");var aluminium=Finish("BABDC1");var graphite=Finish("3F4448");
        var orange=Finish("F14F29",4);var ivory=Finish("FFF5DD",4);var flames=Finish("FFCD72",4);
        Transform Box(Transform g,Material m,float x,float y,float z,float w,float h,float d){
            return Model(PrimitiveType.Cube,g,m,x,y,z,w,h,d);}
        Transform Disk(Transform g,Material m,float x,float y,float z,float r,float h){
            return Model(PrimitiveType.Cylinder,g,m,x,y,z,2*r,h*.5f,2*r);}
        Box(bus,aluminium,0,0,0,.86f,.13f,.7f);Disk(bus,brass,0,.14f,0,.31f,.15f);
        for(int a=0;a<4;a++){
            float x=(a<2?-1:1)*.5f,z=(a%2==0?-1:1)*.31f;
            Box(bus,brass,x,.01f,z,.29f,.18f,.28f);
            Disk(bus,graphite,x,.14f,z,.08f,.12f);
            for(int j=-1;j<=1;j+=2){
                Disk(bus,graphite,x,-.142f,z+j*.076f,.061f,.13f);
                Disk(jets,flames,x,-.307f,z+j*.076f,.036f,.21f);
            }
        }
        load=Object.Instantiate(rover,mount,false);load.name="Rover at 25 percent scale";
        load.localPosition=Vector3.zero;load.localScale=Vector3.one*.25f;
        cables=Group("Suspension",mount);
        for(int i=0;i<3;i++){
            float s=i*2*PI/3;Box(cables,ivory,.27f*Sin(s),.5f,.25f*Cos(s),.009f,1,.009f);
        }
        shield=Group("Aeroshell",mount);
        Disk(shield,aluminium,0,0,0,.79f,.24f);
        Model(PrimitiveType.Sphere,shield,graphite,0,-.09f,0,1.57f,.52f,1.57f);
        Model(PrimitiveType.Sphere,shield,brass,0,.105f,0,1.57f,.82f,1.57f);
        canopy=Group("Canopy",mount);
        Parachute(Finish("FD4929"),Finish("FFF9EB"),ivory);
        Disk(shield,graphite,0,.09f,0,.802f,.031f);
        Disk(shield,ivory,0,-.09f,0,.796f,.033f);
        Disk(shield,aluminium,0,.488f,0,.204f,.052f);
        Disk(shield,graphite,0,.518f,0,.154f,.025f);
        for(int i=0;i<18;i++){
            float a=i*PI/9;
            Disk(shield,graphite,.784f*Cos(a),0,.784f*Sin(a),.019f,.124f);
        }
        Apply();
    }
    public void Set(int i){stage=Clamp(i,0,4);}
    public void Tick(float dt){
        if(Abs(t-stage)<.0005f){if(t!=stage){t=stage;Apply();}return;}
        t=SmoothDamp(t,stage,ref speed,.27f,4,dt);Apply();
    }
    void Apply(){
        bool covered=t<1.5f;
        shield.gameObject.SetActive(covered);canopy.gameObject.SetActive(t>.48f&&covered);
        shield.localPosition=Vector3.up*(2.84f-.81f*t);
        canopy.localPosition=shield.localPosition+Vector3.up*2.32f;
        canopy.localScale=Vector3.one*SmoothStep(.04f,1,InverseLerp(.49f,1,t));
        bus.gameObject.SetActive(!covered&&t<3.92f);load.gameObject.SetActive(!covered);
        float drop=SmoothStep(0,1,InverseLerp(2,3,t)),done=SmoothStep(0,1,InverseLerp(3,3.7f,t));
        float altitude=1.96f-1.51f*drop-.45f*done;
        load.localPosition=Vector3.up*(altitude+.006f);
        bus.localPosition=new Vector3(1.4f*Max(0,t-3.7f),altitude+.63f+drop*1.31f+6*Max(0,t-3.7f),0);
        cables.gameObject.SetActive(t>=2&&t<3.7f);
        cables.localPosition=Vector3.up*(altitude+.27f);
        cables.localScale=new Vector3(1,.36f+1.31f*drop,1);
    }
}
