# 阿波罗计划与火星探测史影像

展览使用 NASA 公开的科普影像，摄影和任务档案保留各自署名，不纳入项目代码许可。展厅、界面和中文解说由本项目独立制作。NASA 与合作机构未参与或背书本项目。转用前请查阅 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 和 [JPL 影像使用政策](https://www.jpl.nasa.gov/jpl-image-use-policy/)。

## 月球馆

照片位于 `Assets/StreamingAssets/Moon/`，采用 NASA 图库提供的网页尺寸。展览中使用美国当地日期描述 1969 年 7 月 20 日的登月与舱外活动。按协调世界时，阿姆斯特朗踏上月面已是 7 月 21 日。

| 文件与像素尺寸 | 原始档案与署名 | 展陈说明 |
| --- | --- | --- |
| `earthrise.jpg` 1600 × 1600 | [AS08-14-2383](https://science.nasa.gov/resource/apollo-8s-iconic-earthrise/)　NASA/Bill Anders | 1968 年 12 月 24 日，阿波罗 8 号绕月飞行。安德斯从舷窗看见蓝色的地球升到灰色月平线上方。 |
| `pano.jpg` 1920 × 547 | [jsc2008e040725](https://images.nasa.gov/details/jsc2008e040725)　NASA/JSC，原片 Neil Armstrong，目录署名 Harnett | 阿波罗 11 号静海基地。登月舱在左，降落时注意到的撞击坑在右。NASA 将 AS11-40-5954 至 5961 共八帧拼接成宽景并处理眩光与天空。画面覆盖部分视野。 |
| `boot.jpg` 1280 × 1029 | [AS11-40-5878](https://science.nasa.gov/resource/apollo-11-bootprint/)　NASA/Edwin “Buzz” Aldrin | 阿波罗 11 号在月面作业时，奥尔德林用 70 毫米相机记录月壤中留下的靴印。请勿将其标注为人类登月的第一枚脚印。 |
| `lm.jpg` 1600 × 1544 | [AS11-44-6642](https://science.nasa.gov/resource/eagles-return/)　NASA，摄影 Michael Collins | 1969 年 7 月 21 日，阿波罗 11 号“鹰”号上升级接近“哥伦比亚”号指令舱。下方为月海，远处是地球。 |
| `rover.jpg` 1280 × 1280 | [AS15-86-11603](https://science.nasa.gov/resource/apollo-15-on-the-moon/)　NASA，摄影 David R. Scott | 1971 年 7 月 31 日，阿波罗 15 号第一次月面舱外活动。欧文在月球车旁作业，远处是哈德利山。 |
| `apollo17.jpg` 1600 × 919 | [S73-22871](https://science.nasa.gov/resource/apollo-17-extravehicular-activity/)　NASA/Eugene Cernan | 1972 年 12 月 13 日，阿波罗 17 号第三次月面舱外活动。施密特站在陶拉斯－利特罗谷的开裂巨石旁。 |

### 月面第一步影像

`Moon/film.mp4` 取自 [NASA Goddard Scientific Visualization Studio 的 2009 年修复对照档案，编号 10451](https://science.nasa.gov/svs/nasa-releases-preview-partially-restored-apollo-11-video/)。选择其中的 [One Small Step 对照短片](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a010400/a010451/One_Small_Step_Comparison_to_Restored_to_Original_wipe_to_Restored_H264_720p.mov)，全长 56.1 秒，保留原声和原有的档案画面、修复版对照。影像来自阿波罗 11 号电视转播，NASA/GSFC 发布，Lowry Digital 参与修复，Stuart A. Snodgrass 剪辑。原片转码为 1280 × 720、30 帧每秒的 H.264 视频与 AAC 音轨，整段音频提高 17 dB，并将 MP4 索引置于文件头。

## 火星探测史

照片位于 `Assets/StreamingAssets/Journey/`。

| 文件与像素尺寸 | 原始档案与署名 | 展陈说明 |
| --- | --- | --- |
| `viking.jpg` 1440 × 1310 | [PIA00563](https://science.nasa.gov/resource/first-color-image-from-viking-lander-1/)　NASA/JPL | 1976 年 7 月 21 日，海盗 1 号着陆次日拍摄的首幅彩照。东南方向可见橙红色沙土与露出的深色基岩。 |
| `pathfinder.jpg` 1000 × 750 | [PIA00631](https://science.nasa.gov/photojournal/sojourner-and-terrain/)　NASA/JPL | 1997 年 7 月 4 日，探路者着陆器拍摄的旅居者号。此时小车仍固定在着陆平台上，左侧图像有原始拼接错位。 |
| `curiosity.jpg` 1500 × 894 | [PIA20844](https://science.nasa.gov/photojournal/curiosity-self-portrait-at-murray-buttes/)　NASA/JPL-Caltech/MSSS | 好奇号于 2012 年抵达火星。这幅在默里孤山一带的钻探点拍摄的自拍由 2016 年 9 月的约 60 张照片拼成。 |

## 素材复核

`fetch.sh` 记录原始资源地址与视频转码命令，依赖 curl 和含 libx264 编码器的 FFmpeg。默认只在脚本目录内的 `.cache/rebuild/` 另存重建版本，保留原工程文件。NASA 的动态图像接口更新时，压缩率或文件尺寸可能会改变。
