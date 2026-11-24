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
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1000);

  const targets = await new Promise((resolve) => {
    http.get('http://127.0.0.1:9222/json/list', (res) => {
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

  async function capture(url, outPath, width, height, setupFn) {
    await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile: width < 600,
    });
    await sendCDP(ws, 'Page.navigate', { url });
    await wait(1800);
    if (setupFn) {
      await setupFn();
      await wait(1500);
    }
    const { data } = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    console.log('Saved:', outPath);
  }

  const outDir = '/Users/arc/.gemini/antigravity/brain/df21feff-93ee-478c-b74f-73a60170e14d';

  // 1. English Desktop Result Stage
  await capture('http://localhost:4321/', `${outDir}/expanded_en_result.png`, 1512, 982, async () => {
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `
        const btn = document.querySelector('.prompt-chip-btn');
        if (btn) btn.click();
      `,
    });
  });

  // 2. Japanese Desktop Result Stage
  await capture('http://localhost:4321/ja/', `${outDir}/expanded_ja_result.png`, 1512, 982, async () => {
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `
        const btn = document.querySelector('.prompt-chip-btn');
        if (btn) btn.click();
      `,
    });
  });

  // 3. Traditional Chinese Desktop Result Stage
  await capture('http://localhost:4321/zh-tw/', `${outDir}/expanded_zhtw_result.png`, 1512, 982, async () => {
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `
        const btn = document.querySelector('.prompt-chip-btn');
        if (btn) btn.click();
      `,
    });
  });

  // 4. English Mobile Result Stage
  await capture('http://localhost:4321/', `${outDir}/expanded_en_mobile_result.png`, 390, 844, async () => {
    await sendCDP(ws, 'Runtime.evaluate', {
      expression: `
        const btn = document.querySelector('.prompt-chip-btn');
        if (btn) btn.click();
      `,
    });
  });

  ws.close();
  chrome.kill();
  console.log('Capture finished!');
}

main().catch(console.error);
