import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1', '--directory', 'dist'], {
  stdio: 'ignore',
});
let browser;
const errors = [];
const pageErrors = [];

async function captureViewport(page, file = 'artifacts/kinetic-human-operator-tpp.png') {
  await mkdir('artifacts', { recursive: true });
  const session = await page.context().newCDPSession(page);
  try {
    const { data } = await session.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
    });
    await writeFile(file, Buffer.from(data, 'base64'));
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
  if (detail.prewarmed !== true) throw new Error('Operator WebGL prewarm did not complete: '+JSON.stringify(detail));
  for (const part of ['body', 'short hair', 'jacket', 'trousers', 'boots', 'plate carrier']) {
    if (!detail.parts?.includes(part)) throw new Error('Missing operator part: ' + part);
  }
  for (const action of ['idle', 'walk', 'run', 'jump']) {
    if (!detail.actions?.includes(action)) throw new Error('Missing lower-body animation: ' + action);
    if (!detail.upperActions?.includes(action)) throw new Error('Missing matching upper-body animation: ' + action);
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
  // Verify the same live N-key transition the player uses: FPP -> TPP -> FPP -> TPP.
  await page.waitForFunction(
    () => window.__kineticCameraDebug?.mode === 'play' && window.__kineticCameraDebug?.perspective === 'fpp',
    null,
    { timeout: 8000 }
  );
  const switchTimes=[];
  async function togglePerspective(expected){
    const started=Date.now();
    await page.keyboard.press('n');
    try {
      await page.waitForFunction(
        value => window.__kineticCameraDebug?.perspective === value &&
          window.__kineticCameraDebug?.thirdPersonActive === (value === 'tpp'),
        expected,
        { timeout: 25000 }
      );
    } catch(error){
      const diagnostic=await page.evaluate(()=>({
        camera:window.__kineticCameraDebug||null,
        framePerf:window.__kineticTPPFramePerfMax||window.__kineticTPPFramePerf||null,
        longTasks:window.__kineticLongTasks||[],
      }));
      await captureViewport(page);
      throw new Error('Live N-key perspective switch failed: '+JSON.stringify({expected,elapsedMs:Date.now()-started,diagnostic,error:error.message}));
    }
    const elapsed=Date.now()-started;
    switchTimes.push({to:expected,ms:elapsed});
    if(elapsed>1800){
      const diagnostic=await page.evaluate(()=>({
        camera:window.__kineticCameraDebug||null,
        framePerf:window.__kineticTPPFramePerfMax||window.__kineticTPPFramePerf||null,
        longTasks:window.__kineticLongTasks||[],
        memory:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null
      }));
      await captureViewport(page);
      throw new Error('Live FPP/TPP switch stalled: '+JSON.stringify({switchTimes,diagnostic}));
    }
  }
  await togglePerspective('tpp');
  await page.evaluate(() => window.__kineticSetLook?.(0,0));
  await page.waitForFunction(
    () => Math.abs(window.__kineticCameraDebug?.player?.yaw||0)<.02 &&
      Math.abs(window.__kineticCameraDebug?.player?.pitch||0)<.02,
    null,
    { timeout: 2500 }
  );
  // The north edge has cover shortly ahead of spawn. Turn west for a clear,
  // unobstructed sprint lane so the three gait frames don't sample a collision stop.
  await page.evaluate(() => window.__kineticSetLook?.(Math.PI/2,0));
  await page.keyboard.down('w');
  await page.keyboard.down('Shift');
  let gaitState;
  try {
    await page.waitForFunction(()=>{
      const debug=window.__kineticCameraDebug;
      const motion=debug?.model?.motion;
      return ['countdown','active'].includes(debug?.phase) &&
        motion?.speed>1 && (motion.weights?.sprint||0)>.1;
    },null,{timeout:10000});
    // Snapshot the live animation weights immediately; don't sample after the
    // character has travelled into cover and physics has brought it to a stop.
    gaitState=await page.evaluate(()=>({
      motion:window.__kineticCameraDebug?.model?.motion||null,
      lowerWeights:window.__kineticCameraDebug?.model?.lowerWeights||null,
      upperWeights:window.__kineticCameraDebug?.model?.upperWeights||null,
      player:window.__kineticCameraDebug?.player||null,
      phase:window.__kineticCameraDebug?.phase||null
    }));
    await captureViewport(page,'artifacts/kinetic-running-01.png');
    await page.waitForTimeout(120);
    await captureViewport(page,'artifacts/kinetic-running-02.png');
    await page.waitForTimeout(120);
    await captureViewport(page,'artifacts/kinetic-running-03.png');
  } catch(error) {
    const state=await page.evaluate(()=>({
      phase:window.__kineticCameraDebug?.phase,
      player:window.__kineticCameraDebug?.player,
      motion:window.__kineticCameraDebug?.model?.motion,
      lowerWeights:window.__kineticCameraDebug?.model?.lowerWeights,
      upperWeights:window.__kineticCameraDebug?.model?.upperWeights
    }));
    await captureViewport(page);
    throw new Error('Operator sprint capture did not start: '+JSON.stringify({state,error:error.message}));
  } finally {
    await page.keyboard.up('Shift');
    await page.keyboard.up('w');
    await page.evaluate(() => window.__kineticSetLook?.(0,0));
  }
  const activeGait='sprint';
  if(!gaitState?.motion||gaitState.motion.speed<1||!(gaitState.motion.weights?.sprint>.1)){
    await captureViewport(page);
    throw new Error('Operator did not enter a sprint gait: '+JSON.stringify(gaitState));
  }
  if(!(gaitState.lowerWeights?.sprint>.1)||!(gaitState.upperWeights?.sprint>.1)){
    await captureViewport(page);
    throw new Error('Lower and upper body are not blending the sprint animation together: '+JSON.stringify(gaitState));
  }
  await page.waitForTimeout(120);
  await togglePerspective('fpp');
  await togglePerspective('tpp');
  await page.evaluate(() => window.__kineticSetLook?.(0,0));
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
  if(!cameraState.view.includes('TPP')) throw new Error('Camera did not finish in TPP');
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
    prewarmMs: detail.prewarmMs,
    camera: view,
    switchTimes,
    gaitState,
    cameraDebug: debug,
    screenshot: 'artifacts/kinetic-human-operator-tpp.png',
  }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
