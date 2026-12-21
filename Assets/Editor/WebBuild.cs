using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;
public static class WebBuild {
    [MenuItem("Orbit/Rebuild museum and Web player")]
    public static void Publish() {
        const string scenePath = "Assets/Orbit.unity";
        PlayerSettings.productName = "Orbit Museum";
        PlayerSettings.companyName = "Sakanavvv";
        PlayerSettings.defaultScreenWidth = 1440;
        PlayerSettings.defaultScreenHeight = 900;
        PlayerSettings.colorSpace = ColorSpace.Gamma;
        PlayerSettings.WebGL.template = File.Exists("Assets/WebGLTemplates/Ares/index.html") ? "PROJECT:Ares" : "APPLICATION:Minimal";
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
        PlayerSettings.WebGL.decompressionFallback = true;
        PlayerSettings.WebGL.dataCaching = false;
        PlayerSettings.WebGL.initialMemorySize = 96;
        PlayerSettings.SplashScreen.show = false;
        PlayerSettings.SetManagedStrippingLevel(NamedBuildTarget.WebGL, ManagedStrippingLevel.Low);
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var main = new GameObject("Exhibition",typeof(Camera),typeof(AudioListener));
        main.tag = "MainCamera";
        var component = Type.GetType("Gallery, Assembly-CSharp");
        if(component!=null) main.AddComponent(component);
        main.transform.position = new Vector3(0,1.7f,-7);
        EditorSceneManager.SaveScene(scene, scenePath);
        EditorBuildSettings.scenes = new[]{new EditorBuildSettingsScene(scenePath,true)};
        AssetDatabase.SaveAssets();
        BuildReport result = BuildPipeline.BuildPlayer(new[]{scenePath},"Web",BuildTarget.WebGL,BuildOptions.None);
        Debug.Log("Museum result: "+result.summary.result+" bytes: "+result.summary.totalSize);
        if(result.summary.result!=BuildResult.Succeeded) throw new Exception("Web export failed.");
        Directory.CreateDirectory("Web/Packs");
        foreach(string src in Directory.GetFiles("Assets/OrbitData","*.bytes")){
            using(var output=File.Create("Web/Packs/"+Path.GetFileNameWithoutExtension(src)+".bin"))
            using(var zip=new System.IO.Compression.GZipStream(output,System.IO.Compression.CompressionLevel.Optimal))
            using(var file=File.OpenRead(src))file.CopyTo(zip);
        }
    }
}
public class MuseumArtSettings:AssetPostprocessor {
    void OnPreprocessTexture(){
        if(!assetPath.StartsWith("Assets/Resources/Plates/")&&!assetPath.StartsWith("Assets/Resources/Text/"))return;
        var t=(TextureImporter)assetImporter;
        t.textureCompression=TextureImporterCompression.Uncompressed;
        t.mipmapEnabled=true; t.wrapMode=TextureWrapMode.Clamp;
        t.npotScale=TextureImporterNPOTScale.None;
        t.maxTextureSize=assetPath.Contains("pano")?4096:1536;
        t.filterMode=FilterMode.Trilinear; t.anisoLevel=4;
    }
}
