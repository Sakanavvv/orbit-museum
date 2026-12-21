# 星迹 · 文明的呼唤

**如果有一天，远方听见了地球，你希望他们先听见什么？**

[驾驶远帆号](https://sakanavvv.github.io/orbit-museum/#flight)　·　[十座探索馆](https://sakanavvv.github.io/orbit-museum/#halls)　·　[开启旅程](https://sakanavvv.github.io/orbit-museum/)　·　[自由探索太阳系](https://sakanavvv.github.io/orbit-museum/#system)　·　[聆听金唱片](https://sakanavvv.github.io/orbit-museum/#story-7)　·　[寄一张星际明信片](https://sakanavvv.github.io/orbit-museum/#letter)　·　[策划与技术说明](Design/文明的呼唤.md)

[![在晨昏线上驾驶远帆号](Previews/desk-flight-departure.jpg)](https://sakanavvv.github.io/orbit-museum/#flight)

## 从地球出发，最后回头看一眼

[飞往土星](https://sakanavvv.github.io/orbit-museum/#flight-7)　·　[飞出太阳系](https://sakanavvv.github.io/orbit-museum/#flight-10)　·　[飞行设计与性能记录](Design/远帆号.md)　·　[经典版](https://sakanavvv.github.io/orbit-museum/classic/)

1. 点击下方的星名选择航向，拖动对准金色标记，按 W 推进。A / D 转向，↑ / ↓ 俯仰，S 减速或倒飞，Shift 加速，空格刹车。按 C 切换舷窗与追尾镜头，H 隐藏或恢复界面。触屏可按住推进同时拖动转向。
2. 按 G 或点击「自动领航」。沿途可以随时接管。靠近行星后，点馆名走进展厅。再点「自由驾驶」回到同一航位。
3. 点「飞出太阳系」，到达后按 R 或「回望地球」。等视线慢慢转过来，找到蓝点，再打开旅行者 1 号的历史照片。

| 飞越土星 | 从星际空间回望 |
| --- | --- |
| ![飞越土星的光环](Previews/desk-flight-arrival-7.jpg) | ![星际回望](Previews/desk-flight-home.jpg) |

飞行使用固定星位、压缩距离和演示速度。航线、星际边界和回望动画用于叙事。太阳系全景另有按公转周期推进的时钟。两种模式均不提供真实导航。

## 十座探索馆

[太阳](https://sakanavvv.github.io/orbit-museum/#hall-0)　·　[水星](https://sakanavvv.github.io/orbit-museum/#hall-1)　·　[金星](https://sakanavvv.github.io/orbit-museum/#hall-2)　·　[地球](https://sakanavvv.github.io/orbit-museum/#hall-3)　·　[月球](https://sakanavvv.github.io/orbit-museum/#moon)　·　[火星](https://sakanavvv.github.io/orbit-museum/#mars)　·　[木星](https://sakanavvv.github.io/orbit-museum/#hall-6)　·　[土星](https://sakanavvv.github.io/orbit-museum/#hall-7)　·　[天王星](https://sakanavvv.github.io/orbit-museum/#hall-8)　·　[海王星](https://sakanavvv.github.io/orbit-museum/#hall-9)

月球和火星保留原来的任务展馆。其余八馆共享一座可步行的观测厅，每馆有不同的星球、原理模型与探测展品。可以放大金星雷达、点燃木卫一的火山，或让惠更斯号展开降落伞。每件都有中文展签、操作说明、朗读和来源。[24 件展品与资料](Design/八馆展陈.md)

| 土星馆 | 惠更斯号的降落伞 |
| --- | --- |
| ![漫游土星馆](Previews/desk-pavilion-saturn-walk.jpg) | ![开伞演示](Previews/desk-pavilion-saturn-3.jpg) |

## 文明的呼唤

![地球的晨昏线](Previews/desk-cosmos-cover.jpg)

一段八章的 Unity Web 交互叙事。从伽利略记录木星旁的四粒光点出发，跟随人类第一次把声音送进轨道，去月球和火星走一走，再追上带着金唱片离去的旅行者号。最后，在一张从远方传回来的照片上找一找地球。

## 选择怎样出发

- **文明之旅**　选「开启旅程」按章节前进或自动播放。可以打开原创环境配乐，听合成的卫星信标声，对照阿波罗登月原声和海盗一号彩照。点章节下方的历史档案可追溯来源。
- **太阳系全景**　太阳、八大行星和月球都可近看。拖动环绕，滚轮或双指缩放，切换公转时间倍率。选择太阳、火星、木星、土星还能点播科学观测的声音。火星是毅力号录下的旋翼声，另外三段由仪器数据转成声音。
- **星际寄信**　选择月球、太阳或比邻星，写下 42 字以内的问候。单程光时采用平均或近似距离。寄信是本地模拟，文字不会上传或真实发射。可下载 1600 × 1000 的 PNG 明信片。

| 太阳系与公转时钟 | 土星与冰环 |
| --- | --- |
| ![全景](Previews/desk-cosmos-system.jpg) | ![土星](Previews/desk-cosmos-saturn.jpg) |
| **旅行者号** | **金唱片与六段问候** |
| ![旅行者](Previews/desk-cosmos-voyager.jpg) | ![金唱片](Previews/desk-cosmos-record.jpg) |
| **暗淡蓝点** | **星际明信片** |
| ![暗淡蓝点](Previews/desk-cosmos-pale-blue-dot.jpg) | ![明信片](Previews/desk-cosmos-souvenir.jpg) |

[太阳系程序](Assets/Scripts/Orrery.cs)将近似公转周期映射到圆形轨道。为了同时看清内外行星，轨道间距经过压缩，天体已放大，起始角度与自转速度为展示设置。星空用于营造空间感。太阳系视图不能用于实时定位或星历计算。

[天体与资料](Design/太阳系资料.md)　·　[探测器和唱片](SourceCosmos/Craft/README.md)　·　[问候档案](SourceCosmos/audio.md)　·　[探测声音](SourceCosmos/planet-audio.md)　·　[太阳系贴图](SourceCosmos/maps.md)

贴图来自 [Solar System Scope](https://www.solarsystemscope.com/textures/)，依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，银河星图缩小至 4K 并重新编码。旅行者模型由 NASA / Michael D. Carbajal 制作，金唱片、独立护盖及[暗淡蓝点](https://science.nasa.gov/mission/voyager/voyager-1s-pale-blue-dot/)来自 NASA / JPL-Caltech。第七章用两面展牌对照唱片和护盖，六段录音选自 [NASA 的 55 种语言问候](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/)。制作中使用了 Codex 辅助。原始资料、音乐与项目代码的权利分别归属各自作者。

## 月球与火星探索馆


[进入月球馆](https://sakanavvv.github.io/orbit-museum/#moon)　·　[进入火星馆](https://sakanavvv.github.io/orbit-museum/#mars)　·　[双馆策划案](Design/双馆策划案.md)　·　[探测年表和原始出处](Design/探测年表.md)

**登月舱返回时，为什么只剩一半？** 先拆开阿波罗登月舱，再看看柯林斯在轨道上拍下的照片。切到火星馆，把毅力号从大气层送到地面。两次旅程在同一个 Unity Web 展馆中相遇。

![月球馆，登月舱、月球车与可选着陆点的月球](Previews/desk-moon-entrance.jpg)

## 第一次来，可以这样逛

1. **登月舱**　点舷梯和乘员舱，按「两级分离」，然后打开「鹰号归来」对照实拍。换到「月球车」可以启动轮组，观察天线和车载摄像机。
2. **探测史**　用馆名旁的年表浏览 21 条月球记录与 14 条火星记录。试着从阿波罗 8 号《地出》读到 11 号登月，再看看 13 号遇到了什么。每条都可查原始资料。
3. **着陆点**　从年表进入三维月球。选中阿波罗 11、12、14、15、16、17 号中的任意一项，对比登月人员、月面停留时长和样本质量。点金色标记回看该任务，拖动可以看到月背。
4. **月面档案**　放大静海基地的八帧拼接照，打开 56 秒的登月原声转播，比较原片与修复片。登月舱着陆和人类第一次踏上月面是两个时刻，展签注明时间口径。

| 两级分离 | 任务年表 |
|---|---|
| ![月面上的下降级与升起的乘员舱](Previews/desk-moon-module.jpg) | ![阿波罗 11 号](Previews/desk-timeline.jpg) |
| **月球车轮组与天线** | **月面着陆点** |
| ![月球车](Previews/desk-moon-rover.jpg) | ![月球表面与着陆点](Previews/desk-moon-sites.jpg) |

## 从零认识火星

点顶部「探索馆」，选择「火星馆」，打开「探测史」。先找水手 4 号的近距离飞越、海盗 1 号的地面彩照，再看探路者放下的小车，最后看看机智号怎样离开地面。年表还包括天问一号与祝融号。

| 着陆实验 | 机智号历史记录 |
|---|---|
| ![火星车由缆绳下放](Previews/desk-mars-descent.jpg) | ![第 61 次飞行](Previews/desk-flight61.jpg) |

- **着陆实验**　按「自动演示」或逐步切换进入、开伞、制动、悬吊、触地。观察火星车落地后，下降级去了哪里。原理依据 [NASA 火星着陆说明](https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/)及[动力下降](https://science.nasa.gov/resource/powered-descent-for-perseverance-illustration/)与[触地示意](https://science.nasa.gov/resource/perseverance-touching-down-on-mars-illustration/)。
- **毅力号和机智号**　检查两台相机，比较直升机的第 1、61、69 和 72 次飞行。首飞持续 39.1 秒，为什么水平距离是零？去放映区看看保留起降过程的无声短片。
- **杰泽罗**　左右拖动水平 360° 拼接全景，展开原图，还能观察岩石、样本管和攀坡轮迹。

## 怎样操作

建议使用桌面端支持 WebGL 2 与 WebAssembly 的浏览器。按 WASD 或方向键行走，拖动环视。点击三维展签、展馆地图或底部展区按钮快速到达。模型视图中拖动环绕，滚轮缩放。数字 1 至 3 切换展品，月球馆另有 4，火星馆另有 4 和 5，Esc 返回展台旁，0 回入口。触屏可用左下角的方向键和单指拖动。中文朗读依赖设备及浏览器的语音服务。

## 工程与数据

- **运行时**　Unity 6000.6.11f1，内置渲染管线。飞行、星图、观测厅、月球馆与火星馆各自管理场景根节点，首次进入时构建，返回时复用。[展馆](Assets/Scripts/Hall.cs)按材质合批，[月球馆](Assets/Scripts/Luna.cs)用经纬网格和自定义着色器生成月球。[控制器](Assets/Scripts/Gallery.cs)处理行走、避障、环绕、模型动作与坐标投影。[着陆演示](Assets/Scripts/Descent.cs)独立驱动五种状态。
- **模型**　NASA 登月舱、毅力号与机智号经 Blender 转换，保留可动节点。月球车根据公开资料独立建模。[月球展品、模型作者与尺寸](SourceMoon/Models/README.md) · [火星展品与校验](SourceModels/README.md)
- **影像**　[新增档案与作者](SourceMoon/Archive/credits.md) · [火星影像与 72 条飞行记录](SourceMedia/credits.md)。月面贴图及高程来自 [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)，Ernie Wright，NASA Goddard / Arizona State University。影片在点开后才加载。
- **网页**　[Unity 网页模板](Assets/WebGLTemplates/Ares/)与[双向脚本桥](Assets/Plugins/WebGL/Museum.jslib)连接中文展签、可访问的按钮、影片、资料链接和[任务数据](Assets/StreamingAssets/history.json)。大模型分包放在 `Packs/`，现代浏览器按需解压。模板目录保留首版名称。
- **边界**　展馆是原创虚拟空间。模型、月面坐标和历史摘要用于展品级数字孪生演示。飞行高度按 1∶20 映射，火星着陆、分级和轮组是结构示意。未接入实时遥测，未复原逐秒飞行轨迹。月面宽景只有部分视野。科普作品由 Sakanavvv 独立发布，NASA 和任务机构未参与或背书。外部资源按各自来源条件使用。

## 运行和验证

可以直接预览仓库内的已构建版本。在项目根目录执行以下命令，再打开[本地展馆](http://127.0.0.1:8811/)。

```sh
python3 -m http.server 8811 --bind 127.0.0.1 --directory docs
```

重新构建请安装该版 Unity 及 Web Build Support，打开根目录，选择菜单 **Orbit → Rebuild museum and Web player**。构建菜单会重新生成 `Assets/Orbit.unity`，展陈由脚本创建，场景手动修改应另存。完整界面请使用浏览器运行 `Web/`。GitHub Pages 从主分支 `docs/` 发布，发布时将 `Web/` 内容复制到 `docs/`，保留 `.nojekyll` 及 `docs/classic/`。

安装 Playwright，设置 `CHROME` 为本机 Chrome 路径，或使用 macOS 默认路径。在上述服务运行时执行检查。`MUSEUM_URL` 可指定其他站点，`SHOT_DIR` 可指定输出路径。

```sh
node QA/flight.cjs --all
node QA/flight.cjs --mobile
node QA/pavilion.cjs
node QA/bench.cjs
node QA/cosmos.cjs
node QA/listen.cjs
node QA/dual.cjs
node QA/tour.cjs
```

[上版太阳系工程](https://github.com/Sakanavvv/orbit-museum/tree/dba75905a1c3d837e5502cdf0aaccd5a4a049d42)、[双馆首版工程](https://github.com/Sakanavvv/orbit-museum/tree/7be79bb4c07675ef01531f8452d21d1439bdf029)、[原版《赤迹》试玩](https://sakanavvv.github.io/ares-museum/)与[原工程及首版策划](https://github.com/Sakanavvv/ares-museum)独立保留。
