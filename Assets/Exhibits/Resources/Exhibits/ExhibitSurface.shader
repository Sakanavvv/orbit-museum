Shader "Ares/ExhibitSurface"
{
    Properties { _MainTex ("Albedo", 2D) = "white" {} _Studio("Studio",Vector)=(1,1,1,0) }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="ForwardBase" }
            Cull Off
            CGPROGRAM
            #pragma target 3.0
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            struct Input
            {
                float4 vertex : POSITION;
                float3 normal : NORMAL;
                float4 color : COLOR;
                float2 uv : TEXCOORD0;
                float2 mr : TEXCOORD1;
            };
            struct Output
            {
                float4 clipPos : SV_POSITION;
                float3 world : TEXCOORD0;
                float3 n : TEXCOORD1;
                float4 tex : TEXCOORD2;
                float4 tint : COLOR;
            };
            sampler2D _MainTex; float4 _Studio;

            Output vert(Input v)
            {
                Output o;
                o.clipPos = UnityObjectToClipPos(v.vertex);
                o.world = mul(unity_ObjectToWorld,v.vertex).xyz;
                o.n = UnityObjectToWorldNormal(v.normal);
                o.tex = float4(v.uv, v.mr);
                o.tint = v.color;
                return o;
            }

            // Analytic softbox reflections keep metallic details legible even
            // without reflection probes, extra real-time lights or HDR textures.
            half4 frag(Output i) : SV_Target
            {
                float3 N = normalize(i.n);
                float3 V = normalize(_WorldSpaceCameraPos.xyz - i.world);
                if (dot(V,N) < 0) N = -N;
                float3 L = _WorldSpaceLightPos0.xyz;
                L = dot(L,L) > .1 ? normalize(L) : normalize(float3(.55,1.,.5));
                float3 base = tex2D(_MainTex,i.tex.xy).rgb * i.tint.rgb;
                float metal = i.tex.z, rough = i.tex.w;
                float ao = i.tint.a;
                float ndl = saturate(dot(N,L)*.88+.12);
                float fill = saturate(dot(N,normalize(float3(-.5,.55,-.7))));
                float3 light = lerp(float3(.29,.255,.235),float3(.61,.66,.74),N.y*.5+.5)
                             + ndl * float3(.59,.53,.46) + fill*float3(.12,.16,.21);
                float3 refl = reflect(-V,N);
                float rim = pow(1-saturate(dot(N,V)),4);
                float highlight = pow(saturate(dot(refl,L)),lerp(120.,9.,rough*rough));
                float stripe = 1-smoothstep(.026,.08+.29*rough,abs(refl.y-.57));
                float3 spec = lerp(float3(1.,.99,.96),base*.8+.2,metal);
                float3 c = base * light * (1.0-.12*metal);
                c += spec * (highlight*(.28+.57*metal) + stripe*(.04+.26*metal) + rim*.19)
                     * (1.-.64*rough);
                c+=_Studio.w*pow(saturate(dot(refl,normalize(float3(-.48,.54,-.58)))),12)*float3(.16,.114,.06);
                return half4(c*ao*_Studio.rgb,1);
            }
            ENDCG
        }
        UsePass "Legacy Shaders/VertexLit/SHADOWCASTER"
    }
}
