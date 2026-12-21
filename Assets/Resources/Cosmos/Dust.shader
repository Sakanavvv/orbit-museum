Shader "Orbit/Dust" {
 Properties { _Color("Tint", Color)=(1,1,1,1) _Kind("Kind",Float)=0 }
 SubShader { Tags{"Queue"="Transparent+2" "RenderType"="Transparent"}
 Pass {
 ZWrite Off Cull Off Blend SrcAlpha One
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #pragma target 3.0
 #include "UnityCG.cginc"
 float4 _Color;float _Kind;
 struct src{float4 pos:POSITION;float2 uv:TEXCOORD0;float4 color:COLOR;};
 struct outp{float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float4 tint:COLOR;};
 outp vert(src v){
  outp o;o.pos=UnityObjectToClipPos(v.pos);o.uv=v.uv;o.tint=v.color;return o;
 }
 float noise(float a){return frac(sin(a*7.33)*182.32);}
 float4 frag(outp i):SV_Target{
  if(_Kind<.5)return _Color;
  float2 p=2*i.uv-1;float r=length(p);
  if(_Kind<1.5) {
   float w=exp(-6*r*r)*.53+exp(-29*r*r)*1.5;
   return float4(i.tint.rgb,i.tint.a*w);
  }
  if(_Kind<2.5){
   float th=atan2(p.x,p.y);
   float rays=sin(120*th+9*r+_Time.y*.35)*sin(52*th+4*r)+cos(61*th-5*r)*.4;
   float intensity=exp(-4.2*r)*(1-r)*.55+exp(-28*max(0.,r-.374))*(.4+.05*rays);
   return float4(_Color.rgb,saturate(intensity)*_Color.a);
  }
  if(_Kind<3.5){
   float bright=exp(-4*r)*.56+exp(-15*r)*1.1+exp(-100*r*r)*.62;
   bright+=.30*exp(-abs(p.y)*185)*saturate(1-r);
   return float4(lerp(_Color.rgb,1,saturate(1-13*r)),saturate(bright-.012)*_Color.a);
  }
  float m=max(0.,r-.707);
  return float4(_Color.rgb,_Color.a*exp(-33*m)*(.56-.4*p.x+.2*p.y));
 }
 ENDCG
 }}}

