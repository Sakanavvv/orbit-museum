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
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.dataCaching = false;
        PlayerSettings.WebGL.initialMemorySize = 128;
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
