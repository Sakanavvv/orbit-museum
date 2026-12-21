Shader "Orbit/SkiffWake" {
 Properties { _Power ("Drive power", Range(0,1))=0 _Pulse ("Drive flutter", Float)=0 }
 SubShader {
  Tags { "Queue"="Transparent+8" "RenderType"="Transparent" }
  Pass {
   Blend One One
   ZWrite Off
   Cull Off
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   float _Power,_Pulse;
   struct vin {float4 anchor:POSITION;float3 uv:TEXCOORD0;};
   struct odata {float4 pos:SV_POSITION;float4 coords:TEXCOORD0;};
   odata vert(vin i){
     odata o;
     float3 view=normalize(ObjSpaceViewDir(i.anchor));
     float3 localData=i.anchor.xyz;
     float2 st=i.uv.xy;
     float front=-view.z;
     if(i.uv.z<.5){
       // Screen-facing outer bloom with a thin flare across the turbine.
       float3 axis=normalize(cross(float3(.001,1,0),view));
       float3 up=normalize(cross(view,axis));
       float radius=.56+.37*_Power;
       localData+=radius*(axis*st.x+up*st.y*.77);
     } else {
       // Cross-section always faces the eye, but the axis is fixed to the
       // nozzle. At small pitch this remains a jet instead of a flat card.
       float2 crossView=float2(view.y,-view.x);
       float len2=dot(crossView,crossView);
       float2 radial=len2<.000001?float2(1,0):crossView*rsqrt(max(len2,.000001));
       float t=st.y;
       localData.xy+=radial*st.x*(.207+.053*_Power)*(1.-.52*t);
       localData.z-=t*(.105+_Power*(1.16+.07*_Pulse));
     }
     o.pos=UnityObjectToClipPos(float4(localData,1));
     o.coords=float4(i.uv,front);
     return o;
   }
   half4 frag(odata i):SV_Target{
     float2 uv=i.coords.xy;
     float front=i.coords.w;
     float p=saturate(_Power);
     float3 c;
     if(i.coords.z<.5){
       float r2=dot(uv,uv);
       float lobe=exp2(-8.5*r2)+.8*exp2(-21.*r2);
       float streak=exp2(-65*abs(uv.y)-5*uv.x*uv.x);
       c=(float3(.046,.38,1)*lobe+float3(.21,.59,1)*streak)*smoothstep(-.04,.55,front)*(.27+.46*p+.021*_Pulse);
     } else {
       float x=abs(uv.x),t=uv.y;
       float arc=1.-t;
       float edge=exp2(-6*x*x);
       float core=exp2(-20*x*x);
       float shock=.88+.12*cos(22*t+_Pulse*1.2);
       c=(float3(.035,.26,.99)*edge+float3(.58,.86,1)*core*arc)*arc*arc*shock;
       c*=saturate(5.*(1-front*front))*(.21+1.6*p);
     }
     return half4(c,0);
   }
   ENDCG
  }
 }
}
