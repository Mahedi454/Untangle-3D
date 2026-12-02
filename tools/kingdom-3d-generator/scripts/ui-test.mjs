/**
 * Drives the real browser UI with headless Chrome: selector, level, wireframe, zoom, reset, Export GLB and Export all.
 * Fails if anything does not work or a file is not written.   npm run ui-test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const models = path.join(root, 'assets', 'kingdom', 'models');
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']
  .filter(Boolean)
  .find((p) => fs.existsSync(p));

const server = await createServer({ root: path.resolve(here, '..'), server: { port: 5199, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`);
  if (!ok) failures.push(name);
};
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto('http://localhost:5199/', { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true');

  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  check('building selector lists Town Hall', (await page.$$eval('#building option', (o) => o.map((x) => x.textContent))).includes('Town Hall'));
  check('level selector lists levels 1-10', (await page.$$eval('#level option', (o) => o.length)) === 10);
  check('building selector lists all 15 buildings', (await page.$$eval('#building option', (o) => o.length)) === 15);

  await page.select('#level', '5');
  let stats = await text('#stats');
  check('level 5 statistics shown', /town_hall_lv05/.test(stats) && /Triangles/.test(stats), stats.replace(/\s+/g, ' ').slice(0, 90));
  const tri5 = Number(/Triangles: (\d+)/.exec(stats)?.[1]);
  await page.select('#level', '10');
  stats = await text('#stats');
  const tri10 = Number(/Triangles: (\d+)/.exec(stats)?.[1]);
  check('level 10 is more detailed than level 5', tri10 > tri5, `${tri5} -> ${tri10}`);

  await page.click('#wire');
  check('wireframe toggle applies', await page.evaluate(() => document.getElementById('wire').checked));
  await page.click('#zoomIn');
  await page.click('#zoomOut');
  await page.click('#reset');
  await page.click('#auto');

  const before = fs.existsSync(path.join(models, 'town_hall_lv10.glb')) ? fs.statSync(path.join(models, 'town_hall_lv10.glb')).mtimeMs : 0;
  await page.click('#export');
  await page.waitForFunction(() => /saved to assets|downloaded/.test(document.getElementById('status').textContent), { timeout: 20000 });
  const st = await text('#status');
  const f10 = path.join(models, 'town_hall_lv10.glb');
  const header = fs.readFileSync(f10).subarray(0, 4).toString('ascii');
  check('Export GLB writes the file into the project', /saved to assets/.test(st) && fs.statSync(f10).mtimeMs >= before && header === 'glTF', st);

  await page.click('#exportAll');
  await page.waitForFunction(() => /kingdom_all_models\.zip/.test(document.getElementById('status').textContent), { timeout: 300000 });
  const zip = path.join(models, 'kingdom_all_models.zip');
  const z = fs.readFileSync(zip);
  check('Export all writes a valid ZIP', z.subarray(0, 2).toString('ascii') === 'PK', `${z.length} bytes`);
  check('reference image route works', await page.evaluate(async () => (await fetch('/assets/kingdom/references/town_hall_lv05.png')).ok));
  check('no page or console errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  await server.close();
}
console.log(failures.length === 0 ? 'UI TEST PASSED' : `UI TEST FAILED: ${failures.join(', ')}`);
process.exit(failures.length === 0 ? 0 : 1);
