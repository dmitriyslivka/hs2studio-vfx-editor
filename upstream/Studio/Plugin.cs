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
[BepInPlugin(Id, "Aether VFX", "1.0.0"), BepInProcess("StudioNEOV2"), BepInDependency(KKAPI.KoikatuAPI.GUID)]
public class Plugin : BaseUnityPlugin
{
    public const string Id = "org.aethervfx.hs2.studio.67da32d5";
    void Start()
    {
        if (!StudioAPI.InsideStudio)
            return;
        var dir = Path.GetDirectoryName(Info.Location);
        Controller.Files = Path.Combine(dir, "Projects");
        Directory.CreateDirectory(Controller.Files);
        ResourcesVfx.Init(dir);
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
    }
    internal static string Files;
    public static Controller Instance { get; private set; }
    readonly Dictionary<int, Entry> entries = new Dictionary<int, Entry>();
    Rect window = new Rect(30, 90, 470, 620);
    Vector2 scroll;
    bool show;
    string file = "MyEffect", message = "";
    int index;
    Project draft = new Project();
    ObjectCtrlInfo target;
    string[] files = new string[0];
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
        Refresh();
    }
    void Refresh()
    {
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
        var root = Runtime.Build(p, obj.guideObject.transformTarget);
        Drop(id);
        entries[id] = new Entry { project = p, root = root };
    }
    void Bind(ObjectCtrlInfo obj)
    {
        target = obj;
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
            e.root.SetActive(visible);
    }
    protected override void OnSceneSave()
    {
        var data = new PluginData { version = 1 };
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
        if (data == null || data.version != 1)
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
        var r = new Response { id = -1 };
        try
        {
            if (json == null || json.Length > 512000)
                throw new FormatException("Request size");
            var q = JsonUtility.FromJson<Request>(json);
            if (q.op == "list")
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
                else if (q.op == "load")
                    Attach(obj, Project.Read(File.ReadAllText(PathFor(q.file))));
                if (!entries.TryGetValue(r.id, out e))
                    throw new InvalidOperationException("No effect");
                switch (q.op)
                {
                case "create":
                case "load":
                    Bind(obj);
                    break;
                case "get":
                case "state":
                case "layers":
                    break;
                case "set":
                    var p = Project.Read(e.project.Json());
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
        if (Input.GetKeyDown(KeyCode.F8))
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
        if (GUI.Button(new Rect(Screen.width - 126, 65, 118, 28), "Aether VFX · F8"))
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
        Remember(draft.Json());
        a();
    }
    void Panel(int id)
    {
        try
        {
            GUILayout.Label(target == null ? "Выберите объект в дереве Studio"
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
            if (Btn("↻"))
                Refresh();
            GUILayout.EndHorizontal();
            GUILayout.BeginHorizontal();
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
                    }
                }
            if (Btn("Снять") && target != null)
                Drop(target.GetSceneId());
            GUILayout.EndHorizontal();
            Entry active;
            if (target != null && entries.TryGetValue(target.GetSceneId(), out active) && active.root != null)
            {
                float duration =
                    active.project.layers.Select(layer => layer.duration + layer.delay).DefaultIfEmpty(1).Max();
                GUILayout.BeginHorizontal();
                GUILayout.Label("Кадр: " + seek.ToString("0.00") + " с", GUILayout.Width(110));
                float pos = GUILayout.HorizontalSlider(seek, 0, duration);
                GUILayout.EndHorizontal();
                if (pos != seek)
                {
                    seek = pos;
                    foreach (var ps in active.root.GetComponentsInChildren<ParticleSystem>())
                        ps.Simulate(pos, true, true, false);
                    foreach (var light in active.root.GetComponentsInChildren<TimedLight>())
                    {
                        light.time = pos * light.layer.sim;
                        light.paused = true;
                    }
                    active.state = "pause";
                }
            }
            scroll = GUILayout.BeginScrollView(scroll);
            string before = draft.Json();
            draft.name = GUILayout.TextField(draft.name, 80);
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
                {
                    draft.layers.RemoveAt(index);
                    draft.layers.Insert(--index, l);
                }
                if (Btn("Ниже") && index < draft.layers.Count - 1)
                {
                    draft.layers.RemoveAt(index);
                    draft.layers.Insert(++index, l);
                }
                if (Btn("Удалить"))
                    draft.layers.Remove(l);
                GUILayout.EndHorizontal();
                l.kind = GUILayout.SelectionGrid(
                    l.kind,
                    new[] { "Частицы", "Ядро", "Орбита", "Ореол", "Свет", "Кольцо", "Шлейф", "Дым", "Луч", "Знак" }, 5);
                l.shape =
                    GUILayout.SelectionGrid(l.shape, new[] { "Sphere", "Half", "Cone", "Box", "Circle", "Edge" }, 6);
                foreach (var f in typeof(Layer).GetFields())
                {
                    if (f.Name == "kind" || f.Name == "shape" || f.Name == "curve")
                        continue;
                    GUILayout.BeginHorizontal();
                    GUILayout.Label(f.Name, GUILayout.Width(115));
                    var value = f.GetValue(l);
                    if (value is bool)
                        f.SetValue(l, GUILayout.Toggle((bool)value, ""));
                    else if (value is string)
                        f.SetValue(l, GUILayout.TextField((string)value, 80));
                    else
                    {
                        float n = Convert.ToSingle(value);
                        float hi = f.Name == "rate"                                                  ? 400
                                   : f.Name == "max"                                                 ? 5000
                                   : f.Name == "rotation" || f.Name == "spin"                        ? 360
                                   : f.Name == "opacity" || f.Name == "texture" || f.Name == "blend" ? 1
                                                                                                     : 10;
                        float min = " speed x y z gravity orbit force spin ".Contains(" " + f.Name + " ") ? -hi : 0;
                        float q = GUILayout.HorizontalSlider(n, min, Mathf.Max(n, hi));
                        string s =
                            GUILayout.TextField(n.ToString("0.###", CultureInfo.InvariantCulture), GUILayout.Width(80));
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
                GUILayout.Label("Размер: 0 / 25 / 50 / 75 / 100 %");
                foreach (var j in Enumerable.Range(0, 5))
                    l.curve[j] = GUILayout.HorizontalSlider(l.curve[j], 0, 1);
            }
            if (before != draft.Json())
            {
                Remember(before);
            }
            GUILayout.Label("Проекты и пресеты · выбрать, затем Открыть");
            foreach (var f in files)
                if (Btn(f))
                    file = f;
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
