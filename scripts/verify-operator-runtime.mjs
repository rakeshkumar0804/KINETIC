import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1', '--directory', 'dist'], {
  stdio: 'ignore',
});
let browser;
const errors = [];
const pageErrors = [];

async function captureViewport(page) {
  await mkdir('artifacts', { recursive: true });
  const session = await page.context().newCDPSession(page);
  try {
    const { data } = await session.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
    });
    await writeFile('artifacts/kinetic-human-operator-tpp.png', Buffer.from(data, 'base64'));
  } finally {
    await session.detach();
  }
}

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
      '--disable-audio-output',
      '--disable-audio-input',
      '--mute-audio',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    // CI runners have no usable audio device. Disable WebAudio entirely here:
    // muted gain values alone still create thousands of scheduled audio nodes.
    try {
      const stored = JSON.parse(localStorage.getItem('kinetic-combat-settings') || '{}');
      localStorage.setItem('kinetic-combat-settings', JSON.stringify({
        ...stored,
        sound: false,
        music: 0,
        effects: 0,
        quality: 'low',
        adaptiveResolution: false,
        performance: false,
        reducedMotion: true,
      }));
    } catch {}
    try { Object.defineProperty(window, 'AudioContext', { value: undefined, configurable: true }); } catch {}
    try { Object.defineProperty(window, 'webkitAudioContext', { value: undefined, configurable: true }); } catch {}
    window.__kineticDebugEnabled = true;
    window.__kineticLongTasks = [];
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          window.__kineticLongTasks.push({ start: entry.startTime, duration: entry.duration, name: entry.name });
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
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

  await page.goto('http://127.0.0.1:4173/?map=district&mode=campaign', { waitUntil: 'domcontentloaded', timeout: 30000 });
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
    const state = await page.evaluate(() => Object.fromEntries(
      ['menu', 'hud', 'opening', 'overlay', 'error'].map(id => {
        const el = document.getElementById(id);
        return [id, el ? { hidden: el.hidden, text: (el.innerText || '').slice(0, 500) } : null];
      })
    ));
    await captureViewport(page);
    throw new Error('Match did not start: ' + JSON.stringify({ state, consoleErrors: errors, pageErrors }));
  }
  // Campaign mode uses the standard pause panel. Escape exits pointer lock,
  // then the visible pause-menu Settings button can be clicked normally.
  await page.keyboard.press('Escape');
  await page.locator('#pause-panel:not([hidden])').waitFor({ state: 'visible', timeout: 8000 });
  await page.locator('#pause-settings').click();
  await page.locator('#settings-panel:not([hidden])').waitFor({ state: 'visible', timeout: 8000 });
  const perspectiveControl=page.locator('#perspective');
  await perspectiveControl.selectOption('tpp');
  await perspectiveControl.dispatchEvent('change');
  const settingState=await perspectiveControl.evaluate(el=>{
    let saved=null;
    try{saved=JSON.parse(localStorage.getItem('kinetic-combat-settings')||'{}').perspective||null;}catch{}
    return{value:el.value,handler:typeof el.onchange,saved,history:window.__kineticPerspectiveChanges||[]};
  });
  if(settingState.saved!=='tpp'||settingState.handler!=='function'){
    await captureViewport(page);
    throw new Error('Settings control did not update the game preference: '+JSON.stringify(settingState));
  }
  await page.locator('#close-settings').click();
  await page.locator('#pause-panel:not([hidden])').waitFor({ state: 'visible', timeout: 8000 });
  const switchStarted=Date.now();
  const resumeClickStarted=Date.now();
  await page.locator('#resume').click();
  const resumeClickMs=Date.now()-resumeClickStarted;
  // CI debug mode deliberately skips pointer lock, so this measures the real
  // FPP->TPP render transition without cursor-recentering noise.
  const pointerLockState=await page.evaluate(()=>document.pointerLockElement===null);
  if(!pointerLockState) throw new Error('CI debug mode unexpectedly acquired pointer lock');
  const renderWaitStarted=Date.now();
  try {
    await page.waitForFunction(()=>window.__kineticCameraDebug?.thirdPersonActive===true,null,{timeout:35000});
  } catch (error) {
    const diagnostic=await page.evaluate(()=>({
      camera:window.__kineticCameraDebug||null,
      framePerf:window.__kineticTPPFramePerf||null,
      longTasks:window.__kineticLongTasks||[],
    }));
    await captureViewport(page);
    throw new Error('TPP frame did not complete after Resume: '+JSON.stringify({resumeClickMs,diagnostic,error:error.message}));
  }
  const renderWaitMs=Date.now()-renderWaitStarted;
  const perspectiveSwitchMs=Date.now()-switchStarted;
  if(perspectiveSwitchMs>1800){
    const diagnostic=await page.evaluate(()=>({
      camera:window.__kineticCameraDebug||null,
      framePerf:window.__kineticTPPFramePerf||null,
      longTasks:window.__kineticLongTasks||[],
      memory:performance.memory?{usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize}:null
    }));
    await captureViewport(page);
    throw new Error('FPP-to-TPP switch stalled: '+JSON.stringify({perspectiveSwitchMs,resumeClickMs,renderWaitMs,diagnostic}));
  }
  await page.evaluate(() => window.__kineticSetLook?.(0, 0));
  await page.waitForFunction(()=>Math.abs(window.__kineticCameraDebug?.player?.yaw||0)<.02&&Math.abs(window.__kineticCameraDebug?.player?.pitch||0)<.02,null,{timeout:1200});
  await page.waitForTimeout(150);
  const cameraState = await page.evaluate(() => ({
    view: document.getElementById('view-indicator')?.textContent || '',
    savedPerspective: (() => {
      try { return JSON.parse(localStorage.getItem('kinetic-combat-settings') || '{}').perspective || null; }
      catch { return null; }
    })(),
    debug: window.__kineticCameraDebug || null,
    perspectiveChanges: window.__kineticPerspectiveChanges || [],
  }));
  if (cameraState.savedPerspective !== 'tpp' || !cameraState.view.includes('TPP') || !cameraState.debug?.thirdPersonActive) {
    const state = await page.evaluate(() => ({
      view: document.getElementById('view-indicator')?.textContent || '',
      perspective: document.getElementById('perspective')?.value || '',
      menuHidden: document.getElementById('menu')?.hidden,
      hudHidden: document.getElementById('hud')?.hidden,
      settingsHidden: document.getElementById('settings-panel')?.hidden,
      pauseHidden: document.getElementById('pause-panel')?.hidden,
      body: document.body.innerText.slice(0, 1200),
      cameraDebug: window.__kineticCameraDebug || null,
      perspectiveChanges: window.__kineticPerspectiveChanges || [],
      savedPerspective: (() => {
        try { return JSON.parse(localStorage.getItem('kinetic-combat-settings') || '{}').perspective || null; }
        catch { return null; }
      })(),
    }));
    await captureViewport(page);
    throw new Error('TPP camera did not activate: ' + JSON.stringify({ state, consoleErrors: errors, pageErrors }));
  }
  const view = cameraState.view;
  const debug = cameraState.debug;
  if(debug.model?.ready!==true) throw new Error('Operator rig was not ready in TPP: '+JSON.stringify(debug.model));
  if(debug.model?.handDriven!==true) throw new Error('Operator weapon is not attached to both hands');
  if(detail.animationSource!=='charactercreator-native') throw new Error('CharacterCreator native animation set was not selected: '+detail.animationSource);
  if(Math.abs(debug.player.yaw)>.02||Math.abs(debug.player.pitch)>.02) throw new Error('TPP visual capture did not reach neutral aim: '+JSON.stringify(debug.player));
  if (!debug?.model?.rootVisible) throw new Error('Rigged operator is not visible in TPP: ' + JSON.stringify(debug));
  if(debug.model?.metrics?.scale>1.3) throw new Error('Operator body scale is unexpectedly large: '+JSON.stringify(debug.model.metrics));
  if (!(debug.orbit?.distance >= 2.2)) {
    await captureViewport(page);
    throw new Error('TPP camera is too close to the operator: ' + JSON.stringify(debug));
  }
  if (!(debug.camera?.y > .8)) {
    await captureViewport(page);
    throw new Error('TPP camera is below the usable shoulder height: ' + JSON.stringify(debug));
  }
  if (!(debug.model?.metrics?.scale > 0 && debug.model?.metrics?.unscaledHeight > 0)) {
    throw new Error('Operator scale metrics are invalid: ' + JSON.stringify(debug.model?.metrics));
  }
  await page.waitForTimeout(500);
  await mkdir('artifacts', { recursive: true });
  await captureViewport(page);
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
    perspectiveSwitchMs,
    resumeClickMs,
    renderWaitMs,
    cameraDebug: debug,
    screenshot: 'artifacts/kinetic-human-operator-tpp.png',
  }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
