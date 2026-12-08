import { createServer } from 'node:net';
import { mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { root, app, pipe, configure } from './common.mjs';
configure();
mkdirSync(join(root, 'data'), { recursive: true });
mkdirSync(join(root, 'logs'), { recursive: true });
let opened = false;
const original = process.stdout.write.bind(process.stdout);
process.stdout.write = function (chunk, ...args) {
  const text = chunk.toString();
  appendFileSync(join(root, 'logs', 'application.log'), text);
  const match = text.match(/SDS-09: (http:\/\/127\.0\.0\.1:\d+)/);
  if (match && !opened) {
    opened = true;
    if (!process.argv.includes('--no-open')) {
      const browser = join(root, 'browsers', 'chromium-1248', 'chrome-win64', 'chrome.exe');
      const window = spawn(browser, ['--app=' + match[1], '--user-data-dir=' + join(root, 'data', 'browser-profile'), '--no-first-run', '--no-default-browser-check'],
        { detached: true, stdio: 'ignore', windowsHide: false });
      window.on('error', error => console.error('Open the printed address in a browser: ' + error.message));
      window.unref();
    }
  }
  return original(chunk, ...args);
};
const control = createServer(socket => {
  socket.setTimeout(3000, () => socket.destroy());
  socket.once('data', data => {
    if (data.toString().trim() === 'stop') {
      socket.end('Stopping SDS-09.\n');
      setImmediate(() => process.emit('SIGINT'));
    } else socket.end('SDS-09 local control.\n');
  });
});
control.on('error', error => {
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
