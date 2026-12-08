import { dirname, resolve, delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const app = join(root, 'app');
export const pipe = '\\\\.\\pipe\\sds09-' + createHash('sha256').update(root.toLowerCase()).digest('hex').slice(0, 20);
export function configure() {
  process.env.PLAYWRIGHT_BROWSERS_PATH = join(root, 'browsers');
  process.env.PATH = [join(root, 'runtime'), join(process.env.SystemRoot || 'C:\\Windows', 'System32'), process.env.SystemRoot || 'C:\\Windows'].join(delimiter);
  process.env.PORT ??= '0';
  process.env.SDS09_DB_PATH ??= join(root, 'data', 'scans.sqlite');
  process.chdir(app);
}
