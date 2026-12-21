using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Local, offline meshes baked by SourceModels and SourceMoon/Models.</summary>
public static class ExhibitLoader
{
    const string Path = "Exhibits/";
    static readonly string[] Names = { "Body", "RotorTop", "RotorBottom", "Ascent", "WheelFL", "WheelFR", "WheelRL", "WheelRR", "Dish" };

    // Inputs are trusted project assets. Nothing is read from the network.
    public static GameObject Create(string key)
    {
        string displayName;
        switch (key)
        {
            case "voyager": displayName = "Voyager"; break;
            case "record": displayName = "Golden Record and case"; break;
            case "rover": displayName = "Perseverance"; break;
            case "heli": displayName = "Ingenuity"; break;
            case "lm": displayName = "Apollo Lunar Module"; break;
            case "lrv": displayName = "Lunar Roving Vehicle"; break;
            default: throw new System.ArgumentException(nameof(key));
        }
        var source = Resources.Load<TextAsset>((key=="record"||key=="voyager"?"Cosmos/":Path) + key);
        var shader = Resources.Load<Shader>(Path + "ExhibitSurface");
        if (!source || !shader) throw new FileNotFoundException("Missing exhibit resources: " + key);
        var root = new GameObject(displayName);
        try
        {
            using (var stream = new MemoryStream(source.bytes, false))
            using (var input = new BinaryReader(stream))
            {
                if (input.ReadUInt32() != 0x31535241) throw new InvalidDataException("Expected ARS1");
                var materials = new Dictionary<int, Material> { { -1, new Material(shader) } };
                int textureCount = input.ReadInt32();
                for (int i = 0; i < textureCount; i++)
                {
                    int id = input.ReadInt32();
                    var texture = new Texture2D(2, 2, TextureFormat.RGB24, true) {
                        name = key + "_albedo_" + id, anisoLevel = 2, filterMode = FilterMode.Trilinear
                    };
                    if (!texture.LoadImage(input.ReadBytes(input.ReadInt32()), true))
                        throw new InvalidDataException(texture.name);
                    materials.Add(id, new Material(shader) { mainTexture = texture, name = texture.name });
                }
                int batches = input.ReadInt32();
                for (int i = 0; i < batches; ++i)
                {
                    int part = input.ReadInt32();
                    int albedo = input.ReadInt32();
                    var pivot = new Vector3(input.ReadSingle(), input.ReadSingle(), input.ReadSingle());
                    Transform parent = root.transform.Find(Names[part]);
                    if (parent == null)
                    {
                        parent = new GameObject(Names[part]).transform;
                        parent.SetParent(root.transform, false);
                        parent.localPosition = pivot;
                    }
                    var go = new GameObject(Names[part] + "_" + albedo);
                    go.transform.SetParent(parent, false);
                    go.AddComponent<MeshFilter>().sharedMesh = ReadMesh(input, go.name);
                    go.AddComponent<MeshRenderer>().sharedMaterial = materials[albedo];
                }
                if (stream.Position != stream.Length) throw new InvalidDataException(key);
            }
            return root;
        }
        catch
        {
            Object.Destroy(root);
            throw;
        }
        finally { Resources.UnloadAsset(source); }
    }

    // ARS1 interleaves position, signed 8-bit normal, tint/AO, UV and metallic/roughness.
    static Mesh ReadMesh(BinaryReader r, string name)
    {
        int count = r.ReadInt32(), indexCount = r.ReadInt32();
        var positions = new Vector3[count];
        var normals = new Vector3[count];
        var colors = new Color32[count];
        var uv = new Vector2[count];
        var mr = new Vector2[count];
        for (int i = 0; i < count; ++i)
        {
            positions[i] = new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
            normals[i] = new Vector3(r.ReadSByte(), r.ReadSByte(), r.ReadSByte()) * (1f/127f);
            r.ReadByte();
            colors[i] = new Color32(r.ReadByte(), r.ReadByte(), r.ReadByte(), r.ReadByte());
            uv[i] = new Vector2(r.ReadSingle(), r.ReadSingle());
            mr[i] = new Vector2(r.ReadByte(), r.ReadByte()) * (1f/255f);
            r.ReadUInt16();
        }
        var indices = new int[indexCount];
        bool large = count >= 65536;
        if (large)
            System.Buffer.BlockCopy(r.ReadBytes(indexCount * 4), 0, indices, 0, indexCount * 4);
        else
            for (int i = 0; i < indexCount; i++) indices[i] = r.ReadUInt16();
        var mesh = new Mesh { name = name, indexFormat = large ? IndexFormat.UInt32 : IndexFormat.UInt16 };
        mesh.vertices = positions;
        mesh.normals = normals;
        mesh.colors32 = colors;
        mesh.uv = uv;
        mesh.uv2 = mr;
        mesh.triangles = indices;
        mesh.UploadMeshData(true);
        return mesh;
    }
}
