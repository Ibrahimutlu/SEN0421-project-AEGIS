import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { ReportStore } from '../src/store.js';

const root = fileURLToPath(new URL('../', import.meta.url));
function launch(path: string, env: Record<string, string> = {}) {
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: root, env: { ...process.env, SDS09_DB_PATH: path, PORT: '0', ...env }, windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  const closed = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject); child.once('close', code => resolve(code));
  });
  return { child, closed, output: () => output };
}
async function stop(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const closed = new Promise<void>(resolve => child.once('close', () => resolve()));
  child.kill(); await closed;
}
async function exited(server: ReturnType<typeof launch>) {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([server.closed, new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error(`Startup did not exit: ${server.output()}`)), 20_000);
    })]);
  } finally { clearTimeout(timer!); }
}
async function cleanup(dir: string) {
  assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
  assert.ok(basename(dir).startsWith('sds09-start-'));
  await rm(dir, { recursive: true, force: true });
}
async function ready(process: ReturnType<typeof launch>) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const base = process.output().match(/SDS-09: (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
    if (base) return base;
    if (process.child.exitCode !== null) throw new Error(process.output());
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error(`Server did not become ready: ${process.output()}`);
}

test('invalid port settings fail before creating a history database', { timeout: 120_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-start-invalid-'));
  try {
    for (const PORT of ['-1', '65536', '1.5', 'invalid', '']) {
      const path = join(dir, 'must-not-exist.sqlite'), server = launch(path, { PORT });
      try {
        assert.equal(await exited(server), 1);
        assert.match(server.output(), /PORT must be an integer/);
        await assert.rejects(stat(path), { code: 'ENOENT' });
      } finally { await stop(server.child); }
    }
  } finally { await cleanup(dir); }
});

test('an occupied port exits cleanly and releases the history database', { timeout: 30_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-start-port-'));
  const blocker = createServer(); blocker.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => blocker.once('listening', resolve));
  const address = blocker.address(); assert.ok(address && typeof address !== 'string');
  const path = join(dir, 'scans.sqlite'), server = launch(path, { PORT: String(address.port) });
  try {
    assert.equal(await exited(server), 1); assert.match(server.output(), /Startup failed:.*EADDRINUSE/);
    const store = new ReportStore(path); assert.equal(store.list().total, 0); store.close();
    assert.equal(await readFile(path).then(data => data.subarray(0, 15).toString()), 'SQLite format 3');
  } finally {
    await stop(server.child); await new Promise<void>(resolve => blocker.close(() => resolve()));
    await cleanup(dir);
  }
});

test('startup refuses an unusable database and preserves a newer schema byte for byte', { timeout: 50_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-start-storage-'));
  try {
    const broken = launch(dir);
    try { assert.equal(await exited(broken), 1); assert.match(broken.output(), /Startup failed:/); }
    finally { await stop(broken.child); }
    const path = join(dir, 'future.sqlite'), db = new DatabaseSync(path);
    db.exec('PRAGMA user_version=99; CREATE TABLE sentinel (value TEXT); INSERT INTO sentinel VALUES (\'preserve\')'); db.close();
    const before = await readFile(path), future = launch(path);
    try {
      assert.equal(await exited(future), 1); assert.match(future.output(), /schema is newer/);
      assert.deepEqual(await readFile(path), before);
    } finally { await stop(future.child); }
  } finally { await cleanup(dir); }
});

test('missing Chromium fails scans without saving false results or blocking subsequent requests', { timeout: 25_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-start-browser-'));
  const server = launch(join(dir, 'scans.sqlite'), { PLAYWRIGHT_BROWSERS_PATH: join(dir, 'no-browsers') });
  try {
    const base = await ready(server);
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(base + '/api/scans/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"example":"issues"}' });
      assert.equal(response.status, 500); assert.match((await response.json()).error, /could not be completed/);
    }
    assert.equal((await (await fetch(base + '/api/scans')).json()).total, 0);
    assert.equal((await fetch(base + '/api/health')).status, 200);
    assert.match(server.output(), /Executable doesn't exist/);
  } finally { await stop(server.child); await cleanup(dir); }
});

test('the packaged entry point binds locally and preserves an audit and untested checklist after restart', { timeout: 40_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-start-restart-')), path = join(dir, 'scans.sqlite');
  let server = launch(path);
  try {
    let base = await ready(server);
    assert.equal((await (await fetch(base + '/api/health')).json()).schemaVersion, 4);
    assert.match(await (await fetch(base)).text(), /Accessibility audit/);
    const response = await fetch(base + '/api/scans/demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"example":"issues"}' });
    assert.equal(response.status, 201); const report = await response.json(); assert.equal(report.summary.violationRules, 5);
    await stop(server.child); server = launch(path); base = await ready(server);
    assert.deepEqual(await (await fetch(base + '/api/scans/' + report.id)).json(), report);
    assert.equal((await (await fetch(base + '/api/scans/' + report.id + '/review')).json()).summary.notTested, 7);
  } finally { await stop(server.child); await cleanup(dir); }
});
