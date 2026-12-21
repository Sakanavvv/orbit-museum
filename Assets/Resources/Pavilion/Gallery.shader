Shader "Orbit/Pavilion" {
 Properties {
    _Mode("Material",Float)=0
    _Accent("Spectrum",Color)=(.22,.61,1,1)
    _World("Index",Float)=0
 }
 SubShader {
 Tags {"RenderType"="Opaque"}
 Pass {
 Cull Off
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #pragma target 3.0
 #include "UnityCG.cginc"
 float _Mode,_World;
 float4 _Accent;
 struct Input { float4 vertex:POSITION;float3 n:NORMAL;float4 color:COLOR; };
 struct Pixel { float4 clip:SV_POSITION;float3 p:TEXCOORD0;float3 n:TEXCOORD1;float4 tint:COLOR;};
 Pixel vert(Input i) {
    Pixel s;s.clip=UnityObjectToClipPos(i.vertex);
    s.p=mul(unity_ObjectToWorld,i.vertex).xyz;
    s.n=UnityObjectToWorldNormal(i.n);
    s.tint=i.color;
    return s;
 }
 float noise(float2 p){
    float3 a=frac(p.xyx*float3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);return frac((a.x+a.y)*a.z);
 }
 float soft(float2 p){
    float2 f=frac(p),q=floor(p);f=f*f*(3-2*f);
    return lerp(lerp(noise(q),noise(q+float2(1,0)),f.x),
                lerp(noise(q+float2(0,1)),noise(q+1),f.x),f.y);
 }
 float beam(float x,float k){return exp2(-x*x*k);}
 float sparks(float2 t){
    float2 p=floor(t);float a=noise(p);
    float2 d=frac(t)-.14-.72*float2(noise(p+31.3),noise(p+14.9));
    float w=clamp(length(fwidth(t))*.25,.043,.26);
    return exp2(-dot(d,d)/(w*w))*smoothstep(.88,1.,a)*min(1.,.13/w);
 }
 float3 canopy(float3 d){
    float2 uv=float2(atan2(d.x,d.z),asin(clamp(d.y,-.9999,.9999)));
    float3 hue=_Accent.rgb;
    float h=uv.y+.068+.065*sin(uv.x*2+_World);
    float2 p=uv*float2(3.3,5.1)+_World;
    float neb=soft(p)*.52+soft(p*2.36)*.27+soft(p*6.63)*.15+soft(p*16.)*.06;
    float band=beam(uv.y-.44-.32*sin(uv.x*2+_World*.5)+.28*neb,9.);
    float3 sky=float3(.008,.018,.048)+float3(.085,.131,.236)*band*neb;
    sky+=hue*.72*band*pow(saturate(neb),4.);
    sky+=(sparks(uv*52.)+sparks(uv*113.)*.84)*float3(.82,.92,1);
    sky+=hue*(.38*exp2(-11*abs(h))+.6*beam(h,1590));
    float3 land=hue*(.056+.5*soft(float2(uv.x*12.,h*94))*.22)+float3(.01,.02,.04);
    return lerp(land,sky,smoothstep(-.008,.002,h));
 }
 float3 deck(float3 p,float3 v,float grain){
    float3 c=float3(.052,.075,.115),h=_Accent.rgb;
    float2 q=p.xz;
    float a=length(q-float2(0,2.8)),b=length(float2(abs(q.x)-5,q.y));
    float2 tile=abs(frac(q/1.34+.5)-.5);
    c*=.78+.22*smoothstep(.001,.004,min(tile.x,tile.y));
    c*=.94+.115*noise(floor(q/1.34+.5));
    c*=.37+.63*smoothstep(0,.68,min(a-2.01,b-1.36));
    c+=h*(.16*beam(a-2.65,3)+.16*beam(b-2,4));
    c+=float3(.17,.135,.097)*(beam(abs(q.x)-2.17,13.)+beam(abs(q.x)-9.7,4));
    // Soft, projected reflections of the central globe, light trays and trusses.
    float2 f=q-v.xz*2.83/max(.12,v.y);
    float2 metal=q-v.xz*.55/max(.12,v.y);
    float ra=length(f-float2(0,2.8)),rb=length(float2(abs(f.x)-5,f.y));
    float ring=beam(length(metal-float2(0,2.8))-2.1,2)+beam(length(float2(abs(metal.x)-5,metal.y))-1.42,4);
    c+=h*(.31*beam(ra,.178)+.16*beam(rb,.39)+.14*ring+.11*beam(ra-2.7,1.82));
    float2 stripe=q-v.xz*7.4/max(.12,v.y);
    c+=h*.076*beam(abs(frac((stripe.y+12.8)/4.4+.5)-.5),52)*saturate(1-v.y);
    c+=.014*grain;
    return c;
 }
 half4 frag(Pixel i):SV_Target{
    float3 view=normalize(_WorldSpaceCameraPos-i.p);
    if(_Mode>1.5)return half4(canopy(-view),1);
    float grain=noise(floor(i.clip.xy))-.5;
    if(_Mode>.5)return half4(deck(i.p,view,grain),1);
    float3 hue=_Accent.rgb;
    if(i.tint.a<.45)return half4(i.tint.rgb*1.12,1);
    if(i.tint.a<.8)return half4(hue*1.2+.08,1);
    float3 n=normalize(i.n);
    n*=dot(n,view)<0?-1:1;
    float3 key=normalize(float3(-.64,.74,-.32));
    float diffuse=saturate(dot(key,n));
    float edge=pow(1.-saturate(dot(view,n)),3);
    float3 reflected=reflect(-view,n);
    float bar=beam(reflected.y-.61,66)+.65*beam(reflected.x+.42,72);
    float gloss=pow(saturate(dot(key,reflected)),29);
    float3 c=i.tint.rgb*(.46+.55*diffuse+.16*n.y);
    c+=i.tint.rgb*bar*.38+.57*gloss+.21*hue*edge;
    c+=hue*.22*beam(reflected.y-.04,210.);
    c+=.042*grain*saturate(i.tint.g*1.6);
    c*=.76+.24*smoothstep(.03,.77,i.p.y);
    return half4(c,1);
 }
 ENDCG
 }
 }
}
