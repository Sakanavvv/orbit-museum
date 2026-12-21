# 来自地球的声音

两件展品用同一份 ARS1 数据结构，由 Unity 在本地加载。场景创作、展品摆放、唱片的展示网格与探测器的网格转换均为本项目的制作内容。

## 资料来源和使用范围

| 原始文件 | 来源与署名 | 用法 |
|---|---|---|
| voyager.glb | [Voyager Probe (B)](https://science.nasa.gov/3d-resources/voyager-probe-b/)，NASA/Michael D. Carbajal，[原始模型](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/voyager-probe-%28b%29/Voyager%20Probe%20%28B%29.glb) | 解码 Draco 压缩网格，剔除无材质的辅助方块，保留原始颜色贴图。 |
| record.jpg | [Voyager Golden Record Album](https://science.nasa.gov/image-detail/voyager-gold-record-display/)，NASA/JPL-Caltech，[原始照片](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-gold-record-display.jpg) | 映射在展示模型朝 +Z 的一面，保留唱片标签和刻字。 |
| cover.jpg | [Voyager Golden Record Cover](https://science.nasa.gov/image-detail/voyager-record-cover-446eb9/)，NASA/JPL-Caltech，[原始照片](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-record-cover-446eb9.jpg) | 映射在展示模型朝 −Z 的一面，便于翻面观察图示。 |

本项目依据 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 进行非商业科普展示，独立制作，无 NASA 或 JPL 官方背书。来源方保留其对素材和标识的相关权利。项目代码的开源许可不覆盖这些原始素材。照片中的标识属于展品的历史外观。这个目录不包含唱片中的录音、音乐或收录图像。

## 怎样阅读这件展示模型

[NASA 对唱片实物的说明](https://science.nasa.gov/photojournal/voyagers-special-cargo-the-golden-record/)分别展示了金唱片和保护盖。为了让观众通过一次翻转对照两者，本项目将两个独立物件放在一件双面展品上。应把翻面内容标作“护盖”，避免让观众误认为是唱片的第二面。唱片直径按 12 英寸制作。厚度、环形沟槽间距、金属倒角和中心孔为展示设计，沟槽不包含真实音频。照片未经修改，使用圆心和半径校准纹理坐标。

## Unity 接入

| 资源 | 尺寸（宽 × 高 × 深，米） | 三角面 | 批次 |
|---|---:|---:|---:|
| voyager.bytes | 16.909 × 7.752 × 11.037 | 20,378 | 2 |
| record.bytes | 0.3048 × 0.3048 × 0.0044 | 59,136 | 3 |

这些数值由展示网格量得，不宜用作工程测量依据。局部坐标 Y 向上，最低点贴地，主展示面沿 +Z。两件展品都使用第 0 号部件 Body。所有子网格共享同一个局部原点。

- 旅行者一号的高增益天线中心在 (−4.246, 3.873, −2.385)。长杆末端约在 (8.455, 3.771, 5.437)。建议相机处于 (7.6, 9.87, 14.62)，看向 (−3.4, 3.87, −2.38)，正交视口宽约 14 米。若按天线中心旋转，应由父节点提供旋转轴。
- 金唱片的圆心位于 (0, 0.1524, 0)。绕 Y 轴旋转 180° 可展示护盖。需要模拟唱片自转时，绕通过圆心的局部 Z 轴旋转。两面的原始标签和图案均按直立阅读方向排布。

## 重建与验证

使用 Blender 5.2.3 的 glTF 导入器与自带 NumPy。进入本目录后执行以下命令。第二条命令需要 Python 3 和 NumPy。

```sh
blender --factory-startup --background --python-exit-code 1 -P build.py
python3 verify.py
```

脚本只更新 `Assets/Resources/Cosmos/voyager.bytes` 和 `Assets/Resources/Cosmos/record.bytes`。验证程序检查贴图头、顶点、索引范围、法线、纹理坐标、部件与包围盒。

### 原件 SHA-256

```
bd86ded828dd3f459293aee4ffc3cd0998d8db67439317c8299650a1174c3289  voyager.glb
51038ad8fb765ed6145f222ca8b01400365f50e5c3415f3618d404e5bdd10af9  record.jpg
eac79258cc229db4de1234afa4c8d64a158d287f8c6ee59e175535f0e86b5502  cover.jpg
```
