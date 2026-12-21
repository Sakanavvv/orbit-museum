Shader "Orbit/Celestial" {
 Properties {
 _MainTex("Albedo",2D)="white"{} _Clouds("Clouds",2D)="black"{} _Night("Lights",2D)="black"{}
 _Sky("Atmosphere",Color)=(.22,.55,1,1) _Light("Source",Vector)=(-.78,.37,-.42,0) _Body("Body",Float)=0
 }
 SubShader {Tags{"RenderType"="Opaque"} Pass {
 Cull Off
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 sampler2D _MainTex,_Clouds,_Night;
 float4 _Sky,_Light;
 float _Body;
 struct v2f {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float3 n:TEXCOORD1;float3 v:TEXCOORD2;};
 v2f vert(appdata_base v){
  v2f o;o.pos=UnityObjectToClipPos(v.vertex);o.uv=v.texcoord;
  o.n=UnityObjectToWorldNormal(v.normal);o.v=_WorldSpaceCameraPos-mul(unity_ObjectToWorld,v.vertex).xyz;return o;
 }
 half4 frag(v2f i):SV_Target{
  float3 n=normalize(i.n),V=normalize(i.v),L=normalize(_Light.xyz);
  float3 a=tex2D(_MainTex,i.uv).rgb;
  float nv=saturate(dot(n,V)),edge=1-nv;
  if(_Body>19){
    float m=dot(a,float3(.3,.56,.14));
    float3 mist=float3(.022,.062,.125)*exp2(-12*abs(i.uv.y-.51));
    return half4(float3(.007,.015,.039)+mist+a*float3(.72,.91,1.18)*(.71+.5*m),1);
  }
  if(_Body<.5){
    float fire=tex2D(_MainTex,i.uv*float2(3,2)+_Time.y*.0009).r;
    return half4(a*float3(1.14,1.02,.8)+float3(.38,.26,.1)*fire+float3(.42,.21,.07)*pow(edge,2.5),1);
  }
  float d=dot(n,L), lit=smoothstep(-.115,.19,d);
  float haze=saturate(.55+d*.86);
  float diffuse=sqrt(saturate((d+.045)*.96));
  float3 coast=0;
  if(abs(_Body-3)<.25){
    float2 uv=i.uv;
    float cloud=tex2D(_Clouds,uv+float2(_Time.y*.00029,0)).r;
    float shadows=tex2D(_Clouds,uv+float2(_Time.y*.00029-.0018,.001)).r;
    float water=saturate((a.b-a.r)*6);
    float glint=pow(saturate(dot(normalize(L+V),n)),78)*water;
    a=a*float3(.8,1.03,1.26)*1.17+float3(.025,.13,.25)*water;
    a=lerp(a*(1-.37*shadows)+glint*float3(.95,.8,.6),float3(1.02,1.06,1.1),saturate(cloud*1.39));
    float3 lights=tex2D(_Night,uv).rgb;
    coast=lights*lights*float3(2.45,1.94,1.38)*saturate(1-lit)*(1-cloud*.41)+float3(.002,.016,.043);
  }
  float3 base=a*(float3(.042,.052,.083)+1.08*diffuse)+coast;
  base+=_Sky.rgb*(.072*lit+.96*pow(edge,3.5)*haze+pow(edge,14)*.52);
  base+=pow(edge,10)*haze*float3(.37,.44,.50);
  return half4(base,1);
 }
 ENDCG
 }}}

