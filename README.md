# vibe-motion-kit

> **Deterministic 60fps WebGL2 / Three.js / Canvas2D Offline Motion Graphics Engine & 5 Production Visual Modules**
> Extracted & sanitized from **Double SPI's 2027 Portfolio Showreel** (`03:46.95 · 13,617 frames · 60.000fps CFR`).

[中文文档 (README.zh-CN.md)](./README.zh-CN.md)

---

## Why Deterministic Offline WebGL2?

Browser animations driven by `requestAnimationFrame` drop frames under heavy shaders and cannot accumulate 48–64 sub-frames of true cinema shutter motion blur. **vibe-motion-kit** decouples rendering from real-time clocks:

```mermaid
flowchart LR
  A["Node.js Local Server<br/>Serves HTML + Three.js + Shaders"] --> B["Headless Chrome WebGL2<br/>ANGLE D3D11 / Metal / Vulkan"]
  B --> C["Deterministic Step Loop<br/>absT = f / 60 · 48x HalfFloat Accum"]
  C --> D["canvas.toBlob(jpeg)<br/>HTTP POST Stream"]
  D --> E["FFmpeg image2pipe<br/>60.000fps CFR BT.709 MP4"]
```

- **Zero frame drops**: Heavy 48×–64× GPU Half-Float motion blur renders cleanly at constant `60.000fps`.
- **Instant 1:1 visual QA**: Every module supports `--preview` to output crisp 1080p stills in ~2 seconds before committing to a full render.
- **Broadcast color compliance**: Outputs `yuv420p (tv) BT.709` H.264 High@L4.2 MP4 ready for YouTube, Bilibili, and NLE timelines.

---

## 5 Standalone Production Modules

### 01 · Liquid SDF Boolean × Radial Truchet Tile Shutter × Polarity Flash
`demos/01-liquid-sdf-truchet/render.mjs`

WebGL2 smooth-min (`smin`) 2D Liquid SDF metaball fusion transitioning into a radial-wave Truchet geometric tile shutter and high-contrast Obsidian/Acid polarity climax.

![Demo 01 Preview](./docs/previews/01_truchet_shutter_mid.jpg)

---

### 02 · Rimowa Brushed CNC Aluminum × 3D Solari Mechanical Split-Flap Clock
`demos/02-solari-split-flap/render.mjs`

Procedural brushed cold-silver aluminum chassis with architectural grooves, anodized Klein-Blue bezel, countersunk hex bolts, and 16 live 3D mechanical split-flap modules flipping `0° → 180°` around stainless steel hinge axles.

![Demo 02 Preview](./docs/previews/02_solari_mid_cascade.jpg)

---

### 03 · 5-Stage System Error → CRT Electron-Beam Collapse → BIOS Reboot
`demos/03-crt-crash-bios-reboot/render.mjs`

Chromatic-aberration `SYSTEM ERROR` screen with diagnostic windows and 3px scanline mesh, followed by authentic 2-stage CRT vertical beam collapse into a glowing horizontal line / phosphor dot and `VIBE_MOTION_OS` BIOS recovery terminal.

![Demo 03 Preview](./docs/previews/03_system_error_glitch.jpg)

---

### 04 · GPU Half-Float 48×/64× Cinema Shutter Motion Blur × sRGB-Exact Metallic 3D Confetti
`demos/04-halffloat-64x-confetti/render.mjs`

True multi-subframe cinema shutter accumulation inside a `THREE.HalfFloatType` `WebGLRenderTarget` using `AdditiveBlending`, paired with custom **sRGB-Exact Studio Softbox + Black-Flag GLSL shaders** so 24K gold, rose gold, mirror chrome, and iridescent foils never darken inside offscreen render targets.

![Demo 04 Preview](./docs/previews/04_halffloat_64x_confetti_a.jpg)

---

### 05 · WebGL2 Stencil-Buffer 3-Pass Solid Cross-Section Capping × 6 Zero-Overlap Materials
`demos/05-stencil-6medium-slice/render.mjs`

Slices a 3D sculpture into 6 staggered beveled cards with 100% solid, zero-hollow cross-section caps (`BackSide IncrementWrap` + `FrontSide DecrementWrap` + `NotEqualStencilFunc`) and 6 distinct procedural shaders: Emerald Halftone, Dead-Matte Layered Papercraft, Optical Ruby Gemstone, Klein-Blue Mirror Chrome, Holographic Fluted Glass, and Obsidian Acid-Lime Wireframe.

![Demo 05 Preview](./docs/previews/05_stencil_6medium_slice.jpg)

---

## Bonus Tool · True 3D CJK/Latin Beveled Typography Extractor
`tools/font_to_3d_glyphs.py`

Extracts compact Bezier contours ONLY for the characters used in your scene from any `.ttf`/`.otf` font via `fontTools` into a tiny JSON payload for Three.js `THREE.ExtrudeGeometry`:

```bash
pip install fonttools
python tools/font_to_3d_glyphs.py --font "/path/to/NotoSansSC.ttf" --text "VIBE MOTION 2027 创意技术" --out glyphs.json
```

---

## Quick Start

### Prerequisites
- **Node.js 18+**
- **Google Chrome / Chromium** (auto-detected, or set `CHROME_PATH`)
- **FFmpeg** on `PATH` (only required for full MP4 export, or set `FFMPEG_PATH`)

### Install & Run

```bash
npm install

# Instant 1080p still previews (~2s each, outputs to docs/previews/)
npm run preview:01
npm run preview:02
npm run preview:03
npm run preview:04
npm run preview:05

# Full 60fps CFR MP4 renders (outputs to output/)
npm run render:01
npm run render:04
```

> **Windows GPU Note**: Always run Headless Chrome WebGL2 renders **serially** (one process at a time) so ANGLE D3D11 keeps full hardware GPU acceleration without falling back to software rendering.

---

## License

MIT © 2026 **Double SPI**
