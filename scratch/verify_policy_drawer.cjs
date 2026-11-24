const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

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

function waitForServer(port) {
  return new Promise((resolve) => {
    const check = () => {
      http
        .get(`http://127.0.0.1:${port}/`, (res) => {
          if (res.statusCode === 200) resolve();
          else setTimeout(check, 100);
        })
        .on('error', () => {
          setTimeout(check, 100);
        });
    };
    check();
  });
}

async function main() {
  const preview = spawn('npx', ['astro', 'preview', '--port', '4328', '--host', '127.0.0.1'], {
    cwd: '/Users/arc/Desktop/Project-2026/untata',
  });

  await waitForServer(4328);
  console.log('Preview server ready on 4328');

  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless',
    '--remote-debugging-port=9231',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1200);

  try {
    const targets = await new Promise((resolve) => {
      http.get('http://127.0.0.1:9231/json/list', (res) => {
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
    await sendCDP(ws, 'Runtime.enable');

    // Desktop 1200x800
    await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
      width: 1200,
      height: 800,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await sendCDP(ws, 'Page.navigate', { url: 'http://127.0.0.1:4328/' });
    await wait(1200);

    // 1. Capture stage with subtle notice
    const snapNotice = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/stage_with_notice.png',
      Buffer.from(snapNotice.data, 'base64')
    );

    // 2. Click Privacy link via JS evaluation
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `window.dispatchEvent(new CustomEvent('open-policy', { detail: 'privacy' }))`,
    });
    await wait(800);
    const snapDrawerPrivacy = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/drawer_privacy.png',
      Buffer.from(snapDrawerPrivacy.data, 'base64')
    );

    // 3. Switch tab to Terms
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `window.dispatchEvent(new CustomEvent('open-policy', { detail: 'terms' }))`,
    });
    await wait(800);
    const snapDrawerTerms = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/drawer_terms.png',
      Buffer.from(snapDrawerTerms.data, 'base64')
    );

    // 4. Test Chinese page (zh)
    await sendCDP(ws, 'Page.navigate', { url: 'http://127.0.0.1:4328/zh/' });
    await wait(1200);
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `window.dispatchEvent(new CustomEvent('open-policy', { detail: 'privacy' }))`,
    });
    await wait(800);
    const snapDrawerZh = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d/drawer_zh_privacy.png',
      Buffer.from(snapDrawerZh.data, 'base64')
    );

    console.log('All verification snapshots captured successfully!');
  } finally {
    chrome.kill();
    preview.kill();
  }
}

main().catch(console.error);
