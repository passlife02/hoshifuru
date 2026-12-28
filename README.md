# HOSHIFURU · 星降る前に

### Before the Star Falls · 在星光坠落之前，去见你。

一支 **10 秒原创动画片头 / 实验性 PV**：银紫高马尾的少女在深夜屋顶向坠星伸手，随后起跑、踏入星光，把长夜烧成黎明。六幕、300 帧；四幅连续场景插画、全图层排版、原创配乐与 **After Effects 原生工程** 全部在本仓库内完成。

![HOSHIFURU 离线放映页](docs/site-desktop.jpg)

## 立即观看

| 入口 | 内容 |
|---|---|
| **[在线放映 · GitHub Pages](https://passlife02.github.io/hoshifuru/)** | 无需下载即可观看成片、翻看六幕故事板并进入灯箱 |
| **[▶ 观看成片 · HOSHIFURU_1080p30.mp4](renders/HOSHIFURU_1080p30.mp4)** | 1920×1080 / 30 fps / 10.000 s，H.264 + AAC，带原创配乐 |
| **[打开离线放映页 · index.html](index.html)** | 可直接双击打开；含成片播放、六幕故事板灯箱、原画/工程/配乐下载，零外部请求 |
| **[原创配乐 · HOSHIFURU_OST_10s.wav](renders/HOSHIFURU_OST_10s.wav)** | 48 kHz 立体声 24-bit PCM，150 BPM，2.88 MB |
| **[After Effects 工程 · HOSHIFURU.aep](ae/HOSHIFURU.aep)** | AE 2025 原生分层工程，约 2.23 MB / 60 个项目条目，路径可移植 |
| **[交叉融合说明 · FUSION.md](FUSION.md)** | 四种借鉴方法的落点、六幕时间码、优化过程与验收记录 |

## 成片总览

![HOSHIFURU 六幕总览](docs/contact-sheet.jpg)

| 时间 | 幕 | 文字 | 画面与运动 | 声音职责 |
|---|---|---|---|---|
| `0.00–1.60 s` | **01 MIDNIGHT** | 真夜中、星が落ちる。<br>*At midnight, a star falls.* | 暗场淡入；月牙、彗星与屋顶远景缓慢推近，少女向光伸手 | 低频铺底与远处微光，建立「静」的基准 |
| `1.60–3.20 s` | **02 THE CALL** | 星が、呼んでる。<br>星空在呼唤。 / *It is calling me.* | 硬切仰视特写；Split-glare 字层逐字升起，青/品红残影从夸张偏移收拢 | 铃音主题进入，与 1.6 s 剪辑点重合 |
| `3.20–4.80 s` | **03 THE PROMISE** | 夜を越えて、君に会いに行く。<br>越过黑夜，去见你。 / *Across the night, I will find you.* | 回到屋顶全景；呼吸拉长，双色错位字与渐强脉冲蓄力 | 和声扩展、低频脉冲渐强，为起跑准备 |
| `4.80–6.40 s` | **04 RUN** | **駆けろ。**<br>别回头，向着光。 / *Run into the light.* | 少女斜向上冲；46 条速度条 + 28 根白针、圆环冲击波、3 帧闪白；大字压在右下与人物方向对撞 | 重鼓、拍手与 150 BPM 琶音同时爆发 |
| `6.40–8.00 s` | **05 STARFALL** | その光が、夜を焼く。<br>那道光，点燃长夜。 / *And the light sets the night ablaze.* | 星河坍缩成白昼；78 条宽光扇 + 42 根细光针、三圈错峰冲击波、四块视差碎晶 | 全片能量峰值，随后迅速抽空，把空间让给标题 |
| `8.00–10.00 s` | **06 TITLE** | **星降る前に**<br>**Before the Star Falls**<br>在星光坠落之前，去见你。 | 回到同一片屋顶与月牙；标题升起，残影收拢，高光斜扫，三层文案依次落位 | Dmaj(add9) 晨光和弦解决，音画同时落在 8.0 s |

静帧均从最终成片抽取，位于 [docs/stills](docs/stills)：`0.98 / 2.58 / 3.98 / 5.52 / 7.25 / 9.40 s`。横版主视觉见 [docs/poster.jpg](docs/poster.jpg)。

## 规格与实测

| 项目 | 数值 |
|---|---|
| 片长 / 帧数 | 10.000 s / 300 帧 |
| 画面 | 1920×1080，30 fps，逐行，H.264 Main，yuv420p |
| 视频码率 | 约 15.16 Mb/s（15,155,100 b/s） |
| 成片音轨 | AAC-LC，48 kHz，立体声，约 189 kb/s；Integrated **−14.7 LUFS**，LRA **2.2 LU**，True Peak **−1.05 dBFS** |
| 配乐母带 WAV | 48 kHz，立体声，PCM 24-bit，10.000 s；Integrated **−14.6 LUFS**，True Peak **−1.15 dBFS** |
| 原创配乐 | 150 BPM；每幕 1.6 s = 4 拍；Dm(add9) → … → Dmaj(add9) |
| AE 工程 | After Effects 2025；60 个项目条目；4 张场景底图 + 33 张排版/光效图层 + 13 张叠加层 + 配乐；6 个分镜预合成 + 1 个母版 |
| 放映页 | 单文件 HTML；零 npm、零外部字体、零追踪器、零外部 HTTP 请求 |

## 交叉融合：四种方法，一支片子

设计研究参考了 [MXINGXXX/aftereffects-tutorial-skills](https://github.com/MXINGXXX/aftereffects-tutorial-skills)（快照 `9d4982a75e327b89734fcb93ca18e13579fda992`）里关于文字动画与动态设计的运动语法。**参考只给方法，成片自成世界观**：没有复制参考仓库的代码、模板、视频、截图、素材或角色。

| 借鉴的运动语法 | 本片里的重新实现 |
|---|---|
| **Split-glare 标题错位** | 第二幕与终幕：主字保持象牙白，青色前影/品红后影从 ±46/7 px 收敛到 ±7 px；终幕再叠一条斜切羽化高光，在 `8.56 s` 扫过标题。 |
| **Prismatic rays 棱镜光扇** | 第五幕：在 AE 里用原生 Shape Layer 从星爆核心生成 78 条宽光扇 + 42 根细光针，叠三圈错峰冲击环、双向变形光斑与视差碎晶。 |
| **Glowing speed-lines 速度线** | 第四幕：从角色伸手方向放射 46 条彩色速度条 + 28 根白针，持续缩放/旋转；配两层青色/品红文字拖影与 3 帧冲击闪光。 |
| **Editorial rhythm 编辑式排版** | 全片：超小号等宽场记 + 超大衬线主句 + 宽字距英文 + 中/日余韵。六幕各四拍，只留一个主句，先给眼睛落点，再让字压上。 |

更完整的融合矩阵、时间码、两轮优化记录和验收数据见 **[FUSION.md](FUSION.md)**。

### 从第一版到终版

- **光从色块变回光**：初版第五幕的光柱过宽、过亮，遮住星爆，也压住主标题。终版将 30 条粗光柱改为 78+42 条针芒级细束，降低不透明度并分离光晕，中心与文案重新可读。
- **标题要有运动终点**：从「全程固定错位」改为「先聚、后亮、再扫光」。终幕最后一秒留给观众读完三层文字。
- **工程真的可移植**：构建脚本从自身路径推断仓库根目录；最终 AEP 重开后路径全部指向仓库素材。移除开发期 junction 后，用 `aerender` 实际重渲第 30 帧通过。
- **声音写在同一张时间线上**：配乐按六幕时间码作曲与合成，不是事后随机贴一首曲子；AE 母版输出带原声的 MP4。

## 交互放映页

![HOSHIFURU 故事板](docs/site-storyboard.jpg)

[index.html](index.html) 是离线可用的静态放映页：

- 首屏主视觉与 `PLAY FILM · 00:10`；点击后页面平滑滚到成片并真实开始播放。
- 米白色故事板区，六张静帧点击进入全屏灯箱；`←` / `→` 循环翻页，`Esc`、右上角或点击背景关闭。
- **FLIP 灯箱**：先从缩略图与目标图矩形计算位移/缩放，再用 Web Animations 执行 `300 ms cubic-bezier(.2,.8,.25,1)` 进入、`240 ms ease-in` 反向退出、`180 ms ease-out` 切图淡入。
- 可访问性：`role="dialog"`、`aria-modal`、焦点锁在灯箱内，关闭后回到对应缩略图；支持 `prefers-reduced-motion`。
- 390 / 768 / 1024 / 1440 px 多视口适配；移动端保持单列故事板与适配屏幕的大图灯箱。
- 所有图片、视频、字体替代与图标均在本地或内联，不加载任何第三方资源。

| 灯箱与融合图例 | 390 px 移动端 |
|---|---|
| ![灯箱](docs/site-lightbox.jpg) | ![移动端首页](docs/site-mobile.jpg) |

`tools/verify_site.mjs` 在真实 Chromium 中完成 **11/11** 项验收，包含真实视频播放、FLIP 动画参数、键盘翻页、Esc 关闭、焦点归还、背景关闭、移动端布局与零外部请求。完整截图位于 [docs/site-*.jpg](docs)。

## 从源码重建

> 构建环境：Windows 11 中文版 + Adobe After Effects 2025 + Python 3（Pillow、NumPy）+ FFmpeg + Node.js 22（仅网页验收需要）。AE 工程为 2025 格式；更旧的 AE 版本可能无法直接打开。

### 1. Python 环境

```powershell
python -m pip install -r requirements.txt
```

### 2. 重新生成排版图层与光效叠层

```powershell
python tools/make_graphics.py
```

输出到 `assets/graphics`（33 张）和 `assets/overlays`（13 张）。脚本使用 Windows 字体 `NotoSerifSC-VF.ttf`、`NotoSansSC-VF.ttf`、`bahnschrift.ttf`、`consola.ttf` 做栅格化，字体文件不随仓库分发；若系统缺少字体，请安装对应字体或修改脚本顶部的路径常量。

### 3. 合成原创配乐并完成母带

```powershell
python tools/make_score.py
```

脚本用 NumPy 从零合成 10 秒 48 kHz 立体声，写出 `assets/audio/hoshifuru_score_raw.wav`。接着用 FFmpeg `loudnorm` 两遍母带：

```powershell
# 第一遍：测量原始混音（此版本实测 I=-18.06 / TP=-0.57 / LRA=7.40 / thresh=-28.06）
ffmpeg -hide_banner -i assets/audio/hoshifuru_score_raw.wav `
  -af loudnorm=I=-15:TP=-1.2:LRA=9:print_format=json -f null -

# 第二遍：带上测量值线性增益，输出 48 kHz / 24-bit PCM
ffmpeg -hide_banner -y -i assets/audio/hoshifuru_score_raw.wav `
  -af "loudnorm=I=-15:TP=-1.2:LRA=9:measured_I=-18.06:measured_TP=-0.57:measured_LRA=7.40:measured_thresh=-28.06:offset=-1.05:linear=true:print_format=summary" `
  -ar 48000 -c:a pcm_s24le assets/audio/hoshifuru_score_10s.wav

Copy-Item assets/audio/hoshifuru_score_10s.wav renders/HOSHIFURU_OST_10s.wav -Force
Remove-Item assets/audio/hoshifuru_score_raw.wav
```

该命令在本机可逐字节复现已交付 WAV（SHA-256 `7BFBC03745BF5B9EC9C86FBD31EAD0C2A0C4E1A3A5405EFEE1FE8E6C28EE4B88`）。

### 4. 用 After Effects 重建原生工程

在 AE 中选择「文件 → 脚本 → 运行脚本文件」，指向 `ae/build_hoshifuru.jsx`；或从命令行启动：

```powershell
& "C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\AfterFX.exe" `
  -r "$PWD\ae\build_hoshifuru.jsx"
```

脚本会**新建工程**并最终退出 AE。请先保存手头工程。成功后生成 [ae/HOSHIFURU.aep](ae/HOSHIFURU.aep)，日志在 `ae/build.log`（已被 `.gitignore` 忽略）。

工程结构：

- `02_COMPS`：6 个分镜预合成（各自带 marker）+ `01 · HOSHIFURU_MASTER` 10 秒母版。
- `01_MEDIA`：四张场景底图、33 张图形层、13 张叠加层、原创配乐。
- 母版为六段预合成 + 配乐 + 顶层黑场淡入；分镜内是真正可编辑的图层、关键帧、遮罩、混合模式与时间重映射。

### 5. 渲染成片

用 AE 自带 `aerender.exe` 从最终工程渲染（或直接在 AE 渲染队列选择 H.264 15 Mb/s + AAC）：

```powershell
& "C:\Program Files\Adobe\Adobe After Effects 2025\Support Files\aerender.exe" `
  -project "$PWD\ae\HOSHIFURU.aep" `
  -comp "01 · HOSHIFURU_MASTER" `
  -output "$PWD\renders\HOSHIFURU_1080p30.mp4" `
  -s 0 -e 299
```

如需重新导出六张静帧与总览：

```powershell
# 示例：按故事板时间码从最终 MP4 抽帧
$times = @{ "0.98"="01_midnight"; "2.58"="02_the_call"; "3.98"="03_the_promise"; "5.52"="04_run"; "7.25"="05_starfall"; "9.40"="06_title" }
foreach ($t in $times.Keys) {
  ffmpeg -hide_banner -loglevel error -y -ss $t -i renders/HOSHIFURU_1080p30.mp4 `
    -frames:v 1 -q:v 2 "docs/stills/$($times[$t]).jpg"
}
python tools/make_contact_sheet.py
```

`make_contact_sheet.py` 同样使用系统 `msyh.ttc / NotoSerifSC-VF.ttf / bahnschrift.ttf` 字体，将 `docs/stills` 中的六帧合成为 `docs/contact-sheet.jpg`。

### 6. 网页验收（可选）

```powershell
node tools/verify_site.mjs
```

需要 Node.js 22+（内置 `WebSocket` 与 `fetch`）以及本机 Chrome/Edge；找不到浏览器时可设置环境变量 `CHROME_PATH`。脚本自带临时静态服务器与 Range 支持，用无头 Chromium 真实点击播放/灯箱，并输出 `docs/site-*.jpg` 截图。预期结果：

```text
PASS 11/11 checks · screenshots → docs/site-*.jpg
```

`tools/mock_storyboard.py` 仅保留了早期二维排版打样工具，输出到被忽略的 `docs/mock/`；**最终成片的画面全部由 After Effects 工程渲染**，不是这些打样图。

## 目录

```text
hoshifuru/
├─ index.html                  # 离线放映页（视频 + 故事板灯箱 + 融合图例）
├─ README.md / FUSION.md / LICENSE
├─ renders/
│  ├─ HOSHIFURU_1080p30.mp4   # 最终成片（带原创配乐）
│  └─ HOSHIFURU_OST_10s.wav   # 母带 WAV（与 assets/audio 中一致）
├─ ae/
│  ├─ HOSHIFURU.aep           # After Effects 2025 原生工程
│  └─ build_hoshifuru.jsx     # ExtendScript 构建脚本（可重建 AEP）
├─ assets/
│  ├─ gen/                    # 4 张原创场景插画（1536×1024 / 1536×1152）
│  ├─ graphics/               # 33 张排版、字效、光效、粒子图层 + manifest
│  ├─ overlays/               # 13 张渐变、光斑、颗粒叠加层
│  └─ audio/hoshifuru_score_10s.wav
├─ tools/
│  ├─ make_graphics.py        # 程序化排版 / 光效 / 叠层生成
│  ├─ make_score.py           # NumPy 原创配乐合成
│  ├─ make_contact_sheet.py   # 六幕总览排版
│  └─ verify_site.mjs         # Chromium 实际浏览器验收
└─ docs/
   ├─ stills/                 # 最终成片六帧
   ├─ poster.jpg / contact-sheet.jpg / score_waveform.png
   └─ site-*.jpg              # 网页验收截图
```

## 原创与许可

- **世界观、角色与文案**：银紫高马尾、月牙星饰、靛青制服与朱红围巾的少女；「星降る前に / Before the Star Falls / 在星光坠落之前，去见你。」均为本片独立设定。
- **四幅场景插画**：使用本会话图像生成工具，在同一角色与色彩设定下完成 `01_keyvisual / 02_awakening / 03_leap / 04_starfall`，再作为独立背景进入 AE 做构图、推近、发光、粒子与转场；不是直接贴静态图成片。
- **排版、光效、文字动画、配乐、网页**：全部由仓库内脚本与 AE 工程生成；参考仓库只用于研究运动语法，不包含其源码、模板、素材或成片片段。
- **字体**：仅调用系统字体做栅格化，不随仓库分发字体文件。
- 原创代码、文案、声音与图形资产以 [MIT License](LICENSE) 发布；第三方字体仍受各自许可约束。
