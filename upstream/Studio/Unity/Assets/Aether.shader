Shader "Aether/Particle" {
 Properties {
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
  Cull Off Lighting Off ZWrite Off
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   sampler2D _MainTex;float4 _Scroll;float _Spin,_Pulse,_Dissolve;
   struct V {float4 pos:SV_POSITION;fixed4 color:COLOR;float2 uv:TEXCOORD0;};
   V vert(appdata_full v){V o;o.pos=UnityObjectToClipPos(v.vertex);o.color=v.color;o.uv=v.texcoord.xy;return o;}
   fixed4 frag(V i):SV_Target{
    float s,c;sincos(_Time.y*_Spin,s,c);
    float2 uv=mul(float2x2(c,-s,s,c),i.uv-.5)+.5+_Scroll.xy*_Time.y;
    fixed4 tex=tex2D(_MainTex,uv);
    float n=frac(sin(dot(floor(uv*64),float2(12.9898,78.233)))*43758.5453);
    clip(n-_Dissolve);
    fixed4 color=tex*i.color;color.rgb*=1+_Pulse*sin(_Time.y*5);return color;
   }
   ENDCG
  }
 }
}