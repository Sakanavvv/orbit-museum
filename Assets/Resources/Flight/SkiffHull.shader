Shader "Orbit/SkiffHull" {
 Properties { _Power ("Drive power", Range(0,1))=0 _Pulse ("Drive flutter", Float)=0 }
 SubShader {
  Tags { "Queue"="Geometry" "RenderType"="Opaque" }
  Pass {
   Cull Off
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"

   float _Power,_Pulse;
   struct vin {float4 p:POSITION; float3 n:NORMAL; float2 uv:TEXCOORD0; float4 paint:COLOR;};
   struct interpolator {float4 pos:SV_POSITION; float3 n:TEXCOORD0; float3 v:TEXCOORD1; float4 localData:TEXCOORD2; float4 tint:COLOR;};
   interpolator vert(vin i){
    interpolator o;
    o.pos=UnityObjectToClipPos(i.p);
    o.n=i.n;
    o.v=ObjSpaceViewDir(i.p);
    o.localData=float4(i.p.xyz,i.uv.x);
    o.tint=i.paint;
    return o;
   }
   half4 frag(interpolator i):SV_Target{
    float kind=i.localData.w;
    float3 albedo=i.tint.rgb;
    if(kind>2.5) {
      if(kind<3.5) return half4(albedo,1);
      float hot=clamp(.24+_Power*.74+.024*_Pulse,0,1);
      float3 nozzle=lerp(float3(.06,.58,.99),float3(.77,1,1),hot);
      float3 cobalt=lerp(float3(.03,.24,.57),float3(.08,.68,1),hot);
      return half4(kind<4.5?nozzle:cobalt,1);
    }
    float3 v=normalize(i.v);
    float3 n=normalize(i.n);
    n*=dot(n,v)<0?-1:1;
    float3 refl=reflect(-v,n);
    float facing=saturate(dot(n,v));
    float edge=pow(1-facing,3);
    // Broad key, cool bounce and narrow amber rim stay readable on both
    // sides of a planet without relying on reflection probes.
    float3 key=normalize(float3(-.57,.95,-.41));
    float3 back=normalize(float3(.6,.27,.75));
    float lit=saturate(dot(n,key)*.87+.13);
    float kicker=saturate(dot(n,back));
    float3 room=lerp(float3(.185,.205,.27),float3(.48,.54,.61),n.y*.5+.5);
    float3 lighting=room+float3(.62,.57,.49)*lit+float3(.25,.28,.31)*kicker;
    float3 spec=pow(saturate(dot(refl,key)),32)*float3(.99,.92,.78)
                +pow(saturate(dot(refl,back)),44)*float3(.55,.81,1);
    float skyline=smoothstep(.25,.29,refl.y)-smoothstep(.30,.48,refl.y);
    float3 color=albedo*lighting*(1.-.1*step(.5,kind));
    if(kind>1.5) {
     // Smoked glass on the flight deck.
     float band=pow(saturate(dot(refl,normalize(float3(-.5,.8,.28)))),9);
     color=lerp(float3(.014,.047,.085),float3(.079,.21,.31),saturate(refl.y*.6+.4));
     color+=spec*.68+band*float3(.25,.31,.32)+edge*float3(.21,.33,.45)+skyline*float3(.08,.14,.18);
    } else {
     color+=spec*lerp(.21,.57,kind)+skyline*(.029+kind*.061)+float3(.20,.31,.39)*edge;
     color+=pow(kicker,11)*float3(.18,.15,.11);
    }
    float3 d=float3(abs(i.localData.x)-.65,i.localData.y+.1905,i.localData.z+2.077);
    color+=float3(.027,.22,.46)*(.16+.84*_Power)*exp2(-dot(d,d)*12.);
    return half4(color*i.tint.a,1);
   }
   ENDCG
  }
 }
}
