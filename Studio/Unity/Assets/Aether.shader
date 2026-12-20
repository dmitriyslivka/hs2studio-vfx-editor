Shader "Aether/Particle" {
 Properties {
  _TintColor("Tint",Color)=(1,1,1,1)
  _Cull("Cull",Float)=0
  _Soft("V softness",Float)=0
  _Ripple("Ripple",Float)=0
  _Clock("Clock",Float)=0
  _Noise("Noise",Float)=0
  _Fresnel("Fresnel",Float)=0
  _MainTex("Sprite",2D)="white"{}
  [Enum(UnityEngine.Rendering.BlendMode)] _Dst("Destination",Float)=1
  _Scroll("Scroll XY",Vector)=(0,0,0,0)
  _Spin("Spin",Float)=0
  _Pulse("Pulse",Float)=0
  _Dissolve("Dissolve",Range(0,1))=0
 }
 SubShader {
  Tags {"Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True"}
  Blend SrcAlpha [_Dst]
  Cull [_Cull] Lighting Off ZWrite Off
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   float4 _TintColor;float _Ripple,_Soft,_Clock,_Noise,_Fresnel;sampler2D _MainTex;float4 _Scroll;float _Spin,_Pulse,_Dissolve;
   struct V {float4 pos:SV_POSITION;fixed4 color:COLOR;float2 uv:TEXCOORD0;float edge:TEXCOORD1;};
   V vert(appdata_full v){V o;v.vertex.xyz*=1+_Ripple*sin(dot(v.vertex.xyz,float3(3,5,2))+_Clock*2);o.pos=UnityObjectToClipPos(v.vertex);o.color=v.color*_TintColor;o.edge=pow(saturate(1-abs(dot(UnityObjectToWorldNormal(v.normal),normalize(WorldSpaceViewDir(v.vertex))))),3);o.uv=v.texcoord.xy;return o;}
   fixed4 frag(V i):SV_Target{
    float s,c;sincos(_Clock*_Spin,s,c);
    float2 uv=mul(float2x2(c,-s,s,c),i.uv-.5)+.5+_Scroll.xy*_Clock;
    uv+=_Noise*0.025*sin(uv.yx*27+_Clock*2);
    fixed4 tex=tex2D(_MainTex,uv);
    if(_Soft>0)tex.a*=smoothstep(0,max(.0001,_Soft),min(i.uv.y,1-i.uv.y));
    float n=frac(sin(dot(floor(uv*64),float2(12.9898,78.233)))*43758.5453);
    clip(n-_Dissolve);
    fixed4 color=tex*i.color;color.rgb*=1+_Fresnel*i.edge+_Pulse*sin(_Clock*5);return color;
   }
   ENDCG
  }
 }
}