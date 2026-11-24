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
    '--remote-debugging-port=9225',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
  ]);

  await wait(1200);

  const targets = await new Promise((resolve) => {
    http.get('http://127.0.0.1:9225/json/list', (res) => {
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

  // 1. Desktop: Navigate and enter result state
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

  // Submit answer
  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `(() => {
      const input = document.querySelector('.stage-quote-input');
      if (input) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeInputValueSetter.call(input, "我就这态度");
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setTimeout(() => {
        const form = document.querySelector('.stage-input-form');
        if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }, 100);
    })()`,
  });
  await wait(2800);

  // Capture result page with Share button
  let snap = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/result_with_share_btn.png`, Buffer.from(snap.data, 'base64'));

  // 2. Click the Share button to open the 9:16 Cinematic Card layout
  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `(() => {
      const shareBtn = document.querySelector('.stage-action-share');
      if (shareBtn) shareBtn.click();
    })()`,
  });
  await wait(1200);

  // Hook URL.createObjectURL to intercept exported PNG blob
  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `(() => {
      window.__exportedBlobData = null;
      const originalToBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function(callback, type, quality) {
        return originalToBlob.call(this, (blob) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            window.__exportedBlobData = reader.result;
          };
          reader.readAsDataURL(blob);
          if (callback) callback(blob);
        }, type, quality);
      };
    })()`,
  });

  // Click Save Image button to trigger export
  await sendCDP(ws, 'Runtime.evaluate', {
    expression: `(() => {
      const saveBtn = document.querySelector('.share-btn-primary');
      if (saveBtn) saveBtn.click();
    })()`,
  });
  await wait(1500);

  // Retrieve exported PNG
  const exportRes = await sendCDP(ws, 'Runtime.evaluate', {
    expression: `window.__exportedBlobData`,
    returnByValue: true,
  });

  if (exportRes?.value && exportRes.value.startsWith('data:image/png;base64,')) {
    const b64 = exportRes.value.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(`${artDir}/exported_poster.png`, Buffer.from(b64, 'base64'));
    console.log('EXPORTED_POSTER_SAVED');
  }

  snap = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/share_modal_desktop.png`, Buffer.from(snap.data, 'base64'));

  // 3. Mobile View of Share Modal
  await sendCDP(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await wait(1000);

  snap = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${artDir}/share_modal_mobile.png`, Buffer.from(snap.data, 'base64'));

  chrome.kill();
  console.log('SHARE_VERIFICATION_COMPLETE');
}

main().catch(console.error);
