import { spawn } from 'node:child_process';
import { mkdirSync, createWriteStream, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { app, logs, configure } from './common.mjs';
configure();
mkdirSync(logs, { recursive: true });
const steps = [
  ['types', ['node_modules/typescript/bin/tsc', '--noEmit']],
  ['tests', ['--import', 'tsx', '--test', '--test-concurrency=4', 'tests/*.test.ts']],
  ['interface', ['--import', 'tsx', 'scripts/verify-ui.ts']],
  ['regression', ['--import', 'tsx', 'scripts/verify-regression.ts']],
  ['ergonomics', ['--import', 'tsx', 'scripts/verify-ergonomics.ts']],
  ['feedback', ['--import', 'tsx', 'scripts/verify-feedback.ts']],
  ['onboarding', ['--import', 'tsx', 'scripts/verify-onboarding.ts']],
  ['demonstration', ['--import', 'tsx', 'scripts/demo-delivery.ts']]
];
const result = { passed: false, platform: 'Windows x64', nodeVersion: process.versions.node,
  runtime: 'Bundled Node.js and Chromium; dependencies already included; no installation command',
  humanChecksPerformed: false, steps: [] };
for (const [name, args] of steps) {
  console.log('Checking ' + name + '...');
  const output = createWriteStream(join(logs, name + '.txt'));
  const child = spawn(process.execPath, args, { cwd: app, env: process.env, windowsHide: true });
  child.stdout.on('data', data => { output.write(data); process.stdout.write(data); });
  child.stderr.on('data', data => { output.write(data); process.stderr.write(data); });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; child.kill(); }, 300000);
  const code = await new Promise(resolve => {
    child.on('error', error => { output.write(error.message); resolve(-1); });
    child.on('close', resolve);
  });
  clearTimeout(timer);
  await new Promise(resolve => output.end(resolve));
  result.steps.push({ name, exitCode: code, timedOut });
  if (code !== 0 || timedOut) {
    writeFileSync(join(logs, 'verification-result.json'), JSON.stringify(result, null, 2));
    console.error('Verification failed. Read logs/' + name + '.txt.');
    process.exit(1);
  }
}
result.passed = true;
writeFileSync(join(logs, 'verification-result.json'), JSON.stringify(result, null, 2));
console.log('All automated checks passed. Real human keyboard and screen reader checks remain separate.');
