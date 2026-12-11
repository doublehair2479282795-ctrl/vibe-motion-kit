# vibe-motion-kit

> **确定性 60fps WebGL2 / Three.js / Canvas2D 离线代码动效引擎 × 5 套影视级视觉模块**
> 抽离并脱敏自 **Double SPI 2027 个人作品集 Showreel**（`03:46.95 · 13,617 帧 · 60.000fps CFR`）。

[English README](./README.md)

---

## 为什么用确定性离线 WebGL2 管线？

依赖浏览器 `requestAnimationFrame` 的实时动画在复杂着色器下必然掉帧，也无法渲染 48×–64× 子帧电影级动态模糊。**vibe-motion-kit** 将渲染时间轴与真实时钟彻底解耦：

```mermaid
flowchart LR
  A["Node.js 本地静态服<br/>托管 HTML + Three.js + 着色器"] --> B["Headless Chrome WebGL2<br/>ANGLE D3D11 / Metal / Vulkan"]
  B --> C["确定性逐帧步进<br/>absT = f / 60 · 48x HalfFloat 累加"]
  C --> D["canvas.toBlob(jpeg)<br/>HTTP POST 流式回传"]
  D --> E["FFmpeg image2pipe<br/>直出 60.000fps CFR BT.709 MP4"]
```

- **绝对零掉帧**：单帧支持 48×–64× GPU Half-Float 真实电影快门动态模糊，稳定输出 `60.000fps`。
- **2 秒静态预览门禁**：每个 Demo 均支持 `--preview`，先出 1080p 关键帧静图确认排版与材质，再跑全帧。
- **广播级色彩规范**：统一输出 `yuv420p (tv) BT.709` H.264 High@L4.2 MP4，适配 B站、YouTube 及剪辑软件工程。

---

## 5 套独立可运行视觉引擎

| 编号 | 模块名称 | 核心技术亮点 | 预览入口 |
|---|---|---|---|
| **01** | `01-liquid-sdf-truchet` | WebGL2 液态 SDF 布尔融合（`smin`）× 径向波浪 Truchet 瓷砖快门 × 极性反转 | `npm run preview:01` |
| **02** | `02-solari-split-flap` | Rimowa CNC 拉丝冷银铝 × 克莱因蓝阳极框 × 16 组 3D 瑞士 Solari 机械翻页钟 | `npm run preview:02` |
| **03** | `03-crt-crash-bios-reboot` | 故障色散 `SYSTEM ERROR` → 两段式 CRT 电子束塌缩熄屏 → `VIBE_MOTION_OS` BIOS 重启 | `npm run preview:03` |
| **04** | `04-halffloat-64x-confetti` | GPU `HalfFloatType` 48× 电影快门动态模糊 × 180 枚 sRGB-Exact 棚拍金属 3D 礼花 | `npm run preview:04` |
| **05** | `05-stencil-6medium-slice` | WebGL2 Stencil 3-Pass 实心剖面封盖 × 6 媒介零撞车程序化 GLSL 材质雕塑 | `npm run preview:05` |

### 实机渲染预览

![Demo 01](./docs/previews/01_truchet_shutter_mid.jpg)
![Demo 02](./docs/previews/02_solari_mid_cascade.jpg)
![Demo 03](./docs/previews/03_system_error_glitch.jpg)
![Demo 04](./docs/previews/04_halffloat_64x_confetti_a.jpg)
![Demo 05](./docs/previews/05_stencil_6medium_slice.jpg)

---

## 附赠工具：真 3D 倒角中文字体轮廓提取器
`tools/font_to_3d_glyphs.py`：基于 Python `fontTools` 仅提取场景实际用到的中英文字符矢量轮廓，输出轻量 JSON 给 Three.js `ExtrudeGeometry` 生成带实体厚度与倒角的 3D 中文浮雕字。

```bash
pip install fonttools
python tools/font_to_3d_glyphs.py --font "C:/Windows/Fonts/NotoSansSC-VF.ttf" --text "VIBE MOTION 2027 创意技术" --out glyphs.json
```

---

## 快速上手

```bash
npm install

# 2 秒出 1080p 静态预览图（输出至 docs/previews/）
npm run preview:01
npm run preview:05

# 渲染完整 60fps MP4（输出至 output/，需本机已安装 ffmpeg）
npm run render:01
npm run render:04
```

> **Windows 渲染提示**：多任务请**严格串行**运行 Headless Chrome，避免并发触发 ANGLE 软件渲染回退。

---

## License

MIT © 2026 **Double SPI**
