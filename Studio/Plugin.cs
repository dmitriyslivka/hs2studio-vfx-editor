using System;
using System.Linq;
using System.IO;
using System.Collections.Generic;
using System.Globalization;
using BepInEx;
using KKAPI.Studio;
using KKAPI.Studio.SaveLoad;
using KKAPI.Utilities;
using ExtensibleSaveFormat;
using Studio;
using UnityEngine;

namespace Aether
{
[BepInPlugin(Id, "Aether VFX", "2.3.0"), BepInProcess("StudioNEOV2"), BepInDependency(KKAPI.KoikatuAPI.GUID)]
public class Plugin : BaseUnityPlugin
{
    public const string Id = "org.aethervfx.hs2.studio.67da32d5";
    void Start()
    {
        if (!StudioAPI.InsideStudio)
            return;
        var dir = Path.GetDirectoryName(Info.Location);
        Controller.Presets = Path.Combine(dir, "Projects");
        Directory.CreateDirectory(Controller.Presets);
        Controller.Files = Path.Combine(dir, "UserProjects");
        Directory.CreateDirectory(Controller.Files);
        Controller.Hotkey =
            Config.Bind("Interface", "ToggleKey", KeyCode.F8, "Set None to use only the on-screen button").Value;
        ResourcesVfx.Init(dir);
        try
        {
            ResourcesVfx.Get(1, false);
            ResourcesVfx.Get(1, true);
        }
        catch (Exception err)
        {
            Logger.LogWarning(err);
        }
        StudioSaveLoadApi.RegisterExtraBehaviour<Controller>(Id);
        Logger.LogInfo("Aether: Unity " + Application.unityVersion);
    }
    void OnDestroy()
    {
        ResourcesVfx.Clear();
    }
}
[Serializable]
public class Request
{
    public string op, file;
    public Project project;
    public int index;
    public Layer layer;
}
[Serializable]
public class Response
{
    public bool ok;
    public string error, state;
    public int id;
    public string[] files;
    public Project project;
}
public sealed class Controller : SceneCustomFunctionController
{
    class Entry
    {
        public Project project;
        public GameObject root;
        public string state = "play";
        public float time;
    }
    internal static string Files, Presets;
    internal static KeyCode Hotkey;
    int page;
    static readonly string[] Groups = {
        " name parent x y z rx ry rz sx sy sz world ",
        " warp meshFile segments radius height width turns ax ay az bx by bz ",
        " ripple edgeSoft frontOnly image color middle midAt fadeIn fadeOut end blend texture opacity glow fresnel pulse shaderNoise scrollX scrollY speedColor ",
        " rate max seed life speedStart speedMid speedEnd speed spread radius angle size px py pz distance stretch trails collision ",
        " rotation spin gravity orbit noise force vx vy vz radial limit pull tx ty tz ",
        " size duration delay loop sim burst cycles interval probability speedSize animateSize "
    };
    static string ColorFields(string value)
    {
        Color c;
        if (!ColorUtility.TryParseHtmlString(value, out c))
            return value;
        GUILayout.BeginHorizontal();
        var prev = GUI.color;
        GUI.color = c;
        GUILayout.Box("  ", GUILayout.Width(24));
        GUI.color = prev;
        float r = GUILayout.HorizontalSlider(c.r, 0, 1), g = GUILayout.HorizontalSlider(c.g, 0, 1),
              b = GUILayout.HorizontalSlider(c.b, 0, 1);
        GUILayout.EndHorizontal();
        return r == c.r && g == c.g && b == c.b ? value : "#" + ColorUtility.ToHtmlStringRGB(new Color(r, g, b));
    }
    static string CheckBuiltIns()
    {
        int count = 0;
        foreach (var path in Directory.GetFiles(Presets, "*.json"))
        {
            var project = Project.Read(File.ReadAllText(path));
            var copy = Project.Read(project.Json());
            if (copy.layers.Count != project.layers.Count)
                throw new FormatException(path);
            foreach (var item in copy.layers)
                if (!string.IsNullOrEmpty(item.image) &&
                    !File.Exists(Path.Combine(MeshBank.Folder, Path.GetFileName(item.image))))
                    throw new FileNotFoundException(item.image);
            count++;
        }
        var probe = new GameObject("Aether mesh check");
        try
        {
            var bank = probe.AddComponent<MeshBank>();
            for (int i = 0; i <= 12; i++)
            {
                if(i==8)continue;
                var mesh = bank.Get(new Layer { meshType = i });
                if (mesh.vertexCount == 0 || mesh.triangles.Length < 3)
                    throw new Exception("Mesh " + i);
                foreach (var point in mesh.vertices)
                    if (float.IsNaN(point.sqrMagnitude) || float.IsInfinity(point.sqrMagnitude))
                        throw new Exception("Mesh coordinates " + i);
            }
        }
        finally
        {
            UnityEngine.Object.Destroy(probe);
        }
        ResourcesVfx.Get(1, true);
        ResourcesVfx.Get(1, false);
        return "OK: " + count + " JSON, 12 meshes, 2 materials";
    }
    static readonly string[] Kinds = { "Частицы", "Ядро", "Орбита", "Ореол", "Свет", "Кольцо",
                                       "Шлейф",   "Дым",  "Луч",    "Знак",  "Меш",  "Меш-частицы" };
    static readonly string[] Meshes = { "Сфера",   "Тор",   "Кольцо", "Цилиндр", "Конус",
                                        "Спираль", "Лента", "Трубка", "OBJ", "Воронка", "Завеса", "Кристалл", "Поток" };
    bool live;
    string clipboard;
    float due;
    int threadId;
    readonly Queue<Action> queue = new Queue<Action>();
    public void Enqueue(string json, Action<string> callback)
    {
        lock (queue)
        {
            if (queue.Count >= 128)
                throw new InvalidOperationException("Queue full");
            queue.Enqueue(() => callback(InvokeJson(json)));
        }
    }
    void Move(int to)
    {
        var prev = draft.layers.ToArray();
        var item = prev[index];
        draft.layers.RemoveAt(index);
        draft.layers.Insert(to, item);
        if (draft.layers.Any(l => l.parent > 0 &&
                                  draft.layers.IndexOf(prev[l.parent - 1]) >= draft.layers.IndexOf(l)))
        {
            draft.layers = prev.ToList();
            message = "Родитель должен быть выше";
            return;
        }
        foreach (var l in draft.layers)
            if (l.parent > 0)
                l.parent = 1 + draft.layers.IndexOf(prev[l.parent - 1]);
        index = to;
    }
    public static Controller Instance { get; private set; }
    readonly Dictionary<int, Entry> entries = new Dictionary<int, Entry>();
    Rect window = new Rect(30, 90, 470, 620);
    Vector2 scroll;
    bool show;
    string file = "MyEffect", message = "";
    int index;
    Project draft = new Project();
    ObjectCtrlInfo target;
    string search="";
    readonly Dictionary<string,string> labels=new Dictionary<string,string>();
    string[] builtIns = new string[0], files = new string[0];
    Stack<string> undo = new Stack<string>(), redo = new Stack<string>();
    float seek;
    void Remember(string s)
    {
        if (undo.Count >= 80)
            undo = new Stack<string>(undo.Take(79).Reverse());
        undo.Push(s);
        redo.Clear();
    }
    void Awake()
    {
        Instance = this;
        threadId = System.Threading.Thread.CurrentThread.ManagedThreadId;
        Refresh();
    }
    void Refresh()
    {
        builtIns = Directory.GetFiles(Presets, "*.json").OrderBy(x=>x).ToArray();
        labels.Clear();
        foreach (var path in builtIns)
        {
            var stem=Path.GetFileNameWithoutExtension(path);
            try
            {
                var info=Project.Read(File.ReadAllText(path));
                labels[path]=stem+" · "+info.category+" · "+info.name;
            }
            catch(Exception e){ labels[path]=stem+" · ! "+e.Message; }
        }
        files = Directory.GetFiles(Files, "*.json")
                    .Select(x => Path.GetFileNameWithoutExtension(x))
                    .OrderBy(x => x)
                    .ToArray();
    }
    static string PathFor(string stem)
    {
        if (string.IsNullOrWhiteSpace(stem) || stem.Length > 100 ||
            stem.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 || stem.Contains(".."))
            throw new ArgumentException("Invalid filename");
        return Path.Combine(Files, stem + ".json");
    }
    void Drop(int id)
    {
        Entry old;
        if (entries.TryGetValue(id, out old))
        {
            if (old.root != null)
            {
                old.root.SetActive(false);
                Destroy(old.root);
            }
            entries.Remove(id);
        }
    }
    void Attach(ObjectCtrlInfo obj, Project project)
    {
        if (obj == null || obj.guideObject == null || obj.guideObject.transformTarget == null)
            throw new InvalidOperationException("Выберите объект с Transform");
        int id = obj.GetSceneId();
        if (id < 0)
            throw new InvalidOperationException("Invalid scene ID");
        var p = Project.Read(project.Json());
        var all=entries.Where(pair=>pair.Key!=id).Select(pair=>pair.Value.project).Concat(new[]{p}).ToArray();
        var visible=all.SelectMany(x=>x.layers).Where(x=>x.visible).ToArray();
        var particles=all.Sum(x=>Math.Min(new[]{2000,6000,12000,24000}[x.quality],x.layers.Where(l=>l.visible && l.kind!=4 && l.kind!=10).Sum(l=>l.kind==0 || l.kind==11 || (l.kind>=6&&l.kind<=8) ? Math.Max(1,l.max):1)));
        if(all.Length>24 || particles>48000 || visible.Length>192 || visible.Count(l=>l.kind>=10)>128 || visible.Count(l=>l.kind==4)>12)
            throw new InvalidOperationException("Aether: scene budget exceeded (24 FX, 48k particles, 192 layers, 128 mesh layers, 12 lights)");
        var root = Runtime.Build(p, obj.guideObject.transformTarget);
        var instance = new Entry { project = p, root = root };
        try { if (p.still) Freeze(instance, p.frameTime); }
        catch { UnityEngine.Object.Destroy(root); throw; }
        Drop(id);
        entries[id] = instance;
    }
    // Browser points: local XYZ Q9, relative brightness Q13, little endian.
    static void RestorePoints(Surface surface,string encoded)
    {
        var l=surface.layer;
        if(l.world || !(l.kind==0 || l.kind==6 || l.kind==7 || l.kind==8))return;
        var ps=surface.GetComponent<ParticleSystem>();
        if(ps==null)return;
        var bytes=Convert.FromBase64String(encoded);
        if(bytes.Length%8!=0)throw new FormatException("Aether: point stride");
        int count=Math.Min(bytes.Length/8,ps.main.maxParticles);
        var particles=new ParticleSystem.Particle[count];
        for(int i=0;i<count;i++){
            int k=i*8;
            float energy=BitConverter.ToUInt16(bytes,k+6)/8192f;
            particles[i].position=new Vector3(BitConverter.ToInt16(bytes,k),BitConverter.ToInt16(bytes,k+2),BitConverter.ToInt16(bytes,k+4))/512f;
            particles[i].startLifetime=2;particles[i].remainingLifetime=1;
            particles[i].startSize=l.size*(l.kind==7?.5f:.09f)*Mathf.Sqrt(energy);
            particles[i].startColor=new Color(1,1,1,Mathf.Clamp01(energy));
        }
        ps.SetParticles(particles,count);
        ps.Pause(false);
    }
    static void Freeze(Entry active, float pos)
    {
        if(pos!=active.project.frameTime)active.project.baked=null;
        active.time = pos;
        var phase=active.root.GetComponent<AetherPhase>();
        if(phase!=null){phase.paused=true;phase.Seek(pos);}
        foreach (var ps in active.root.GetComponentsInChildren<ParticleSystem>(true))
            ps.Simulate(pos, false, true, false);
        foreach (var surface in active.root.GetComponentsInChildren<Surface>(true))
        {
            surface.clock = pos * surface.layer.sim;
            surface.paused = true;
            surface.stopped = false;
            surface.Tick();
            var project=active.project;
            int index=project.layers.IndexOf(surface.layer);
            if (project.baked!=null && pos==project.frameTime && index>=0 && index<project.baked.Length && !string.IsNullOrEmpty(project.baked[index]))
                RestorePoints(surface, project.baked[index]);
        }
        foreach (var light in active.root.GetComponentsInChildren<TimedLight>(true))
        {
            light.time = pos * light.layer.sim;
            light.paused = true;
        }
        active.state = "pause";
        active.project.still = true;
        active.project.frameTime = pos;
    }
    void Bind(ObjectCtrlInfo obj)
    {
        due = 0;
        live = false;
        target = obj;
        seek = 0;
        Entry e;
        draft = obj != null && entries.TryGetValue(obj.GetSceneId(), out e) ? Project.Read(e.project.Json())
                                                                            : new Project();
        index = 0;
        scroll = Vector2.zero;
        undo.Clear();
        redo.Clear();
        message = "";
    }
    protected override void OnObjectsSelected(List<ObjectCtrlInfo> objects)
    {
        Bind(objects.FirstOrDefault());
    }
    protected override void OnObjectDeleted(ObjectCtrlInfo obj)
    {
        Drop(obj.objectInfo.dicKey);
        if (target == obj)
            Bind(null);
    }
    protected override void OnObjectVisibilityToggled(ObjectCtrlInfo obj, bool visible)
    {
        Entry e;
        if (entries.TryGetValue(obj.objectInfo.dicKey, out e) && e.root != null)
        {
            e.root.SetActive(visible);
            if (visible && e.state == "play")
                Runtime.Control(e.root, "play");
        }
    }
    protected override void OnSceneSave()
    {
        var data = new PluginData { version = 2 };
        foreach (var e in entries)
            if (e.Value.root != null)
                data.data[e.Key.ToString()] = e.Value.project.Json();
        SetExtendedData(data);
    }
    protected override void OnSceneLoad(SceneOperationKind op, ReadOnlyDictionary<int, ObjectCtrlInfo> objects)
    {
        if (op != SceneOperationKind.Import)
            foreach (var id in entries.Keys.ToArray())
                Drop(id);
        Bind(null);
        if (op == SceneOperationKind.Clear)
            return;
        var data = GetExtendedData();
        if (data == null || (data.version != 1 && data.version != 2))
            return;
        foreach (var x in objects)
        {
            object json;
            if (data.data.TryGetValue(x.Key.ToString(), out json))
                try
                {
                    Attach(x.Value, Project.Read((string)json));
                }
                catch (Exception e)
                {
                    Debug.LogWarning("Aether load: " + e);
                }
        }
    }
    protected override void OnObjectsCopied(ReadOnlyDictionary<int, ObjectCtrlInfo> objects)
    {
        foreach (var x in objects)
        {
            Entry e;
            if (entries.TryGetValue(x.Key, out e))
                try
                {
                    Attach(x.Value, e.project);
                }
                catch (Exception err)
                {
                    Debug.LogWarning(err);
                }
        }
    }
    // Call only from Unity's main thread. No network listener or arbitrary path access.
    public string InvokeJson(string json)
    {
        if (System.Threading.Thread.CurrentThread.ManagedThreadId != threadId)
            throw new InvalidOperationException("Use Enqueue from worker threads");
        var r = new Response { id = -1 };
        try
        {
            if (json == null || json.Length > 512000)
                throw new FormatException("Request size");
            var q = JsonUtility.FromJson<Request>(json);
            if (q.op == "types")
                r.files = Kinds;
            else if (q.op == "presets")
                r.files = Directory.GetFiles(Presets, "*.json")
                              .Select(x => Path.GetFileNameWithoutExtension(x))
                              .ToArray();
            else if (q.op == "list")
            {
                Refresh();
                r.files = files;
            }
            else
            {
                var obj = StudioAPI.GetSelectedObjects().FirstOrDefault();
                if (obj == null)
                    throw new InvalidOperationException("Select an anchor");
                r.id = obj.GetSceneId();
                Entry e;
                if (q.op == "create")
                    Attach(obj, q.project ?? new Project());
                else if (q.op == "preset")
                    Attach(obj, Project.Read(
                                    File.ReadAllText(Path.Combine(Presets, Path.GetFileName(PathFor(q.file))))));
                else if (q.op == "load")
                    Attach(obj, Project.Read(File.ReadAllText(PathFor(q.file))));
                if (!entries.TryGetValue(r.id, out e))
                    throw new InvalidOperationException("No effect");
                switch (q.op)
                {
                case "delete":
                    Drop(r.id);
                    Bind(obj);
                    e = new Entry { state = "deleted" };
                    break;
                case "preset":
                case "create":
                case "load":
                    Bind(obj);
                    break;
                case "get":
                case "state":
                case "layers":
                    break;
                case "add":
                case "set":
                    var p = Project.Read(e.project.Json());
                    if (q.op == "add")
                        p.layers.Add(q.layer ?? new Layer());
                    else
                        p.layers[q.index] = q.layer;
                    Attach(obj, p);
                    e = entries[r.id];
                    Bind(obj);
                    break;
                case "save":
                    File.WriteAllText(PathFor(q.file), e.project.Json());
                    Refresh();
                    break;
                case "pause":
                case "play":
                case "stop":
                    Runtime.Control(e.root, q.op);
                    e.state = q.op;
                    e.project.baked=null;
                    e.project.still = q.op == "pause";
                    e.project.frameTime = Mathf.Clamp(e.time,0,3600);
                    if (q.op == "stop")
                        e.time = 0;
                    break;
                default:
                    throw new ArgumentException("Unknown operation");
                }
                r.project = e.project;
                r.state = e.state;
            }
            r.ok = true;
        }
        catch (Exception ex)
        {
            r.error = ex.Message;
        }
        return JsonUtility.ToJson(r);
    }
    void Update()
    {
        foreach (var item in entries.Values)
            if (item.root != null && item.root.activeInHierarchy && item.state == "play")
                item.time += Time.deltaTime;
        for (int i = 0; i < 8; i++)
        {
            Action job;
            lock (queue)
            {
                if (queue.Count == 0)
                    break;
                job = queue.Dequeue();
            }
            try
            {
                job();
            }
            catch (Exception err)
            {
                Debug.LogWarning(err);
            }
        }
        if (live && due != 0 && Time.unscaledTime >= due && target != null)
        {
            due = 0;
            try
            {
                Attach(target, draft);
                message = "Live";
            }
            catch (Exception ex)
            {
                message = ex.Message;
            }
        }
        if (Hotkey != KeyCode.None && Input.GetKeyDown(Hotkey) && !Input.GetKey(KeyCode.LeftControl))
        {
            show = !show;
            if (show)
            {
                Bind(StudioAPI.GetSelectedObjects().FirstOrDefault());
                Refresh();
            }
        }
    }
    void OnGUI()
    {
        if (!StudioAPI.StudioLoaded)
            return;
        if (GUI.Button(new Rect(Screen.width - 126, 65, 118, 28), "Aether VFX · " + Hotkey))
        {
            show = !show;
            if (show)
            {
                Bind(StudioAPI.GetSelectedObjects().FirstOrDefault());
                Refresh();
            }
        }
        if (show)
        {
            window.height = Mathf.Min(700, Screen.height - 100);
            window = GUI.Window(176882001, window, Panel, "Aether VFX · Studio");
        }
    }
    static bool Btn(string s)
    {
        return GUILayout.Button(s);
    }
    void Change(Action a)
    {
        try
        {
            Project.Read(draft.Json());
            Remember(draft.Json());
        }
        catch (FormatException)
        {
        }
        a();
    }
    void Panel(int id)
    {
        try
        {
            string initial = draft.Json();
            GUILayout.Label(target == null ? "Выберите объект в дереве Studio · " + message
                                           : "Объект #" + target.GetSceneId() + " · " + message);
            GUILayout.BeginHorizontal();
            if (Btn("Новый"))
                Change(() => draft = new Project());
            if (Btn("+ Слой") && draft.layers.Count < 32)
                Change(() =>
                       {
                           index = draft.layers.Count;
                           draft.layers.Add(new Layer());
                       });
            if (Btn("Отмена") && undo.Count > 0)
            {
                redo.Push(draft.Json());
                draft = Project.Read(undo.Pop());
            }
            if (Btn("Повтор") && redo.Count > 0)
            {
                undo.Push(draft.Json());
                draft = Project.Read(redo.Pop());
            }
            GUILayout.EndHorizontal();
            GUILayout.BeginHorizontal();
            file = GUILayout.TextField(file, 90);
            if (Btn("Открыть"))
                try
                {
                    var next = Project.Read(File.ReadAllText(PathFor(file)));
                    Change(() => draft = next);
                }
                catch (Exception e)
                {
                    message = e.Message;
                }
            if (Btn("JSON ↓"))
                try
                {
                    File.WriteAllText(PathFor(file), Project.Read(draft.Json()).Json());
                    Refresh();
                    message = "Сохранено";
                }
                catch (Exception e)
                {
                    message = e.Message;
                }
            if (Btn("Тест"))
                try
                {
                    message = CheckBuiltIns();
                    Debug.Log("Aether: " + message);
                }
                catch (Exception err)
                {
                    message = err.Message;
                    Debug.LogError(err);
                }
            if (Btn("↻"))
                Refresh();
            GUILayout.EndHorizontal();
            GUILayout.BeginHorizontal();
            live = GUILayout.Toggle(live, "Live");
            if (Btn("Применить"))
                try
                {
                    Attach(target, draft);
                    message = "Применено";
                }
                catch (Exception e)
                {
                    message = e.Message;
                }
            foreach (var op in new[] { "play", "pause", "stop" })
                if (Btn(op) && target != null)
                {
                    Entry entry;
                    if (entries.TryGetValue(target.GetSceneId(), out entry))
                    {
                        Runtime.Control(entry.root, op);
                        entry.state = op;
                        draft.baked=entry.project.baked=null;
                        entry.project.still = draft.still = op == "pause";
                        entry.project.frameTime = draft.frameTime = Mathf.Clamp(entry.time,0,3600);
                        if (op == "stop")
                            entry.time = 0;
                    }
                }
            if (Btn("Снять") && target != null)
            {
                Drop(target.GetSceneId());
                live = false;
                due = 0;
            }
            GUILayout.EndHorizontal();
            Entry active;
            if (target != null && entries.TryGetValue(target.GetSceneId(), out active) && active.root != null)
            {
                GUILayout.Label(
                    "Частиц: " + active.root.GetComponentsInChildren<ParticleSystem>().Sum(x => x.particleCount) +
                    " · " + (Time.smoothDeltaTime * 1000).ToString("F1") + " мс/кадр");
                float duration =
                    active.project.layers.Select(layer => layer.duration + layer.delay).DefaultIfEmpty(1).Max();
                seek = active.state == "play" && active.project.layers.Any(x => x.loop)
                           ? Mathf.Repeat(active.time, duration)
                           : Mathf.Min(active.time, duration);
                GUILayout.BeginHorizontal();
                GUILayout.Label("Кадр: " + seek.ToString("0.00") + " с", GUILayout.Width(110));
                float pos = GUILayout.HorizontalSlider(seek, 0, duration);
                GUILayout.EndHorizontal();
                if (pos != seek)
                {
                    Freeze(active, pos);
                    seek = pos;
                    draft.baked=null; draft.still = true; draft.frameTime = pos;
                }
            }
            scroll = GUILayout.BeginScrollView(scroll);
            string before = draft.Json();
            draft.quality = GUILayout.SelectionGrid(draft.quality, new[] { "2k", "6k", "12k", "24k" }, 4);
            draft.name = GUILayout.TextField(draft.name, 80);
            GUILayout.BeginHorizontal();
            if(Btn("Свет −10%"))foreach(var item in draft.layers)if(!item.locked)item.glow*=.9f;
            if(Btn("Свет +10%"))foreach(var item in draft.layers)if(!item.locked)item.glow=Mathf.Min(16,item.glow*1.1f);
            if(Btn("Обновить список"))Refresh();
            GUILayout.EndHorizontal();
            for (int i = 0; i < draft.layers.Count; i++)
                if (Btn((index == i ? "▶ " : "") + (i + 1) + ". " + draft.layers[i].name))
                    index = i;
            if (draft.layers.Count > 0)
            {
                index = Mathf.Clamp(index, 0, draft.layers.Count - 1);
                var l = draft.layers[index];
                GUILayout.BeginHorizontal();
                if (Btn("Дублировать") && draft.layers.Count < 32)
                    draft.layers.Add(JsonUtility.FromJson<Layer>(JsonUtility.ToJson(l)));
                if (Btn("Выше") && index > 0)
                    Move(index - 1);
                if (Btn("Ниже") && index < draft.layers.Count - 1)
                    Move(index + 1);
                if (Btn("Удалить") && !l.locked)
                {
                    draft.layers.Remove(l);
                    foreach (var other in draft.layers)
                    {
                        if (other.parent == index + 1)
                        {
                            other.parent = 0;
                            other.trigger = 0;
                        }
                        else if (other.parent > index + 1)
                            other.parent--;
                    }
                }
                GUILayout.EndHorizontal();
                GUILayout.BeginHorizontal();
                l.visible = GUILayout.Toggle(l.visible, "Виден");
                l.locked = GUILayout.Toggle(l.locked, "Замок");
                if (Btn("Копия"))
                    clipboard = JsonUtility.ToJson(l);
                GUI.enabled = !l.locked && draft.layers.Contains(l);
                if (Btn("Вставить") && clipboard != null)
                {
                    var c = JsonUtility.FromJson<Layer>(clipboard);
                    c.parent = l.parent;
                    c.locked = false;
                    draft.layers[index] = l = c;
                }
                if (Btn("Seed ↻"))
                    l.seed = UnityEngine.Random.Range(1, 99999);
                GUILayout.EndHorizontal();
                l.kind = GUILayout.SelectionGrid(l.kind, Kinds, 4);
                page = GUILayout.SelectionGrid(
                    page, new[] { "Объект", "Форма", "Материал", "Частицы", "Движение", "Время" }, 3);
                if (page == 3)
                    l.shape = GUILayout.SelectionGrid(
                        l.shape, new[] { "Sphere", "Half", "Cone", "Box", "Circle", "Edge", "Mesh" }, 7);
                if (page == 1 && (l.kind >= 10 || l.shape == 6))
                    l.meshType = GUILayout.SelectionGrid(l.meshType, Meshes, 3);
                if (page == 3)
                    l.trigger = GUILayout.SelectionGrid(l.trigger, new[] { "Обычный", "Рождение", "Смерть" }, 3);
                if (page == 0)
                    GUILayout.Label("parent: 0 = корень, иначе номер предыдущего слоя");
                foreach (var f in typeof(Layer).GetFields())
                {
                    if (!Groups[page].Contains(" " + f.Name + " "))
                        continue;
                    GUILayout.BeginHorizontal();
                    GUILayout.Label(f.Name, GUILayout.Width(115));
                    var value = f.GetValue(l);
                    if (value is bool)
                        f.SetValue(l, GUILayout.Toggle((bool)value, ""));
                    else if (f.FieldType == typeof(string))
                        f.SetValue(l, GUILayout.TextField((string)value ?? "", 80));
                    else
                    {
                        float n = Convert.ToSingle(value);
                        float hi = f.Name == "rate"                                                  ? 400
                                   : f.Name == "max"                                                 ? 5000
                                   : f.Name == "segments"                                            ? 192
                                   : f.Name == "parent"                                              ? index
                                   : " rx ry rz rotation spin ".Contains(" " + f.Name + " ")         ? 360
                                   : f.Name == "opacity" || f.Name == "texture" || f.Name == "blend" ? 1
                                                                                                     : 10;
                        float min =
                            " speed x y z gravity orbit force spin rx ry rz ax ay az bx by bz vx vy vz tx ty tz pull scrollX scrollY "
                                    .Contains(" " + f.Name + " ")
                                ? -hi
                                : 0;
                        if (f.Name == "segments")
                            min = 8;
                        if (f.Name == "cycles")
                            min = 1;
                        if (" radius life duration interval ".Contains(" " + f.Name + " "))
                            min = .001f;
                        float q = GUILayout.HorizontalSlider(n, Mathf.Min(min, n), Mathf.Max(n, hi, .001f));
                        string s = GUILayout.TextField(n.ToString("0.###", CultureInfo.InvariantCulture),
                                                       GUILayout.Width(80));
                        float typed;
                        if (float.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out typed) &&
                            s != n.ToString("0.###", CultureInfo.InvariantCulture))
                            q = typed;
                        if (q != n)
                        {
                            if (value is int)
                                f.SetValue(l, Mathf.RoundToInt(q));
                            else
                                f.SetValue(l, q);
                        }
                    }
                    GUILayout.EndHorizontal();
                }
                if (page == 2)
                {
                    GUILayout.Label("Градиент: начало и конец (RGB)");
                    l.color = ColorFields(l.color);
                    l.end = ColorFields(l.end);
                }
                if (page == 5)
                {
                    if(l.kind==10){
                        l.ease=GUILayout.SelectionGrid(l.ease,new[]{"Авто","Linear","In","Out","In/Out"},5);
                        GUILayout.Label("Интенсивность: 0 / 25 / 50 / 75 / 100 %");
                        for(int k=0;k<5;k++)l.energyCurve[k]=GUILayout.HorizontalSlider(l.energyCurve[k],0,2);
                        GUILayout.Label("Прозрачность: 0 / 25 / 50 / 75 / 100 %");
                        for(int k=0;k<5;k++)l.alphaCurve[k]=GUILayout.HorizontalSlider(l.alphaCurve[k],0,2);
                    }
                    GUILayout.Label("Размер: 0 / 25 / 50 / 75 / 100 %");
                    foreach (var j in Enumerable.Range(0, 5))
                        l.curve[j] = GUILayout.HorizontalSlider(l.curve[j], 0, 2);
                }
            }
            GUI.enabled = true;
            if (before != draft.Json())
            {
                try
                {
                    Project.Read(before);
                    Remember(before);
                }
                catch (FormatException)
                {
                }
            }
            GUILayout.Label("Проекты и пресеты · выбрать, затем Открыть");
            foreach (var f in files)
                if (Btn(f))
                    file = f;
            GUILayout.Label("Встроенные · поиск по категории или названию");
            search=GUILayout.TextField(search,64);
            foreach (var path in builtIns)
                if (labels[path].IndexOf(search,StringComparison.OrdinalIgnoreCase)>=0 && Btn(labels[path]))
                {
                    try {
                        var project = Project.Read(File.ReadAllText(path));
                        Change(() => draft = project);
                        message=project.description ?? project.name;
                        scroll=Vector2.zero;
                    } catch(Exception error) { message=error.Message; }
                }
            if (initial != draft.Json() && live && due == 0)
                due = Time.unscaledTime + .12f;
            GUILayout.EndScrollView();
            GUI.DragWindow(new Rect(0, 0, 450, 22));
        }
        catch (Exception e)
        {
            message = e.Message;
        }
    }
}
}
