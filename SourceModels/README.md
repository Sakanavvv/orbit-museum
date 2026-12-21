# 火星展品的制作与复验

[毅力号火星车](https://science.nasa.gov/3d-resources/mars-2020-perseverance-rover/)由 NASA/Jet Propulsion Laboratory 提供，[机智号火星直升机](https://science.nasa.gov/3d-resources/ingenuity-mars-helicopter/)由 NASA/Brian E. Kumanchik 提供。本展览按 [NASA 3D Resources](https://science.nasa.gov/3d-resources/) 和 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 作科普展示。项目独立制作，无 NASA 官方背书。模型沿用来源方的使用条件，项目代码的许可不涵盖这些素材。

## 文件与来源

| 原始文件 | 官方链接 | SHA-256 |
|---|---|---|
| rover.glb | [下载](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/mars-2020-perseverance-rover/Mars%202020%20Perseverance%20Rover.glb) | `10db7c03a5e63a5a3b3e7baa6243aa4918ba045fa8ff0a731d0217491adc727f` |
| heli.glb | [下载](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/ingenuity-mars-helicopter/Ingenuity%20Mars%20Helicopter.glb) | `9e5a5398ab335eae7d46335085301ce46fb7de052300b645debe8bac6d39f2b5` |

## 重建

从此目录运行以下命令。第一个脚本用 Blender 5.2.3 及内置 glTF/Draco 支持读取原始资产，更新 `Assets/Exhibits/Resources/Exhibits` 下的两份 .bytes。验证脚本需要 Python 3 和 NumPy。当前游戏运行时直接使用预处理文件，无需浏览器访问第三方模型服务。

```sh
blender --factory-startup --background --python-exit-code 1 -P convert.py
python3 verify.py
```

| 展品 | 三角面 | 单次加载的网格数 | 展示包围盒宽、高、深（米） |
|---|---:|---:|---|
| 毅力号 | 199,521 | 12 | 2.705、2.232、3.108 |
| 机智号 | 9,124 | 10 | 1.106、0.562、0.986 |

尺寸由模型在当前姿态下的外包框测得，不能用作实物工程尺寸。旋翼在本地 Y 轴反向转动时包围盒会变化。车体选用源文件中桅杆展开的第 75 帧，跳过底部原点的辅助球体。机智号保留两组原始桨毂中心，运行时可分别旋转 RotorTop 与 RotorBottom。光照采用逐顶点环境遮蔽和自定义展柜高光。保留原始基础色贴图，部分玻璃、金属粗糙度与法线细节用简化材质近似。

## Unity 对接

调用 `ExhibitLoader.Create("rover")` 或 `ExhibitLoader.Create("heli")` 可在场景原点创建展品，单位为米，模型贴地，正面沿本地 +Z。若需要多个副本，先创建一次，再通过 Unity Instantiate 复用网格和材质。文件为 ARS1 小端格式，依次包含文件头、原始贴图、按部件和贴图拆分的网格。每个顶点占 32 字节，保存位置、压缩法线、顶点颜色、遮蔽量、UV 和材质参数。验证脚本会检查纹理头、索引范围、法线长度、数值有效性、旋翼分组及离地高度。
