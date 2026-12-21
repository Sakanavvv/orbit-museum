using UnityEngine;
using System.Runtime.InteropServices;
using static UnityEngine.Mathf;

// Fixed, compressed stage in navigation units. Guidance and steering share one ship and camera.
// There is no orbit integration here. The period-driven time model belongs to Orrery.
public sealed class Cruise {
    #if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] static extern void FlightFrame(int target,int near,float range,float velocity,float x,float y,float z,int mode,int far,float progress);
    #endif
    public readonly GameObject root=new GameObject("Flight / Outbound");
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static readonly Vector3[] pos={
        V(-480,68,416),V(-305,43,443),V(-488,-12,17),Vector3.zero,V(67,10,129),
        V(339,32,131),V(678,168,1010),V(-335,89,1850),V(-2010,194,1390),V(945,-225,2290),
        V(3060,975,9250)};
    static readonly float[] radius={85,18,36,40,11,26,104,83,58,56};
    static readonly float[] axis={0,1,-4,-23.4f,7,25,3,-24,82,-27};
    static readonly float[] rates={.9f,1.35f,-.87f,1.24f,.19f,1.08f,2.57f,1.17f,-.83f,1.56f};
    readonly Transform[] body=new Transform[10], moons=new Transform[7];
    readonly Material[] materials=new Material[10];
    readonly Transform sky,corona,limb,saturn,uranus,flare,snow,dot;
    readonly Material drive;
    readonly Camera cam;
    readonly FarSkiff skiff;
    readonly Orrery atlas;
    static readonly int PowerID=Shader.PropertyToID("_Power"),LightID=Shader.PropertyToID("_Light");
    int target=4,input,mode; // 0 pilot, 1 guided, 2 look-back turn, 3 still
    bool firstPerson;
    float launchAge,yaw,pitch,bank,speed,thrust,timer,age,turnTime,duration,report,fov,zoom;
    Vector3 location,from,to,crest;
    Quaternion rotation,initial,view;
    bool Beyond => (location-pos[0]).sqrMagnitude>3600f*3600f;
    Transform Draw(string name,Mesh mesh,Material mat){
        var t=new GameObject(name).transform;t.SetParent(root.transform,false);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=mesh;
        var r=t.gameObject.AddComponent<MeshRenderer>();r.sharedMaterial=mat;
        r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;r.receiveShadows=false;
        return t;
    }
    static void Show(Transform t,bool on){if(t.gameObject.activeSelf!=on)t.gameObject.SetActive(on);}
    Transform Glow(string name,int kind,Color color){
        var m=new Material(Resources.Load<Shader>("Cosmos/Dust"));m.color=color;m.SetFloat("_Kind",kind);
        return Draw(name,atlas.Sprite,m);
    }
    // Camera-relative ice grains. Their travel is calculated in one vertex pass.
    static Mesh Stream(){
        const int n=430;
        var v=new Vector3[n*4];var uv=new Vector2[n*4];var tri=new int[n*6];
        var rng=new System.Random(1977);
        for(int j=0;j<n;j++){
            float angle=(float)rng.NextDouble()*2*PI, r=2.2f+15*(float)rng.NextDouble();
            Vector3 seed=V(r*Cos(angle),r*Sin(angle),(float)rng.NextDouble());
            int k=j*4;
            for(int i=0;i<4;i++){v[k+i]=seed;uv[k+i]=new Vector2(i%2,i/2);}
            int a=j*6;tri[a]=k;tri[a+1]=k+1;tri[a+2]=k+2;tri[a+3]=k+2;tri[a+4]=k+1;tri[a+5]=k+3;
        }
        var m=new Mesh{vertices=v,uv=uv,triangles=tri,bounds=new Bounds(Vector3.zero,Vector3.one*160)};
        m.UploadMeshData(true);return m;
    }
    public Cruise(Camera lens,Orrery source){
        atlas=source;cam=lens;
        sky=Draw("Milky Way",atlas.Globe,atlas.Background);sky.localScale=Vector3.one*22000;
        sky.rotation=Quaternion.Euler(8,42,-31);
        for(int i=0;i<10;i++){
            materials[i]=source.GetMaterial(i);
            body[i]=Draw("World "+i,atlas.Globe,materials[i]);body[i].position=pos[i];
        }
        var ring=new Material(Resources.Load<Shader>("Cosmos/Rings")){mainTexture=atlas.Map("saturnring")};
        saturn=Draw("Cassini division",Orrery.Grid(260,1,1.16f,2.34f),ring);saturn.position=pos[7];
        var ice=new Material(Resources.Load<Shader>("Cosmos/Dust")){color=new Color(.47f,.81f,.88f,.48f)};
        uranus=Draw("Epsilon",Orrery.Grid(228,1,1.955f,1.972f),ice);uranus.position=pos[8];
        for(int i=0;i<7;i++)moons[i]=Draw("Satellite",atlas.Globe,materials[4]);
        corona=Glow("Corona",2,new Color(1,.49f,.13f,1));
        flare=Glow("Anamorphic",3,new Color(1,.72f,.36f,.66f));
        limb=Glow("Blue limb",4,new Color(.16f,.48f,1,.76f));
        dot=Glow("Earthshine",3,new Color(.19f,.62f,1,.98f));
        drive=new Material(Resources.Load<Shader>("Flight/Stream"));
        snow=Draw("Motion",Stream(),drive);
        skiff=new FarSkiff(root.transform);
        Launch();
    }
    public void Resume(){
        for(int i=0;i<10;i++){
            Vector3 sun=(pos[0]-pos[i]).normalized;
            // A cool fill light keeps the terminator legible at the compressed distances.
            Vector3 light=(sun+V(-.33f,.58f,-.58f)).normalized;
            if(i==3)light=V(-.67f,.71f,-.145f);
            if(i==7)light=V(-.89f,.41f,-.24f);
            if(i==8)light=V(-.85f,.48f,.21f);
            if(i==9)light=V(-.9f,.37f,.18f);
            materials[i].SetVector(LightID,light);
        }
        input=0;report=0;
    }
    void Launch(){
        launchAge=thrust=0;location=V(43,16,-49);yaw=pitch=bank=speed=timer=0;input=0;
        mode=0;target=4;rotation=view=Quaternion.identity;firstPerson=false;zoom=0;fov=56;Resume();
    }
    void Manual(){
        if(mode==0)return;
        Vector3 forward=rotation*Vector3.forward;
        yaw=Atan2(forward.x,forward.z)*Rad2Deg;pitch=-Asin(Clamp(forward.y,-1,1))*Rad2Deg;
        speed=Clamp(speed,-35,120);mode=0;timer=0;
    }
    public void Helm(int mask){input=mask;if(mask!=0)Manual();}
    public void Drag(Vector2 d){
        if(d.sqrMagnitude<.01f)return;
        Manual();yaw+=d.x*.205f;pitch=Clamp(pitch+d.y*.205f,-88,88);bank=Clamp(bank-d.x*.38f,-38,38);
    }
    public void Zoom(float v){zoom=Clamp(zoom+v*.04f,-17,17);}
    public void SetTarget(int id){if(id<0||id>10)return;Manual();target=id;report=0;}
    public void Command(int command){
        switch(command){
            case 0:Manual();speed=0;input=0;break;
            case 1:Guide();break;
            case 2:Launch();break;
            case 3:
                if(!Beyond)return;
                initial=view;mode=2;input=0;speed=0;timer=0;target=3;bank=0;break;
            case 4:firstPerson=!firstPerson;break;
        }
        report=0;
    }
    void Guide(){
        from=location;initial=rotation;timer=0;input=0;bank=0;
        bool exit=target==10;
        var facing=V(-.59f,.31f,-.75f).normalized;
        if(!exit&&target>0){
            var sun=(pos[0]-pos[target]).normalized;
            facing=(sun+V(-.65f,.83f,-1.05f)).normalized;
            if(target==3)facing=V(-.73f,.32f,-.58f).normalized;
            if(target==4)facing=V(-.85f,.35f,-.44f).normalized;
            if(target==7)facing=V(-.36f,.55f,-.82f).normalized;
            if(target==8)facing=V(-.55f,.36f,-.8f).normalized;
        }
        float framing=(target==7?5.2f:target==8?4.5f:3.12f)*(cam.aspect<1?1.28f:1);
        to=exit?pos[10]:pos[target]+facing*(radius[target]*framing);
        float length=Vector3.Distance(from,to);
        duration=Clamp(3.2f+Sqrt(length)*.076f,3.2f,10);
        turnTime=1.1f;
        crest=Vector3.up*Min(540,Max(22,length*.29f));
        mode=1;
    }
    void TickGuide(float dt){
        timer+=dt;
        float t=Clamp01((timer-turnTime)/duration);
        float a=t*t*(3-2*t);
        Vector3 prev=location;
        location=Vector3.LerpUnclamped(from,to,a)+crest*(4*a*(1-a));
        var travel=to-from+crest*(4-8*a);
        Quaternion heading=Quaternion.LookRotation(travel.sqrMagnitude<.001f?Vector3.forward:travel);
        if(target<10){
            var aim=pos[target]-location;
            if(aim.sqrMagnitude>.01f)heading=Quaternion.Slerp(heading,Quaternion.LookRotation(aim),SmoothStep(0,1,InverseLerp(.59f,.98f,t)));
        }
        rotation=Quaternion.Slerp(initial,heading,SmoothStep(0,1,timer/turnTime));
        speed=(location-prev).magnitude/Max(.001f,dt);
        bank=-16*Sin(t*2*PI);
        if(t>=1){Manual();speed=0;bank=0;report=0;}
    }
    void TickPilot(float dt){
        int steer=((input>>3)&1)-((input>>2)&1);
        yaw+=steer*dt*73;
        pitch=Clamp(pitch+(((input>>5)&1)-((input>>4)&1))*dt*57,-88,88);
        bank=Lerp(bank,-steer*34,1-Exp(-4.5f*dt));
        rotation=Quaternion.Slerp(rotation,Quaternion.Euler(pitch,yaw,0),1-Exp(-8*dt));
        bool boost=(input&64)!=0;
        if((input&128)!=0)speed=MoveTowards(speed,0,dt*700);
        else if((input&2)!=0)speed=MoveTowards(speed,-34,dt*137);
        else if(boost||(input&1)!=0)speed=MoveTowards(speed,boost?420:83,dt*(boost?202:72));
        else speed=MoveTowards(speed,0,dt*(Abs(speed)>86?120:18));
        location+=rotation*Vector3.forward*(speed*dt);
        // Keep the ship inside the fixed far plane when flying beyond the epilogue.
        if(location.sqrMagnitude>16500f*16500f){
            Vector3 normal=location.normalized;
            location=normal*16500;
            if(Vector3.Dot(rotation*Vector3.forward,normal)*speed>0)speed=0;
        }
    }
    // A swept test keeps boost from jumping through the smallest moon at low frame rates.
    void Avoid(Vector3 last){
        for(int i=0;i<10;i++){
            Vector3 travel=location-last;
            var closest=last+travel*Clamp01(Vector3.Dot(pos[i]-last,travel)/Max(.0001f,travel.sqrMagnitude));
            float edge=radius[i]+7;
            if((closest-pos[i]).sqrMagnitude>=edge*edge)continue;
            var normal=(closest-pos[i]).normalized;
            if(normal.sqrMagnitude<.1f)normal=(last-pos[i]).normalized;
            if(mode==1){
                Vector3 delta=location-pos[i];if(delta.sqrMagnitude<edge*edge)location=pos[i]+(delta+Vector3.up*4).normalized*edge;
            }else{
                location=pos[i]+normal*edge+Vector3.ProjectOnPlane(location-closest,normal);
                speed*=.82f;
            }
        }
    }
    static void Face(Transform t,Vector3 point,float r,Quaternion q){
        t.SetPositionAndRotation(point,q);t.localScale=Vector3.one*r;
    }
    void Scenery(Vector3 eye,Quaternion q){
        sky.position=eye;
        float distance=(eye-pos[0]).magnitude;
        float outer=SmoothStep(1,.083f,InverseLerp(3130,6950,distance));
        for(int i=0;i<10;i++){
            float ratio=(eye-pos[i]).magnitude/radius[i];
            float r=radius[i]*Min(outer,SmoothStep(1,.21f,InverseLerp(6,17,ratio)));
            Quaternion spin=Quaternion.Euler(i==7?-22:0,0,axis[i])*Quaternion.Euler(0,rates[i]*age+(i==3?106:0),0);
            body[i].rotation=spin;body[i].localScale=Vector3.one*r;
            if(i==7)Face(saturn,pos[i],r,spin);
            if(i==8)Face(uranus,pos[i],r,spin);
        }
        for(int j=0;j<7;j++){
            int host=j<4?6:j<6?5:9;
            bool on=(eye-pos[host]).sqrMagnitude<1250*1250;
            Show(moons[j],on);if(!on)continue;
            float a=age*(.13f/(1+j%4))+j*2.37f;
            Vector3 off=V(Cos(a),Sin(a)*.18f,Sin(a))*radius[host]*(1.41f+(j%4)*.43f);
            Face(moons[j],pos[host]+off,radius[host]*(.046f+.006f*(j%4)),Quaternion.Euler(0,age,0));
            if(host==5)moons[j].localScale=V(2.23f,1.2f,1.51f);
        }
        Face(corona,pos[0],body[0].localScale.x*2.62f,q);
        Face(flare,pos[0]-(pos[0]-eye).normalized*body[0].localScale.x*1.075f,Max(body[0].localScale.x*3,distance*.014f),q);
        Face(limb,pos[3],body[3].localScale.x*1.415f,q);
        Show(dot,Beyond);
        if(Beyond)Face(dot,pos[3]+(eye-pos[3]).normalized*radius[3]*outer,(eye-pos[3]).magnitude*.009f,q);
    }
    public void Tick(float dt){
        age+=dt;Vector3 last=location;
        if(mode==0)TickPilot(dt);
        else if(mode==1)TickGuide(dt);
        else if(mode==2){
            timer+=dt;
            rotation=Quaternion.Slerp(initial,Quaternion.LookRotation(pos[3]-location),SmoothStep(0,1,timer/4.4f));
            if(timer>=4.4f){mode=3;report=0;}
        }
        Avoid(last);
        bool looking=mode>=2;
        thrust=Lerp(thrust,Clamp01(Abs(speed)*.007f),1-Exp(-4*dt));
        skiff.Power(thrust,dt);
        Show(skiff.root,!looking&&!firstPerson);
        skiff.root.SetPositionAndRotation(location+Vector3.up*(.038f*Sin(age*1.6f)),rotation*Quaternion.Euler(0,0,bank));
        view=looking?rotation:Quaternion.Slerp(view,rotation,1-Exp(-7.5f*dt));
        bool compact=cam.aspect<1;
        launchAge+=dt;
        float pull=compact?1.53f:1f;
        fov=Lerp(fov,looking?41:(compact?69:55)+thrust*14+zoom,1-Exp(-4*dt));
        Vector3 eye=location;
        if(!firstPerson&&!looking)eye+=view*V(0,(3.02f+1.1f*Exp(-launchAge))*pull,-(10.75f+thrust+4.1f*Exp(-launchAge))*pull);
        for(int i=0;i<10;i++){
            Vector3 d=eye-pos[i];float margin=radius[i]+1;
            if(d.sqrMagnitude<margin*margin)eye=pos[i]+d.normalized*margin;
        }
        Quaternion q=view*Quaternion.Euler(looking||firstPerson?0:5.45f,0,bank*.14f);
        cam.fieldOfView=fov;cam.farClipPlane=30000;cam.nearClipPlane=.33f;cam.transform.SetPositionAndRotation(eye,q);
        Scenery(eye,q);snow.SetPositionAndRotation(eye,q);drive.SetFloat(PowerID,thrust);
        Show(snow,thrust>.035f);
        report-=dt;if(report>0)return;report=.063f;
        int near=-1;float nearest=999;
        for(int i=0;i<10;i++){
            float r=Vector3.Distance(location,pos[i])/radius[i];
            if(r>=(i==7||i==8?7.3f:4.7f))continue;
            if(i==target){near=i;break;}
            float gap=(r-1)*radius[i];
            if(gap<nearest){nearest=gap;near=i;}
        }
        Vector3 vp=cam.WorldToViewportPoint(pos[target]);
        float remaining=Vector3.Distance(location,pos[target])-(target<10?radius[target]:0);
        #if UNITY_WEBGL && !UNITY_EDITOR
        FlightFrame(target,near,remaining,speed,vp.x,1-vp.y,vp.z,mode,Beyond?1:0,mode==1?Clamp01(timer/(turnTime+duration)):0);
        #endif
    }
}
