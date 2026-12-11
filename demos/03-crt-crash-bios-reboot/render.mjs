/**
 * Demo 03 // 5-Stage Hardware Crash -> CRT Electron-Beam Blackout -> BIOS Reboot
 * Extracted & sanitized from Double SPI 2027 Showreel Ch 05 Gateway (`render_ch05_cards_gateway_v80.mjs`).
 *
 * Usage:
 *   node demos/03-crt-crash-bios-reboot/render.mjs --preview   (saves 3 crisp 1080p stills)
 *   node demos/03-crt-crash-bios-reboot/render.mjs             (renders 4.5s 60fps MP4)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHeadlessRender } from '../../core/headless-renderer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const IS_PREVIEW = process.argv.includes('--preview');
const TOTAL_FRAMES = 270; // 4.5s @ 60fps

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; background: #000; overflow: hidden; }
  canvas { display: block; width: 1920px; height: 1080px; }
</style>
</head>
<body>
<canvas id="out" width="1920" height="1080"></canvas>
<script type="module">
const W = 1920, H = 1080;
const TOTAL = ${TOTAL_FRAMES};
const IS_PREVIEW = ${IS_PREVIEW};

const canvas = document.getElementById('out');
const ctx = canvas.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const bctx = buf.getContext('2d');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function drawErrorWindow(c, x, y, w, h, title, lines, accent = '#FF2E54') {
  c.save();
  c.fillStyle = 'rgba(12, 10, 16, 0.94)';
  c.fillRect(x, y, w, h);
  c.strokeStyle = accent;
  c.lineWidth = 2.5;
  c.strokeRect(x, y, w, h);

  c.fillStyle = accent;
  c.fillRect(x, y, w, 34);
  c.fillStyle = '#0A080D';
  c.font = '800 16px Consolas, monospace';
  c.fillText(title, x + 14, y + 23);

  c.fillStyle = '#F8FAFC';
  c.font = '600 15px Consolas, monospace';
  lines.forEach((ln, i) => c.fillText(ln, x + 18, y + 66 + i * 26));
  c.restore();
}

function drawSystemErrorScreen(c, t) {
  c.fillStyle = '#090408';
  c.fillRect(0, 0, W, H);

  // Subtle crimson hazard diagonal stripes on top/bottom bars
  c.fillStyle = '#FF2E54';
  c.fillRect(0, 0, W, 14);
  c.fillRect(0, H - 14, W, 14);

  // RGB Chromatic Aberration Headline
  const jitter = Math.sin(t * 67) * 6;
  c.font = '900 156px "Arial Black", Impact, sans-serif';
  c.fillStyle = 'rgba(0, 240, 255, 0.55)';
  c.fillText('SYSTEM ERROR', 214 - jitter, 396);
  c.fillStyle = 'rgba(255, 46, 84, 0.92)';
  c.fillText('SYSTEM ERROR', 222 + jitter, 392);
  c.fillStyle = '#FFFFFF';
  c.fillText('SYSTEM ERROR', 218, 394);

  c.fillStyle = '#FF2E54';
  c.font = '700 28px Consolas, monospace';
  c.fillText('ERR_CODE: 0x05_GRAPHICS_PIPELINE_OVERFLOW // HALTING RENDER THREAD', 222, 468);

  // Cascading Diagnostic Windows
  drawErrorWindow(c, 222, 530, 560, 210, 'FATAL // WEBGL2_CONTEXT_LOST', [
    '> SHADER_PIPELINE: UNHANDLED EXCEPTION',
    '> FRAMEBUFFER_ADDR: 0x00007FF9A2B1',
    '> ACTION: INITIATING CRT HARD SHUTDOWN...',
  ]);
  drawErrorWindow(c, 840, 560, 620, 210, 'ALERT // MEMORY_GUARD_TRIPPED', [
    '> BUFFER_POOL: 64x HALF_FLOAT EXHAUSTED',
    '> WATCHDOG: TRIGGERING BIOS RECOVERY',
    '> STATUS: [ FORCE_REBOOT_ARMED ]',
  ], '#D2F82A');

  // CRT 3px Scanline Mesh
  c.fillStyle = 'rgba(0, 0, 0, 0.32)';
  for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);
}

function drawCrtCollapse(c, p) {
  // Authentic CRT Electron-Beam Collapse:
  // Stage A (0..0.55): Vertical collapse into razor-bright horizontal white beam
  // Stage B (0.55..1.0): Horizontal collapse into glowing center phosphor dot -> blackout
  drawSystemErrorScreen(bctx, 2.0);
  c.fillStyle = '#000000';
  c.fillRect(0, 0, W, H);

  if (p < 0.55) {
    const q = p / 0.55;
    const eq = q * q * q;
    const sy = Math.max(0.008, 1.0 - eq * 0.992);
    const sx = 1.0 + eq * 0.14;
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(sx, sy);
    c.drawImage(buf, -W / 2, -H / 2);
    c.restore();

    // Hot white phosphor bloom on horizontal beam
    c.fillStyle = 'rgba(255, 255, 255, ' + (eq * 0.95).toFixed(3) + ')';
    c.fillRect(0, H / 2 - Math.max(2, H * sy * 0.5), W, Math.max(4, H * sy));
  } else {
    const q = (p - 0.55) / 0.45;
    const eq = q * q;
    const beamW = Math.max(6, W * (1.0 - eq));
    const beamH = Math.max(2, 8 * (1.0 - eq * 0.5));
    const alpha = clamp(1.0 - Math.max(0, (q - 0.72) / 0.28), 0, 1);

    const g = c.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, 180 * (1 - eq * 0.6));
    g.addColorStop(0, 'rgba(255,255,255,' + alpha.toFixed(3) + ')');
    g.addColorStop(0.35, 'rgba(180,225,255,' + (alpha * 0.45).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    c.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
    c.fillRect(W / 2 - beamW / 2, H / 2 - beamH / 2, beamW, beamH);
  }
}

function drawBiosReboot(c, lt) {
  c.fillStyle = '#05060A';
  c.fillRect(0, 0, W, H);

  const lines = [
    'VIBE_MOTION_OS // EFI GRAPHICS BIOS v2.70',
    'Copyright (C) 2026 Deterministic Render Kernel',
    '------------------------------------------------------------------------',
    'GPU DEVICE       : ANGLE (Direct3D11 / WebGL2 Half-Float Pipeline) ... OK',
    'COLOR PIPELINE   : BT.709 / sRGB-EXACT STUDIO SHADERS ................ OK',
    'CLOCK SYNC       : 60.000 FPS CFR LOCKED (0.00ms DRIFT) .............. OK',
    'MODULE RECOVERY  : MOUNTING OPTICAL DARKROOM STAGE ................... OK',
    '',
    '> SYSTEM RECOVERED. HANDING CONTROL TO NEXT SCENE _',
  ];

  const showCount = Math.min(lines.length, Math.floor(lt * 7.5) + 1);
  c.font = '700 22px Consolas, monospace';
  for (let i = 0; i < showCount; i++) {
    c.fillStyle = i === 0 ? '#D2F82A' : (i === lines.length - 1 ? '#38BDF8' : '#E2E8F0');
    c.fillText(lines[i], 110, 160 + i * 44);
  }

  // CRT scanlines
  c.fillStyle = 'rgba(0, 0, 0, 0.28)';
  for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2);
}

function renderAt(t) {
  if (t < 1.80) {
    drawSystemErrorScreen(ctx, t);
  } else if (t < 2.65) {
    drawCrtCollapse(ctx, clamp((t - 1.80) / 0.85, 0, 1));
  } else {
    drawBiosReboot(ctx, t - 2.65);
  }
}

try {
  if (IS_PREVIEW) {
    for (const s of [
      { t: 1.10, name: '03_system_error_glitch.jpg' },
      { t: 2.22, name: '03_crt_beam_collapse.jpg' },
      { t: 3.95, name: '03_bios_reboot_terminal.jpg' },
    ]) {
      renderAt(s.t);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93));
      await fetch('/preview?name=' + encodeURIComponent(s.name), { method: 'POST', body: blob });
    }
  } else {
    for (let f = 0; f < TOTAL; f++) {
      renderAt(f / 60);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93));
      await fetch('/frame?f=' + f, { method: 'POST', body: blob });
    }
  }
  await fetch('/done', { method: 'POST' });
} catch (err) {
  await fetch('/err', { method: 'POST', body: String(err.stack || err) });
}
</script>
</body>
</html>`;

await runHeadlessRender({
  name: 'demo03-crt-bios',
  html,
  isPreview: IS_PREVIEW,
  previewDir: path.join(REPO_ROOT, 'docs/previews'),
  outMp4: path.join(REPO_ROOT, 'output/03_crt_crash_bios_reboot_60fps.mp4'),
  totalFrames: TOTAL_FRAMES,
});
