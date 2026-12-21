Shader "Orbit/LunarHall"{
 Properties{_Color("Color",Color)=(1,1,1,1) _Kind("Material",Float)=0}
 SubShader{ Pass{
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 float4 _Color;float _Kind;
 struct vertIn{float4 vertex:POSITION;float3 normal:NORMAL;};
 struct v2f{float4 clip:SV_POSITION;float3 world:TEXCOORD0;float3 n:TEXCOORD1;};
 v2f vert(vertIn v){v2f o;o.clip=UnityObjectToClipPos(v.vertex);o.world=mul(unity_ObjectToWorld,v.vertex).xyz;o.n=UnityObjectToWorldNormal(v.normal);return o;}
 float rnd(float2 p){float3 q=frac(p.xyx*float3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return frac((q.x+q.y)*q.z);}
 float soft(float x,float s){return exp2(-x*x*s);}
 fixed4 frag(v2f i):SV_Target{
    float3 n=normalize(i.n),v=normalize(_WorldSpaceCameraPos-i.world),p=i.world;
    float noise=rnd(floor(i.clip.xy))-.5;
    float3 light=float3(.61,.8,1),amber=float3(1,.78,.51);
    float3 c=_Color.rgb;
    float2 pt=p.xz;
    float lm=length(pt-float2(-3.8,1)),lrv=length(pt-float2(6.8,-1));
    float dist=18-max(abs(p.x),abs(p.z));
    if(_Kind<.5){
        float2 tile=abs(frac(pt/2.3+.5)-.5);
        c*=.87+.13*rnd(floor(pt/2.3+.5));
        c*=.76+.24*smoothstep(0,.002,min(tile.x,tile.y));
        float3 r=reflect(-v,n);
        float2 ceiling=pt+r.xz*11.8/max(.001,r.y);
        float radius=length(ceiling);
        c+=light*(soft(radius-11, .47)*.28+soft(radius-7,1)*.1+soft(dist-.1,.34)*.23);
        c+=.12*light*soft(length(pt+r.xz*7/max(.01,r.y)-float2(6,10)),.054);
        c+=light*(.17*soft(lm-5.7,1.64)+.19*soft(lrv-2.9,2.2));
        c*=.38+.62*smoothstep(5.1,6,lm);c*=.4+.6*smoothstep(2.54,2.94,lrv);
        c+=.03*noise;
    }else if(_Kind<1.5){
        c*=.6+.45*abs(n.z)+.3*abs(n.y);
        float h=frac((p.x+p.z)/4+.5)-.5;
        c+=light*(.15*soft(p.y-1,.28)+.14*soft(p.y-10,.32)+.12*soft(h,26)*soft(p.y-6,.045));
        c+=noise*.019;
    }else if(_Kind<2.5){
        c*=.84+.12*n.y;
        c*=1-.43*soft(lm,.086)-.63*soft(lrv,.54);
        float2 d=pt-float2(-3.8,1);
        float2 q=abs(mul(float2x2(-.866,-.5,.5,-.866),d));
        c*=1-.79*soft(length(float2(max(q.x,q.y)-4.33,min(q.x,q.y))),2.37);
        float2 e=pt-float2(6.8,-1);
        float2 w=abs(mul(float2x2(-.819,.574,-.574,-.819),e));
        c*=1-.68*soft(length(w-float2(.82,1.14)),11.6);
        c+=noise*.028;
    }else if (_Kind<3.5){
        c*=.42+.25*n.y+.44*abs(n.z)+.38*pow(1-saturate(dot(n,v)),2);
        c+=light*.11*pow(saturate(dot(reflect(-v,n),float3(.5,.8,.28))),22);
    }else{
        float2 uv=i.world.xz*6;float stars=rnd(floor(uv));
        c+=light*((stars>.97)?soft(length(frac(uv)-.5),190)*stars:.0);
        c+=light*.054*soft(p.x+p.z*.6, .1);
    }
    return fixed4(c,1);
 }
 ENDCG
 }}}

