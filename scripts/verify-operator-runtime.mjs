import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1', '--directory', 'dist'], {
  stdio: 'ignore',
});
let browser;
const errors = [];
const pageErrors = [];

async function waitForServer() {
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    try {
      const response = await fetch('http://127.0.0.1:4173/');
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Static KINETIC server did not start');
}

try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--disable-dev-shm-usage',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    window.__kineticOperatorResult = new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (!settled) {
          settled = true;
          resolve(value);
        }
      };
      window.addEventListener('kinetic:operator-ready', event => finish({ status: 'ready', detail: event.detail }), { once: true });
      window.addEventListener('kinetic:operator-fallback', event => finish({ status: 'fallback', detail: event.detail }), { once: true });
      setTimeout(() => finish({ status: 'timeout' }), 45000);
    });
  });

  await page.goto('http://127.0.0.1:4173/?map=district', { waitUntil: 'domcontentloaded', timeout: 30000 });
  const load = await page.evaluate(() => window.__kineticOperatorResult);
  if (load.status !== 'ready') {
    throw new Error('Human operator did not load: ' + JSON.stringify(load));
  }
  const detail = load.detail || {};
  if (detail.handDriven !== true) throw new Error('Operator is not using animated hand-driven weapon attachment');
  for (const part of ['body', 'short hair', 'jacket', 'trousers', 'boots', 'plate carrier']) {
    if (!detail.parts?.includes(part)) throw new Error('Missing operator part: ' + part);
  }
  for (const action of ['idle', 'walk', 'run', 'jump']) {
    if (!detail.actions?.includes(action)) throw new Error('Missing retargeted animation: ' + action);
  }
  if ((detail.palette?.recoloured || 0) < 4) throw new Error('Operator palette did not match the outfit materials');
  const opening = page.locator('#opening');
  if (await opening.isVisible()) await page.locator('#opening-skip').click();
  await page.locator('#start:not([disabled])').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#start').click();
  try {
    await page.locator('#hud:not([hidden])').waitFor({ state: 'visible', timeout: 15000 });
  } catch {
    await mkdir('artifacts', { recursive: true });
    const state = await page.evaluate(() => Object.fromEntries(
      ['menu', 'hud', 'opening', 'overlay', 'error'].map(id => {
        const el = document.getElementById(id);
        return [id, el ? { hidden: el.hidden, text: (el.innerText || '').slice(0, 500) } : null];
      })
    ));
    await page.screenshot({ path: 'artifacts/kinetic-human-operator-tpp.png', fullPage: true });
    throw new Error('Match did not start: ' + JSON.stringify({ state, consoleErrors: errors, pageErrors }));
  }
  // Exercise the same settings change handler used by the in-game perspective control.
  await page.locator('#perspective').selectOption('tpp', { force: true });
  try {
    await page.waitForFunction(
      () => (document.getElementById('view-indicator')?.textContent || '').includes('TPP'),
      null,
      { timeout: 8000 }
    );
  } catch {
    await mkdir('artifacts', { recursive: true });
    const state = await page.evaluate(() => ({
      view: document.getElementById('view-indicator')?.textContent || '',
      perspective: document.getElementById('perspective')?.value || '',
      menuHidden: document.getElementById('menu')?.hidden,
      hudHidden: document.getElementById('hud')?.hidden,
      body: document.body.innerText.slice(0, 1200),
    }));
    await page.screenshot({ path: 'artifacts/kinetic-human-operator-tpp.png', animations: 'disabled', timeout: 15000 });
    throw new Error('TPP camera did not activate: ' + JSON.stringify({ state, consoleErrors: errors, pageErrors }));
  }
  await page.waitForTimeout(1800);
  const view = (await page.locator('#view-indicator').textContent()) || '';
  if (!view.includes('TPP')) throw new Error('Third-person camera was not active: ' + view);
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/kinetic-human-operator-tpp.png', animations: 'disabled', timeout: 15000 });
  const fatal = [...errors, ...pageErrors].filter(message =>
    /KINETIC human operator failed|WebGL 2|Cannot read properties|is not a function|Failed to load/i.test(message)
  );
  if (fatal.length) throw new Error('Browser runtime errors: ' + fatal.join(' | '));

  console.log(JSON.stringify({
    status: 'passed',
    parts: detail.parts,
    handDriven: detail.handDriven,
    animationSource: detail.animationSource,
    actions: detail.actions,
    palette: detail.palette,
    camera: view,
    screenshot: 'artifacts/kinetic-human-operator-tpp.png',
  }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
