using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;

namespace Aether
{
public sealed class MeshBank : MonoBehaviour
{
    public static string Folder;
    readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
    readonly Dictionary<string, Texture2D> images = new Dictionary<string, Texture2D>();
    static string Asset(string name, string extensions, int max)
    {
        if (string.IsNullOrEmpty(name) || Path.GetFileName(name) != name ||
            name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 ||
            !extensions.Split('|').Contains(Path.GetExtension(name).ToLowerInvariant()))
            throw new FormatException("Invalid asset: " + name);
        var path = Path.Combine(Folder, name);
        if (new FileInfo(path).Length > max)
            throw new FormatException("Asset too large");
        return path;
    }
    public Texture2D Image(string name)
    {
        Texture2D t;
        if (images.TryGetValue(name, out t))
            return t;
        var bytes = File.ReadAllBytes(Asset(name, ".png|.jpg|.jpeg", 4194304));
        t = new Texture2D(2, 2);
        if (!t.LoadImage(bytes, true) || t.width > 4096 || t.height > 4096)
        {
            Destroy(t);
            throw new FormatException("Image limit 4096");
        }
        images.Add(name, t);
        return t;
    }
    static float Num(string s)
    {
        float n = float.Parse(s, CultureInfo.InvariantCulture);
        if (!(Mathf.Abs(n) < 10000))
            throw new FormatException("OBJ coordinate");
        return n;
    }
    static void Obj(string name, List<Vector3> vertices, List<Vector2> uv, List<int> faces)
    {
        foreach (var line in File.ReadLines(Asset(name, ".obj", 2097152)))
        {
            var w = line.Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            if (w.Length == 0)
                continue;
            if (w[0] == "v")
            {
                vertices.Add(new Vector3(Num(w[1]), Num(w[2]), Num(w[3])));
                uv.Add(new Vector2(Num(w[1]), Num(w[2])));
            }
            if (w[0] == "f")
                for (int j = 3; j < w.Length; j++)
                    foreach (var k in new[] { 1, j - 1, j })
                    {
                        int index = int.Parse(w[k].Split('/')[0]) - 1;
                        if (index < 0 || index >= vertices.Count)
                            throw new FormatException("OBJ index");
                        faces.Add(index);
                    }
            if (vertices.Count > 32000 || faces.Count > 180000)
                throw new FormatException("OBJ limit");
        }
        if (faces.Count == 0)
            throw new FormatException("Empty OBJ");
    }
    static Vector3 PathPoint(Layer l, float u)
    {
        float v = 1 - u;
        if (l.meshType == 5)
        {
            float a = u * l.turns * 2 * Mathf.PI;
            return new Vector3(Mathf.Cos(a) * l.radius, (u - .5f) * l.height, Mathf.Sin(a) * l.radius);
        }
        float angle=71*u+l.seed;
        var jagged=l.meshType==7 ? new Vector3(Mathf.Sin(angle*3)+Mathf.Sin(angle*.7f),0,Mathf.Sin(angle*1.3f))*l.warp*Mathf.Sin(u*Mathf.PI) : Vector3.zero;
        return jagged + Vector3.down * l.height * .5f * v * v * v + 3 * u * v * v * new Vector3(l.ax, l.ay, l.az) +
               3 * u *u *v *new Vector3(l.bx, l.by, l.bz) + Vector3.up *l.height * .5f * u *u *u;
    }
    public Mesh Get(Layer l)
    {
        var key = string.Join("|", new object[] { l.meshType, l.segments, l.radius, l.height, l.width, l.turns,
                                                  l.ax, l.ay, l.az, l.bx, l.by, l.bz, l.meshFile, l.image,l.warp,l.seed });
        Mesh m;
        if (meshes.TryGetValue(key, out m))
            return m;
        int n = l.segments, k = l.meshType, h = k == 0 ? n / 2 : k==2 ? 20 : k == 6 ? 1 : k == 3 || k == 4 ? 3 : 8;
        var p = new List<Vector3>();
        if(k>=9)h=32; if(k==11){h=3;n=6;}
        var uv = new List<Vector2>();
        var tri = new List<int>();
        if (k == 8)
            Obj(l.meshFile, p, uv, tri);
        else
            for (int i = 0; i <= n; i++)
                for (int j = 0; j <= h; j++)
                {
                    float u = (float)i / n, v = (float)j / h, a = u * 2 * Mathf.PI, b = v * 2 * Mathf.PI,
                          r = l.radius, w = l.width;
                    Vector3 d = new Vector3(Mathf.Sin(a), 0, Mathf.Cos(a)), q;
                    float phase=l.seed%31, t=2*v-1;
                    if(k==9) q=new Vector3(r*v*Mathf.Cos(a), r*v*Mathf.Sin(a), -l.height*Mathf.Pow(1-v,3)+l.warp*v*(Mathf.Sin(5*a+9*v)+.4f*Mathf.Sin(11*a+phase)));
                    else if(k==10) q=new Vector3(r*(2*u-1)+l.warp*Mathf.Sin(v*6+phase)*.4f,l.height*t*.5f,l.warp*(Mathf.Sin(u*8+v*3)+.3f*Mathf.Sin(u*19-phase)));
                    else if(k==11){float dist=r*new float[]{.55f,1,.73f,0}[j]*(1+.15f*Mathf.Sin(a*2+phase));q=new Vector3(dist*Mathf.Cos(a)+v*v*l.warp,l.height*(new float[]{0,.25f,.75f+.06f*Mathf.Sin(a+phase),1}[j]-.5f),dist*Mathf.Sin(a));}
                    else if(k==12){float angle=a*l.turns,dist=r*(.23f+.77f*u)+w*t*Mathf.Sin(Mathf.PI*u)+l.warp*Mathf.Sin(3*angle+phase);q=new Vector3(dist*Mathf.Cos(angle),l.height*(u-.5f)+w*t*Mathf.Cos(angle),dist*Mathf.Sin(angle));}
                    else if (k == 0)
                        q = r * (d * Mathf.Sin(b * .5f) - Vector3.up * Mathf.Cos(b * .5f));
                    else if (k == 1)
                        q = d * (r + w * Mathf.Cos(b)) + Vector3.up * w * Mathf.Sin(b);
                    else if (k == 2)
                        q = d * (r + (1 - 2 * v) * w)+Vector3.up*l.warp*Mathf.Sin(3*a+5*v)*Mathf.Sin(v*Mathf.PI);
                    else if (k <= 4)
                        q = d * ((j == 1 || j == 2 && k == 3) ? r : 0) +
                            Vector3.up * ((j < 2 ? -.5f : .5f) * l.height);
                    else
                    {
                        var tangent = (PathPoint(l, u + .001f) - PathPoint(l, u - .001f)).normalized;
                        var right =
                            Vector3.Cross(tangent, Mathf.Abs(tangent.y) > .999f ? Vector3.forward : Vector3.up)
                                .normalized;
                        q = PathPoint(l, u) +
                            w * (k == 6 ? right * (v * 2 - 1)
                                        : right * Mathf.Cos(b) + Vector3.Cross(tangent, right) * Mathf.Sin(b));
                    }
                    uv.Add(k==9?new Vector2(.5f+.5f*v*Mathf.Cos(a),.5f+.5f*v*Mathf.Sin(a)):k == 0 && l.image == "plasma.jpg"
                               ? new Vector2(.5f + q.x * .44f / r, .5f + q.y * .44f / r)
                               : new Vector2(u, v));
                    p.Add(q);
                    if (i * j != 0)
                    {
                        int f = p.Count - 1;
                        tri.AddRange(new[] { f - h - 2, f - 1, f, f - h - 2, f, f - h - 1 });
                    }
                }
        if(k==11){var vp=new List<Vector3>();var vt=new List<Vector2>();for(int index=0;index<tri.Count;index++){vp.Add(p[tri[index]]);vt.Add(uv[tri[index]]);tri[index]=index;}p=vp;uv=vt;}
        m = new Mesh();
        meshes[key] = m;
        m.SetVertices(p);
        m.SetUVs(0, uv);
        m.SetTriangles(tri, 0);
        m.RecalculateNormals();
        m.RecalculateBounds();
        return m;
    }
    void OnDestroy()
    {
        foreach (var m in meshes.Values)
            Destroy(m);
        foreach (var t in images.Values)
            Destroy(t);
    }
}
public sealed class Surface : MonoBehaviour
{
    public Layer layer;
    public Renderer view;
    public float clock;
    public bool paused, stopped;
    public Color start, end, mid;
    bool hasMid;
    public bool solid;
    MaterialPropertyBlock block;
    public void Setup(MeshBank bank)
    {
        block = new MaterialPropertyBlock();
        var l = layer;
        if (!string.IsNullOrEmpty(l.image))
            block.SetTexture("_MainTex", bank.Image(l.image));
        block.SetVector("_Scroll", new Vector4(l.scrollX, l.scrollY, 0, 0));
        if(solid){block.SetFloat("_Ripple",l.ripple);block.SetFloat("_Soft",l.edgeSoft);}
        block.SetFloat("_Fresnel", l.fresnel);
        block.SetFloat("_Taper", (l.meshType==10 || l.meshType==12) && !string.IsNullOrEmpty(l.image)?1:0);
        block.SetFloat("_Element", solid ? (l.image=="caustic.png" && l.meshType!=10 && l.meshType!=11 ? 20:l.meshType) : 0);
        block.SetFloat("_Funnel", l.meshType==9?1:0);
        block.SetFloat("_Noise", l.shaderNoise);
        hasMid=ColorUtility.TryParseHtmlString(l.middle ?? "",out mid);
        ColorUtility.TryParseHtmlString(l.color, out start);
        ColorUtility.TryParseHtmlString(l.end, out end);
        Tick();
    }
    void Update()
    {
        if (!paused)
            clock += Time.deltaTime * layer.sim;
        Tick();
    }
    public void Tick()
    {
        var l = layer;
        float t = clock - l.delay;
        if (solid)
        {
            view.enabled = !stopped && t >= 0 && (l.loop || t < l.duration);
            float u = Mathf.Repeat(Mathf.Max(0, t) / l.duration, 1);
            Color c = !hasMid ? Color.Lerp(start,end,u) : u<l.midAt ? Color.Lerp(start,mid,u/l.midAt) : Color.Lerp(mid,end,(u-l.midAt)/(1-l.midAt));
            float bright = l.glow * (1 + l.pulse * Mathf.Sin(t * 5));
            int j = Mathf.Min(3, (int)(u * 4));
            float w=u*4-j;
            int ease=l.ease==0 ? (l.meshType>=9?4:1) : l.ease;
            w=ease==2?w*w:ease==3?w*(2-w):ease==4?Mathf.SmoothStep(0,1,w):w;
            bright*=Mathf.Lerp(l.energyCurve[j],l.energyCurve[j+1],w);
            c *= bright;
            c.a = l.opacity*Mathf.Lerp(l.alphaCurve[j],l.alphaCurve[j+1],w)*Mathf.Min(1,Mathf.Min(l.fadeIn>0?u/l.fadeIn:1,l.fadeOut>0?(1-u)/l.fadeOut:1));
            block.SetColor("_TintColor", c);
            block.SetColor("_Color", c);
            view.transform.localRotation = Quaternion.Euler(0, l.orbit * t * 57.29578f, l.rotation + t * l.spin);
            view.transform.localScale =
                Vector3.one * l.size * (l.animateSize ? Mathf.Lerp(l.curve[j], l.curve[j + 1], w) : 1);
        }
        else
            block.SetFloat("_Pulse", l.pulse);
        block.SetFloat("_Clock", Mathf.Max(0,t));
        view.SetPropertyBlock(block);
    }
}
public sealed class Pull : MonoBehaviour
{
    public Layer layer;
    public ParticleSystem system;
    ParticleSystem.Particle[] buffer;
    void LateUpdate()
    {
        if (!system.isPlaying)
            return;
        if (buffer == null)
            buffer = new ParticleSystem.Particle[system.main.maxParticles];
        int n = system.GetParticles(buffer);
        var target = new Vector3(layer.tx, layer.ty, layer.tz);
        if (layer.world)
            target = transform.TransformPoint(target);
        for (int i = 0; i < n; i++)
            buffer[i].velocity += (target - buffer[i].position).normalized * layer.pull * Time.deltaTime;
        system.SetParticles(buffer, n);
    }
}
}
