/**
 * Demo 02 // Rimowa Brushed CNC Aluminum × 3D Solari Mechanical Split-Flap Clock
 * Extracted & sanitized from Double SPI 2027 Showreel Ch 04 Gateway (`render_ch04_cards_gateway_v80.mjs`).
 *
 * Usage:
 *   node demos/02-solari-split-flap/render.mjs --preview   (saves 2 crisp 1080p stills)
 *   node demos/02-solari-split-flap/render.mjs             (renders 3.0s 60fps MP4)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHeadlessRender } from '../../core/headless-renderer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const IS_PREVIEW = process.argv.includes('--preview');
const TOTAL_FRAMES = 180; // 3.0s @ 60fps

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; padding: 0; background: #10141D; overflow: hidden; }
  canvas { display: block; width: 1920px; height: 1080px; }
</style>
<script type="importmap">
{ "imports": { "three": "/three/build/three.module.js" } }
</script>
</head>
<body>
<canvas id="out" width="1920" height="1080"></canvas>
<script type="module">
import * as THREE from 'three';

const W = 1920, H = 1080;
const TOTAL = ${TOTAL_FRAMES};
const IS_PREVIEW = ${IS_PREVIEW};

const canvas = document.getElementById('out');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0E131D');

const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
camera.position.set(0, 0.35, 11.4);
camera.lookAt(0, 0, 0);

// Procedural Studio PMREM Environment for crisp brushed-aluminum reflections
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.background = new THREE.Color('#161D2C');
const addSoftbox = (x, y, z, sx, sy, col, intensity = 1) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(sx, sy),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(intensity), side: THREE.DoubleSide })
  );
  m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
};
addSoftbox(0, 8, 6, 18, 5, '#FFFFFF', 2.4);
addSoftbox(-9, 3, 5, 6, 10, '#DCE8FF', 1.7);
addSoftbox(9, -2, 6, 6, 10, '#2563EB', 1.9);
addSoftbox(0, -7, 4, 16, 4, '#1D4ED8', 1.1);
scene.environment = pmrem.fromScene(envScene, 0.04).texture;

// Key + Rim industrial lighting
const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.4);
keyLight.position.set(4.5, 6.5, 8.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);
const kleinRim = new THREE.DirectionalLight('#2563EB', 1.8);
kleinRim.position.set(-6.0, -2.0, 5.0);
scene.add(kleinRim);
scene.add(new THREE.AmbientLight('#8AA4D6', 0.45));

// Procedural Brushed CNC Aluminum Texture
function makeBrushedMetalTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 512);
  gr.addColorStop(0, '#DCE2EC'); gr.addColorStop(0.5, '#C4CDD9'); gr.addColorStop(1, '#DCE2EC');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 2) {
    const a = 0.03 + Math.random() * 0.08;
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(20,30,48,' + a + ')';
    g.fillRect(0, y, 1024, 1);
  }
  // Rimowa signature architectural grooves
  for (let y = 26; y < 512; y += 28) {
    g.fillStyle = 'rgba(15,23,42,0.12)'; g.fillRect(0, y, 1024, 3);
    g.fillStyle = 'rgba(255,255,255,0.38)'; g.fillRect(0, y + 3, 1024, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const aluMat = new THREE.MeshPhysicalMaterial({
  map: makeBrushedMetalTex(),
  metalness: 0.88,
  roughness: 0.28,
  clearcoat: 0.35,
  clearcoatRoughness: 0.22,
});
const kleinMat = new THREE.MeshPhysicalMaterial({
  color: '#1748D8',
  metalness: 0.65,
  roughness: 0.32,
  clearcoat: 0.45,
});
const darkChassisMat = new THREE.MeshStandardMaterial({ color: '#111622', metalness: 0.5, roughness: 0.55 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.95, roughness: 0.18 });

// Root Rig
const rig = new THREE.Group();
scene.add(rig);

// Outer Rimowa Aluminum Frame + Klein-Blue Anodized Bezel
const chassis = new THREE.Mesh(new THREE.BoxGeometry(9.8, 4.35, 0.42), aluMat);
chassis.position.z = -0.26;
chassis.receiveShadow = true;
rig.add(chassis);

const bezel = new THREE.Mesh(new THREE.BoxGeometry(9.26, 3.82, 0.16), kleinMat);
bezel.position.z = -0.06;
rig.add(bezel);

const recess = new THREE.Mesh(new THREE.BoxGeometry(8.98, 3.54, 0.10), darkChassisMat);
recess.position.z = -0.01;
rig.add(recess);

// 4 Countersunk Hex Bolts on Corners
for (const [bx, by] of [[-4.65, 1.92], [4.65, 1.92], [-4.65, -1.92], [4.65, -1.92]]) {
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 6), steelMat);
  bolt.rotation.x = Math.PI / 2;
  bolt.position.set(bx, by, -0.03);
  rig.add(bolt);
}

// Create Half-Flap Texture (top or bottom half of a Solari split-flap character)
const texCache = new Map();
function getHalfTex(ch, isTop, accent = false) {
  const key = ch + '_' + (isTop ? 'T' : 'B') + '_' + (accent ? 'A' : 'N');
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 192;
  const g = c.getContext('2d');

  // Matte anodized flap plate
  const gr = g.createLinearGradient(0, 0, 0, 192);
  if (accent) {
    gr.addColorStop(0, isTop ? '#1E4EEB' : '#153CB8');
    gr.addColorStop(1, isTop ? '#1740C6' : '#0F2C8E');
  } else {
    gr.addColorStop(0, isTop ? '#1B202C' : '#141822');
    gr.addColorStop(1, isTop ? '#151924' : '#0F131B');
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 192);

  // Subtle horizontal hinge bevel shadow
  g.fillStyle = isTop ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.08)';
  g.fillRect(0, isTop ? 186 : 0, 256, 6);

  // Crisp Swiss Condensed Glyph spanning full 384px height, clipped to top or bottom half
  g.fillStyle = accent ? '#FFFFFF' : '#F4F6FA';
  g.font = '900 240px "Arial Narrow", "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, 128, isTop ? 196 : 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

// Build 2 Rows × 8 Columns = 16 Live 3D Solari Split-Flap Modules
const ROW_TARGETS = [
  ['V','I','B','E',' ','M','O','T'],
  ['2','0','2','7',' ','K','I','T'],
];
const CYCLE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const modules = [];

const flapW = 0.94, flapH = 0.68, gapX = 1.06, gapY = 1.66;
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 8; col++) {
    const targetCh = ROW_TARGETS[row][col];
    const accent = (row === 1 && col < 4); // Highlight "2027" in Klein Blue!
    const grp = new THREE.Group();
    grp.position.set((col - 3.5) * gapX, (0.5 - row) * gapY, 0.08);

    // Static Top Half (shows NEXT char)
    const topGeo = new THREE.PlaneGeometry(flapW, flapH);
    const topMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.18 });
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, flapH / 2 + 0.015, 0);
    grp.add(topMesh);

    // Static Bottom Half (shows CURRENT char)
    const botGeo = new THREE.PlaneGeometry(flapW, flapH);
    const botMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.18 });
    const botMesh = new THREE.Mesh(botGeo, botMat);
    botMesh.position.set(0, -flapH / 2 - 0.015, 0);
    grp.add(botMesh);

    // Rotating Hinge Pivot at Y=0
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0.012);
    const frontMat = new THREE.MeshStandardMaterial({ roughness: 0.36, metalness: 0.22 });
    const frontLeaf = new THREE.Mesh(new THREE.PlaneGeometry(flapW, flapH), frontMat);
    frontLeaf.position.set(0, flapH / 2 + 0.015, 0.004);
    pivot.add(frontLeaf);

    const backMat = new THREE.MeshStandardMaterial({ roughness: 0.36, metalness: 0.22 });
    const backLeaf = new THREE.Mesh(new THREE.PlaneGeometry(flapW, flapH), backMat);
    backLeaf.position.set(0, flapH / 2 + 0.015, -0.004);
    backLeaf.rotation.x = Math.PI;
    pivot.add(backLeaf);
    grp.add(pivot);

    // Stainless Steel Center Hinge Axle
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, flapW + 0.08, 8), steelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.z = 0.025;
    grp.add(axle);

    rig.add(grp);
    const flips = 4 + (col % 3) + row;
    const seq = [];
    for (let k = 0; k < flips; k++) {
      seq.push(CYCLE[(col * 5 + row * 11 + k * 7) % CYCLE.length]);
    }
    seq.push(targetCh);

    modules.push({
      topMat, botMat, frontMat, backMat, pivot, seq, accent,
      startDelay: col * 0.075 + row * 0.12,
      flipDur: 0.24,
    });
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function renderAt(t) {
  // Subtle hero studio camera arc
  rig.rotation.y = Math.sin(t * 0.7) * 0.14 - 0.08 * (1 - clamp(t / 2.2, 0, 1));
  rig.rotation.x = 0.08 * Math.cos(t * 0.6);

  for (const m of modules) {
    const lt = Math.max(0, t - m.startDelay);
    const maxSteps = m.seq.length - 1;
    const rawStep = lt / m.flipDur;
    const idx = Math.min(Math.floor(rawStep), maxSteps);
    const frac = idx >= maxSteps ? 0 : (rawStep - idx);
    const curCh = m.seq[idx];
    const nxtCh = m.seq[Math.min(idx + 1, maxSteps)];

    // Gravity-accelerated mechanical flap fall: 0 -> -PI
    const eased = frac < 0.5 ? 2 * frac * frac : 1 - Math.pow(-2 * frac + 2, 2) / 2;
    m.pivot.rotation.x = -eased * Math.PI;
    m.pivot.visible = (idx < maxSteps);

    m.topMat.map = getHalfTex(nxtCh, true, m.accent);
    m.botMat.map = getHalfTex(curCh, false, m.accent);
    m.frontMat.map = getHalfTex(curCh, true, m.accent);
    m.backMat.map = getHalfTex(nxtCh, false, m.accent);
    m.topMat.needsUpdate = m.botMat.needsUpdate = m.frontMat.needsUpdate = m.backMat.needsUpdate = true;
  }

  renderer.render(scene, camera);
}

try {
  if (IS_PREVIEW) {
    for (const s of [
      { t: 0.95, name: '02_solari_mid_cascade.jpg' },
      { t: 2.40, name: '02_solari_locked.jpg' },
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
  name: 'demo02-solari-flap',
  html,
  isPreview: IS_PREVIEW,
  previewDir: path.join(REPO_ROOT, 'docs/previews'),
  outMp4: path.join(REPO_ROOT, 'output/02_solari_split_flap_60fps.mp4'),
  totalFrames: TOTAL_FRAMES,
});
