Shader "Orbit/FlightStream" {
 Properties { _Power("Power",Float)=0 }
 SubShader { Tags{ "Queue"="Transparent+3" "RenderType"="Transparent" }
 Pass {
 ZWrite Off Cull Off Blend SrcAlpha One
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 float _Power;
 struct v2f {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float a:TEXCOORD1;};
 v2f vert(appdata_base v){
   v2f o;float2 b=v.vertex.xy;
   float z=frac(v.vertex.z-_Time.y*.77)*49+1;
   float2 perp=normalize(float2(b.y,-b.x))*(v.texcoord.x-.5)*(.021+.026*_Power);
   float dz=v.texcoord.y*(.29+3.7*_Power*_Power);
   o.pos=UnityObjectToClipPos(float4(b+perp,z+dz,1));
   o.uv=v.texcoord.xy;o.a=saturate(1-z/49)*saturate(z-1)*_Power;
   return o;
 }
 half4 frag(v2f o):SV_Target{
   return half4(.52,.8,1,o.a*(1-o.uv.y)*.63);
 }
 ENDCG
 }} }
