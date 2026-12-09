import assert from 'node:assert/strict';
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, lstat, mkdir, mkdtemp, open, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const desktop = process.env.AEGIS_DESKTOP || join(process.env.USERPROFILE || 'C:/Users/ibrah', 'Desktop');
const setup = resolve(process.env.AEGIS_SETUP_EXE || join(desktop, 'AEGIS_Installer/AEGIS-Setup.exe'));
const portable = resolve(process.env.AEGIS_PORTABLE_ROOT || join(desktop, 'SDS-09_Final'));
const archive = resolve(process.env.AEGIS_DELIVERY_ZIP || join(desktop, 'AEGIS_SDS09_Final.zip'));
const archiveChecksum = archive + '.sha256', archiveInventory = archive + '.inventory.json';
const label = 'AEGIS_SDS09_Final';
const projectTitle = 'Accessibility Audit and Local Remediation Platform';
const assignmentTitle = 'Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform';
const version = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version;
const json = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const forbiddenSegment = /^(?:reports?|sources|node_modules|browser-profile|data|logs?|artifacts?|tmp|\.git|\.env)$/i;
const forbiddenExtension = /\.(?:pdf|docx?|zip|rar|sqlite(?:-wal|-shm)?|db|log|pem|key|pfx|p12|tsbuildinfo)$/i;
const excludedScripts = /(?:report|assessment|package-delivery)/i;
function validateName(name) {
  assert.ok(name && !name.startsWith('/') && !name.includes('\\') && !name.includes(':') && !name.includes('\0'), `Unsafe archive path: ${name}`);
  const parts = name.split('/');
  assert.ok(parts.every(part => part && part !== '.' && part !== '..' && !forbiddenSegment.test(part) && !/^\.env(?:\.|$)/i.test(part)), `Private or excluded path: ${name}`);
  assert.ok(!forbiddenExtension.test(name), `Document, archive or private data excluded: ${name}`);
}
function inside(parent, child) { return resolve(child).startsWith(resolve(parent) + sep); }

// Stored ZIP entries keep an already-compressed installer small without extra dependencies.
const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});
function updateCrc(crc, bytes) {
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return crc >>> 0;
}
async function digest(path, options) {
  const hash = createHash('sha256'); let bytes = 0, crc = 0xffffffff;
  for await (const chunk of createReadStream(path, options)) {
    hash.update(chunk); crc = updateCrc(crc, chunk); bytes += chunk.length;
  }
  return { bytes, sha256: hash.digest('hex'), crc32: (crc ^ 0xffffffff) >>> 0 };
}

const installerProofPath = join(root, 'artifacts/installer/result.json');
const portableProofPath = join(portable, 'logs/verification-result.json');
const installerProof = await json(installerProofPath), portableProof = await json(portableProofPath);
const nativeProof = await json(join(root, 'artifacts/instructor-verification/native-window.json'));
assert.equal(nativeProof.passed, true, 'Native application-window verification has not passed.');
assert.equal(nativeProof.launcherSha256, (await digest(join(root, 'portable/launcher.mjs'))).sha256, 'Launcher changed after native verification.');
assert.equal(installerProof.passed, true, 'Installer verification has not passed.');
const setupInfo = await lstat(setup); assert.ok(setupInfo.isFile() && !setupInfo.isSymbolicLink(), 'Installer must be a regular file.');
const setupDigest = await digest(setup);
assert.equal(installerProof.setupSha256, setupDigest.sha256, 'Installer changed after its verification.');
assert.equal(installerProof.setupBytes, setupDigest.bytes, 'Installer byte length changed after verification.');
assert.equal(portableProof.passed, true, 'Bundled portable verification has not passed.');
const gates = ['types', 'tests', 'interface', 'regression', 'ergonomics', 'feedback', 'onboarding', 'demonstration'];
assert.equal(portableProof.steps?.length, gates.length, 'Exactly eight bundled verification gates are required.');
for (const gate of gates) {
  const matches = portableProof.steps.filter(step => step.name === gate);
  assert.equal(matches.length, 1, `Missing or duplicate gate: ${gate}`);
  assert.equal(matches[0].exitCode, 0, `Failed verification gate: ${gate}`);
  assert.equal(matches[0].timedOut, false, `Timed-out verification gate: ${gate}`);
}
for (const path of [archive, archiveChecksum, archiveInventory]) assert.ok(!existsSync(path), `Refusing to replace an existing delivery file: ${path}`);
await mkdir(dirname(archive), { recursive: true });
const scratch = join(root, 'tmp'); await mkdir(scratch, { recursive: true });
const staging = await mkdtemp(join(scratch, 'aegis-instructor-'));
const folder = join(staging, label); assert.ok(inside(scratch, folder)); await mkdir(folder);

