using UnityEngine;
using System.Runtime.InteropServices;
using System.Globalization;
using static UnityEngine.Mathf;
[RequireComponent(typeof(Camera))]
public class Gallery:MonoBehaviour {
    #if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")]static extern void MuseumPin(int id,float x,float y,float depth);
    [DllImport("__Internal")]static extern void MuseumPosition(float x,float z,float height,float direction,int focus);
    #endif
    Camera lens;
    Orrery cosmos;
    bool space,flying,visiting;
    Cruise pilot;
    PlanetHall pavilion;
    float sampleAt,poseAt;
    #if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")]static extern void FlightMemory(int collections,float heap,float used);
    #endif
    public void Helm(int v){if(flying)pilot.Helm(v);}
    public void Navigate(int id){if(flying)pilot.SetTarget(id);}
    public void Command(int id){if(flying)pilot.Command(id);}
    public void Operate(int id){if(visiting)pavilion.Action(id);}
    public void Scene(int id){cosmos?.Select(id);}
    public void Rate(float value){if(cosmos!=null){if(value<0)cosmos.days=0;else cosmos.speed=value;}}
    public void Flip(int mode){if(cosmos!=null)cosmos.flipped=mode==1;}
    void Project(int id,float x,float y,float radius){
        #if UNITY_WEBGL && !UNITY_EDITOR
        MuseumPin(id,x,y,radius);
        #endif
    }
    Hall mars,moon;
    Transform lm,ascent,lrv,dish;
    Transform[] wheels;
    Descent descent;
    bool lunar,drive,split;
    float lift,phase;
    Quaternion earthside=Quaternion.identity;
    Vector3 landing=Vector3.back;
    Vector3[] sites=new Vector3[6];
    Transform drone,topRotor,lowerRotor,rover;
    float height,requested,drift,spin,heading=0,pitch=0,dist,orbit,orbitTilt,rotateSpeed;
    int focus=0;
    bool compact;
    Vector2 stick;
    Vector3 person, target;
    Vector3 lobby=new Vector3(.46f,1.87f,-7.47f);
    static Vector3 P(float x,float y,float z)=>new Vector3(x,y,z);
    void Awake(){
        #if UNITY_WEBGL && !UNITY_EDITOR
        WebGLInput.captureAllKeyboardInput=false;
        #endif
        QualitySettings.antiAliasing=2;
        Application.targetFrameRate=60;
        lens=GetComponent<Camera>();lens.nearClipPlane=.045f;lens.farClipPlane=72;
        lens.clearFlags=CameraClearFlags.SolidColor;lens.backgroundColor=new Color(.07f,.08f,.1f);
        compact=lens.aspect<1.09f;
        SetHall(2);
    }
    public void SetHall(int mode){
        space=mode==2;flying=mode==3;visiting=mode>=10;
        stick=Vector2.zero;
        if(cosmos==null)cosmos=new Orrery(lens,Project);
        cosmos.root.SetActive(space);
        if(pilot!=null)pilot.root.SetActive(flying);
        if(pavilion!=null)pavilion.root.SetActive(visiting);
        if(moon!=null)moon.house.gameObject.SetActive(mode==1);
        if(mars!=null)mars.house.gameObject.SetActive(mode==0);
        if(space)return;
        if(flying){
            if(pilot==null)pilot=new Cruise(lens,cosmos);
            pilot.Resume();return;
        }
        lens.farClipPlane=72;lens.nearClipPlane=.045f;
        if(visiting){
            if(pavilion==null)pavilion=new PlanetHall(lens,Project,cosmos.GetMaterial);
            pavilion.Open(mode-10);focus=0;return;
        }
        lunar=mode==1;
        if(lunar && moon==null){
            moon=new Hall(true);
            lm=ExhibitLoader.Create("lm").transform;
            lm.SetParent(moon.house,false);lm.position=Hall.LM;lm.localEulerAngles=P(0,150,0);
            ascent=lm.Find("Ascent");
            lrv=ExhibitLoader.Create("lrv").transform;
            lrv.SetParent(moon.house,false);lrv.position=Hall.LRV;lrv.localEulerAngles=P(0,215,0);
            dish=lrv.Find("Dish");
            wheels=new[]{lrv.Find("WheelFL"),lrv.Find("WheelFR"),lrv.Find("WheelRL"),lrv.Find("WheelRR")};
        }
        if(!lunar && mars==null)CreateMars();
        if(mars!=null)mars.house.gameObject.SetActive(!lunar);
        if(moon!=null)moon.house.gameObject.SetActive(lunar);
        Focus(0);
    }
    void CreateMars(){
        mars=new Hall();
        rover=ExhibitLoader.Create("rover").transform;rover.position=Hall.Rover;
        rover.localEulerAngles=P(0,146,0);
        drone=ExhibitLoader.Create("heli").transform;drone.localEulerAngles=P(0,149,0);
        drone.position=Hall.Heli;
        topRotor=drone.Find("RotorTop");lowerRotor=drone.Find("RotorBottom");
        rover.SetParent(mars.house);drone.SetParent(mars.house);
        descent=new Descent(mars.house,rover);
    }
    public void Stage(int step){if(!lunar)descent.Set(step);}
    public void Separate(int yes){split=yes==1;}
    public void Drive(int yes){drive=yes==1;}
    public void Sites(string coordinates){
        var a=coordinates.Split('|');
        for(int i=0;i<a.Length&&i<6;i++){var p=Pair(a[i]);sites[i]=Hall.Surface(p.x,p.y);}
    }
    public void Land(string coordinates){
        Vector2 p=Pair(coordinates);
        landing=Hall.Surface(p.x,p.y);
        earthside=Quaternion.Euler(-p.y,0,0)*Quaternion.Euler(0,p.x,0);
    }
    // The flight log contains only maxima. This is a scale, never an estimated flight path.
    public void Altitude(float meters){requested=Clamp(meters,0,24)*.05f;}
    public void Focus(int id){
        stick=Vector2.zero;
        if(visiting){focus=Max(0,id);pavilion.Focus(id);return;}
        drive=split=false;earthside=Quaternion.identity;
        if(id==-1){ // Close a detail view at a safe standing point facing the exhibit.
            if(focus>0) {
                if(lunar){
                    var d=Quaternion.Euler(0,orbit,0)*Vector3.back;
                    person=focus==1?Hall.LM+d*8.8f:focus==2?Hall.LRV+d*4.8f:focus==3?P(6,0,-.6f):P(-9.95f,0,2);
                    person.y=1.83f;heading=focus==4?-90:orbit;pitch=focus==1?-11:focus==3?-26:focus==4?-18:0;
                    Bound();
                } else if(focus==5){
                    person=P(-2.6f,1.8f,-7.7f);heading=-55;pitch=-6;Bound();
                }else if(focus<=2){
                    var centre=focus==1?Hall.Rover:Hall.Heli;
                    var d=Quaternion.Euler(0,orbit,0)*Vector3.back;
                    person=centre+d*(focus==1?4:2.55f);person.y=1.63f;
                    heading=orbit;pitch=focus==1?3:0;
                    Bound();
                } else {person=transform.position;person.y=1.73f;heading=focus==3?-90:0;pitch=-9; Bound();}
            }
            focus=0;return;
        }
        headingExtra=pitchExtra=0;focus=id; orbitTilt=id==1?14:9;orbit=0;
        if(lunar){
            switch(id){
                case 0:person=P(.1f,2.44f,-13.68f);heading=compact?-9:0;pitch=-6;break;
                case 1:dist=15.1f;orbitTilt=8;break;
                case 2:dist=5.55f;orbitTilt=13;break;
                case 3:dist=11.4f;orbitTilt=0;break;
                case 4:person=P(-8.52f,5.16f,2);break;
            }
            return;
        }
        switch(id){
            case 5:dist=7.8f;orbit=-54;orbitTilt=9;break;
            case 0:person=lobby;heading=compact?-13:0;pitch=-3;break;
            case 1:dist=5.66f;break;
            case 2:dist=3.07f;orbit=-17;orbitTilt=13;break;
            case 3:person=P(-3.61f,2.65f,1.83f);break;
            case 4:person=P(.7f,2.24f,3.2f);break;
        }
    }
    public void Walk(int v){stick=new Vector2(v/3-1,v%3-1);if(visiting)pavilion.Move(stick);}
    static Vector2 Pair(string s){
        string[] f=s.Split(',');
        return new Vector2(float.Parse(f[0],CultureInfo.InvariantCulture),float.Parse(f[1],CultureInfo.InvariantCulture));
    }
    public void Nudge(int pair){Drag(new Vector2(pair/4096-2048,pair%4096-2048)*.25f);}
    void Drag(Vector2 d){
        if(flying){pilot.Drag(d);return;}
        if(visiting){pavilion.Drag(d);return;}
        if(space){cosmos.Drag(d);return;}
        if(lunar&&focus==3){
            earthside=Quaternion.Euler(d.y*.24f,-d.x*.24f,0)*earthside;
        }else if(focus==1||focus==2||focus==5){orbit+=d.x*.31f;orbitTilt=Clamp(orbitTilt+d.y*.25f,-3,53);}
        else if(focus>2){headingExtra=Clamp(headingExtra-d.x*.11f,-39,39);pitchExtra=Clamp(pitchExtra-d.y*.11f,-24,24);}
        else {heading-=d.x*.16f;pitch=Clamp(pitch-d.y*.16f,-67,63);}
    }
    public void Zoom(float v){
        if(flying){pilot.Zoom(v);return;}
        if(visiting){pavilion.Zoom(v);return;}
        if(space){cosmos.Zoom(v);return;}
        if(lunar){
            if(focus==1)dist=Clamp(dist+.012f*v,5.7f,16);
            if(focus==2)dist=Clamp(dist+.005f*v,1.95f,7.3f);
            if(focus==3)dist=Clamp(dist+.011f*v,4.6f,13);
        }else if(focus==5)dist=Clamp(dist+.004f*v,3.2f,8.5f);
        else if(focus==1||focus==2)dist=focus==1?Clamp(dist+v*.005f,2.55f,6.1f):Clamp(dist+v*.0025f,1.12f,3.15f);
    }
    void Bound(){
        if(lunar){
            person.x=Clamp(person.x,-16.12f,16.12f);person.z=Clamp(person.z,-16.1f,16.1f);
            Repel(Hall.LM,5.95f);Repel(Hall.LRV,3.03f);return;
        }
        Repel(Descent.Table,1.92f);
        person.x=Clamp(person.x,-10.05f,10.05f);person.z=Clamp(person.z,-9.9f,9.8f);
        Repel(Hall.Rover,3.03f);Repel(Hall.Heli,1.84f);
    }
    void Repel(Vector3 c,float r){
        Vector3 d=person-c;d.y=0;
        if(d.magnitude<r)person+=d.normalized*(r-d.magnitude);
    }
    void Update(){
        float dt=Min(Time.unscaledDeltaTime,.065f);
        #if UNITY_WEBGL && !UNITY_EDITOR
        if(Time.unscaledTime>=sampleAt){
            sampleAt=Time.unscaledTime+1;
            FlightMemory(System.GC.CollectionCount(0),UnityEngine.Profiling.Profiler.GetMonoHeapSizeLong()/1048576f,UnityEngine.Profiling.Profiler.GetMonoUsedSizeLong()/1048576f);
        }
        #else
        if(Input.GetKeyDown(KeyCode.BackQuote))SetHall(2);
        if(Input.GetKeyDown(KeyCode.F))SetHall(3);
        if(Input.GetKeyDown(KeyCode.P))SetHall(17);
        if(flying){
            int mask=(Input.GetKey(KeyCode.W)?1:0)|(Input.GetKey(KeyCode.S)?2:0)|(Input.GetKey(KeyCode.A)?4:0)|(Input.GetKey(KeyCode.D)?8:0)|(Input.GetKey(KeyCode.UpArrow)?16:0)|(Input.GetKey(KeyCode.DownArrow)?32:0)|(Input.GetKey(KeyCode.LeftShift)?64:0)|(Input.GetKey(KeyCode.Space)?128:0);
            Helm(mask);
            for(int k=0;k<10;k++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha0+k)))Navigate(k);
            if(Input.GetKeyDown(KeyCode.X))Navigate(10);
            if(Input.GetKeyDown(KeyCode.G))Command(1);
            if(Input.GetKeyDown(KeyCode.R))Command(3);
            if(Input.GetMouseButton(0))Drag(new Vector2(Input.GetAxisRaw("Mouse X")*7,-Input.GetAxisRaw("Mouse Y")*7));
            pilot.Tick(dt);return;
        }
        if(visiting){
            pavilion.Move(new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical")));
            for(int k=0;k<4;k++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha0+k)))Focus(k);
            if(Input.GetMouseButton(0))Drag(new Vector2(Input.GetAxisRaw("Mouse X")*7,-Input.GetAxisRaw("Mouse Y")*7));
            Zoom(-Input.mouseScrollDelta.y*60);pavilion.Tick(dt);return;
        }
        if(space){
            if(Input.GetKeyDown(KeyCode.Tab))SetHall(1);
            if(Input.GetKeyDown(KeyCode.Escape))Scene(-1);
            if(Input.GetKeyDown(KeyCode.Space))Rate(cosmos.speed==0?30:0);
            for(int k=0;k<10;k++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha0+k)))Scene(k);
            if(Input.GetMouseButton(0))cosmos.Drag(new Vector2(Input.GetAxisRaw("Mouse X")*7,-Input.GetAxisRaw("Mouse Y")*7));
            Zoom(-Input.mouseScrollDelta.y*60);
        }else{
        if(Input.GetKeyDown(KeyCode.Escape))Focus(-1);
        if(Input.GetKeyDown(KeyCode.Tab))SetHall(lunar?0:2);
        if(Input.GetKeyDown(KeyCode.Space)){if(lunar&&focus==1)split=!split;if(lunar&&focus==2)drive=!drive;}
        for(int k=0;k<(lunar?5:6);k++)if(Input.GetKeyDown((KeyCode)((int)KeyCode.Alpha0+k)))Focus(k);
        if(Input.GetMouseButton(0))Drag(new Vector2(Input.GetAxisRaw("Mouse X")*7,-Input.GetAxisRaw("Mouse Y")*7));
        stick=new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical"));
        Zoom(-Input.mouseScrollDelta.y*60);
        }
        #endif
        if(flying){pilot.Tick(dt);return;}
        if(visiting){
            pavilion.Tick(dt);
            #if UNITY_WEBGL && !UNITY_EDITOR
            if(Time.unscaledTime>=poseAt){poseAt=Time.unscaledTime+.12f;MuseumPosition(transform.position.x,transform.position.z,0,transform.eulerAngles.y,focus);}
            #endif
            return;
        }
        if(space){
            cosmos.Update(dt);
            #if UNITY_WEBGL && !UNITY_EDITOR
            if(Time.unscaledTime>=poseAt){poseAt=Time.unscaledTime+.09f;MuseumPosition((float)cosmos.days,0,0,0,100+cosmos.shot);}
            #endif
            return;
        }
        compact=lens.aspect<1.09f;
        if(lunar){
            lift=MoveTowards(lift,focus==1&&split?1:0,dt*.67f);
            if(ascent)ascent.localPosition=Vector3.up*SmoothStep(0,2.38f,lift);
            if(drive&&focus==2){
                phase+=dt;
                foreach(var w in wheels)if(w)w.Rotate(136*dt,0,0);
                if(dish)dish.localEulerAngles=P(0,Sin(phase*1.12f)*43,0);
            }
            moon.planet.rotation=Quaternion.Slerp(moon.planet.rotation,earthside,1-Exp(-7*dt));
        }else {
        descent.Tick(dt);
        height=SmoothDamp(height,focus==2?requested:0,ref drift,.28f,3,dt);
        drone.position=Hall.Heli+Vector3.up*height;
        rotateSpeed=MoveTowards(rotateSpeed,focus==2&&height>.01f?225:0,dt*280);
        spin+=rotateSpeed*dt;
        if(topRotor) topRotor.localRotation=Quaternion.Euler(0,spin,0);
        if(lowerRotor) lowerRotor.localRotation=Quaternion.Euler(0,-spin,0);
        mars.planet.Rotate(Vector3.up,dt*2.3f,Space.Self);
        }
        if(focus==0){
            Vector2 d=Vector2.ClampMagnitude(stick,1);
            person+=Quaternion.Euler(0,heading,0)*P(d.x,0,d.y)*(dt*(lunar?4.6f:3.28f));Bound();
            transform.SetPositionAndRotation(person,Quaternion.Euler(pitch,heading,0));
            lens.fieldOfView=compact?78:59;
        }else{
            bool orb=focus<=2||focus==5||(lunar&&focus==3);
            if(orb) {
                target=focus==1?Hall.Rover+Vector3.up*1.02f:Hall.Heli+Vector3.up*(.57f+.48f*height);
                if(lunar)target=focus==1?Hall.LM+Vector3.up*(3.25f+lift*.99f):focus==2?Hall.LRV+Vector3.up*1.03f:Hall.Moon;
                if(focus==5)target=Descent.Table+Vector3.up*descent.Centre;
                float offset=dist*(compact?1.32f:1);
                if(focus==5)offset*=descent.Range;
                person=target+Quaternion.Euler(orbitTilt+(focus==5?descent.Tilt:0),orbit,0)*Vector3.back*offset;
                person.y=Max(.57f,person.y);
                if(lunar&&focus==1)Repel(Hall.LRV,2.1f);
                float edge=lunar?16.8f:9.72f;
                person.x=Clamp(person.x,-edge,edge);person.z=Clamp(person.z,-edge,edge);
                person.y=Min(person.y,lunar?13.6f:8.7f);
            }else target=focus==3?P(-10.61f,3.47f,1.83f):P(0,3.22f,10.48f);
            lens.fieldOfView=compact?(orb?75:91):(focus==1?47:focus==2?41:focus==3?64:70);
            if(!compact&&focus==5)lens.fieldOfView=46;
            if(lunar){
                if(focus==4)target=P(-16.78f,5.7f,2);
                if(!compact)lens.fieldOfView=focus==1?48+lift*5:focus==2?44:focus==3?49:62;
            }
            var rot=Quaternion.LookRotation(target-person);
            if(!orb)rot*=Quaternion.Euler(pitchExtra,headingExtra,0);
            transform.SetPositionAndRotation(person,rot*Quaternion.Euler(compact?17:0,compact?0:Atan(Tan(lens.fieldOfView*Deg2Rad/2)*lens.aspect*.255f)*Rad2Deg,0));
        }
        #if UNITY_WEBGL && !UNITY_EDITOR
        if(lunar){
            if(focus==0){
                Pin(1,Hall.LM+Vector3.up*7.38f);Pin(2,Hall.LRV+Vector3.up*2.81f);
                Pin(3,Hall.Moon+P(-1.5f,2.92f,-1.55f));Pin(4,P(-16.65f,5.72f,2));
            }else if(focus==1){
                Pin(11,lm.TransformPoint(P(0,1.6f,3.65f)));
                Pin(12,lm.TransformPoint(P(0,4.05f+(ascent?ascent.localPosition.y:0),2)));
            }else if(focus==2){
                Pin(11,lrv.TransformPoint(P(.32f,1.13f,1.40f)));
                Pin(12,lrv.TransformPoint(P(-.329f,1.747f,.821f)));
            }else if(focus==3){
                Vector3 w=moon.planet.TransformPoint(landing*1.003f);
                if(Vector3.Dot(w-Hall.Moon,person-w)>0)Pin(30,w);else MuseumPin(30,0,0,-1);
                for(int i=0;i<sites.Length;i++){
                    w=moon.planet.TransformPoint(sites[i]*1.003f);
                    if(sites[i]!=landing&&Vector3.Dot(w-Hall.Moon,person-w)>0)Pin(31+i,w);
                    else MuseumPin(31+i,0,0,-1);
                }
            }
        }else{
        if(focus==2){Pin(21,drone.position+P(-.68f,0,.17f));Pin(22,Hall.Heli+P(-.68f,0,.17f));}
        if(focus==1){
            Pin(11,rover.TransformPoint(P(.65f,2f,.82f)));
            Pin(12,rover.TransformPoint(P(-.4f,1.386f,1.1f)));
        }
        if(focus==0){
            Pin(1,Hall.Rover+P(.93f,2.23f,0));
            Pin(2,drone.position+P(0,.94f,0));
            Pin(3,P(-10.29f,3.1f,1.83f));
            Pin(4,P(.35f,4.05f,10.18f));
        }
        if(focus==0)Pin(5,Descent.Table+Vector3.up*3.17f);
        }
        if(Time.unscaledTime>=poseAt){poseAt=Time.unscaledTime+.07f;MuseumPosition(transform.position.x,transform.position.z,height,transform.eulerAngles.y,focus);}
        #endif
    }
    float headingExtra,pitchExtra;
    void Pin(int id, Vector3 w){
        #if UNITY_WEBGL && !UNITY_EDITOR
        var a=lens.WorldToViewportPoint(w);
        MuseumPin(id,a.x,1-a.y,a.z);
        #endif
    }
}
