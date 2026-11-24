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
    '--remote-debugging-port=9224',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1200);

  const targets = await new Promise((resolve) => {
    http.get('http://127.0.0.1:9224/json/list', (res) => {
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

  // 1. Desktop Top 10 Result
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 1512,
    height: 982,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await sendCDP(ws, 'Page.navigate', { url: 'http://localhost:4321/zh/cases/conflict-041' });
  await wait(1500);

  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `localStorage.clear(); sessionStorage.clear(); location.reload();`,
  });
  await wait(2000);

  // Submit to enter result state
  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `(() => {
      const input = document.querySelector('.stage-quote-input');
      if (input) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeInputValueSetter.call(input, "别人都不会像你这样。");
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setTimeout(() => {
        const form = document.querySelector('.stage-input-form');
        if (form) {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        } else {
          const btn = document.querySelector('.stage-confirm-btn');
          if (btn) btn.click();
        }
      }, 100);
    })()`,
  });
  await wait(2800);

  // Count rendered satellite options in DOM
  const countRes = await sendCDP(ws, 'Runtime.evaluate', {
    expression: `document.querySelectorAll('.constellation-satellite').length`,
  });
  console.log('RENDERED_SATELLITES_COUNT:', countRes.result.value);

  let snap = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/top10_result_desktop.png`, Buffer.from(snap.data, 'base64'));

  // 2. Mobile Top 10 Result
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await wait(1200);

  snap = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/top10_result_mobile.png`, Buffer.from(snap.data, 'base64'));

  chrome.kill();
  console.log('TOP10_CAPTURED_SUCCESSFULLY');
}

main().catch(console.error);
