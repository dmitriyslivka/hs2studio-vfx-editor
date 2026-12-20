using UnityEditor;
using UnityEngine;
using System.IO;
public static class BuildAether
{
    public static void Run()
    {
        var expected = File.ReadAllText("Expected.txt").Trim();
        if (Application.unityVersion != expected)
            throw new System.Exception("Wrong editor: " + Application.unityVersion);
        Directory.CreateDirectory("Output");
        var build = new AssetBundleBuild { assetBundleName = "aetherfx", assetNames = new[] { "Assets/Aether.shader" },
                                           addressableNames = new[] { "Aether" } };
        var result = BuildPipeline.BuildAssetBundles("Output", new[] { build },
                                                     BuildAssetBundleOptions.ChunkBasedCompression |
                                                         BuildAssetBundleOptions.ForceRebuildAssetBundle,
                                                     BuildTarget.StandaloneWindows64);
        if (result == null)
            throw new System.Exception("Bundle failed");
    }
}