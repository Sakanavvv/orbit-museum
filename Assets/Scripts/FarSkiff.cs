using System.IO;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Four-metre survey skiff. +Z is forward. The pilot owns all transforms.</summary>
public sealed class FarSkiff
{
    public readonly Transform root;
    readonly Material hull;
    readonly Material wake;
    static readonly int PowerId = Shader.PropertyToID("_Power");
    static readonly int PulseId = Shader.PropertyToID("_Pulse");
    float throttle;
    float phase;

    public FarSkiff(Transform parent)
    {
        root = new GameObject("远帆号 / 07").transform;
        root.SetParent(parent, false);
        hull = new Material(Resources.Load<Shader>("Flight/SkiffHull"));
        wake = new Material(Resources.Load<Shader>("Flight/SkiffWake"));
        Attach("Ceramic shell", ReadGeometry(), hull);
        Attach("Twin ion drives", MakeWake(), wake);
        Power(0f, 0f);
    }

    public void Power(float value, float dt)
    {
        dt = Mathf.Clamp(dt, 0f, .125f);
        throttle += (Mathf.Clamp01(value) - throttle) * (1f - Mathf.Exp(-10f * dt));
        phase = Mathf.Repeat(phase + dt * (13f + throttle * 24f), 2f * Mathf.PI);
        float pulse = .71f * Mathf.Sin(phase) + .29f * Mathf.Cos(3f * phase);
        hull.SetFloat(PowerId, throttle);
        hull.SetFloat(PulseId, pulse);
        wake.SetFloat(PowerId, throttle);
        wake.SetFloat(PulseId, pulse);
    }

    void Attach(string name, Mesh mesh, Material material)
    {
        var t = new GameObject(name).transform;
        t.SetParent(root, false);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh = mesh;
        var renderer = t.gameObject.AddComponent<MeshRenderer>();
        renderer.sharedMaterial = material;
        renderer.shadowCastingMode = ShadowCastingMode.Off;
        renderer.receiveShadows = false;
    }

    static Mesh ReadGeometry()
    {
        var asset = Resources.Load<TextAsset>("Flight/FarSkiff");
        try
        {
            using (var stream = new MemoryStream(asset.bytes, false))
            using (var r = new BinaryReader(stream))
            {
                if (r.ReadUInt32() != 0x31464B53) throw new InvalidDataException("Expected SKF1");
                int count = r.ReadInt32(), length = r.ReadInt32();
                var positions = new Vector3[count];
                var normals = new Vector3[count];
                var uv = new Vector2[count];
                var colors = new Color32[count];
                var indices = new int[length];
                for (int k = 0; k < count; k++)
                {
                    positions[k] = new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
                    normals[k] = new Vector3(r.ReadSByte(), r.ReadSByte(), r.ReadSByte()) * (1f/127f);
                    uv[k] = new Vector2(r.ReadByte(), 0f);
                    colors[k] = new Color32(r.ReadByte(), r.ReadByte(), r.ReadByte(), r.ReadByte());
                }
                for (int k = 0; k < length; k++) indices[k] = r.ReadUInt16();
                var mesh = new Mesh { name = "FarSkiff / survey hull", vertices = positions,
                    normals = normals, uv = uv, colors32 = colors, triangles = indices };
                mesh.UploadMeshData(true);
                return mesh;
            }
        }
        finally { Resources.UnloadAsset(asset); }
    }

    static Mesh MakeWake()
    {
        // Each engine has a glow and a longitudinal jet. Both are deformed
        // by the vertex shader, in a single draw call for the two engines.
        var positions = new Vector3[16];
        var attrs = new Vector3[16];
        var triangles = new int[24];
        for (int q = 0; q < 4; q++)
        {
            int k = q * 4, t = q * 6, mode = q % 2;
            for (int i = 0; i < 4; i++)
            {
                positions[k+i] = new Vector3(q < 2 ? -.65f : .65f, -.1905f, -2.077f);
                attrs[k+i] = new Vector3((i & 1) * 2 - 1, i < 2 ? mode - 1 : 1, mode);
            }
            triangles[t] = k;
            triangles[t+1] = k+1;
            triangles[t+2] = k+2;
            triangles[t+3] = k+2;
            triangles[t+4] = k+1;
            triangles[t+5] = k+3;
        }
        var mesh = new Mesh { name = "FarSkiff / wake", vertices = positions };
        mesh.SetUVs(0, attrs);
        mesh.triangles = triangles;
        mesh.bounds = new Bounds(new Vector3(0f,-.19f,-2.49f), new Vector3(3.4f,2.2f,2.95f));
        mesh.UploadMeshData(true);
        return mesh;
    }
}
