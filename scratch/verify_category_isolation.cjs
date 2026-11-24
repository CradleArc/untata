const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

function sendCDP(ws, method, params = {}) {
  return new Promise((resolve) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === id) {
        ws.removeEventListener('message', handler);
        resolve(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless',
    '--remote-debugging-port=9227',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1200);

  const targets = await new Promise((resolve) => {
    http.get('http://127.0.0.1:9227/json/list', (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    });
  });

  const target = targets[0];
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));

  await sendCDP(ws, 'Page.enable');
  await sendCDP(ws, 'Runtime.enable');

  const artDir = '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d';

  // 1. Desktop - conflict-041 (Ask stage)
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 1512,
    height: 982,
    deviceScaleFactor: 2,
    mobile: false,
  });

  await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4321/zh/cases/conflict-041' });
  await wait(2000);

  let shot = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/category_conflict_desktop.png`, Buffer.from(shot.data, 'base64'));

  // 2. Mobile - conflict-041 (Ask stage)
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await wait(1000);

  shot = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/category_conflict_mobile.png`, Buffer.from(shot.data, 'base64'));

  // 3. Desktop - crush-042 (Ask stage)
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 1512,
    height: 982,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4321/zh/cases/crush-042' });
  await wait(2000);

  shot = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/category_crush_desktop.png`, Buffer.from(shot.data, 'base64'));

  ws.close();
  chrome.kill();
  console.log('Category verification screenshots captured successfully!');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
