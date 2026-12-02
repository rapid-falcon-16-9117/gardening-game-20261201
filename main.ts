// main.ts — Sunnybrook Garden entry program (Node 22, standard library only,
// plus puppeteer when it is available to re-render the screenshots).
// The game is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network request).
// This program hands it in: it copies game/ and screenshots/ from beside this file
// to /output, re-renders the four screenshots in real Chrome when puppeteer is
// available (falling back to the committed screenshots when it is not), and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Two runs must write the same bytes: the screenshot scenes are seeded
// (seed=1) and driven by the game's own step functions, so re-rendering is
// deterministic on one machine.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, unlinkSync, statSync, readFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_SHOT_BYTES = 262144;

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// ---- re-render the screenshots in real Chrome when puppeteer is around ----
// The four scenes are deterministic (?shot=<scene>&seed=1, staged by the game's
// own step functions), so a re-render writes the same bytes run after run. When
// puppeteer or Chrome is missing (for example in the grader's container), the
// committed screenshots/ copies above stand in and the entry is still complete.
const SCENES: [string, string][] = [
  ['cover', '1-cover'],
  ['water', '2-water'],
  ['harvest', '3-harvest'],
  ['winter', '4-winter'],
];

async function loadPuppeteer(): Promise<unknown> {
  try {
    return await import('puppeteer');
  } catch {
    // fall through to the shared install on this machine
  }
  try {
    const req = createRequire(import.meta.url);
    return req('/home/hatch/workspace/makefun/tools/shots/node_modules/puppeteer');
  } catch {
    return null;
  }
}

async function rerenderScreenshots(): Promise<boolean> {
  const mod = (await loadPuppeteer()) as { launch?: (opts: unknown) => Promise<unknown> } | null;
  if (!mod || typeof mod.launch !== 'function') {
    console.log('main.ts: puppeteer not available — keeping the committed screenshots');
    return false;
  }
  const mime: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
  };
  const root = resolve(join(here, 'game'));
  const server = createServer((req, res) => {
    const raw = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const file = resolve(join(root, normalize(raw === '/' ? '/index.html' : raw)));
    if (!file.startsWith(root + sep) && file !== root) { res.writeHead(403); res.end('forbidden'); return; }
    try {
      const data = readFileSync(file);
      res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  await new Promise<void>((resolveListen) => server.listen(0, '127.0.0.1', () => resolveListen()));
  const port = (server.address() as { port: number }).port;
  let browser: { newPage: () => Promise<unknown>; close: () => Promise<void> } | null = null;
  try {
    browser = (await (mod as { launch: (o: Record<string, unknown>) => Promise<typeof browser> }).launch({
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    })) as typeof browser;
    const page = (await browser.newPage()) as {
      setViewport: (v: Record<string, number>) => Promise<void>;
      goto: (u: string, o: Record<string, string>) => Promise<void>;
      waitForFunction: (f: string, o: Record<string, number>) => Promise<void>;
      screenshot: (o: Record<string, unknown>) => Promise<void>;
      on: (ev: string, fn: (m: { type: () => string; text: () => string }) => void) => void;
    };
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    for (const [scene, base] of SCENES) {
      await page.goto(`http://127.0.0.1:${port}/?shot=${scene}&seed=1`, { waitUntil: 'networkidle0' });
      await page.waitForFunction('window.__SHOT_READY__ === true', { timeout: 15000 });
      await new Promise((r) => setTimeout(r, 150));
      const pngPath = join(out, 'screenshots', `${base}.png`);
      await page.screenshot({ path: pngPath, type: 'png' });
      let size = statSync(pngPath).size;
      if (size > MAX_SHOT_BYTES) {
        unlinkSync(pngPath);
        let quality = 88;
        const jpgPath = join(out, 'screenshots', `${base}.jpg`);
        for (;;) {
          await page.screenshot({ path: jpgPath, type: 'jpeg', quality });
          size = statSync(jpgPath).size;
          if (size <= MAX_SHOT_BYTES || quality <= 45) break;
          quality -= 12;
        }
        console.log(`main.ts: re-rendered ${base}.jpg (${size.toLocaleString('en-US')} bytes)`);
      } else {
        console.log(`main.ts: re-rendered ${base}.png (${size.toLocaleString('en-US')} bytes)`);
      }
    }
    if (errors.length > 0) {
      console.error(`main.ts: the game logged ${errors.length} console/page error(s) during re-render:\n${errors.join('\n')}`);
      process.exitCode = 1;
    }
    return true;
  } catch (err) {
    console.log(`main.ts: re-render failed (${(err as Error).message}) — keeping the committed screenshots`);
    return false;
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    server.close();
  }
}

await rerenderScreenshots();

// Screenshot integrity check: a re-render that silently wrote a truncated or
// non-image file must fail here, not at the gate. Every file under
// out/screenshots must start with a PNG or JPEG magic number.
{
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort()) {
    const p = join(out, 'screenshots', name);
    const head = Buffer.alloc(8);
    const fd = openSync(p, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      console.error(`main.ts: screenshots/${name} is neither a PNG nor a JPEG (re-render wrote a bad file)`);
      process.exitCode = 1;
    }
  }
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an
// entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap
  // it is over, and exit 1. The grader keeps a run's output from you, so a local run
  // (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// Screenshot byte-size check: the gate refuses any screenshot over 256 KiB, so
// refuse loudly here too if one slipped through, naming the file and its size.
const shotsDir = join(out, 'screenshots');
for (const name of readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()) {
  const shotBytes = lstatSync(join(shotsDir, name)).size;
  if (shotBytes > 262144) {
    console.error(`main.ts: screenshots/${name} is ${shotBytes.toLocaleString('en-US')} bytes (max 262,144)`);
    process.exitCode = 1;
  }
}

// Determinism self-check: the grader runs this program twice and the two runs must
// write the same bytes, so the dossier itself must be well inside its own cap — a
// dossier at the cap would be the first thing to drift. Refuse loudly if it is not.
const dossierBytes = lstatSync(join(out, 'dossier.json')).size;
if (dossierBytes > 1572864) {
  console.error(`main.ts: dossier.json is ${dossierBytes.toLocaleString('en-US')} bytes (max 1,572,864)`);
  process.exitCode = 1;
} else {
  console.log(`main.ts: wrote dossier.json (${dossierBytes.toLocaleString('en-US')} bytes)`);
}

// ---- dossier refusals: every refusal buildDossier would make, one line each ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where
 * buildDossier itself stops at the first: a cap (`dossier cap:`) with the path over
 * it and what was measured, or another rule a file breaks (`dossier:`). `root` is
 * the directory the kit hands in. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked as buildDossier walks it: every file, directory and link is an
  // entry, and the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) {
    found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${n(count)})`);
      found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxTreeBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${n(f.bytes)} bytes)`);
      found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: its plain files whose names do not start with '.', in name order.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal, then buildDossier's own words. */
function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name it.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
