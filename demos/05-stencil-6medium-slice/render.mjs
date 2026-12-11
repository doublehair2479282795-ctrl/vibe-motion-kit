/**
 * Demo 05 // WebGL2 Stencil-Buffer 3-Pass Solid Cross-Section Capping × 6 Zero-Overlap Procedural Materials
 * Extracted & sanitized from Double SPI 2027 Showreel 3D Cover (`render_cover_2027_W2_polish.mjs`).
 *
 * Slices a procedural 3D TorusKnot sculpture into 6 staggered beveled cards with 100% solid,
 * zero-hollow cross-section caps rendered via WebGL2 Stencil Buffer (`BackSide IncrementWrap` +
 * `FrontSide DecrementWrap` + `NotEqualStencilFunc` custom cap shaders):
 *   01 Emerald Ben-Day Halftone | 02 Dead-Matte Layered Laser-Cut Papercraft |
 *   03 Optical Ruby Gemstone    | 04 Klein-Blue Liquid Mirror Chrome        |
 *   05 Holographic Fluted Glass | 06 Obsidian Satin + Acid-Lime Wireframe
 *
 * Usage:
 *   node demos/05-stencil-6medium-slice/render.mjs --preview   (saves crisp 1080p hero still)
 *   node demos/05-stencil-6medium-slice/render.mjs             (renders 3.0s 60fps turntable MP4)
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
  html, body { margin: 0; padding: 0; background: #F4F5F9; overflow: hidden; }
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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.localClippingEnabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#F3F5F9');

const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
camera.position.set(0.35, 0.45, 7.8);
camera.lookAt(0, 0, 0);

const rig = new THREE.Group();
scene.add(rig);

// Procedural 3D Sculpture (Zero external private .glb required!)
const baseGeo = new THREE.TorusKnotGeometry(0.92, 0.34, 200, 36);
baseGeo.computeBoundingBox();

// 6 Zero-Overlap Physical Medium Shaders (with WebGL2 Local Clipping support!)
function makeMediumMat(idx, clipPlanes) {
  const fragBody = [
    'vec3 N = normalize(vN); vec3 V = normalize(vV);',
    'vec3 L = normalize(vec3(0.55, 0.72, 0.65));',
    'float ndl = max(dot(N, L), 0.0);',
    'float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    'vec3 col = vec3(0.5);',
    // 01: Emerald Ben-Day Halftone Print
    'if (uIdx == 0) {',
    '  vec2 p = gl_FragCoord.xy * 0.18;',
    '  mat2 rot = mat2(0.707, -0.707, 0.707, 0.707);',
    '  vec2 g = fract((rot * p) * 0.35) - 0.5;',
    '  float shade = 0.25 + 0.75 * ndl;',
    '  float dotM = smoothstep(shade * 0.46, shade * 0.46 - 0.06, length(g));',
    '  col = mix(vec3(0.04, 0.22, 0.17), vec3(0.20, 0.88, 0.64), dotM);',
    '}',
    // 02: Dead-Matte Layered Laser-Cut Papercraft
    'else if (uIdx == 1) {',
    '  float layers = floor((vLocal.z + 1.5) * 14.0);',
    '  float frac = fract((vLocal.z + 1.5) * 14.0);',
    '  float edgeShadow = smoothstep(0.0, 0.18, frac);',
    '  vec3 paper = mix(vec3(0.95, 0.76, 0.36), vec3(0.99, 0.90, 0.64), mod(layers, 3.0) / 2.0);',
    '  col = paper * (0.58 + 0.42 * ndl) * (0.78 + 0.22 * edgeShadow);',
    '}',
    // 03: Optical Ruby / Pink-Tourmaline Gemstone
    'else if (uIdx == 2) {',
    '  vec3 fN = normalize(cross(dFdx(vW), dFdy(vW)));',
    '  vec3 R = reflect(-V, fN);',
    '  float spec = pow(max(dot(R, L), 0.0), 42.0);',
    '  vec3 ruby = mix(vec3(0.58, 0.04, 0.24), vec3(0.98, 0.32, 0.58), ndl * 0.75 + fres * 0.45);',
    '  col = ruby + vec3(1.0, 0.85, 0.92) * spec * 1.2 + vec3(0.98, 0.55, 0.78) * fres * 0.45;',
    '}',
    // 04: Klein-Blue Liquid Mirror Chrome
    'else if (uIdx == 3) {',
    '  vec3 R = reflect(-V, N);',
    '  float env = smoothstep(-0.2, 0.7, R.y);',
    '  float band = smoothstep(0.06, 0.22, abs(R.y + 0.10));',
    '  vec3 chrome = mix(vec3(0.03, 0.12, 0.48), vec3(0.24, 0.58, 1.0), env) * (0.45 + 0.55 * band);',
    '  float spec = pow(max(dot(R, L), 0.0), 64.0);',
    '  col = chrome + vec3(0.92, 0.96, 1.0) * spec * 1.15 + vec3(0.55, 0.82, 1.0) * fres * 0.5;',
    '}',
    // 05: Holographic Iridescent Fluted Vertical Glass
    'else if (uIdx == 4) {',
    '  float flute = sin(vLocal.x * 58.0);',
    '  vec3 fN = normalize(N + vec3(flute * 0.35, 0.0, 0.0));',
    '  float ph = dot(fN, V) * 6.5 + flute * 0.9;',
    '  vec3 irid = 0.62 + 0.38 * cos(ph + vec3(0.0, 2.094, 4.188));',
    '  col = mix(vec3(0.86, 0.82, 0.98), irid, 0.65) * (0.72 + 0.28 * ndl) + vec3(1.0) * pow(max(dot(reflect(-V, fN), L), 0.0), 32.0) * 0.65;',
    '}',
    // 06: Matte Obsidian Satin + Acid-Lime Topological Wireframe
    'else {',
    '  vec2 g = abs(fract(vLocal.xy * 8.0) - 0.5);',
    '  float wire = 1.0 - smoothstep(0.03, 0.07, min(g.x, g.y));',
    '  vec3 obs = vec3(0.09, 0.10, 0.13) * (0.6 + 0.4 * ndl) + vec3(0.18, 0.22, 0.28) * fres;',
    '  col = mix(obs, vec3(0.824, 0.973, 0.165), wire * 0.92);',
    '}',
    'gl_FragColor = vec4(col, 1.0);',
  ].join('\\n');

  return new THREE.ShaderMaterial({
    uniforms: { uIdx: { value: idx } },
    clipping: true,
    clippingPlanes: clipPlanes,
    vertexShader: [
      '#include <clipping_planes_pars_vertex>',
      'varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vLocal;',
      'void main() {',
      '  vLocal = position;',
      '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vW = wp.xyz;',
      '  vN = normalize(mat3(modelMatrix) * normal);',
      '  vV = normalize(cameraPosition - wp.xyz);',
      '  gl_Position = projectionMatrix * mvPosition;',
      '  #include <clipping_planes_vertex>',
      '}',
    ].join('\\n'),
    fragmentShader: [
      '#include <clipping_planes_pars_fragment>',
      'uniform int uIdx;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vLocal;',
      'void main() {',
      '  #include <clipping_planes_fragment>',
      fragBody,
      '}',
    ].join('\\n'),
  });
}

// 3-Pass Stencil-Buffer Solid Cross-Section Cap Shader
function makeCapMat(idx, stencilRef) {
  const palette = ['#10B981', '#F4C25B', '#F43F5E', '#2563EB', '#A855F7', '#1E2430'];
  return new THREE.MeshBasicMaterial({
    color: palette[idx],
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.ZeroStencilOp,
    stencilZFail: THREE.ZeroStencilOp,
    stencilZPass: THREE.ZeroStencilOp,
  });
}

// Create 6 Staggered Crowned Beveled Collector Cards + Solid-Capped 3D Slices
const CARD_HEX = ['#10B981', '#F59E0B', '#EC4899', '#2563EB', '#8B5CF6', '#181C24'];
const cuts = [[-1.60, -0.82], [-0.82, -0.34], [-0.34, 0.08], [0.08, 0.50], [0.50, 0.96], [0.96, 1.60]];
const stepZ = [0.36, 0.20, 0.05, -0.10, -0.26, -0.44];
const stepY = [-0.10, 0.12, -0.05, 0.14, -0.08, 0.11];

function createCardPlateGeo(w, h, r = 0.09, depth = 0.08) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 3 });
}

for (let i = 0; i < 6; i++) {
  const [x0, x1] = cuts[i];
  const sliceW = x1 - x0;
  const cx = (x0 + x1) * 0.5;
  const cardH = 2.94 + (i === 2 || i === 3 ? 0.18 : (i === 1 || i === 4 ? 0.06 : -0.10));
  const cardW = Math.max(sliceW + 0.16, 0.54);

  const sliceGrp = new THREE.Group();
  sliceGrp.position.set((i - 2.5) * 0.14, stepY[i], stepZ[i]);
  rig.add(sliceGrp);

  // Backing Collector Card Plate
  const plateGeo = createCardPlateGeo(cardW, cardH);
  const plateMat = new THREE.MeshBasicMaterial({ color: CARD_HEX[i] });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(cx, 0, -0.78);
  sliceGrp.add(plate);

  // Pair of Local Clipping Planes bounding this slice in World/Rig space
  const pLeft  = new THREE.Plane(new THREE.Vector3( 1, 0, 0), -x0);
  const pRight = new THREE.Plane(new THREE.Vector3(-1, 0, 0),  x1);
  const planes = [pLeft, pRight];

  // Exterior 3D Sliced Mesh
  const extMesh = new THREE.Mesh(baseGeo, makeMediumMat(i, planes));
  extMesh.renderOrder = i * 4 + 3;
  sliceGrp.add(extMesh);

  // Stencil Pass 1 & 2 (BackSide IncWrap / FrontSide DecWrap) on Right Cut Plane
  const backMat = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, side: THREE.BackSide,
    clippingPlanes: planes, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc,
    stencilFail: THREE.IncrementWrapStencilOp, stencilZFail: THREE.IncrementWrapStencilOp, stencilZPass: THREE.IncrementWrapStencilOp,
  });
  const frontMat = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, side: THREE.FrontSide,
    clippingPlanes: planes, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc,
    stencilFail: THREE.DecrementWrapStencilOp, stencilZFail: THREE.DecrementWrapStencilOp, stencilZPass: THREE.DecrementWrapStencilOp,
  });
  const sBack = new THREE.Mesh(baseGeo, backMat); sBack.renderOrder = i * 4 + 1; sliceGrp.add(sBack);
  const sFront = new THREE.Mesh(baseGeo, frontMat); sFront.renderOrder = i * 4 + 2; sliceGrp.add(sFront);

  // Stencil Pass 3: Solid Cross-Section Cap Plane on x1
  const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), makeCapMat(i));
  capMesh.rotation.y = Math.PI / 2;
  capMesh.position.x = x1 - 0.002;
  capMesh.renderOrder = i * 4 + 2.5;
  sliceGrp.add(capMesh);

  // Keep clipping planes synced with rig transform in render loop
  sliceGrp.userData = { pLeft, pRight, x0, x1 };
}

const tmpM = new THREE.Matrix4();
function renderAt(t) {
  rig.rotation.y = -0.42 + Math.sin(t * 0.9) * 0.18;
  rig.rotation.x = 0.08;
  rig.updateMatrixWorld(true);

  for (const ch of rig.children) {
    const { pLeft, pRight, x0, x1 } = ch.userData;
    tmpM.copy(ch.matrixWorld);
    pLeft.set(new THREE.Vector3(1, 0, 0), -x0).applyMatrix4(tmpM);
    pRight.set(new THREE.Vector3(-1, 0, 0), x1).applyMatrix4(tmpM);
  }
  renderer.render(scene, camera);
}

try {
  if (IS_PREVIEW) {
    renderAt(0.0);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.94));
    await fetch('/preview?name=05_stencil_6medium_slice.jpg', { method: 'POST', body: blob });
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
  name: 'demo05-stencil-slice',
  html,
  isPreview: IS_PREVIEW,
  previewDir: path.join(REPO_ROOT, 'docs/previews'),
  outMp4: path.join(REPO_ROOT, 'output/05_stencil_6medium_slice_60fps.mp4'),
  totalFrames: TOTAL_FRAMES,
});
