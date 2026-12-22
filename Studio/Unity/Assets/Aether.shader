Shader "Aether/Particle" {
 Properties {
  _TintColor("Tint",Color)=(1,1,1,1)
  _DepthWrite("Depth write",Float)=0
  _Cull("Cull",Float)=0
  _Soft("V softness",Float)=0
  _Ripple("Ripple",Float)=0
  _Element("Surface family",Float)=0
  _Taper("Taper",Float)=0
  _Funnel("Funnel",Float)=0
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
  Cull [_Cull] Lighting Off ZWrite [_DepthWrite]
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   float4 _TintColor;float _Element,_Taper,_Funnel,_Ripple,_Soft,_Clock,_Noise,_Fresnel;sampler2D _MainTex;float4 _Scroll;float _Spin,_Pulse,_Dissolve;
   struct V {float4 pos:SV_POSITION;fixed4 color:COLOR;float2 uv:TEXCOORD0;float edge:TEXCOORD1;float3 normal:TEXCOORD2;};
   V vert(appdata_full v){V o;v.vertex.xyz*=1+_Ripple*sin(dot(v.vertex.xyz,float3(3,5,2))+_Clock*2);o.pos=UnityObjectToClipPos(v.vertex);o.color=v.color*_TintColor;o.edge=pow(saturate(1-abs(dot(UnityObjectToWorldNormal(v.normal),normalize(WorldSpaceViewDir(v.vertex))))),3);o.normal=mul((float3x3)UNITY_MATRIX_V,UnityObjectToWorldNormal(v.normal));o.uv=v.texcoord.xy;return o;}
   fixed4 frag(V i):SV_Target{
    float s,c;sincos(_Clock*_Spin,s,c);
    float2 uv=mul(float2x2(c,-s,s,c),i.uv-.5)+.5+_Scroll.xy*_Clock;
    uv+=_Noise*0.025*sin(uv.yx*27+_Clock*2);
    if(_Funnel>0){float2 d=uv-.5;float r=length(d);float w=.055*sin(24*r-_Clock*1.6)+.023*sin(45*r+_Clock);sincos(w,s,c);uv=.5+mul(float2x2(c,-s,s,c),d);}
    fixed4 tex=tex2D(_MainTex,uv);
    if(_Taper>0)tex.a*=smoothstep(0,.085,min(i.uv.x,1-i.uv.x));
    if(_Soft>0)tex.a*=smoothstep(0,max(.0001,_Soft),min(i.uv.y,1-i.uv.y));
    float n=frac(sin(dot(floor(uv*64),float2(12.9898,78.233)))*43758.5453);
    clip(n-_Dissolve);
    half4 color=tex*i.color;
    float3 face=normalize(i.normal);
    if(_Element==10)color.a*=.3+.7*smoothstep(.02,.38,abs(face.z));
    if(_Element==11){float gloss=pow(abs(dot(face,normalize(float3(.35,.8,.6)))),6);color.rgb+=float3(.28,.6,1)*gloss;color.a*=.78+1.75*gloss;}
    if(_Element==20){float3 wn=normalize(face+float3(sin(uv.y*26+_Clock),cos(uv.x*34-_Clock*3),0)*.22);float shine=pow(abs(dot(wn,normalize(float3(.18,.64,.75)))),12);color.rgb+=float3(.3,.74,1)*shine;color.a*=1.62+1.6*shine;}
    color.rgb*=1+_Fresnel*i.edge+_Pulse*sin(_Clock*5);return color;
   }
   ENDCG
  }
 }
}