async function add(source, name) {
  validateName(name);
  const target = join(folder, ...name.split('/')); assert.ok(inside(folder, target));
  const info = await lstat(source); assert.ok(info.isFile() && !info.isSymbolicLink(), `Only regular files are permitted: ${source}`);
  await mkdir(dirname(target), { recursive: true }); await copyFile(source, target);
}
async function addTree(source, prefix) {
  const info = await lstat(source); assert.ok(info.isDirectory() && !info.isSymbolicLink(), `Invalid source directory: ${source}`);
  for (const entry of (await readdir(source, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(source, entry.name), name = prefix + '/' + entry.name;
    assert.ok(!entry.isSymbolicLink(), `Symbolic link excluded: ${name}`);
    // Explicit source snapshot excludes old report artifacts, state and caches.
    if (forbiddenSegment.test(entry.name) || /^\.env(?:\.|$)/i.test(entry.name) || forbiddenExtension.test(entry.name)) continue;
    if (entry.isDirectory()) await addTree(path, name);
    else if (entry.isFile()) await add(path, name);
    else throw new Error(`Unsupported file type: ${path}`);
  }
}
await add(setup, 'AEGIS-Setup.exe');
await add(join(root, 'docs/TERMS.txt'), 'TERMS.txt');
await add(join(root, 'docs/PRIVACY.txt'), 'PRIVACY.txt');
for (const dir of ['src', 'public', 'fixtures', 'tests', 'docs', 'installer', 'portable']) await addTree(join(root, dir), 'Source/' + dir);
for (const name of ['README.md', 'package.json', 'package-lock.json', 'tsconfig.json', 'Start.cmd', 'AGENTS.md']) await add(join(root, name), 'Source/' + name);
const scripts = ['check-runtime.mjs', 'build-handbook.mjs', 'demo.ts', 'demo-delivery.ts', 'progress.mjs', 'evaluate-team.ts', 'capture-interface.ts',
  'prepare-installer.mjs', 'verify-installer.mjs', 'verify-install.mjs', 'verify-public-url.ts', 'verify-ui.ts',
  'verify-regression.ts', 'verify-ergonomics.ts', 'verify-feedback.ts', 'verify-onboarding.ts', 'package-release.mjs', 'package-instructor-delivery.mjs'];
for (const name of scripts) { assert.ok(!excludedScripts.test(name)); await add(join(root, 'scripts', name), 'Source/scripts/' + name); }
const evidence = join(root, 'artifacts/instructor-verification');
if (existsSync(evidence)) await addTree(evidence, 'Verification');
await writeFile(join(folder, 'AEGIS-Setup.exe.sha256'), `${setupDigest.sha256}  AEGIS-Setup.exe\n`);
await writeFile(join(folder, 'START_HERE.txt'), `AEGIS ${version} | SEN0421 | Group SDS-09
${projectTitle}
Original assignment: ${assignmentTitle}
Product name: Accessibility Evaluation and Guided Improvement System (AEGIS)

INSTALL AND OPEN
1. Extract this ZIP into a new folder, then run AEGIS-Setup.exe.
2. Read the academic evaluation terms and follow the per-user installer.
3. Open AEGIS from the Desktop or Start menu. No separate Node.js or browser download is required.
4. Choose Start guided tour or Open usage guide. The footer also provides Terms, Privacy and About & Team.

EVALUATE THE SYSTEM
- Run Example with known issues (5 automated violation rules), then Corrected example (0).
- Run Remediation preview examples. In Improvements, choose Normalize the declared language tag and review the proposed change.
- Select the reviewed-language correction, continue to Local copy and create the copy: 6 rules before, 5 after. Undo and rescan return to 6.
- Inspect evidence, save actual human observations, export results and reopen an audit from History.
- All six built-in examples work offline. Public URL scans require Internet.
- Start-menu AEGIS Automated Checks runs eight automated gates. Human and screen-reader checks remain separate; zero automated findings is not a conformance certificate.

DATA AND REMOVAL
Installed audits and diagnostics default to %LOCALAPPDATA%\\AEGIS, separate from program files. Close AEGIS before backup. Uninstall keeps this data folder. Read PRIVACY.txt for details.
The installer and launcher are not digitally signed; Windows may show an unknown-publisher warning. AEGIS-Setup.exe.sha256 records the exact verified installer.

CONTENTS
AEGIS-Setup.exe: the self-contained Windows x64 installer, runtime, browser and dependencies.
Source/: clean application source, pinned dependencies, fixtures, documentation and selected verification/build helpers. Source development uses Node.js 24.12+, npm ci, npm run setup and npm start; see Source/README.md. Historical course-report generation and packaging helpers are intentionally excluded.
Verification/: selected automated evidence, when supplied. MANIFEST.json lists all other files with byte lengths and SHA-256 values.
Course/progress/final report files are deliberately excluded from this ZIP and from the installer. The application's audit-export functionality is retained.

The Team view identifies İbrahim Mutlu as group leader and primary coordinator for cross-module integration and delivery while acknowledging all members. This delivery does not revise the final course report or historic peer allocations.
`);

const files = [];
async function inventory(dir, prefix = '') {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const name = prefix + entry.name; validateName(name);
    if (entry.isDirectory()) await inventory(join(dir, entry.name), name + '/');
    else { assert.ok(entry.isFile() && !entry.isSymbolicLink()); files.push({ path: name, ...await digest(join(dir, entry.name)) }); }
  }
}
await inventory(folder);
const manifest = { project: 'SDS-09', course: 'SEN0421', product: 'AEGIS', version, projectTitle, assignmentTitle,
  scope: 'Installer, clean source and selected verification evidence. No course reports or user state.',
  installerSha256: setupDigest.sha256, verificationGates: gates, humanChecksPerformed: false,
  files: files.map(({ crc32, ...file }) => file) };
await writeFile(join(folder, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
files.push({ path: 'MANIFEST.json', ...await digest(join(folder, 'MANIFEST.json')) });
files.sort((a, b) => a.path.localeCompare(b.path));
assert.ok(files.length < 65535 && files.every(file => file.bytes < 0xffffffff), 'ZIP32 limits exceeded.');

const zip = await open(archive, 'wx'); let position = 0; const entries = [];
async function append(buffer) {
  let done = 0;
  while (done < buffer.length) { const result = await zip.write(buffer, done, buffer.length - done); assert.ok(result.bytesWritten > 0); done += result.bytesWritten; }
  position += buffer.length; assert.ok(position < 0xffffffff, 'ZIP32 total size limit exceeded.');
}
try {
  for (const file of files) {
    const name = Buffer.from(label + '/' + file.path, 'utf8'), offset = position;
    assert.ok(name.length <= 65535);
    const header = Buffer.alloc(30); header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(0x21, 12); header.writeUInt32LE(file.crc32, 14); header.writeUInt32LE(file.bytes, 18); header.writeUInt32LE(file.bytes, 22); header.writeUInt16LE(name.length, 26);
    await append(header); await append(name); const dataOffset = position;
    for await (const chunk of createReadStream(join(folder, file.path))) await append(chunk);
    assert.equal(position - dataOffset, file.bytes, `File changed while archiving: ${file.path}`);
    entries.push({ ...file, name: name.toString('utf8'), offset, dataOffset });
  }
  const centralOffset = position;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8'), header = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(20, 6); header.writeUInt16LE(0x800, 8); header.writeUInt16LE(0x21, 14);
    header.writeUInt32LE(entry.crc32, 16); header.writeUInt32LE(entry.bytes, 20); header.writeUInt32LE(entry.bytes, 24); header.writeUInt16LE(name.length, 28); header.writeUInt32LE(entry.offset, 42);
    await append(header); await append(name);
  }
  const centralSize = position - centralOffset, end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(centralOffset, 16); await append(end);
} finally { await zip.close(); }

// Verify every archived byte, then ask the operating system's independent ZIP reader to list it.
const reader = await open(archive, 'r');
try {
  for (const entry of entries) {
    const header = Buffer.alloc(30), result = await reader.read(header, 0, header.length, entry.offset); assert.equal(result.bytesRead, header.length);
    assert.equal(header.readUInt32LE(0), 0x04034b50); assert.equal(header.readUInt16LE(8), 0); assert.equal(header.readUInt32LE(14), entry.crc32); assert.equal(header.readUInt32LE(22), entry.bytes);
    const name = Buffer.alloc(header.readUInt16LE(26)); await reader.read(name, 0, name.length, entry.offset + 30); assert.equal(name.toString('utf8'), entry.name);
    const actual = entry.bytes ? await digest(archive, { start: entry.dataOffset, end: entry.dataOffset + entry.bytes - 1 }) : { bytes: 0, sha256: createHash('sha256').digest('hex'), crc32: 0 };
    assert.equal(actual.bytes, entry.bytes); assert.equal(actual.sha256, entry.sha256, `Archive content mismatch: ${entry.path}`); assert.equal(actual.crc32, entry.crc32);
  }
} finally { await reader.close(); }
const listed = spawnSync('tar', ['-tf', archive], { encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
assert.ok(!listed.error && listed.status === 0, `Independent ZIP listing failed: ${listed.error?.message || listed.stderr}`);
const names = listed.stdout.trim().split(/\r?\n/).filter(Boolean).sort(); assert.deepEqual(names, entries.map(entry => entry.name).sort(), 'Unexpected archive entries.');
const archiveDigest = await digest(archive);
await writeFile(archiveChecksum, `${archiveDigest.sha256}  ${basename(archive)}\n`, { flag: 'wx' });
await writeFile(archiveInventory, JSON.stringify({ passed: true, ...manifest, archive: basename(archive), archiveBytes: archiveDigest.bytes,
  archiveSha256: archiveDigest.sha256, independentZipReader: 'Windows tar -tf', verifiedEntryHashes: true, staging,
  files: entries.map(({ name, bytes, sha256 }) => ({ path: name, bytes, sha256 })) }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ passed: true, archive, checksum: archiveChecksum, inventory: archiveInventory, bytes: archiveDigest.bytes,
  sha256: archiveDigest.sha256, files: entries.length, courseReportsIncluded: false, staging }, null, 2));
