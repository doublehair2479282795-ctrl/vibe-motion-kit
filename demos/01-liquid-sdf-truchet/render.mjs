/**
 * Demo 01 // Liquid SDF Boolean × Radial Truchet Tile Shutter × Polarity Flash
 * Extracted & sanitized from Double SPI 2027 Showreel Opening (`render_opening_spike_v17.mjs`).
 *
 * Usage:
 *   node demos/01-liquid-sdf-truchet/render.mjs --preview   (saves 3 crisp 1080p stills)
 *   node demos/01-liquid-sdf-truchet/render.mjs             (renders 6.0s 60fps MP4)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHeadlessRender } from '../../core/headless-renderer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const IS_PREVIEW = process.argv.includes('--preview');
const TOTAL_FRAMES = 360; // 6.0s @ 60fps

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; background: #0C0E12; overflow: hidden; }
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

// Offscreen WebGL2 canvas for real-time 2D Liquid SDF Boolean (smooth-min metaballs)
const glCanvas = document.createElement('canvas');
glCanvas.width = W; glCanvas.height = H;
const gl = glCanvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });

const vsSrc = \`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}\`;

const fsSrc = \`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform float uTime;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdCircle(vec2 p, float r) { return length(p) - r; }
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(1.7778, 1.0) * 2.0;
  float t = uTime;

  // Sculptural Swiss Liquid SDF Boolean: orbiting droplets fusing into central studio emblem
  float d = sdRoundBox(p, vec2(0.42, 0.24), 0.14);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ang = t * (0.9 + fi * 0.15) + fi * 1.0472;
    float rad = 0.36 + 0.26 * sin(t * 1.8 + fi * 1.3);
    vec2 c = vec2(cos(ang) * rad * 1.45, sin(ang) * rad * 0.85);
    float r = 0.14 + 0.05 * sin(t * 2.4 + fi);
    d = smin(d, sdCircle(p - c, r), 0.22);
  }

  // Swiss gallery alabaster paper + obsidian ink + acid-lime contour ring
  vec3 bg = mix(vec3(0.965, 0.962, 0.945), vec3(0.91, 0.915, 0.93), length(p) * 0.35);
  // Fine architectural dot grid
  vec2 gp = fract(vUv * vec2(48.0, 27.0)) - 0.5;
  float dotMask = smoothstep(0.06, 0.03, length(gp));
  bg = mix(bg, vec3(0.78, 0.79, 0.81), dotMask * 0.35);

  float aa = 0.004;
  float body = 1.0 - smoothstep(-aa, aa, d);
  float rim  = smoothstep(0.018, 0.004, abs(d - 0.032));
  float innerRing = smoothstep(0.010, 0.002, abs(d + 0.065));

  vec3 col = bg;
  col = mix(col, vec3(0.055, 0.062, 0.078), body);
  col = mix(col, vec3(0.824, 0.973, 0.165), rim * 0.95);
  col = mix(col, vec3(0.824, 0.973, 0.165), innerRing * body * 0.55);

  fragColor = vec4(col, 1.0);
}\`;

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
gl.linkProgram(prog);
const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'aPos');
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const uTimeLoc = gl.getUniformLocation(prog, 'uTime');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOutCubic = (x) => x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3) / 2;
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(x-1,3) + c1*Math.pow(x-1,2); };

function drawUnderlayHero(c, t, polarityInvert) {
  const bg = polarityInvert ? '#D2F82A' : '#0C0E12';
  const fg = polarityInvert ? '#0C0E12' : '#FFFFFF';
  const accent = polarityInvert ? '#0C0E12' : '#D2F82A';

  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Subtle architectural grid
  c.strokeStyle = polarityInvert ? 'rgba(12,14,18,0.08)' : 'rgba(255,255,255,0.05)';
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 120) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 120) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

  const pop = t > 4.6 ? easeOutBack(clamp((t - 4.6) / 0.35, 0, 1)) : 1.0;
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  c.fillStyle = fg;
  c.font = '900 184px "Arial Black", Impact, sans-serif';
  c.fillText('VIBE MOTION', 0, -48);

  // Framed bracket tag
  c.fillStyle = accent;
  c.fillRect(-310, 68, 620, 86);
  c.fillStyle = polarityInvert ? '#D2F82A' : '#0C0E12';
  c.font = '800 44px Consolas, monospace';
  c.fillText('[ DETERMINISTIC 60FPS KIT ]', 0, 113);
  c.restore();

  // Editorial corner telemetry
  c.fillStyle = polarityInvert ? 'rgba(12,14,18,0.75)' : 'rgba(255,255,255,0.55)';
  c.font = '700 14px Consolas, monospace';
  c.fillText('VIBE-MOTION-KIT // DEMO 01 · SDF + TRUCHET SHUTTER', 48, 48);
  c.fillText('60.000 FPS CFR · WEBGL2 + CANVAS2D', W - 360, H - 36);
}

function drawTruchetShutter(c, t) {
  // Radial-wave Truchet tile shutter peeling open from center (t: 2.2s -> 4.6s)
  const cell = 120;
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  const cx0 = W / 2, cy0 = H / 2;
  const maxDist = Math.hypot(cx0, cy0);

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cell + cell / 2;
      const y = r * cell + cell / 2;
      const dist = Math.hypot(x - cx0, y - cy0) / maxDist;
      const localT = clamp((t - 2.35 - dist * 1.15) / 0.85, 0, 1);
      if (localT >= 1.0) continue; // Fully peeled open

      const ep = easeInOutCubic(localT);
      const scale = 1.0 - ep;
      const rot = ep * Math.PI * 0.5 + (((r + col) % 2) * Math.PI * 0.5);

      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(scale, scale);

      // Tile body
      c.fillStyle = '#F6F5F0';
      c.fillRect(-cell / 2, -cell / 2, cell + 1, cell + 1);
      c.strokeStyle = 'rgba(12,14,18,0.10)';
      c.lineWidth = 1.5;
      c.strokeRect(-cell / 2, -cell / 2, cell, cell);

      // Classic dual quarter-arc Truchet motif
      c.strokeStyle = localT > 0.05 ? '#D2F82A' : '#12151C';
      c.lineWidth = 16;
      c.beginPath(); c.arc(-cell / 2, -cell / 2, cell / 2, 0, Math.PI * 0.5); c.stroke();
      c.beginPath(); c.arc(cell / 2, cell / 2, cell / 2, Math.PI, Math.PI * 1.5); c.stroke();
      c.restore();
    }
  }
}

function renderAt(t) {
  if (t < 2.35) {
    // Act 1: Pure WebGL2 Liquid SDF Boolean
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.uniform1f(uTimeLoc, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(glCanvas, 0, 0);

    // Center badge overlay
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 32px Consolas, monospace';
    ctx.fillText('LIQUID SDF // BOOLEAN', W / 2, H / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(12,14,18,0.60)';
    ctx.font = '700 14px Consolas, monospace';
    ctx.fillText('VIBE-MOTION-KIT // DEMO 01 · ACT 01 LIQUID SDF', 48, 48);
  } else {
    // Act 2 & 3: Radial Truchet Tile Shutter peeling over Obsidian/Acid Polarity Climax
    const invert = (t >= 4.60 && t < 5.05);
    drawUnderlayHero(ctx, t, invert);
    if (t < 4.55) {
      drawTruchetShutter(ctx, t);
    }
  }
}

try {
  if (IS_PREVIEW) {
    const shots = [
      { t: 1.25, name: '01_liquid_sdf_boolean.jpg' },
      { t: 3.35, name: '01_truchet_shutter_mid.jpg' },
      { t: 4.80, name: '01_polarity_flash_lock.jpg' },
    ];
    for (const s of shots) {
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
  name: 'demo01-sdf-truchet',
  html,
  isPreview: IS_PREVIEW,
  previewDir: path.join(REPO_ROOT, 'docs/previews'),
  outMp4: path.join(REPO_ROOT, 'output/01_liquid_sdf_truchet_60fps.mp4'),
  totalFrames: TOTAL_FRAMES,
});
