# 太阳系贴图来源

**Solar System Scope** · [Solar Textures](https://www.solarsystemscope.com/textures/) · [CC BY 4.0 国际许可](https://creativecommons.org/licenses/by/4.0/)

本页列出 `Assets/Resources/Cosmos/` 内全部贴图。星空图由原图从 8192 × 4096 缩至 4096 × 2048，采用 Lanczos 采样后重新编码为 JPEG。其他文件只更改了文件名和扩展名，保留原始图像数据。Unity 通过 `TextAsset.bytes` 读取，使用 `Texture2D.LoadImage` 解码。

| 展示内容 | 项目文件 | 原始文件 | 发布规格 |
| --- | --- | --- | --- |
| 太阳光球 | `sun.bytes` | [2k_sun.jpg](https://www.solarsystemscope.com/textures/download/2k_sun.jpg) | 2048 × 1024 JPEG |
| 水星 | `mercury.bytes` | [2k_mercury.jpg](https://www.solarsystemscope.com/textures/download/2k_mercury.jpg) | 2048 × 1024 JPEG |
| 金星云层 | `venus.bytes` | [2k_venus_atmosphere.jpg](https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg) | 2048 × 1024 JPEG |
| 地球日面 | `earth.bytes` | [2k_earth_daymap.jpg](https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg) | 2048 × 1024 JPEG |
| 地球夜景 | `earthnight.bytes` | [2k_earth_nightmap.jpg](https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg) | 2048 × 1024 JPEG |
| 地球云层 | `earthclouds.bytes` | [2k_earth_clouds.jpg](https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg) | 2048 × 1024 JPEG |
| 木星 | `jupiter.bytes` | [2k_jupiter.jpg](https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg) | 2048 × 1024 JPEG |
| 土星 | `saturn.bytes` | [2k_saturn.jpg](https://www.solarsystemscope.com/textures/download/2k_saturn.jpg) | 2048 × 1024 JPEG |
| 土星环 | `saturnring.bytes` | [2k_saturn_ring_alpha.png](https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png) | 2048 × 125 RGBA PNG |
| 天王星 | `uranus.bytes` | [2k_uranus.jpg](https://www.solarsystemscope.com/textures/download/2k_uranus.jpg) | 2048 × 1024 JPEG |
| 海王星 | `neptune.bytes` | [2k_neptune.jpg](https://www.solarsystemscope.com/textures/download/2k_neptune.jpg) | 2048 × 1024 JPEG |
| 火星 | `mars.bytes` | [2k_mars.jpg](https://www.solarsystemscope.com/textures/download/2k_mars.jpg) | 2048 × 1024 JPEG |
| 群星与银河 | `stars.bytes` | [8k_stars_milky_way.jpg](https://www.solarsystemscope.com/textures/download/8k_stars_milky_way.jpg) | 4096 × 2048 JPEG |

## 展示与分发

- 许可允许复制、改编和商业使用。分发时请保留作者、原作链接、许可链接及修改说明。再次修改时须说明改动，不得暗示作者为本项目背书，也不得对许可允许的使用增加法律或技术限制。
- 网页或展览可使用简版署名 “太阳系贴图 © Solar System Scope · [Solar Textures](https://www.solarsystemscope.com/textures/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · 银河星图缩至 4K 并重新编码”。贴图的许可独立于代码。
- 原作者说明行星图参考了 NASA 地形和影像资料，并对色彩和缺测区域做过艺术处理。地球云层和夜景均为静态图。银河图用于空间背景，原作者未给出星表或观测历元，不宜用于精确定位。

## 坐标和通道

- 球面贴图使用等距圆柱投影。地球及火星以本初子午线为图像中线，北在上、东在右。Unity 纹理坐标原点在左下，`u = 0.5 + 东经度数 / 360`，`v = 0.5 + 纬度度数 / 180`。横向重复、纵向钳制。地球上的三个图层可共用 UV，云层透明度取红通道。
- 土星环沿半径方向读取，内缘为 `u = 0`，外缘为 `u = 1`，`v = 0.5`。使用原图透明度并钳制两轴。银河贴在天球内侧供相机从内部观看。
