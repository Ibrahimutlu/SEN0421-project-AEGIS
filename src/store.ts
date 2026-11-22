import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { AuditReport, UrlReport } from './scanner.js';
import { buildReview, validateReview, ReviewError, type SavedReview } from './human-review.js';
import { CopyError, type LocalCopy } from './local-copy.js';
import type { Crawl } from './crawler.js';

export type StoredReport = AuditReport | UrlReport;
export const schemaVersion = 4;

export class ReportStore {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    try {
      const version = this.db.prepare('PRAGMA user_version').get() as { user_version: number };
      if (version.user_version > schemaVersion) throw new Error('The database schema is newer than this application.');
      this.db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
      if (version.user_version === 0) this.db.exec(`
        BEGIN;
        CREATE TABLE scans (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, target TEXT NOT NULL,
          violations INTEGER NOT NULL, affected_nodes INTEGER NOT NULL, needs_review INTEGER NOT NULL,
          report_json TEXT NOT NULL CHECK(json_valid(report_json)));
        CREATE INDEX scans_created ON scans(created_at DESC, id DESC);
        PRAGMA user_version = 1;
        COMMIT;
      `);
      if (version.user_version < 2) this.db.exec(`
        BEGIN IMMEDIATE;
        CREATE TABLE human_reviews (
          scan_id TEXT NOT NULL REFERENCES scans(id), check_id TEXT NOT NULL,
          revision INTEGER NOT NULL CHECK(revision > 0), record_json TEXT NOT NULL CHECK(json_valid(record_json)),
          PRIMARY KEY (scan_id, check_id)
        );
        PRAGMA user_version = 2;
        COMMIT;
      `);
      if (version.user_version < 3) this.db.exec(`
        BEGIN IMMEDIATE;
        CREATE TABLE local_copies (id TEXT PRIMARY KEY, scan_id TEXT NOT NULL REFERENCES scans(id),
          created_at TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision > 0),
          copy_json TEXT NOT NULL CHECK(json_valid(copy_json)));
        CREATE INDEX copies_scan_created ON local_copies(scan_id, created_at DESC);
        PRAGMA user_version = 3;
        COMMIT;
      `);
      if (version.user_version < 4) this.db.exec(`
        BEGIN IMMEDIATE;
        CREATE TABLE crawls (id TEXT PRIMARY KEY, created_at TEXT NOT NULL,
          crawl_json TEXT NOT NULL CHECK(json_valid(crawl_json)));
        CREATE INDEX crawls_created ON crawls(created_at DESC, id DESC);
        PRAGMA user_version = 4;
        COMMIT;
      `);
    } catch (error) { this.db.close(); throw error; }
  }
  save(report: StoredReport) {
    this.db.prepare('INSERT INTO scans VALUES (?, ?, ?, ?, ?, ?, ?)').run(report.id, report.createdAt,
      report.target, report.summary.violationRules, report.summary.affectedNodes, report.summary.needsReview, JSON.stringify(report));
  }
  list(limit = 20, offset = 0) {
    const items = this.db.prepare(`SELECT id, created_at AS createdAt, target, violations,
      affected_nodes AS affectedNodes, needs_review AS needsReview FROM scans ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(limit, offset);
    const count = this.db.prepare('SELECT COUNT(*) AS count FROM scans').get() as { count: number };
    return { items, total: count.count, limit, offset };
  }
  get(id: string): StoredReport | null {
    const row = this.db.prepare('SELECT report_json FROM scans WHERE id = ?').get(id) as { report_json: string } | undefined;
    return row ? JSON.parse(row.report_json) : null;
  }
  getReview(id: string) {
    if (!this.db.prepare('SELECT 1 FROM scans WHERE id = ?').get(id)) return null;
    const rows = this.db.prepare('SELECT check_id AS checkId, record_json AS json FROM human_reviews WHERE scan_id = ?').all(id) as { checkId: string; json: string }[];
    return buildReview(id, rows.map(row => ({ checkId: row.checkId, record: JSON.parse(row.json) })) as SavedReview[]);
  }
  exportSnapshot(id: string) {
    this.db.exec('BEGIN DEFERRED;');
    try {
      const report = this.get(id);
      if (!report) { this.db.exec('COMMIT;'); return null; }
      const humanReview = this.getReview(id)!;
      const total = this.db.prepare('SELECT COUNT(*) AS count FROM local_copies WHERE scan_id = ?').get(id) as { count: number };
      const rows = this.db.prepare(`SELECT json_remove(copy_json, '$.beforeHtml', '$.afterHtml') AS json, revision
        FROM local_copies WHERE scan_id = ? ORDER BY created_at DESC, id DESC LIMIT 20`).all(id) as { json: string; revision: number }[];
      const copies = rows.map(row => {
        const copy: Omit<LocalCopy, 'beforeHtml' | 'afterHtml'> = JSON.parse(row.json);
        return { ...copy, revision: row.revision, currentHash: copy.state === 'applied' ? copy.afterHash : copy.beforeHash };
      });
      this.db.exec('COMMIT;');
      return { report, humanReview, copies, totalCopies: total.count };
    } catch (error) { this.db.exec('ROLLBACK;'); throw error; }
  }
  saveReview(id: string, checkId: string, input: unknown) {
    const value = validateReview(checkId, input);
    if (!this.db.prepare('SELECT 1 FROM scans WHERE id = ?').get(id)) throw new ReviewError('Scan not found.', 404);
    const record = { ...value, revision: value.revision + 1, updatedAt: new Date().toISOString() };
    const result = value.revision === 0
      ? this.db.prepare('INSERT INTO human_reviews VALUES (?, ?, ?, ?) ON CONFLICT(scan_id, check_id) DO NOTHING').run(id, checkId, record.revision, JSON.stringify(record))
      : this.db.prepare('UPDATE human_reviews SET revision = ?, record_json = ? WHERE scan_id = ? AND check_id = ? AND revision = ?').run(record.revision, JSON.stringify(record), id, checkId, value.revision);
    if (!result.changes) throw new ReviewError('This check changed in another view. Reload the saved checklist before saving again. Your unsaved text is still in the form.', 409);
    return this.getReview(id)!;
  }
  saveCopy(copy: LocalCopy) {
    this.db.prepare('INSERT INTO local_copies VALUES (?, ?, ?, ?, ?)').run(copy.id, copy.scanId, copy.createdAt, copy.revision, JSON.stringify(copy));
  }
  getCopy(id: string): LocalCopy | null {
    const row = this.db.prepare('SELECT copy_json AS json, revision FROM local_copies WHERE id = ?').get(id) as { json: string; revision: number } | undefined;
    return row ? { ...JSON.parse(row.json), revision: row.revision } : null;
  }
  listCopies(scanId: string) {
    const rows = this.db.prepare('SELECT id FROM local_copies WHERE scan_id = ? ORDER BY created_at DESC, id DESC LIMIT 20').all(scanId) as { id: string }[];
    return rows.map(row => {
      const copy = this.getCopy(row.id)!;
      return { id: copy.id, state: copy.state, revision: copy.revision, createdAt: copy.createdAt };
    });
  }
  updateCopy(copy: LocalCopy, revision: number) {
    const updated = { ...copy, revision: revision + 1 };
    const result = this.db.prepare('UPDATE local_copies SET revision = ?, copy_json = ? WHERE id = ? AND revision = ?').run(updated.revision, JSON.stringify(updated), copy.id, revision);
    if (!result.changes) throw new CopyError('The local copy changed in another view. Reload saved copies and try again.', 409);
    return updated;
  }
  saveCrawl(crawl: Crawl) {
    this.db.prepare('INSERT INTO crawls VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET crawl_json = excluded.crawl_json').run(crawl.id, crawl.createdAt, JSON.stringify(crawl));
  }
  getCrawl(id: string): Crawl | null {
    const row = this.db.prepare('SELECT crawl_json AS json FROM crawls WHERE id = ?').get(id) as { json: string } | undefined;
    return row ? JSON.parse(row.json) : null;
  }
  listCrawls() {
    const rows = this.db.prepare('SELECT crawl_json AS json FROM crawls ORDER BY created_at DESC, id DESC LIMIT 20').all() as { json: string }[];
    return rows.map(row => {
      const item: Crawl = JSON.parse(row.json);
      return { id: item.id, createdAt: item.createdAt, seed: item.seed, state: item.state, completed: item.pages.filter(page => page.state === 'completed').length };
    });
  }
  recoverCrawls() {
    const rows = this.db.prepare("SELECT crawl_json AS json FROM crawls WHERE json_extract(crawl_json, '$.state') IN ('running','cancelling')").all() as { json: string }[];
    for (const row of rows) {
      const crawl: Crawl = JSON.parse(row.json);
      crawl.state = 'interrupted'; crawl.stopReason = 'interrupted'; crawl.partial = true; crawl.updatedAt = new Date().toISOString();
      crawl.error = 'The previous application session ended. Completed page audits were preserved; start a new crawl to continue.';
      for (const page of crawl.pages) if (page.state === 'running') { page.state = 'cancelled'; page.error = 'Interrupted before a completed audit was saved.'; }
      this.saveCrawl(crawl);
    }
  }
  close() { this.db.close(); }
}
