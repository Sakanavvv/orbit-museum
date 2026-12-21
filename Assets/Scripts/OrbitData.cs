using System.IO;
using System.Runtime.InteropServices;
using UnityEngine;

// The web host loads just one destination. Copy into IL2CPP only when a decoder needs it.
// The editor reads the same bytes from disk without requiring a web server.
public static class OrbitData {
    #if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] static extern int OrbitLength(string key);
    [DllImport("__Internal")] static extern void OrbitCopy(string key,byte[] bytes);
    #endif

    public static byte[] Read(string key) {
        #if UNITY_WEBGL && !UNITY_EDITOR
        int n=OrbitLength(key);
        if(n<=0) throw new FileNotFoundException("Missing pack "+key);
        byte[] data=new byte[n];
        OrbitCopy(key,data);
        return data;
        #else
        return File.ReadAllBytes(key.Contains("/")?Application.streamingAssetsPath+"/"+key+".jpg":Application.dataPath+"/OrbitData/"+key+".bytes");
        #endif
    }

    public static byte[] Image(string id) {
        if(id=="Globe/planet")return Read("planet");
        if(id.StartsWith("Plates/"))return Read("photos/"+id.Substring(7));
        if(id.StartsWith("Luna/")&&id!="Luna/albedo"&&id!="Luna/elevation"){
            string name=id.Substring(5);
            return Read((name=="curiosity"||name=="pathfinder"||name=="viking"?"Journey/":"Moon/")+name);
        }
        var asset=Resources.Load<TextAsset>(id);
        var bytes=asset.bytes;
        Resources.UnloadAsset(asset);
        return bytes;
    }
}
