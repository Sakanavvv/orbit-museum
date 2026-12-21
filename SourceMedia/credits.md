# 火星实拍与飞行记录

本展为独立科普项目。NASA、JPL、Caltech 及任务合作方均未参与项目制作或为本项目背书。以下照片与视频按发布页列出来源，保留原有记录和剪辑。图片采用 NASA 图像服务提供的适配尺寸。媒体和任务数据不适用本项目的代码许可。

## 影像目录

| 项目文件 | 原始资料与署名 | 展陈说明 |
| --- | --- | --- |
| `pano.jpg`，4096 × 1085 | [PIA24264](https://science.nasa.gov/photojournal/mastcam-zs-first-360-degree-panorama/)　NASA/JPL-Caltech/MSSS/ASU | 2021 年 2 月 21 日，任务第 3 个火星日，毅力号 Mastcam-Z 的首幅水平 360° 全景，地面团队用 142 张影像拼成。画面垂直视野有限。 |
| `selfie.jpg`，1600 × 899 | [PIA24542，图 4](https://science.nasa.gov/resource/perseverances-selfie-with-ingenuity/)　NASA/JPL-Caltech/MSSS | 2021 年 4 月 6 日，毅力号用机械臂上的 WATSON 相机拍下合影。当时机智号离探测车约 3.9 米。此处选用 NASA 发布的局部近景。 |
| `flight.mp4` 和 `flight.jpg`，1280 × 720 | [PIA24583](https://science.nasa.gov/resource/mastcam-z-video-of-ingenuity-taking-off-and-landing/)　NASA/JPL-Caltech/ASU/MSSS | 2021 年 4 月 19 日，毅力号 Mastcam-Z 记录机智号首次飞行。原始发布片段约 9.82 秒，只呈现起飞和着陆，略去中段悬停。该次飞行总用时 39.1 秒。影片无声。 |
| `tubes.jpg`，1600 × 899 | [PIA25738](https://science.nasa.gov/image-detail/pia25738/)　NASA/JPL-Caltech/MSSS | 2022 年 12 月至 2023 年 1 月，WATSON 分别拍下“三岔口”存放区的 10 支样本管。拼版位置不代表真实地面布局。 |
| `rock.jpg`，1600 × 1165 | [PIA26368](https://science.nasa.gov/photojournal/perseverance-finds-a-rock-with-leopard-spots/)　NASA/JPL-Caltech/MSSS | 2024 年 7 月 18 日，WATSON 拍下 Cheyava Falls 岩石。注意浅色的硫酸钙矿脉和红色带上的小斑点。仅凭这些斑点无法确认火星上曾有生命。 |
| `tracks.jpg`，1600 × 1200 | [PIA26379](https://science.nasa.gov/photojournal/tracks-tell-tale-of-perseverances-crater-rim-climb/)　NASA/JPL-Caltech | 2024 年 10 月 11 日，毅力号的导航相机回看攀爬杰泽罗陨石坑边缘留下的轮迹。纹路不规则，反映车轮在路面上出现侧滑。 |

照片位于 `Assets/StreamingAssets/photos/`，Unity 直接加载的同图二进制文件存放在 `Assets/Resources/Plates/`，视频位于 `Assets/StreamingAssets/`。引用或转用前请参阅 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 和 [JPL 影像使用政策](https://www.jpl.nasa.gov/jpl-image-use-policy/)，保留每项对应的完整署名，另行核实商业使用和合作机构的权利范围。

## 飞行数据口径

`Assets/StreamingAssets/flights.json` 取自 [NASA 机智号飞行日志，四页 PDF](https://science.nasa.gov/wp-content/uploads/2024/06/ingenuity-helicopter-flight-log.pdf)。使用 `flights` 数组中的 72 条历史记录。表格没有逐帧姿态或完整航迹数据，展馆中的运动示意只能表达相关指标。

| 字段 | 含义 |
|---|---|
| `id`、`sol`、`date` | 飞行序号、任务火星日、飞行时美国太平洋当地日期 |
| `distance`、`altitude` | 水平航程与最大飞行高度，单位米 |
| `speed`、`duration` | 最大地速，单位米每秒。飞行用时，单位秒 |

逐行相加得到 16,971 米和 7,731.3 秒。NASA 表头给出约 17.0 公里、128.8 分钟。第 71 次按原表保留水平航程 0 米、最大地速 7 米每秒。第 61 次升至 24 米，第 69 次飞行距离为 705 米。

如需复核，可用 Python 3 和 Poppler 重新生成数据。从工程根目录执行以下命令会改写同名 JSON。脚本读取该版 PDF 的列宽，源表排版变化后需重新校验。

```sh
curl --fail --location https://science.nasa.gov/wp-content/uploads/2024/06/ingenuity-helicopter-flight-log.pdf --output SourceMedia/flight-log.pdf
python3 SourceMedia/extract_log.py SourceMedia/flight-log.pdf
```
