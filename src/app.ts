import express from 'express';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { auditHtml, auditUrl } from './scanner.js';
import { ScanError, parseTarget } from './network.js';
import { ReportStore, schemaVersion } from './store.js';
import { ReviewError } from './human-review.js';
import { CopyError, createLocalCopy, rescanLocalCopy, copyDetails, copyRevision, copyPolicy, type LocalCopy } from './local-copy.js';
import { createCrawl, runCrawl } from './crawler.js';
import { buildAuditExport, encodeAuditExport, exportPolicy, ExportError } from './audit-export.js';

export function createApp(options: { store?: ReportStore; runUrl?: typeof auditUrl; runHtml?: typeof auditHtml } = {}) {
  const app = express();
  const store = options.store ?? new ReportStore(':memory:');
  app.locals.store = store;
  store.recoverCrawls();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(req.hostname)) {
      res.status(403).json({ error: 'This application only accepts local requests.' }); return;
    }
    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}`) {
      res.status(403).json({ error: 'Cross-origin requests are not allowed.' }); return;
    }
    next();
  });
  app.use('/api/scans/:id/review', express.json({ limit: '16kb' }));
  app.use(express.json({ limit: '4kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', project: 'SDS-09', schemaVersion }));
  app.get('/api/progress', async (_req, res) => res.json(JSON.parse(await readFile(new URL('../docs/progress.json', import.meta.url), 'utf8'))));
  app.get('/api/scans', (req, res) => {
    const limit = Number(req.query.limit ?? 20), offset = Number(req.query.offset ?? 0);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) {
      res.status(400).json({ error: 'Use a limit from 1 to 100 and a non-negative offset.' }); return;
    }
    res.json(store.list(limit, offset));
  });
  app.get('/api/scans/:id', (req, res) => {
    const report = store.get(req.params.id);
    if (!report) { res.status(404).json({ error: 'Scan not found.' }); return; }
    res.json(report);
  });
  const exportAudit = (inline: boolean) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
    try {
      const format = inline ? 'html' : String(req.params.format);
      if (!['json', 'html'].includes(format)) throw new ExportError('Choose json or html export.');
      const report = buildAuditExport(store, String(req.params.id)), body = encodeAuditExport(report, format);
      const filename = `sds09-${report.id.replace(/[^a-z0-9_-]/gi, '_').slice(0, 80)}.${format}`;
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Security-Policy', `${exportPolicy}; frame-ancestors 'none'`);
      if (inline) res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      else res.attachment(filename);
      res.type(format === 'json' ? 'application/json' : 'text/html').send(body);
    } catch (error) { next(error instanceof ExportError ? error : new ExportError('Saved audit records could not be exported. Reload the audit and retry.', 500)); }
  };
  app.get('/api/scans/:id/export/:format', exportAudit(false));
  app.get('/api/scans/:id/print', exportAudit(true));
  app.get('/api/scans/:id/review', (req, res) => {
    const review = store.getReview(req.params.id);
    if (!review) { res.status(404).json({ error: 'Scan not found.' }); return; }
    res.json(review);
  });
  app.put('/api/scans/:id/review/:checkId', (req, res, next) => {
    try { res.json(store.saveReview(req.params.id, req.params.checkId, req.body)); }
    catch (error) {
      if (error instanceof ReviewError) res.status(error.status).json({ error: error.message });
      else next(error);
    }
  });
  let scanning = false;
  const activeCrawls = new Map<string, { controller: AbortController; done: Promise<unknown> }>();
  app.locals.stopCrawls = async () => {
    for (const job of activeCrawls.values()) job.controller.abort();
    await Promise.allSettled([...activeCrawls.values()].map(job => job.done));
  };
  app.get('/api/crawls', (_req, res) => res.json({ items: store.listCrawls(), limit: 20 }));
  app.get('/api/crawls/:id', (req, res) => {
    const crawl = store.getCrawl(req.params.id);
    if (!crawl) { res.status(404).json({ error: 'Crawl not found.' }); return; }
    res.json(crawl);
  });
  app.post('/api/crawls', (req, res, next) => {
    try {
      if (scanning) { res.status(429).json({ error: 'Wait for the current scan, crawl or local-copy operation to finish.' }); return; }
      const crawl = createCrawl(req.body); store.saveCrawl(crawl);
      const controller = new AbortController(); scanning = true;
      const done = Promise.resolve().then(() => runCrawl(crawl, { signal: controller.signal, scan: options.runUrl,
        onUpdate: value => store.saveCrawl(value), onReport: report => store.save(report) }))
        .catch(error => {
          console.error(error); crawl.state = 'failed'; crawl.partial = true; crawl.error = 'The crawl could not be saved. Check the server log.';
          store.saveCrawl(crawl);
        }).finally(() => { activeCrawls.delete(crawl.id); scanning = false; });
      activeCrawls.set(crawl.id, { controller, done });
      res.status(202).json(crawl);
    } catch (error) { next(error); }
  });
  app.post('/api/crawls/:id/cancel', (req, res) => {
    const crawl = store.getCrawl(req.params.id), job = activeCrawls.get(req.params.id);
    if (!crawl) { res.status(404).json({ error: 'Crawl not found.' }); return; }
    if (!job) { res.status(409).json({ error: 'This crawl is no longer running.' }); return; }
    crawl.state = 'cancelling'; store.saveCrawl(crawl); job.controller.abort(); res.status(202).json(crawl);
  });
  const copyJob = (operation: (req: express.Request, signal: AbortSignal) => Promise<LocalCopy>, status = 200) => async (req: express.Request, res: express.Response) => {
    if (scanning) { res.status(429).json({ error: 'Wait for the current scan or local-copy operation to finish.' }); return; }
    scanning = true;
    const controller = new AbortController();
    const disconnected = () => { if (!res.writableEnded) controller.abort(); };
    res.on('close', disconnected);
    try { res.status(status).json(copyDetails(await operation(req, controller.signal))); }
    catch (error) {
      if (!(error instanceof CopyError)) console.error(error);
      res.status(error instanceof CopyError ? error.status : 500).json({ error: error instanceof CopyError ? error.message : 'The local-copy operation could not be completed.' });
    } finally { res.off('close', disconnected); scanning = false; }
  };
  const requireCopy = (id: string) => {
    const copy = store.getCopy(id);
    if (!copy) throw new CopyError('Local copy not found.', 404);
    return copy;
  };
  app.get('/api/scans/:id/copies', (req, res) => {
    if (!store.get(req.params.id)) { res.status(404).json({ error: 'Scan not found.' }); return; }
    res.json({ items: store.listCopies(req.params.id), limit: 20 });
  });
  app.post('/api/scans/:id/copies', copyJob(async (req, signal) => {
    const report = store.get(String(req.params.id));
    if (!report) throw new CopyError('Scan not found.', 404);
    const copy = await createLocalCopy(report, req.body, signal); store.saveCopy(copy); return copy;
  }, 201));
  app.get('/api/copies/:id', (req, res, next) => {
    try { res.json(copyDetails(requireCopy(req.params.id))); } catch (error) { next(error); }
  });
  app.post('/api/copies/:id/undo', (req, res, next) => {
    try {
      const copy = requireCopy(req.params.id), revision = copyRevision(req.body);
      if (copy.state !== 'applied') throw new CopyError('This local copy is already restored to its baseline.', 409);
      res.json(copyDetails(store.updateCopy({ ...copy, state: 'undone', currentReport: null }, revision)));
    } catch (error) { next(error); }
  });
  app.post('/api/copies/:id/rescan', copyJob(async (req, signal) => {
    const copy = requireCopy(String(req.params.id)), revision = copyRevision(req.body);
    if (copy.revision !== revision) throw new CopyError('Reload the changed local copy before rescanning.', 409);
    const currentReport = await rescanLocalCopy(copy, signal);
    return store.updateCopy({ ...copy, currentReport }, revision);
  }));
  app.get('/api/copies/:id/:artifact', (req, res, next) => {
    try {
      if (!['html', 'patch'].includes(req.params.artifact)) throw new CopyError('Local artifact not found.', 404);
      const copy = requireCopy(req.params.id);
      if (req.params.artifact === 'patch') {
        if (copy.diff === null) throw new CopyError('The patch exceeded its display/download limit. Inspect the full HTML copies.', 422);
        res.attachment(`local-${copy.id}.diff`).type('text/plain').send(copy.diff);
      } else {
        res.setHeader('Content-Security-Policy', `sandbox; ${copyPolicy}`);
        res.attachment(`local-${copy.id}-${copy.state}.html`).type('text/html').send(copy.state === 'applied' ? copy.afterHtml : copy.beforeHtml);
      }
    } catch (error) { next(error); }
  });
  app.post(['/api/scans/demo', '/api/scans'], async (req, res) => {
    const demo = req.path.endsWith('/demo');
    if (demo ? !['issues', 'accessible', 'contrast', 'semantics', 'keyboard', 'remediation'].includes(req.body?.example) : typeof req.body?.url !== 'string') {
      res.status(400).json({ error: demo ? 'Choose a valid example.' : 'A URL string is required.' }); return;
    }
    try { if (!demo) parseTarget(req.body.url); }
    catch (error) { res.status(400).json({ error: (error as Error).message }); return; }
    if (scanning) { res.status(429).json({ error: 'Wait for the current scan to finish.' }); return; }
    scanning = true;
    const controller = new AbortController();
    const disconnected = () => { if (!res.writableEnded) controller.abort(); };
    res.on('close', disconnected);
    try {
      const report = demo
        ? await (options.runHtml ?? auditHtml)(await readFile(new URL(`../fixtures/${req.body.example}.html`, import.meta.url), 'utf8'), `fixture:${req.body.example}`)
        : await (options.runUrl ?? auditUrl)(req.body.url, { signal: controller.signal });
      store.save(report);
      res.status(201).json(report);
    } catch (error) {
      if (!(error instanceof ScanError)) console.error(error);
      res.status(error instanceof ScanError ? error.status : 500).json({ error: error instanceof ScanError ? error.message : 'The scan could not be completed. Check the server log.' });
    } finally {
      res.off('close', disconnected);
      scanning = false;
    }
  });
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
  app.use((error: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(error.status ?? 500).json({ error: error instanceof CopyError || error instanceof ScanError || error instanceof ExportError ? error.message : error.status === 413 ? 'The request body is too large.' : 'Invalid request.' });
  });
  return app;
}
