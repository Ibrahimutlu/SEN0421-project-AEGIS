import { createServer, connect } from 'node:net';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { root, app, pipe, data, logs, installed, configure } from './common.mjs';
configure();
mkdirSync(data, { recursive: true });
mkdirSync(logs, { recursive: true });
let opened = false;
let address;
let appContext, openingContext;
async function openWindow(mode = '') {
  if (!address || process.argv.includes('--no-open')) return;
  // The first visible window is opened only after the local HTTP handler responds.
  // Chromium's initial profile startup must not race service initialization.
  try {
    const response = await fetch(address + '/api/health', {signal: AbortSignal.timeout(5000)});
    if (!response.ok) throw new Error('Local service is not ready.');
  } catch (error) { console.error('AEGIS window could not open: ' + error.message); return; }
  const browser = join(root, 'browsers', 'chromium-1248', 'chrome-win64', 'chrome.exe');
  const suffix = mode === 'help' ? '?help=guide' : mode === 'tour' ? '?tour=1' : '';
  if (installed) {
    try {
      if (openingContext) await openingContext;
      if (!appContext) {
        openingContext = (async () => {
          const { chromium } = createRequire(join(app, 'package.json'))('playwright');
          const context = await chromium.launchPersistentContext(join(data, 'browser-profile'), {
            executablePath: browser, headless: false, viewport: null,
            ignoreDefaultArgs: ['--enable-automation'],
            args: ['--app=' + address, '--disable-features=Translate']
          });
          appContext = context;
          context.once('close', () => { appContext = undefined; setTimeout(() => { if (!appContext && !openingContext) process.emit('SIGINT'); }, 600); });
          const page = context.pages()[0] || await context.newPage();
          await page.goto(address + suffix, {waitUntil: 'domcontentloaded'});
          await page.locator('#scan-button').waitFor({state: 'visible'});
          await page.bringToFront();
        })();
        try { await openingContext; } finally { openingContext = undefined; }
      } else {
        const page = appContext.pages()[0] || await appContext.newPage();
        if (mode === 'help') {
          if (await page.locator('#tour-dialog').isVisible()) await page.locator('#tour-close').click();
          if (await page.locator('#help-dialog').isVisible()) await page.locator('#help-topics [data-help-topic="guide"]').click();
          else await page.locator('footer [data-help-topic="guide"]').click();
        }
        if (mode === 'tour') {
          if (await page.locator('#help-dialog').isVisible()) await page.locator('#help-close').click();
          if (!(await page.locator('#tour-dialog').isVisible())) {
            await page.locator('footer [data-help-topic="guide"]').click();
            await page.locator('#help-content [data-start-tour]').click();
          }
        }
        await page.bringToFront();
      }
    } catch (error) { console.error('AEGIS window could not open: ' + error.message); }
    return;
  }
  const window = spawn(browser, ['--app=' + address + suffix, '--user-data-dir=' + join(data, 'browser-profile'), '--no-first-run', '--no-default-browser-check', '--no-proxy-server', '--disable-features=Translate', '--disable-background-networking'],
    { detached: !installed, stdio: 'ignore', windowsHide: true });
  window.on('error', error => console.error('Open the local application address in a browser: ' + error.message));
  window.unref();
}
const original = process.stdout.write.bind(process.stdout);
process.stdout.write = function (chunk, ...args) {
  const text = chunk.toString();
  appendFileSync(join(logs, 'application.log'), text);
  const match = text.match(/SDS-09: (http:\/\/127\.0\.0\.1:\d+)/);
  if (match && !opened) {
    opened = true; address = match[1];
    openWindow(process.argv.includes('--tour') ? 'tour' : process.argv.includes('--help') ? 'help' : '');
  }
  return original(chunk, ...args);
};
const originalError = process.stderr.write.bind(process.stderr);
process.stderr.write = function (chunk, ...args) { appendFileSync(join(logs, 'application.log'), chunk.toString()); return originalError(chunk, ...args); };
const control = createServer(socket => {
  socket.setTimeout(3000, () => socket.destroy());
  socket.once('data', data => {
    const command = data.toString().trim();
    if (command === 'stop') {
      socket.end('Stopping SDS-09.\n');
      setImmediate(() => process.emit('SIGINT'));
    } else if (['open', 'help', 'tour'].includes(command)) { openWindow(command); socket.end('AEGIS workspace requested.\n'); }
    else socket.end('AEGIS local control.\n');
  });
});
control.on('error', error => {
  if (error.code === 'EADDRINUSE' && installed) {
    const existing = connect(pipe);
    existing.once('connect', () => existing.write((process.argv.includes('--tour') ? 'tour' : process.argv.includes('--help') ? 'help' : 'open') + '\n'));
    existing.once('data', () => { existing.end(); process.exit(0); });
    existing.on('error', () => process.exit(1)); existing.setTimeout(5000, () => process.exit(1));
    return;
  }
  console.error(error.code === 'EADDRINUSE' ? 'This package is already running. Use STOP.cmd before starting it again.' : error.message);
  process.exit(1);
});
await new Promise(resolve => control.listen(pipe, resolve));
const startupCheck = setInterval(() => {
  if (opened || process.exitCode) {
    clearInterval(startupCheck);
    if (process.exitCode) control.close();
  }
}, 100);
try {
  await import(pathToFileURL(join(app, 'src', 'server.ts')).href);
  // Startup errors set exitCode rather than throwing.
  if (process.exitCode) control.close();
} catch (error) {
  console.error(error.message);
  control.close();
  process.exitCode = 1;
}
