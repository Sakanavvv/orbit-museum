Shader "Orbit/Rings" {
 Properties { _MainTex("Ring system",2D)="white"{} }
 SubShader { Tags{"Queue"="Transparent" "RenderType"="Transparent"}
 Pass {
 ZWrite Off Cull Off Blend SrcAlpha OneMinusSrcAlpha
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 sampler2D _MainTex;
 struct output {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float3 world:TEXCOORD1;};
 output vert(appdata_base v) {
   output o;o.pos=UnityObjectToClipPos(v.vertex);o.uv=v.texcoord;
   o.world=mul((float3x3)unity_ObjectToWorld,v.vertex)/length(mul((float3x3)unity_ObjectToWorld,float3(1,0,0)));return o;
 }
 float4 frag(output i):SV_Target{
   float4 sand=tex2D(_MainTex,float2(i.uv.x,.5));
   float3 l=normalize(float3(-.82,.43,-.41));
   float r=length(i.world-l*min(0,dot(i.world,l)));
   float light=.13+.95*smoothstep(.93,1.02,r);
   return float4(sand.rgb*light*float3(1.26,1.19,1.08),pow(sand.a,.61));
 }
 ENDCG
 }}}

