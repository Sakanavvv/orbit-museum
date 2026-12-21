Shader "Orbit/Selenography" {
 Properties { _MainTex("LROC",2D)="white"{} _Bump("LOLA",2D)="black"{} }
 SubShader { Tags{"RenderType"="Opaque"} Pass {
 Cull Back
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 sampler2D _MainTex,_Bump;
 struct vertexIn {float4 vertex:POSITION;float3 normal:NORMAL;float2 uv:TEXCOORD0;};
 struct payload {float4 clip:SV_POSITION;float2 uv:TEXCOORD0;float3 n:TEXCOORD1;float3 view:TEXCOORD2;};
 payload vert(vertexIn i){
  payload o;o.clip=UnityObjectToClipPos(i.vertex);o.uv=i.uv;o.n=i.normal;
  o.view=_WorldSpaceCameraPos-mul(unity_ObjectToWorld,i.vertex).xyz;return o;
 }
 fixed4 frag(payload i):SV_Target {
  float3 albedo=tex2D(_MainTex,i.uv).rgb;
  float x=tex2D(_Bump,i.uv+float2(.00098,0)).r-tex2D(_Bump,i.uv-float2(.00098,0)).r;
  float y=tex2D(_Bump,i.uv+float2(0,.00195)).r-tex2D(_Bump,i.uv-float2(0,.00195)).r;
  float3 normal=normalize(i.n);
  float3 e=normalize(cross(normal,float3(0,1,0))+float3(0,0,.0001));
  float3 n=normalize(cross(e,normal));
  float3 N=UnityObjectToWorldNormal(normal-1.21*(x*e+y*n));
  float l=dot(N,normalize(float3(-.78,.48,-.55)));
  float glow=pow(1-saturate(dot(UnityObjectToWorldNormal(normal),normalize(i.view))),3.8);
  float3 c=albedo*(.27+1.14*pow(saturate(l+.045),.75))*float3(.96,.99,1.05);
  return fixed4(c+float3(.35,.65,1)*glow*.23,1);
 }
 ENDCG
 }}}

