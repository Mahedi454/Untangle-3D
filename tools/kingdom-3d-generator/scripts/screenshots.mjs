/**
 * Starts the Vite dev server, opens the already-installed Chrome headlessly (puppeteer-core, no download) and
 * screenshots every exported GLB *loaded back from disk* through GLTFLoader, so the picture proves the round trip.
 * Output: assets/kingdom/models/previews/<model>_<level>.png   npm run screenshots
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { MODELS, allEntries } from '../src/models/registry.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const outDir = path.join(root, 'assets', 'kingdom', 'models', 'previews');
fs.mkdirSync(outDir, { recursive: true });

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');

const server = await createServer({ root: path.resolve(here, '..'), server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'],
});
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('console error:', m.text());
  });
  await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 1 });
  for (const { id, level } of allEntries().filter((e) => e.id === 'town_hall' && [1, 5, 10].includes(e.level))) {
    const l = String(level).padStart(2, '0');
    for (const view of ['', '&wire=1']) {
      await page.goto(`http://localhost:5199/?model=${id}&level=${level}&glb=1&capture=1${view}`, { waitUntil: 'networkidle0' });
      await page.waitForFunction('window.__ready === true', { timeout: 30000 });
      if (view) {
        await page.evaluate(() => document.getElementById('wire').click());
        await new Promise((r) => setTimeout(r, 300));
      }
      const file = path.join(outDir, `${id}_lv${l}${view ? '_wireframe' : ''}.png`);
      await page.screenshot({ path: file });
      console.log('screenshot', path.relative(root, file));
    }
  }
  // one contact sheet per building: all ten levels, loaded back from the exported GLB files
  fs.mkdirSync(path.join(outDir, 'sheets'), { recursive: true });
  await page.setViewport({ width: 1500, height: 700, deviceScaleFactor: 1 });
  for (const m of MODELS) {
    await page.goto(`http://localhost:5199/?sheet=${m.id}&capture=1`, { waitUntil: 'networkidle0' });
    await page.waitForFunction('window.__ready === true', { timeout: 60000 });
    await new Promise((r) => setTimeout(r, 300));
    const file = path.join(outDir, 'sheets', `${m.id}_sheet.png`);
    await page.screenshot({ path: file });
    console.log('sheet', path.relative(root, file));
  }
  // the full generator interface (controls, statistics, 2D reference)
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5199/?model=town_hall&level=10', { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true', { timeout: 30000 });
  await new Promise((r) => setTimeout(r, 400));
  const ui = path.join(outDir, 'generator_ui.png');
  await page.screenshot({ path: ui });
  console.log('screenshot', path.relative(root, ui));
} finally {
  await browser.close();
  await server.close();
}
