/**
 * Demo 04 // GPU Half-Float 64x Cinema Shutter Motion Blur × sRGB-Exact Metallic 3D Confetti
 * Extracted & sanitized from Double SPI 2027 Showreel Finale Outro (`render_outro_v89_luxury_celebration.mjs`).
 *
 * Key Engineering Takeaways:
 *  1. Accumulates 48 sub-frames per output frame in a `THREE.HalfFloatType` RenderTarget using
 *     `AdditiveBlending` for artifact-free cinema shutter motion blur (zero CPU getImageData stall).
 *  2. Uses custom sRGB-Exact Studio Softbox + Black-Flag GLSL shaders so 24K gold / mirror chrome
 *     never collapses into dull dark gray when rendered into an offscreen WebGLRenderTarget.
 *
 * Usage:
 *   node demos/04-halffloat-64x-confetti/render.mjs --preview   (saves 2 crisp 1080p stills)
 *   node demos/04-halffloat-64x-confetti/render.mjs             (renders 3.0s 60fps MP4)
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
  html, body { margin: 0; padding: 0; background: #F7F7FA; overflow: hidden; }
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

const scene = new THREE.Scene();
scene.background = new THREE.Color('#F5F6FA');

const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);

// GPU Half-Float Accumulation Pipeline (Single sub-frame RT + Ping-Pong Accumulator RT)
const subRT = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: true,
});
const accumRT = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: false,
});

const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);

const addMat = new THREE.ShaderMaterial({
  uniforms: { tSub: { value: subRT.texture }, uWeight: { value: 1.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D tSub; uniform float uWeight; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSub, vUv).rgb * uWeight, 1.0); }',
  blending: THREE.AdditiveBlending,
  depthTest: false,
  depthWrite: false,
});
const addScene = new THREE.Scene();
addScene.add(new THREE.Mesh(quadGeo, addMat));

const blitMat = new THREE.ShaderMaterial({
  uniforms: { tAccum: { value: accumRT.texture } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D tAccum; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tAccum, vUv).rgb, 1.0); }',
  depthTest: false,
  depthWrite: false,
});
const blitScene = new THREE.Scene();
blitScene.add(new THREE.Mesh(quadGeo, blitMat));

// sRGB-Exact Studio Softbox + Black-Flag Metallic Shader (zero RenderTarget darkening!)
function makeLuxuryMetalMat(baseHex, specHex, iridAmt = 0.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color(baseHex) },
      uSpec: { value: new THREE.Color(specHex) },
      uIrid: { value: iridAmt },
    },
    side: THREE.DoubleSide,
    vertexShader: [
      'varying vec3 vN; varying vec3 vV; varying vec3 vW;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vW = wp.xyz;',
      '  vN = normalize(mat3(modelMatrix) * normal);',
      '  vV = normalize(cameraPosition - wp.xyz);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\\n'),
    fragmentShader: [
      'uniform vec3 uBase; uniform vec3 uSpec; uniform float uIrid;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vW;',
      'void main() {',
      '  vec3 N = normalize(gl_FrontFacing ? vN : -vN);',
      '  vec3 V = normalize(vV);',
      '  vec3 R = reflect(-V, N);',
      '  // High-contrast cyclorama studio softboxes + crisp black-flag strips',
      '  float topBox = smoothstep(0.35, 0.72, R.y);',
      '  float sideKey = smoothstep(0.42, 0.78, dot(R, normalize(vec3(0.75, 0.45, 0.50))));',
      '  float rimKey  = smoothstep(0.50, 0.85, dot(R, normalize(vec3(-0.78, 0.30, 0.55))));',
      '  float blackFlag = 1.0 - smoothstep(0.08, 0.24, abs(R.y + 0.06)) * 0.52;',
      '  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
      '  vec3 col = uBase * (0.42 + 0.58 * topBox) * blackFlag;',
      '  col += uSpec * (sideKey * 0.85 + rimKey * 0.55 + fres * 0.45);',
      '  if (uIrid > 0.01) {',
      '    float ph = dot(N, V) * 5.2 + vW.y * 0.8;',
      '    vec3 rainbow = 0.55 + 0.45 * cos(ph + vec3(0.0, 2.094, 4.188));',
      '    col = mix(col, col * 0.45 + rainbow * 0.85, uIrid * (0.35 + 0.65 * fres));',
      '  }',
      '  col = col / (col + vec3(0.65)); // Smooth studio highlight roll-off',
      '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
      '}',
    ].join('\\n'),
  });
}

// Center Glazed Ceramic Sculptural Core
const coreMat = makeLuxuryMetalMat('#EAECEF', '#FFFFFF', 0.10);
const coreMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.95, 0.32, 180, 32), coreMat);
scene.add(coreMesh);

// 5-Card 16-Degree Saturn-Ring Orbital Carousel
const CARD_COLORS = ['#10B981', '#F59E0B', '#EC4899', '#2563EB', '#7C3AED'];
const saturnGroup = new THREE.Group();
saturnGroup.rotation.z = THREE.MathUtils.degToRad(16);
saturnGroup.rotation.x = THREE.MathUtils.degToRad(12);
scene.add(saturnGroup);

const cards = [];
const cardGeo = new THREE.BoxGeometry(1.38, 1.96, 0.075);
for (let i = 0; i < 5; i++) {
  const mat = makeLuxuryMetalMat(CARD_COLORS[i], '#FFFFFF', i === 4 ? 0.55 : 0.12);
  const mesh = new THREE.Mesh(cardGeo, mat);
  saturnGroup.add(mesh);
  cards.push({ mesh, baseAngle: (i / 5) * Math.PI * 2 });
}

// 180 Luxury 3D Metallic Confetti Pieces (Gold Foils, Rose-Gold Rings, Chrome Prisms, Iridescent Ribbons)
const confettiMats = [
  makeLuxuryMetalMat('#F5C84C', '#FFF6D6', 0.0),   // 24K Gold
  makeLuxuryMetalMat('#F29E9E', '#FFE6E6', 0.0),   // Rose Gold
  makeLuxuryMetalMat('#D8E0EB', '#FFFFFF', 0.0),   // Liquid Mirror Chrome
  makeLuxuryMetalMat('#D8B4FE', '#FFFFFF', 0.85),  // Iridescent Foil
];
const confettiGeos = [
  new THREE.PlaneGeometry(0.24, 0.14),
  new THREE.TorusGeometry(0.11, 0.032, 10, 24),
  new THREE.OctahedronGeometry(0.11, 0),
];

function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(202704);
const confetti = [];
for (let i = 0; i < 180; i++) {
  const mesh = new THREE.Mesh(confettiGeos[i % confettiGeos.length], confettiMats[i % confettiMats.length]);
  scene.add(mesh);
  const ang = rng() * Math.PI * 2;
  const rad = 1.6 + rng() * 3.8;
  confetti.push({
    mesh,
    ang,
    rad,
    y0: -1.8 + rng() * 4.4,
    angSpeed: 1.4 + rng() * 2.8,
    vy: -0.35 + rng() * 0.9,
    rx: rng() * 6.28, ry: rng() * 6.28,
    vrx: (rng() - 0.5) * 14, vry: (rng() - 0.5) * 14,
  });
}

function setSceneAt(t) {
  // Subtle Dutch-Roll orbital camera dive
  const camAng = t * 0.45;
  camera.position.set(Math.sin(camAng) * 1.4, 1.35 + Math.sin(t * 0.8) * 0.4, 8.6);
  camera.lookAt(0, 0, 0);
  camera.rotation.z += THREE.MathUtils.degToRad(-7.5);

  coreMesh.rotation.y = t * 1.1;
  coreMesh.rotation.x = Math.sin(t * 0.9) * 0.35;

  // High-speed orbital carousel to showcase silky 48x cinema shutter motion trails
  const orbitSpeed = 4.2 + 2.4 * Math.sin(t * 1.6);
  for (const c of cards) {
    const a = c.baseAngle + t * orbitSpeed;
    c.mesh.position.set(Math.cos(a) * 3.15, Math.sin(a * 2.0) * 0.18, Math.sin(a) * 3.15);
    c.mesh.rotation.y = -a + Math.PI / 2;
  }

  for (const p of confetti) {
    const a = p.ang + t * p.angSpeed;
    const r = p.rad + Math.sin(t * 1.8 + p.ang) * 0.35;
    p.mesh.position.set(Math.cos(a) * r, p.y0 + Math.sin(t * 1.5 + p.ang) * 0.55 + t * p.vy * 0.25, Math.sin(a) * r);
    p.mesh.rotation.set(p.rx + t * p.vrx, p.ry + t * p.vry, a);
  }
}

function renderMotionBlurredFrame(t, samples = 48) {
  // Clear Half-Float accumulator
  renderer.setRenderTarget(accumRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();

  const shutterDt = (1 / 60) * 0.82; // 295-degree cinema shutter for luscious trails
  addMat.uniforms.uWeight.value = 1.0 / samples;

  for (let s = 0; s < samples; s++) {
    const subT = t + ((s + 0.5) / samples - 0.5) * shutterDt;
    setSceneAt(subT);

    renderer.setRenderTarget(subRT);
    renderer.render(scene, camera);

    renderer.setRenderTarget(accumRT);
    renderer.autoClear = false;
    renderer.render(addScene, orthoCam);
    renderer.autoClear = true;
  }

  // Blit final accumulated Half-Float buffer to screen
  renderer.setRenderTarget(null);
  renderer.render(blitScene, orthoCam);
}

try {
  if (IS_PREVIEW) {
    for (const s of [
      { t: 0.75, name: '04_halffloat_64x_confetti_a.jpg' },
      { t: 1.85, name: '04_halffloat_64x_confetti_b.jpg' },
    ]) {
      renderMotionBlurredFrame(s.t, 48);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93));
      await fetch('/preview?name=' + encodeURIComponent(s.name), { method: 'POST', body: blob });
    }
  } else {
    for (let f = 0; f < TOTAL; f++) {
      renderMotionBlurredFrame(f / 60, 48);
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
  name: 'demo04-halffloat-confetti',
  html,
  isPreview: IS_PREVIEW,
  previewDir: path.join(REPO_ROOT, 'docs/previews'),
  outMp4: path.join(REPO_ROOT, 'output/04_halffloat_64x_confetti_60fps.mp4'),
  totalFrames: TOTAL_FRAMES,
});
