/**
 * vibe-motion-kit // Deterministic Offline Headless WebGL2 -> FFmpeg 60fps Renderer
 *
 * Eliminates real-time requestAnimationFrame frame drops by stepping frames
 * deterministically inside Headless Chrome (WebGL2 ANGLE D3D11 / Metal / Vulkan)
 * and piping lossless-quality JPEG/PNG frames directly into FFmpeg image2pipe.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

export function resolveChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = process.platform === 'win32'
    ? [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      ]
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Chromium not found. Set CHROME_PATH environment variable.');
}

export function resolveFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  try {
    execSync(process.platform === 'win32' ? 'where ffmpeg' : 'which ffmpeg', { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    // Fallback: check local workspace or Python imageio_ffmpeg
    const localCandidates = [
      path.resolve(REPO_ROOT, '../merlin-motion/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'),
    ];
    for (const p of localCandidates) {
      if (fs.existsSync(p)) return p;
    }
    try {
      const pyOut = execSync('python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"', { encoding: 'utf8' }).trim();
      if (pyOut && fs.existsSync(pyOut)) return pyOut;
    } catch { /* ignore */ }
  }
  throw new Error('FFmpeg not found. Install ffmpeg on PATH or set FFMPEG_PATH.');
}

export function resolveThreeRoot() {
  const candidates = [
    path.join(REPO_ROOT, 'node_modules/three'),
    path.resolve(REPO_ROOT, '../merlin-motion/node_modules/three'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(path.join(p, 'build/three.module.js'))) return p;
  }
  throw new Error('three.js not found. Run `npm install` in vibe-motion-kit.');
}

/**
 * Launch a deterministic headless Chrome render session.
 *
 * @param {object} opts
 * @param {string} opts.name           Short label for logs
 * @param {string} opts.html           Full HTML document string to serve at `/`
 * @param {boolean} opts.isPreview     If true, saves POST /preview?name=... stills instead of encoding MP4
 * @param {string} opts.previewDir     Directory to write preview images
 * @param {string} opts.outMp4         Output MP4 file path (used when !isPreview)
 * @param {number} [opts.fps=60]       Target constant frame rate
 * @param {number} [opts.width=1920]   Viewport width
 * @param {number} [opts.height=1080]  Viewport height
 * @param {number} [opts.totalFrames]  Expected total frames (for progress logs)
 * @param {Record<string,string>} [opts.extraRoutes] Map of URL path -> local file path
 */
export async function runHeadlessRender({
  name,
  html,
  isPreview = false,
  previewDir,
  outMp4,
  fps = 60,
  width = 1920,
  height = 1080,
  totalFrames = 0,
  extraRoutes = {},
}) {
  const CHROME = resolveChrome();
  const THREE_ROOT = resolveThreeRoot();
  if (previewDir) fs.mkdirSync(previewDir, { recursive: true });
  if (outMp4) fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  let ff = null;
  let ffClosed = Promise.resolve();
  if (!isPreview) {
    const FFMPEG = resolveFfmpeg();
    const ffArgs = [
      '-y', '-loglevel', 'warning',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15',
      '-profile:v', 'high', '-level:v', '4.2',
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-r', String(fps), '-movflags', '+faststart',
      outMp4,
    ];
    ff = spawn(FFMPEG, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', d => { ffErr += d.toString(); });
    ffClosed = new Promise((res, rej) => {
      ff.on('close', code => code === 0 ? res() : rej(new Error(`FFmpeg exit ${code}: ${ffErr.slice(-600)}`)));
    });
  }

  const t0 = Date.now();
  let received = 0;
  let chromeProc = null;
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), `vibe-motion-${name}-`));

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      try { if (chromeProc && !chromeProc.killed) chromeProc.kill('SIGKILL'); } catch { /* ignore */ }
      try { server.close(); } catch { /* ignore */ }
      setTimeout(() => {
        try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* ignore */ }
      }, 400);
    };

    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');

      if (url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      if (url.pathname.startsWith('/three/')) {
        const fp = path.join(THREE_ROOT, url.pathname.slice('/three/'.length));
        if (fs.existsSync(fp)) {
          res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
          fs.createReadStream(fp).pipe(res);
          return;
        }
      }

      if (extraRoutes[url.pathname] && fs.existsSync(extraRoutes[url.pathname])) {
        const fp = extraRoutes[url.pathname];
        const ext = path.extname(fp).toLowerCase();
        const mime = ext === '.json' ? 'application/json'
          : ext === '.png' ? 'image/png'
          : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
          : 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime });
        fs.createReadStream(fp).pipe(res);
        return;
      }

      if (url.pathname === '/preview' && req.method === 'POST') {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const fname = path.basename(url.searchParams.get('name') || 'preview.jpg');
          const outPath = path.join(previewDir, fname);
          fs.writeFileSync(outPath, Buffer.concat(chunks));
          console.log(`[${name}] PREVIEW -> ${outPath}`);
          res.writeHead(200); res.end('ok');
        });
        return;
      }

      if (url.pathname === '/frame' && req.method === 'POST') {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const buf = Buffer.concat(chunks);
          received++;
          if (received % 60 === 0 || (totalFrames > 0 && received === totalFrames)) {
            const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
            console.log(`[${name}] ${received}/${totalFrames || '?'} frames (${elapsed}s)`);
          }
          if (ff && ff.stdin.writable) {
            const ok = ff.stdin.write(buf);
            if (!ok) {
              ff.stdin.once('drain', () => { res.writeHead(200); res.end('ok'); });
              return;
            }
          }
          res.writeHead(200); res.end('ok');
        });
        return;
      }

      if (url.pathname === '/done' && req.method === 'POST') {
        res.writeHead(200); res.end('ok');
        if (ff) ff.stdin.end();
        ffClosed.then(() => {
          const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
          console.log(`[${name}] DONE in ${elapsed}s` + (isPreview ? ' (PREVIEW)' : ` -> ${outMp4}`));
          cleanup();
          resolve();
        }).catch(err => {
          cleanup();
          reject(err);
        });
        return;
      }

      if (url.pathname === '/err' && req.method === 'POST') {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const msg = Buffer.concat(chunks).toString('utf8');
          res.writeHead(200); res.end('ok');
          cleanup();
          reject(new Error(`[${name}] Browser error: ${msg}`));
        });
        return;
      }

      res.writeHead(404); res.end('not found');
    });

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      console.log(`[${name}] Serving on http://127.0.0.1:${port} (${isPreview ? 'PREVIEW' : `${fps}fps MP4`})`);
      const chromeArgs = [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu-sandbox',
        '--enable-unsafe-swiftshader',
        `--window-size=${width},${height}`,
        '--autoplay-policy=no-user-gesture-required',
        `--user-data-dir=${profileDir}`,
        '--hide-scrollbars',
        '--mute-audio',
      ];
      if (process.platform === 'win32') {
        chromeArgs.push('--use-gl=angle', '--use-angle=d3d11');
      }
      chromeArgs.push(`http://127.0.0.1:${port}/`);
      chromeProc = spawn(CHROME, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
      chromeProc.on('error', err => { cleanup(); reject(err); });
    });
  });
}
