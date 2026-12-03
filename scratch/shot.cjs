/* Headless Chrome screenshot helper (CDP, no deps).
   Usage:
   node scratch/shot.cjs --url http://localhost:4321/ --w 1440 --h 900 --dpr 2 --out /tmp/a.png [--full] [--wait 1200] [--eval "js"] [--mobile]
*/
const http = require('http');
const fs = require('fs');

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = args[i + 1];
  if (!v || v.startsWith('--')) return true;
  return v;
}

const url = arg('url', 'http://localhost:4321/');
const width = Number(arg('w', 1440));
const height = Number(arg('h', 900));
const dpr = Number(arg('dpr', 2));
const out = arg('out', '/tmp/untata-shot.png');
const full = Boolean(arg('full', false));
const waitMs = Number(arg('wait', 1500));
const evalJs = arg('eval', '');
const mobile = Boolean(arg('mobile', false));
const port = Number(arg('port', 9334));

function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}${path}`, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try { resolve(JSON.parse(d)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const targets = await getJson('/json/list');
  const target = targets.find((t) => t.type === 'page');
  if (!target) throw new Error('no page target');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));

  let idc = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result);
      pending.delete(msg.id);
    }
  });
  function send(method, params = {}) {
    const id = ++idc;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: dpr, mobile,
    screenWidth: width, screenHeight: height,
  });
  await send('Page.navigate', { url });
  await wait(waitMs);
  await send('Page.reload', { ignoreCache: true });
  await wait(Math.max(1200, waitMs * 0.6));

  if (evalJs) {
    const r = await send('Runtime.evaluate', { expression: evalJs, awaitPromise: true, returnByValue: true });
    if (r && r.exceptionDetails) console.error('eval error:', JSON.stringify(r.exceptionDetails).slice(0, 600));
    if (r && r.result && r.result.value !== undefined) console.log(JSON.stringify(r.result.value));
    await wait(800);
  }
  await send('Runtime.evaluate', { expression: 'document.fonts && document.fonts.ready', awaitPromise: true });
  await wait(600);

  if (full) {
    const metrics = await send('Page.getLayoutMetrics');
    const cs = metrics.cssContentSize;
    const fullH = Math.ceil(cs.height);
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: fullH, deviceScaleFactor: dpr, mobile,
      screenWidth: width, screenHeight: fullH,
    });
    await wait(500);
  }

  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (!shot || !shot.data) throw new Error('screenshot failed');
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`saved ${out}`);

  ws.close();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
