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
  const preview = spawn('npx', ['astro', 'preview', '--port', '4322'], {
    cwd: '/Users/arc/Desktop/Project-2026/untata',
  });

  await wait(1500);

  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless',
    '--remote-debugging-port=9228',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1200);

  try {
    const targets = await new Promise((resolve) => {
      http.get('http://127.0.0.1:9228/json/list', (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => resolve(JSON.parse(d)));
      });
    });

    const pageTarget = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener('open', resolve));

    await sendCDP(ws, 'Page.enable');
    await sendCDP(ws, 'DOM.enable');

    // 1. Desktop 1024x768 (matching user's screen in bug report)
    await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
      width: 1024,
      height: 768,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4322/' });
    await wait(800);
    const snap1024 = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/centered_1024_desktop.png',
      Buffer.from(snap1024.data, 'base64')
    );

    // 2. Desktop 1440x900
    await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4322/' });
    await wait(800);
    const snap1440 = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/centered_1440_desktop.png',
      Buffer.from(snap1440.data, 'base64')
    );

    // 3. Mobile 390x844
    await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true,
    });
    await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4322/' });
    await wait(800);
    const snapMobile = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/centered_mobile.png',
      Buffer.from(snapMobile.data, 'base64')
    );

    console.log('Screenshots generated successfully!');
  } finally {
    chrome.kill();
    preview.kill();
  }
}

main().catch(console.error);
