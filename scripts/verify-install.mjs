import assert from 'node:assert/strict';
import { lstat, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import './check-runtime.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  'browser-cache': { type: 'string' }, 'npm-cache': { type: 'string' }
} });
assert.ok(positionals.length <= 1, 'Supply at most one archive path.');
const archive = resolve(root, positionals[0] ?? `artifacts/SDS-09-${pkg.version}.tar.gz`);
const output = join(root, 'artifacts', 'clean-install'); await mkdir(output, { recursive: true });
const scratch = join(root, 'tmp'); await mkdir(scratch, { recursive: true });
const workspace = await mkdtemp(join(scratch, 'sds09-clean-'));
const folder = join(workspace, 'SDS-09'), steps = [];
const result = { version: pkg.version, archive, workspace, steps, passed: false,
  humanChecksPerformed: false, browserCache: values['browser-cache'] ? resolve(values['browser-cache']) : null,
  npmCache: values['npm-cache'] ? resolve(values['npm-cache']) : null,
  scope: 'Clean application folder and npm ci. Explicit cache paths reuse existing downloads; omitted cache paths use empty isolated caches. Existing operating system and Node runtime.' };
const npm = process.env.npm_execpath;
assert.ok(npm, 'Run this verifier using npm run release:verify.');
const env = { ...process.env, PLAYWRIGHT_BROWSERS_PATH: result.browserCache ?? join(workspace, 'browsers'),
  npm_config_cache: result.npmCache ?? join(workspace, 'npm-cache'), npm_config_audit: 'false', npm_config_fund: 'false' };
async function run(name, command, args, cwd = folder) {
  console.log(`Clean install: ${name}`);
  const started = Date.now(); let outputText = '';
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', chunk => { outputText += chunk; process.stdout.write(chunk); });
  child.stderr.on('data', chunk => { outputText += chunk; process.stderr.write(chunk); });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    if (process.platform === 'win32') spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else child.kill();
  }, 10 * 60_000);
  let code;
  try { code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); }); }
  finally { clearTimeout(timer); await writeFile(join(output, name + '.log'), outputText); }
  steps.push({ name, exitCode: code, durationMs: Date.now() - started, timedOut });
  assert.equal(code, 0, `${name} failed; see artifacts/clean-install/${name}.log`);
  return outputText;
}
try {
  const sha256 = createHash('sha256').update(await readFile(archive)).digest('hex'); result.sha256 = sha256;
  assert.equal((await readFile(archive + '.sha256', 'utf8')).split(/\s+/)[0], sha256, 'Archive checksum mismatch.');
  const listing = await run('archive-list', 'tar', ['-tzf', archive], workspace);
  for (const name of listing.trim().split(/\r?\n/)) {
    assert.ok(/^SDS-09(?:\/|$)/.test(name) && !name.split('/').includes('..') && !name.includes('\\'), `Unsafe archive entry: ${name}`);
  }
  await run('extract', 'tar', ['-xzf', archive, '-C', workspace], workspace);
  const manifest = JSON.parse(await readFile(join(folder, 'RELEASE-MANIFEST.json'), 'utf8'));
  assert.equal(manifest.version, pkg.version);
  const expected = new Set(manifest.files.map(file => file.path));
  expected.add('RELEASE-MANIFEST.json');
  let count = 0;
  async function inspect(path) {
    const info = await lstat(path); assert.equal(info.isSymbolicLink(), false);
    if (info.isDirectory()) { for (const entry of await readdir(path)) await inspect(join(path, entry)); return; }
    assert.equal(info.isFile(), true);
    const name = relative(folder, path).split(sep).join('/'); assert.ok(expected.delete(name), `Unexpected file ${name}`); count++;
  }
  await inspect(folder); assert.equal(expected.size, 0); result.packagedFiles = count;
  for (const entry of manifest.files) {
    const path = resolve(folder, entry.path); assert.ok(path.startsWith(resolve(folder) + sep));
    const data = await readFile(path); assert.equal(data.length, entry.bytes);
    assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, entry.path);
  }
  for (const excluded of ['node_modules', 'data', 'artifacts', '.git', 'reports']) await assert.rejects(lstat(join(folder, excluded)), { code: 'ENOENT' });
  await run('npm-ci', process.execPath, [npm, 'ci']);
  await run('browser-setup', process.execPath, [npm, 'run', 'setup']);
  await run('verify', process.execPath, [npm, 'run', 'verify']);
  await run('ui', process.execPath, [npm, 'run', 'test:ui']);
  await run('regression', process.execPath, [npm, 'run', 'test:regression']);
  await run('delivery-demo', process.execPath, [npm, 'run', 'demo:delivery']);
  result.passed = true;
} catch (error) { result.error = error.message; process.exitCode = 1; console.error(error.message); }
finally {
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(`Clean-install evidence: ${join(output, 'result.json')}`);
}
