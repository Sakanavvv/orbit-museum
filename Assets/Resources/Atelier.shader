Shader "Ares/Atelier" {
 Properties {
   _Color("Tint",Color)=(1,1,1,1)
   _MainTex("Image",2D)="white"{}
   _Kind("Surface",Float)=0
 }
 SubShader { Tags{"RenderType"="Opaque"} Pass {
 Cull Off
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #pragma target 3.0
 #include "UnityCG.cginc"
 sampler2D _MainTex; float4 _Color; float _Kind;
 struct input { float4 vertex:POSITION; float3 normal:NORMAL; float2 uv:TEXCOORD0; };
 struct payload {float4 vertex:SV_POSITION;float3 world:TEXCOORD0;float3 n:TEXCOORD1; float2 uv:TEXCOORD2;};
 payload vert(input v){payload p;p.vertex=UnityObjectToClipPos(v.vertex);p.world=mul(unity_ObjectToWorld,v.vertex).xyz;p.n=UnityObjectToWorldNormal(v.normal);p.uv=v.uv;return p;}
 float glow(float r,float amount){return exp2(-amount*r*r);}
 float grain(float2 p){float3 q=frac(p.xyx*float3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return frac((q.x+q.y)*q.z);}
 fixed4 frag(payload i):SV_Target {
    float3 n=normalize(i.n),p=i.world,v=normalize(_WorldSpaceCameraPos-p);
    float2 uv=i.uv; float3 col=_Color.rgb;
    float3 amber=float3(1,.66,.41);
    if(_Kind>6.5){
       float2 q=p.xz-float2(-6.56,-4.92);
       float r=length(q);
       float sand=grain(floor(q*231.0))*.23+grain(floor(q*64.0))*.08+.06*sin(13*q.y+sin(18*q.x));
       float3 regolith=col*(.59+sand+.24*n.y+.25*glow(r-.92,8));
       if(r>1.378||n.y<.8)regolith=float3(.19,.15,.14)*(.46+.61*n.y);
       float2 uv2=abs(mul(float2x2(.82,-.573,.573,.82),q));
       float shadow=glow(length(uv2*float2(1.16,.98)),13)*.61;
       return float4(regolith*(1-shadow),1);
    }
    if(_Kind>5.5){
       float2 crop=float2(frac(uv.x*.58+.781),uv.y*.58+.42);
       float3 wall=tex2Dgrad(_MainTex,crop,ddx(uv)*.58,ddy(uv)*.58).rgb;
       wall*=1.0-.21*smoothstep(.0,.5,crop.x)*smoothstep(.5,.93,crop.x);
       wall*=1.0-.22*(1-smoothstep(.0,.3,crop.x));
       return float4(wall*.79+float3(.065,.042,.032),1);}
    if(_Kind>4.5){float l=dot(n,normalize(float3(-.5,.5,-.72)));
       col=tex2D(_MainTex,uv).rgb*(.13+1.23*pow(saturate(.12+l),.62))*float3(1,.84,.71);
       return float4(col+amber*.28*pow(1-saturate(dot(n,v)),3.5),1);}
    if(_Kind>3.5)return float4(col*tex2D(_MainTex,uv).rgb,1);
    float noise=grain(floor(i.vertex.xy))-.5;
    float a=length(p.xz-float2(-1.65,1.05)),b=length(p.xz-float2(4.25,-.55));
    float edge=min(11-abs(p.x),11-abs(p.z));
    float3 c=col*(.61+.27*n.y+.15*dot(n,normalize(float3(.53,.3,-.55))));
    if(_Kind<.5){
      c=col*(.57+glow(a,.068)*.66+glow(b,.115)*.57+glow(edge,.69)*.25);
      c+=amber*(.11*glow(a-2.72,6)+.14*glow(b-1.52,6)+.14*glow(edge-.18,3.4));
      c*=.38+.62*smoothstep(2.54,2.91,a);
      c*=.38+.62*smoothstep(1.36,1.7,b);
      float2 tile=abs(frac(p.xz/1.55+.5)-.5);
      c*=.77+.23*smoothstep(.0001,.004,min(tile.x,tile.y));
      c*=.955+.09*grain(floor(p.xz/1.55+.5));
      float3 r=reflect(-v,n);float2 hx=p.xz+r.xz*5.9/max(.06,r.y);
      float halo=glow(length(hx-float2(-1.65,1.05))-2.92,.9)+glow(length(hx-float2(4.25,-.55))-1.7,1.0);
      c+=float3(.99,.94,.81)*halo*.128;
      float2 ice=p.xz+r.xz*2.7/max(.06,r.y);
      c+=amber*glow(ice.y-10.6,.038)*glow(ice.x,.006)*.115;
      c+=.028*noise;
    }else if(_Kind<1.5){
      float cool=saturate(1-abs(p.y-2.75)*.2);
      float str=length(float2(frac((p.x+p.z)/3.1+.5)-.5,(p.y-4.05)*.09));
      c+=col*(.08*cool+.26*glow(str,7));
      c+=amber*(.17*glow(p.y-.1,4)+.082*glow(p.y-6.68,3));
      c*=.78+.22*smoothstep(.02,.8,abs(p.y));
      c+=noise*.015;
    }else if(_Kind<2.5){
       float rib=p.x+p.z;
       float gr=sin(140*rib+sin(1.7*p.y+12*rib)*1.45);
       c+=col*(.11*sin(15*rib)+.06*gr+.36*glow(p.y-3, .18));
       c*=.54+.46*smoothstep(0,.6,p.y);
       c+=noise*.028;
    }else if(_Kind<3.5){
       c+=col*.16;
       float dr=glow(a, .36)+glow(b,2.4);
       c*=1-.57*saturate(dr)*saturate(n.y);
       if(a<2.58&&p.y<.46&&n.y>.9){
         float2 delta=p.xz-float2(-1.65,1.05);
         float2 local=mul(float2x2(-.829,-.559,.559,-.829),delta); local.x=abs(local.x);
         float nearWheel=min(length(local-float2(1.06,1.29)),min(length(local-float2(1.16,.1)),length(local-float2(1.06,-1.02))));
         c*=1-.65*glow(nearWheel,19)-.23*glow(nearWheel,4.8);
       }
       float rim=1-saturate(dot(n,v));
       c+=.095*rim*rim;
       c+=noise*.017;
    }
    return fixed4(c,1);
 }
 ENDCG
 }}}

