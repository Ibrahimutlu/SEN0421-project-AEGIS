import { createApp } from './app.js';
import { ReportStore } from './store.js';
import { fileURLToPath } from 'node:url';

try {
  const port = Number(process.env.PORT ?? 4210);
  if (!Number.isInteger(port) || port < 0 || port > 65535 || process.env.PORT?.trim() === '') {
    throw new Error('PORT must be an integer from 0 to 65535. Use 0 to select an available local port.');
  }
  const store = new ReportStore(process.env.SDS09_DB_PATH ?? fileURLToPath(new URL('../data/scans.sqlite', import.meta.url)));
  try {
    const app = createApp({ store });
    const server = app.listen(port, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address !== 'string') console.log(`SDS-09: http://127.0.0.1:${address.port}`);
    });
    server.on('error', error => {
      store.close();
      console.error(`Startup failed: ${error.message}`);
      process.exitCode = 1;
    });
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      process.once(signal, () => { void app.locals.stopCrawls().then(() => server.close(() => { store.close(); process.exit(0); })); });
    }
  } catch (error) { store.close(); throw error; }
} catch (error) {
  console.error(`Startup failed: ${(error as Error).message}`);
  process.exitCode = 1;
}
