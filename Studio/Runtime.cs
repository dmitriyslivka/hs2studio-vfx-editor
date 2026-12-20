using System;
using System.IO;
using System.Collections.Generic;
using UnityEngine;
using Object = UnityEngine.Object;

namespace Aether
{
[Serializable]
public class Layer
{
    public string name = "Particles", color = "#a168ff", end = "#ffffff";
    public int kind, rate = 80, max = 1200, burst, seed = 42, shape, blend, texture, distance, cycles = 1;
    public float duration = 5, delay, life = 2, speed = 1, size = 1, rotation, gravity, radius = 1, angle = 25, x,
                 y, z, orbit, noise, spin, force, opacity = 1, glow = 1, sim = 1, spread, interval = .5f,
                 probability = 1, vx, vy, radial, limit;
    public bool visible = true, locked, loop = true, world, stretch, trails, collision, speedColor, speedSize;
    public int meshType, segments = 64, parent, trigger;
    public float rx, ry, rz, sx = 1, sy = 1, sz = 1, px = 1, py = 1, pz = 1, vz, width = .05f, height = 2,
                             turns = 3, ax = 1, ay = -.5f, az = 1, bx = -1, by = .5f, bz = -1, pull, tx, ty, tz,
                             pulse, scrollX, scrollY, fresnel, shaderNoise;
    public string meshFile = "", image = "";
    public string middle="";
    public bool frontOnly;
    public float ripple,edgeSoft;
    public float speedStart=1, speedMid=1, speedEnd=1;
    public float midAt=.5f, fadeIn, fadeOut, warp;
    public bool animateSize;
    public int ease;
    public float[] energyCurve={1,1,1,1,1};
    public float[] alphaCurve={1,1,1,1,1};
    public float[] curve = { .2f, 1, 1, .7f, 0 };
}
[Serializable]
public class Project
{
    public int version = 2, quality = 2;
    public bool still;
    public string[] baked;
    public float[] envelope, destination;
    public float frameTime;
    public string category, description;
    public string[] tags;
    public string author = "";
    public string name = "Effect";
    public List<Layer> layers = new List<Layer>();
    public static Project Read(string json)
    {
        if (string.IsNullOrEmpty(json) || json.Length > 512000)
            throw new FormatException("Size");
        var p = JsonUtility.FromJson<Project>(json);
        if (p == null || (p.version != 1 && p.version != 2) || p.layers == null || p.layers.Count > 32)
            throw new FormatException("Expected Aether v1/v2");
        int index = 0;
        if (p.version == 1)
            p.quality = 2;
        if(p.envelope!=null && p.envelope.Length!=0 && (p.envelope.Length!=17 || Array.Exists(p.envelope,v=>!(v>=.01f&&v<=3)))) throw new FormatException("Envelope");
        if(p.destination!=null && p.destination.Length!=0 && (p.destination.Length!=3 || Array.Exists(p.destination,v=>!(Mathf.Abs(v)<=20)))) throw new FormatException("Destination");
        if (p.baked!=null && (p.baked.Length>32 || Array.Exists(p.baked, s=>s!=null && s.Length>54000))) throw new FormatException("Particle snapshot");
        if (float.IsNaN(p.frameTime) || p.frameTime < 0 || p.frameTime > 3600) throw new FormatException("Frame");
        if (p.quality < 0 || p.quality > 3 || p.name == null)
            throw new FormatException("Metadata");
        foreach (var l in p.layers)
        {
            Color tmp;
            if (l == null || l.curve == null || l.curve.Length != 5 || l.kind < 0 || l.kind > 11 || l.shape < 0 ||
                l.shape > 6 || l.duration <= 0 || l.life <= 0 || l.cycles < 1 || l.cycles > 64 ||
                l.interval <= 0 || l.delay < 0 || l.radius < 0 || l.size < 0 ||
                !ColorUtility.TryParseHtmlString(l.color, out tmp) ||
                !ColorUtility.TryParseHtmlString(l.end, out tmp))
                throw new FormatException("Invalid layer");
            if(!json.Contains("\"speedStart\"")) l.speedStart=l.speedMid=l.speedEnd=1;
            if(l.ripple<0||l.ripple>1||l.edgeSoft<0||l.edgeSoft>.5f)throw new FormatException("Surface");
            if(l.speedStart<0 || l.speedStart>5 || l.speedMid<0 || l.speedMid>5 || l.speedEnd<0 || l.speedEnd>5 || l.fadeIn+l.fadeOut>1.00001f) throw new FormatException("Curve");
            if(string.IsNullOrEmpty(l.middle) && l.midAt==0) l.midAt=.5f;
            if(l.midAt<=0 || l.midAt>=1 || l.fadeIn<0 || l.fadeIn>1 || l.fadeOut<0 || l.fadeOut>1 || (!string.IsNullOrEmpty(l.middle)&&!ColorUtility.TryParseHtmlString(l.middle,out tmp))) throw new FormatException("Gradient");
            if (p.version == 1)
            {
                l.segments = 64;
                l.sx = l.sy = l.sz = l.px = l.py = l.pz = 1;
                l.height = 2;
                l.width = .05f;
                l.turns = 3;
                l.parent = l.trigger = l.meshType = 0;
            }
            if (l.segments < 8 || l.segments > 192 || l.parent < 0 || l.parent > index++ || l.trigger < 0 ||
                l.trigger > 2 || l.meshType < 0 || l.meshType > 12 || l.max < 0 || l.max > 5000 || l.burst < 0 ||
                l.rate < 0 || l.rate > 1000 || l.opacity < 0 || l.opacity > 1 || l.sim < 0 || l.blend < 0 ||
                l.blend > 1 || l.radius == 0 && (l.kind >= 10 || l.shape == 6))
                throw new FormatException("Geometry, parent or particle limits: " + l.name);
            if(l.ease<0||l.ease>4)throw new FormatException("Ease");
            if(l.energyCurve==null||l.energyCurve.Length==0)l.energyCurve=new float[]{1,1,1,1,1};
            if(l.alphaCurve==null||l.alphaCurve.Length==0)l.alphaCurve=new float[]{1,1,1,1,1};
            foreach(var keys in new[]{l.energyCurve,l.alphaCurve}){
                if(keys.Length!=5)throw new FormatException("Key count");
                foreach(float value in keys)if(!(value>=0 && value<=2))throw new FormatException("Key range");
            }
            foreach (var v in l.curve)
                if (!(v >= 0 && v <= 5))
                    throw new FormatException("Curve");
            foreach (var field in typeof(Layer).GetFields())
                if (field.FieldType == typeof(float))
                {
                    var f = (float)field.GetValue(l);
                    if (float.IsNaN(f) || float.IsInfinity(f) || Mathf.Abs(f) > 100000)
                        throw new FormatException(field.Name);
                }
        }
        p.version = 2;
        return p;
    }
    public string Json()
    {
        return JsonUtility.ToJson(this);
    }
}
public static class ResourcesVfx
{
    static readonly Dictionary<int, Material> materials = new Dictionary<int, Material>();
    static readonly Dictionary<int, Texture2D> textures = new Dictionary<int, Texture2D>();
    static Shader custom;
    public static void Init(string folder)
    {
        MeshBank.Folder = Path.Combine(folder, "Assets");
        Directory.CreateDirectory(MeshBank.Folder);
        string path = Path.Combine(folder, "aetherfx");
        if (File.Exists(path))
            try
            {
                var bundle = AssetBundle.LoadFromFile(path);
                if (bundle != null)
                {
                    custom = bundle.LoadAsset<Shader>("Aether");
                    bundle.Unload(false);
                }
            }
            catch (Exception e)
            {
                Debug.LogWarning(e.Message);
            }
        path = Path.Combine(folder, "core.jpg");
        if (File.Exists(path))
        {
            var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false);
            if (tex.LoadImage(File.ReadAllBytes(path)))
            {
                textures[2] = tex;
            }
            else
                Object.Destroy(tex);
        }
    }
    static Texture2D Texture(int id)
    {
        if (id == 2 && !textures.ContainsKey(2))
            id = 0;
        Texture2D tex;
        if (textures.TryGetValue(id, out tex))
            return tex;
        tex = new Texture2D(128, 128, TextureFormat.RGBA32, true);
        tex.wrapMode = TextureWrapMode.Clamp;
        for (int y = 0; y < 128; y++)
            for (int x = 0; x < 128; x++)
            {
                float u = (x - 63.5f) / 64, v = (y - 63.5f) / 64, r = Mathf.Sqrt(u * u + v * v),
                      a = Mathf.Pow(Mathf.Clamp01(1 - r), 2);
                if (id == 1)
                    a = 1;
                if (id == 3 || id == 4)
                {
                    a = Mathf.Clamp01(1 - Mathf.Abs(r - .86f) * 22);
                    if (id == 4 && r < .8f && Mathf.Abs(Mathf.Sin(5 * Mathf.Atan2(v, u))) < .1f)
                        a = 1;
                }
                tex.SetPixel(x, y, new Color(1, 1, 1, a));
            }
        tex.Apply(true, true);
        textures[id] = tex;
        return tex;
    }
    public static Material Get(int texture, bool alpha, bool front=false, bool occlude=false)
    {
        int key = texture + (occlude ? 40:0) + (front ? 20:0) + (alpha ? 10 : 0);
        Material m;
        if (materials.TryGetValue(key, out m))
            return m;
        if(custom==null || !custom.isSupported)
            Debug.LogWarning("Aether: aetherfx absent or unsupported. UV, Fresnel, funnel distortion, two-sided surfaces and edge masks may differ. Build the bundle for your Studio Unity patch.");
        var shader = custom != null && custom.isSupported
                         ? custom
                         : Shader.Find(alpha ? "Legacy Shaders/Particles/Alpha Blended"
                                             : "Legacy Shaders/Particles/Additive");
        if (shader == null)
            shader = Shader.Find(alpha ? "Particles/Alpha Blended" : "Particles/Additive");
        if (shader == null || !shader.isSupported)
        {
            Debug.LogWarning(
                "Aether: missing particle shader, Sprites/Default fallback may change blending. Build aetherfx.");
            shader = Shader.Find("Sprites/Default");
        }
        if (shader == null || !shader.isSupported)
            throw new InvalidOperationException("No particle shader. Build optional bundle.");
        Debug.Log("Aether shader: " + shader.name);
        m = new Material(shader);
        m.mainTexture = Texture(texture);
        if (m.HasProperty("_Dst"))
            m.SetInt("_Dst", alpha ? 10 : 1);
        if(m.HasProperty("_Cull"))m.SetInt("_Cull",front?2:0);
        if (occlude && m.HasProperty("_DepthWrite")) { m.SetInt("_DepthWrite",1); m.renderQueue=2950; }
        materials[key] = m;
        return m;
    }
    public static void Clear()
    {
        foreach (var m in materials.Values)
            Object.Destroy(m);
        foreach (var t in textures.Values)
            Object.Destroy(t);
        textures.Clear();
        materials.Clear();
        if (custom != null)
            Resources.UnloadAsset(custom);
    }
}
public sealed class TimedLight : MonoBehaviour
{
    public Layer layer;
    public Light source;
    public float time;
    public bool paused;
    void Update()
    {
        if (!paused)
            time += Time.deltaTime * layer.sim;
        float t = time - layer.delay;
        source.enabled = t >= 0 && (layer.loop || t < layer.duration);
        float u=Mathf.Repeat(Mathf.Max(t,0)/layer.duration,1);
        float fade=Mathf.Min(1,Mathf.Min(layer.fadeIn>0?u/layer.fadeIn:1,layer.fadeOut>0?(1-u)/layer.fadeOut:1));
        source.intensity = Mathf.Clamp(fade*layer.opacity * layer.glow * (1 + layer.pulse * Mathf.Sin(t * 5)), 0, 8);
    }
}
public sealed class AetherPhase : MonoBehaviour
{
    public bool paused;
    float duration=.1f, clock;
    Project source;
    bool loop;
    public void Init(Project p){
        source=p;
        foreach(var l in p.layers){duration=Mathf.Max(duration,l.duration+l.delay); loop|=l.loop;}
        Seek(0);
    }
    void Update(){if(!paused)Seek(clock+Time.deltaTime);}
    public void Seek(float t){
        clock=t;
        float u=loop?Mathf.Repeat(t,duration)/duration:Mathf.Clamp01(t/duration);
        float x=u*16;
        int j=Math.Min(15,(int)x);
        var e=source.envelope; var d=source.destination;
        if(e!=null && e.Length==17)transform.localScale=Vector3.one*Mathf.SmoothStep(e[j],e[j+1],x-j);
        if(d!=null && d.Length==3)transform.localPosition=new Vector3(d[0],d[1],d[2])*Mathf.SmoothStep(0,1,u);
    }
}
public static class Runtime
{
    static readonly ParticleSystemShapeType[] Shapes = {
        ParticleSystemShapeType.Sphere, ParticleSystemShapeType.Hemisphere,
        ParticleSystemShapeType.Cone,   ParticleSystemShapeType.Box,
        ParticleSystemShapeType.Circle, ParticleSystemShapeType.SingleSidedEdge
    };
    public static GameObject Build(Project p, Transform parent)
    {
        var root = new GameObject("Aether: " + p.name);
        root.transform.SetParent(parent, false);
        int budget = p.quality == 0 ? 2000 : p.quality == 1 ? 6000 : p.quality==2 ? 12000 : 24000, lights = 0;
        var bank = root.AddComponent<MeshBank>();
        var nodes = new List<GameObject> { root };
        var play = new List<ParticleSystem>();
        var hidden = new HashSet<GameObject>();
        try
        {
            foreach (var l in p.layers)
            {

                var go = new GameObject(l.name);
                nodes.Add(go);
                go.transform.SetParent(nodes[l.parent].transform, false);
                go.SetActive(l.visible);
                if (!l.visible || hidden.Contains(nodes[l.parent]))
                {
                    hidden.Add(go);
                    continue;
                }
                go.transform.localPosition = new Vector3(l.x, l.y, l.z);
                go.transform.localRotation = Quaternion.Euler(l.rx, l.ry, l.rz);
                go.transform.localScale = new Vector3(l.sx, l.sy, l.sz);
                if (l.kind == 10)
                {
                    var body = new GameObject("Surface");
                    body.transform.SetParent(go.transform, false);
                    body.AddComponent<MeshFilter>().sharedMesh = bank.Get(l);
                    var mr = body.AddComponent<MeshRenderer>();
                    mr.sharedMaterial = ResourcesVfx.Get(1, l.blend == 1, l.frontOnly, l.meshType==0 && l.frontOnly && l.blend==1 && string.IsNullOrEmpty(l.image));
                    var surface = body.AddComponent<Surface>();
                    surface.layer = l;
                    surface.view = mr;
                    surface.solid = true;
                    surface.Setup(bank);
                    continue;
                }

                Color start, end;
                ColorUtility.TryParseHtmlString(l.color, out start);
                ColorUtility.TryParseHtmlString(l.end, out end);
                if (l.kind == 4)
                {
                    if (++lights > 3)
                        continue;
                    var ctl = go.AddComponent<TimedLight>();
                    ctl.source = go.AddComponent<Light>();
                    ctl.source.color = start;
                    ctl.source.range = Mathf.Clamp(l.size * 4, .01f, 30);
                    ctl.layer = l;
                    continue;
                }
                if (budget <= 0)
                {
                    Debug.LogWarning("Aether: particle budget reached");
                    continue;
                }
                bool sprite = l.kind == 1 || l.kind == 3 || l.kind == 5 || l.kind == 9 || l.kind == 2;
                var ps = go.AddComponent<ParticleSystem>();
                ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
                ps.useAutoRandomSeed = false;
                ps.randomSeed = (uint)Math.Max(1, l.seed);
                var main = ps.main;
                main.playOnAwake = false;
                main.duration = Mathf.Clamp(l.duration, .05f, 600);
                main.loop = l.loop;
                main.startDelay = Mathf.Max(0, l.delay);
                main.simulationSpeed = Mathf.Clamp(l.sim, .01f, 5);
                main.startLifetime = sprite ? main.duration : Mathf.Clamp(l.life, .01f, 120);
                main.startSpeed =
                    sprite ? 0
                           : new ParticleSystem.MinMaxCurve(l.speed - l.spread * .5f, l.speed + l.spread * .5f);
                main.startSize = Mathf.Max(.001f, l.size) * (sprite ? 2.4f : l.kind == 7 ? .5f : .07f);
                if (l.kind == 11)
                {
                    main.startSize3D = true;
                    main.startSizeX = l.size * l.px;
                    main.startSizeY = l.size * l.py;
                    main.startSizeZ = l.size * l.pz;
                }
                main.startRotation = l.rotation * Mathf.Deg2Rad;
                main.gravityModifier = l.gravity;
                main.maxParticles = Mathf.Clamp(sprite ? 1 : l.max, 1, Math.Min(5000, budget));

                main.simulationSpace =
                    l.world ? ParticleSystemSimulationSpace.World : ParticleSystemSimulationSpace.Local;
                main.scalingMode = ParticleSystemScalingMode.Hierarchy;
                var em = ps.emission;
                em.enabled = true;
                em.rateOverTime = sprite ? 0 : Mathf.Clamp(l.rate, 0, 1000);
                em.rateOverDistance = sprite ? 0 : Mathf.Clamp(l.distance, 0, 500);
                if (sprite || l.burst > 0)
                {
                    var burst = new ParticleSystem.Burst(0, (short)(sprite ? 1 : Mathf.Clamp(l.burst, 0, 2000)));
                    if (!sprite)
                    {
                        burst.repeatInterval = l.interval;
                        burst.cycleCount = l.cycles;
                        burst.probability = Mathf.Clamp01(l.probability);
                    }
                    em.SetBursts(new[] { burst });
                }
                var sh = ps.shape;
                sh.enabled = !sprite;
                if (l.shape == 6)
                {
                    sh.shapeType = ParticleSystemShapeType.Mesh;
                    sh.mesh = bank.Get(l);
                    sh.meshShapeType = ParticleSystemMeshShapeType.Triangle;
                }
                else
                    sh.shapeType = Shapes[l.shape];
                sh.radius = Mathf.Max(.001f, l.radius);
                if(l.shape==4)sh.radiusThickness=0;
                sh.angle = Mathf.Clamp(l.angle, 0, 90);
                sh.scale = l.shape == 3 ? Vector3.one * l.radius : Vector3.one;
                if (l.shape == 2)
                    sh.rotation = new Vector3(-90, 0, 0);
                var v = ps.velocityOverLifetime;
                bool ramp=l.speedStart!=1 || l.speedMid!=1 || l.speedEnd!=1;
                v.enabled = ramp || l.orbit != 0 || l.vx != 0 || l.vy != 0 || l.vz != 0 || l.radial != 0;
                if(ramp){
                    float first=2*(l.speedMid-l.speedStart),second=2*(l.speedEnd-l.speedMid);
                    v.speedModifier=new ParticleSystem.MinMaxCurve(1,new AnimationCurve(
                        new Keyframe(0,l.speedStart,first,first),new Keyframe(.5f,l.speedMid,first,second),new Keyframe(1,l.speedEnd,second,second)));
                }
                v.orbitalZ = l.orbit;
                v.x = l.vx;
                v.y = l.vy;
                v.z = l.vz;
                v.space = ParticleSystemSimulationSpace.Local;
                v.radial = l.radial;
                var limiter = ps.limitVelocityOverLifetime;
                limiter.enabled = l.limit > 0;
                limiter.limit = l.limit;
                limiter.dampen = 1;
                var force = ps.forceOverLifetime;
                force.enabled = l.force != 0;
                force.y = l.force;
                var rot = ps.rotationOverLifetime;
                rot.enabled = true;
                rot.z = (l.spin + (l.kind == 2 ? l.orbit * 57.3f : 0)) * Mathf.Deg2Rad;
                var noise = ps.noise;
                noise.enabled = l.noise > 0;
                noise.strength = l.noise;
                var col = ps.colorOverLifetime;
                col.enabled = true;
                var grad = new Gradient();
                float a = Mathf.Clamp01(l.opacity * l.glow);
                Color mid;
                var keys = ColorUtility.TryParseHtmlString(l.middle ?? "", out mid) ? new[] {new GradientColorKey(start,0),new GradientColorKey(mid,l.midAt),new GradientColorKey(end,1)} : new[] {new GradientColorKey(start,0),new GradientColorKey(end,1)};
                var alphaKeys=new List<GradientAlphaKey>{new GradientAlphaKey(l.fadeIn>0?0:a,0)};
                if(l.fadeIn>0 && l.fadeIn<1)alphaKeys.Add(new GradientAlphaKey(a,l.fadeIn));
                if(l.fadeOut>0 && 1-l.fadeOut>l.fadeIn)alphaKeys.Add(new GradientAlphaKey(a,1-l.fadeOut));
                alphaKeys.Add(new GradientAlphaKey(l.fadeOut>0?0:a,1));
                grad.SetKeys(keys, l.fadeIn+l.fadeOut>0 ? alphaKeys.ToArray() :
                             new[] { new GradientAlphaKey(sprite ? a : 0, 0), new GradientAlphaKey(a, .15f),
                                     new GradientAlphaKey(sprite && l.loop ? a : 0, 1) });
                col.color = new ParticleSystem.MinMaxGradient(grad);
                var curve = new AnimationCurve();
                for (int j = 0; j < 5; j++)
                    curve.AddKey(j * .25f, Mathf.Clamp(l.curve[j], 0, 5));
                var sz = ps.sizeOverLifetime;
                sz.enabled = !sprite || !l.loop || l.animateSize;
                sz.size = new ParticleSystem.MinMaxCurve(1, curve);
                var bySpeed = ps.sizeBySpeed;
                bySpeed.enabled = l.speedSize;
                bySpeed.size = new ParticleSystem.MinMaxCurve(1, curve);
                bySpeed.range = new Vector2(0, 10);
                var tint = ps.colorBySpeed;
                tint.enabled = l.speedColor;
                tint.color = new ParticleSystem.MinMaxGradient(grad);
                tint.range = new Vector2(0, 10);
                var ren = ps.GetComponent<ParticleSystemRenderer>();
                ren.renderMode = l.stretch || l.kind == 8 ? ParticleSystemRenderMode.Stretch
                                                          : ParticleSystemRenderMode.Billboard;
                ren.lengthScale = l.kind == 8 ? 30 : 3;
                int tex = l.kind == 1                  ? 2
                          : l.kind == 9                ? 4
                          : l.kind == 5 || l.kind == 2 ? 3
                          : l.texture == 1             ? 1
                                                       : 0;
                if (l.kind == 11)
                {
                    ren.renderMode = ParticleSystemRenderMode.Mesh;
                    ren.mesh = bank.Get(l);
                    tex = 1;
                    main.maxParticles = Mathf.Min(main.maxParticles, Mathf.Max(1, 200000 / ren.mesh.vertexCount));
                }
                budget -= main.maxParticles;
                ren.sharedMaterial = ResourcesVfx.Get(tex, l.blend == 1);
                var fx = go.AddComponent<Surface>();
                fx.layer = l;
                fx.view = ren;
                fx.Setup(bank);
                if (l.pull != 0)
                {
                    var pull = go.AddComponent<Pull>();
                    pull.system = ps;
                    pull.layer = l;
                }
                var tr = ps.trails;
                tr.enabled = l.trails || l.kind == 6;
                if (tr.enabled)
                {
                    tr.lifetime = .35f;
                    ren.trailMaterial = ResourcesVfx.Get(0, false);
                }
                var collision = ps.collision;
                collision.enabled = l.collision;
                collision.type = ParticleSystemCollisionType.World;
                if (l.trigger != 0)
                {
                    var host = nodes[l.parent].GetComponent<ParticleSystem>();
                    if (host == null)
                        throw new FormatException("Sub-emitter requires a particle parent");
                    var sub = host.subEmitters;
                    sub.enabled = true;
                    sub.AddSubEmitter(ps,
                                      l.trigger == 1 ? ParticleSystemSubEmitterType.Birth
                                                     : ParticleSystemSubEmitterType.Death,
                                      ParticleSystemSubEmitterProperties.InheritNothing);
                }
                else
                    play.Add(ps);
            }
            foreach (var sys in play)
                if (sys.gameObject.activeInHierarchy)
                    sys.Play(false);
            if ((p.envelope!=null && p.envelope.Length==17)||(p.destination!=null && p.destination.Length==3))
                root.AddComponent<AetherPhase>().Init(p);
            return root;
        }
        catch
        {
            Object.Destroy(root);
            throw;
        }
    }
    public static void Control(GameObject root, string op)
    {
        var phase=root.GetComponent<AetherPhase>();
        if(phase!=null){ phase.paused=op!="play"; if(op=="stop")phase.Seek(0); }
        foreach (var ps in root.GetComponentsInChildren<ParticleSystem>(true))
        {
            if (op == "pause")
                ps.Pause(false);
            else if (op == "stop")
                ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            else if (ps.GetComponent<Surface>().layer.trigger == 0)
                ps.Play(false);
        }
        foreach (var s in root.GetComponentsInChildren<Surface>(true))
        {
            s.paused = op != "play";
            s.stopped = op == "stop";
            if (s.stopped)
                s.clock = 0;
            s.Tick();
        }
        foreach (var t in root.GetComponentsInChildren<TimedLight>(true))
        {
            t.paused = op != "play";
            if (op == "stop")
            {
                t.time = -1;
                t.source.enabled = false;
            }
            else if (op == "play" && t.time < 0)
                t.time = 0;
        }
    }
}
}
