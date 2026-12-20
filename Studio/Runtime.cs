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
    public float duration = 5, delay, life = 2, speed = 1, size = 1, rotation, gravity, radius = 1, angle = 25, x, y, z,
                 orbit, noise, spin, force, opacity = 1, glow = 1, sim = 1, spread, interval = .5f, probability = 1, vx,
                 vy, radial, limit;
    public bool visible = true, locked, loop = true, world, stretch, trails, collision, speedColor, speedSize;
    public float[] curve = { .2f, 1, 1, .7f, 0 };
}
[Serializable]
public class Project
{
    public int version = 1;
    public string name = "Effect";
    public List<Layer> layers = new List<Layer>();
    public static Project Read(string json)
    {
        if (string.IsNullOrEmpty(json) || json.Length > 512000)
            throw new FormatException("Size");
        var p = JsonUtility.FromJson<Project>(json);
        if (p == null || p.version != 1 || p.layers == null || p.layers.Count > 32)
            throw new FormatException("Expected Aether v1");
        foreach (var l in p.layers)
        {
            Color tmp;
            if (l == null || l.curve == null || l.curve.Length != 5 || l.kind < 0 || l.kind > 9 || l.shape < 0 ||
                l.shape > 5 || l.duration <= 0 || l.life <= 0 || l.cycles < 1 || l.cycles > 64 || l.interval <= 0 ||
                l.delay < 0 || l.radius < 0 || l.size < 0 || !ColorUtility.TryParseHtmlString(l.color, out tmp) ||
                !ColorUtility.TryParseHtmlString(l.end, out tmp))
                throw new FormatException("Invalid layer");
            foreach (var field in typeof(Layer).GetFields())
                if (field.FieldType == typeof(float))
                {
                    var f = (float)field.GetValue(l);
                    if (float.IsNaN(f) || float.IsInfinity(f) || Mathf.Abs(f) > 100000)
                        throw new FormatException(field.Name);
                }
        }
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
    public static Material Get(int texture, bool alpha)
    {
        int key = texture + (alpha ? 10 : 0);
        Material m;
        if (materials.TryGetValue(key, out m))
            return m;
        var shader = custom != null && custom.isSupported ? custom
                                                          : Shader.Find(alpha ? "Legacy Shaders/Particles/Alpha Blended"
                                                                              : "Legacy Shaders/Particles/Additive");
        if (shader == null)
            shader = Shader.Find(alpha ? "Particles/Alpha Blended" : "Particles/Additive");
        if (shader == null)
            shader = Shader.Find("Sprites/Default");
        if (shader == null)
            throw new InvalidOperationException("No particle shader. Build optional bundle.");
        m = new Material(shader);
        m.mainTexture = Texture(texture);
        if (m.HasProperty("_Dst"))
            m.SetInt("_Dst", alpha ? 10 : 1);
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
        source.intensity = layer.opacity * layer.glow * (1 + .2f * Mathf.Sin(t * 6));
    }
}
public static class Runtime
{
    static readonly ParticleSystemShapeType[] Shapes = {
        ParticleSystemShapeType.Sphere, ParticleSystemShapeType.Hemisphere, ParticleSystemShapeType.Cone,
        ParticleSystemShapeType.Box,    ParticleSystemShapeType.Circle,     ParticleSystemShapeType.SingleSidedEdge
    };
    public static GameObject Build(Project p, Transform parent)
    {
        var root = new GameObject("Aether: " + p.name);
        root.transform.SetParent(parent, false);
        int budget = 12000, lights = 0;
        try
        {
            foreach (var l in p.layers)
            {
                if (!l.visible)
                    continue;
                var go = new GameObject(l.name);
                go.transform.SetParent(root.transform, false);
                go.transform.localPosition = new Vector3(l.x, l.y, l.z);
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
                    Debug.LogWarning("Aether: 12000 particle budget reached");
                    break;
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
                    sprite ? 0 : new ParticleSystem.MinMaxCurve(l.speed - l.spread * .5f, l.speed + l.spread * .5f);
                main.startSize = Mathf.Max(.001f, l.size) * (sprite ? 2.4f : l.kind == 7 ? .5f : .07f);
                main.startRotation = l.rotation * Mathf.Deg2Rad;
                main.gravityModifier = l.gravity;
                main.maxParticles = Mathf.Clamp(sprite ? 1 : l.max, 1, Math.Min(5000, budget));
                budget -= main.maxParticles;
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
                sh.shapeType = Shapes[l.shape];
                sh.radius = Mathf.Max(.001f, l.radius);
                sh.angle = Mathf.Clamp(l.angle, 0, 90);
                sh.scale = l.shape == 3 ? Vector3.one * l.radius : Vector3.one;
                if (l.shape == 2)
                    sh.rotation = new Vector3(-90, 0, 0);
                var v = ps.velocityOverLifetime;
                v.enabled = l.orbit != 0 || l.vx != 0 || l.vy != 0 || l.radial != 0;
                v.orbitalZ = l.orbit;
                v.x = l.vx;
                v.y = l.vy;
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
                grad.SetKeys(new[] { new GradientColorKey(start, 0), new GradientColorKey(end, 1) },
                             new[] { new GradientAlphaKey(sprite ? a : 0, 0), new GradientAlphaKey(a, .15f),
                                     new GradientAlphaKey(sprite && l.loop ? a : 0, 1) });
                col.color = new ParticleSystem.MinMaxGradient(grad);
                var curve = new AnimationCurve();
                for (int j = 0; j < 5; j++)
                    curve.AddKey(j * .25f, Mathf.Clamp(l.curve[j], 0, 5));
                var sz = ps.sizeOverLifetime;
                sz.enabled = !sprite || !l.loop;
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
                ren.renderMode =
                    l.stretch || l.kind == 8 ? ParticleSystemRenderMode.Stretch : ParticleSystemRenderMode.Billboard;
                ren.lengthScale = l.kind == 8 ? 30 : 3;
                int tex = l.kind == 1 ? 2 : l.kind == 9 ? 4 : l.kind == 5 || l.kind == 2 ? 3 : l.texture == 1 ? 1 : 0;
                ren.sharedMaterial = ResourcesVfx.Get(tex, l.blend == 1);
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
                ps.Play();
            }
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
        foreach (var ps in root.GetComponentsInChildren<ParticleSystem>(true))
        {
            if (op == "pause")
                ps.Pause();
            else if (op == "stop")
                ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            else
                ps.Play();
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
