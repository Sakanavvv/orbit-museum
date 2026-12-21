# 月球展品的模型档案

## 登月舱

`lm.glb` 为 [NASA/Michael D. Carbajal 制作的 Apollo Lunar Module](https://science.nasa.gov/3d-resources/apollo-lunar-module/)，[原件下载](https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/apollo-lunar-module/Apollo%20Lunar%20Module.glb)。来源文件 SHA-256 为 `379101dfcee399267addf771709107c35e826b0b9e5233272f123e4c8a585c4e`。本馆依据 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 做科普演示。馆方独立制作，NASA 未参与本项目。NASA 模型、贴图及标志不受本项目代码许可覆盖。

原模型在底座、舷梯以及舱体结构中保有多个独立网格。为满足分级演示，按模型组件分为下降级 Body 和上升级 Ascent，调整表面明暗并烘焙环境遮蔽。展示包围盒按 [Apollo 17 新闻资料第 99 页](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A17_PressKit.pdf#page=152) 所列横跨着陆支架的尺寸和总高校准，三个轴分别缩放。单件细节、装配关系与分离动作只作图解，不能代替工程测量。

## 月球车

`lrv.glb` 是本项目用 `lrv.py` 在 Blender 中生成的原创科普模型。使用 [Apollo 17 新闻资料的月球车概述](https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_17.pdf#page=112) 中的车长约 3.1 米、车宽约 1.8 米、轴距约 2.3 米作为主要参考。前后轮轴相距 2.3 米。展品总高包括展开的天线，车长、车宽也包含挡泥板和附件。

月球车保留两张座椅、悬挂支架、轮网和人字形轮面、仪表与控制杆、电视摄像机、高低增益天线及后部收纳架。尺寸、色彩及结构均有艺术化简化，源文件为本馆自制，未使用 NASA 原版月球车网格或声称取得实测扫描数据。

## 展示资产与坐标

| 资源 | 外包框宽 × 高 × 深（米） | 三角面 | 网格批次 |
| --- | --- | --- | --- |
| lm.bytes | 9.50 × 7.00 × 9.50 | 97,588 | 5 |
| lrv.bytes | 1.848 × 2.204 × 3.168 | 38,548 | 6 |

模型通过 `ExhibitLoader.Create("lm")` 或 `ExhibitLoader.Create("lrv")` 创建。局部坐标按米计算，Y 轴向上，+Z 朝正面，地面为 0。以下给出可调节点和建议的导览锚点，模型缩放后应使用 TransformPoint 转到世界坐标。

| 导览位置 | 本地坐标 | 动作 |
| --- | --- | --- |
| 上升级 Ascent | (0, 0, 0) | 以初始位置为原点，沿 Y 抬升 |
| 舷梯中段 | (0, 1.60, 3.65) | 近看梯级 |
| 舱门 | (0, 4.05, 2.00) | 对照前方平台 |
| 高增益天线 Dish | (−0.329, 1.747, 0.821) | 绕局部 Y 轴旋转 |
| 电视摄像机 | (0.320, 1.130, 1.400) | 查看镜头 |
| 驾驶控制台 | (0, 0.950, 0.320) | 对照座椅和仪表 |
| WheelFL、WheelFR、WheelRL、WheelRR | (±0.798, 0.400, ±1.150) | 各绕局部 X 轴旋转 |

## 重新生成与检查

进入此目录，确保本机可执行 Blender 5.2.3，Python 环境中有 NumPy。若 GLB 文件已准备好，仅执行最后两条命令即可。

```sh
blender --factory-startup --background --python-exit-code 1 -P lrv.py
blender --factory-startup --background --python-exit-code 1 -P convert.py
python3 verify.py
```

转换脚本将资源写入新工程 `Assets/Resources/Exhibits`，不会修改其他展品。可附加 `-- lm` 或 `-- lrv` 单独烘焙。校验脚本会检查文件头、贴图、法线、索引、部件分组、贴地高度及最终几何范围。动画与场馆逻辑由 Unity 单独实现。
