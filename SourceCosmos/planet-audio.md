# 太阳系展厅的四段声音

访客点播的音频由 [sounds.json](../Assets/StreamingAssets/Stars/sounds.json) 按天体编号索引。火星这段是经过滤波的麦克风实录。太阳、木星和土星三段是科学仪器观测数据的声音呈现。建议低音量开始试听，戴耳机更容易辨认火星上的旋翼低鸣。

## 太阳振动转声

SOHO 的 MDI 仪器积累了 40 天的多普勒测速资料。研究人员滤去杂讯，选取约 3 mHz 的振动，把时间加速 42,000 倍。你听到的起伏来自太阳表面运动。

- 署名 A. Kosovichev, Stanford Experimental Physics Lab · SOHO (ESA & NASA)
- [NASA 说明](https://www.nasa.gov/solar-system/sounds-of-the-sun/) · [原文件](https://www.nasa.gov/wp-content/uploads/2018/07/sun_sonification.wav)
- `sun.mp3` 截取原文件第 2 至 26 秒，音量降低 7 dB。

## 机智号第四飞 · 旋翼实录

2021 年 4 月 30 日，毅力号在距起降点约 80 米处，用 SuperCam 麦克风录下机智号第四次飞行。先听风，再留意约 84 Hz 的旋翼低鸣。任务团队已削弱 80–90 Hz 以外的信号并增强旋翼声。

- 署名 NASA/JPL-Caltech/LANL/CNES/CNRS/ISAE-Supaéro
- [NASA 说明](https://science.nasa.gov/resource/listen-to-nasas-ingenuity-mars-helicopter-in-flight-2/) · [原文件](https://assets.science.nasa.gov/content/dam/science/psd/mars/downloadable_items/4/46087_20210507_HelicopterFliesOnMars.mp3)
- `mars.mp3` 截取原文件第 7 至 31 秒，音量降低 5 dB。

## 朱诺号 · 木星极光电波转声

2016 年 8 月 27 日，朱诺号 Waves 仪器在近掠期间测到与木星极光有关的无线电波。原始信号范围为 7–140 kHz。任务团队把信号下移至可听频段。这段补充资料与展签里的旅行者 1 号发现木卫一火山属于两次独立探测。

- 署名 NASA/JPL-Caltech/SwRI/Univ. of Iowa
- [NASA 说明](https://science.nasa.gov/photojournal/juno-listens-to-jupiters-auroras-sing/) · [原文件](https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia21/pia21037/PIA21037_JPL-20160901-JUNOf-0004-180.mp4)
- `jupiter.mp3` 截取原文件第 29 至 51 秒，音量降低 3 dB。

## 卡西尼号 · 土星极光电波转声

卡西尼号记录到土星极光附近的无线电信号。任务团队把约 27 分钟的数据压缩到 73 秒，并将频率降低到原来的 1/44。展签中的惠更斯号在土卫六大气层下降时进行过另一项声学实验，与这里的电波转声来源不同。

- 署名 NASA/JPL/University of Iowa
- [NASA 说明](https://science.nasa.gov/photojournal/eerie-sounds-of-saturns-radio-emissions/) · [原文件](https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia07/pia07966/PIA07966.wav)
- `saturn.mp3` 截取原文件第 7 至 29 秒，音量降低 5 dB。

## 处理及使用说明

各片段以官方发布版本为起点，保留原播放速度和音高。片头淡入 0.3 秒，片尾淡出 0.6 秒，统一转为单声道 44.1 kHz、96 kbps MP3。木星片段取自官方视频音轨。未添加配乐或解说。

本项目按 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 和 [SOHO 数据使用声明](https://soho.nascom.nasa.gov/data/summary/copyright.html) 将音频用于非商业科普展示。请保留各条的署名、来源与处理说明，勿暗示 NASA 或合作方为本项目背书。音频独立于代码许可证，其他用途须核对各来源的适用条件。
