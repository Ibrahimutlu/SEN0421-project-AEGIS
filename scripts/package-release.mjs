import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import './check-runtime.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const includes = ['package.json', 'package-lock.json', 'tsconfig.json', 'Start.cmd', 'README.md',
  'src', 'public', 'fixtures', 'tests', 'docs',
  'scripts/check-runtime.mjs', 'scripts/demo.ts', 'scripts/progress.mjs', 'scripts/evaluate-team.ts',
  'scripts/verify-public-url.ts', 'scripts/verify-ui.ts', 'scripts/verify-regression.ts',
  'scripts/package-release.mjs', 'scripts/verify-install.mjs'];
includes.push('scripts/demo-delivery.ts', 'installer', 'portable');
includes.push('scripts/capture-interface.ts', 'scripts/verify-ergonomics.ts');
includes.push('scripts/verify-feedback.ts');
includes.push('scripts/verify-onboarding.ts', 'scripts/build-handbook.mjs');
includes.push('scripts/prepare-installer.mjs', 'scripts/verify-installer.mjs', 'scripts/package-instructor-delivery.mjs');
const artifacts = join(root, 'artifacts'); await mkdir(artifacts, { recursive: true });
const scratch = join(root, 'tmp'); await mkdir(scratch, { recursive: true });
const staging = await mkdtemp(join(scratch, 'sds09-release-')), folder = join(staging, 'SDS-09');
const files = [];
async function inventory(path) {
  const info = await lstat(path), name = relative(root, path).split(sep).join('/');
  if (info.isSymbolicLink()) throw new Error(`Symbolic links cannot be packaged: ${name}`);
  if (info.isDirectory()) { for (const entry of (await readdir(path)).sort()) await inventory(join(path, entry)); }
  else if (info.isFile()) {
    if (/(^|\/)(node_modules|data|tmp|artifacts|sources|reports|\.git|\.env)(\/|$)|\.(sqlite(?:-wal|-shm)?|log)$/i.test(name)) throw new Error(`Excluded release file: ${name}`);
    const data = await readFile(path);
    files.push({ path: name, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') });
  } else throw new Error(`Unsupported release entry: ${name}`);
}
try {
  for (const entry of includes) await inventory(join(root, entry));
  await mkdir(folder);
  for (const entry of includes) await cp(join(root, entry), join(folder, entry), { recursive: true });
  const manifest = { project: 'SDS-09', version: pkg.version, node: pkg.engines.node,
    scope: 'Source release with locked dependencies and verification tools. No installed runtime, browsers, user database or course-report artifacts.', files };
  await writeFile(join(folder, 'RELEASE-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
  const archive = join(artifacts, `SDS-09-${pkg.version}.tar.gz`);
  const tar = spawnSync('tar', ['-czf', archive, '-C', staging, 'SDS-09'], { encoding: 'utf8', windowsHide: true });
  if (tar.error || tar.status !== 0) throw new Error(`Archive creation failed: ${tar.error?.message ?? tar.stderr}`);
  const data = await readFile(archive), sha256 = createHash('sha256').update(data).digest('hex');
  await writeFile(archive + '.sha256', `${sha256}  SDS-09-${pkg.version}.tar.gz\n`);
  console.log(JSON.stringify({ archive, sha256, bytes: data.length, files: files.length }, null, 2));
} finally {
  if (!resolve(staging).startsWith(resolve(scratch) + sep)) throw new Error('Release cleanup path is outside tmp.');
  await rm(staging, { recursive: true, force: true });
}
