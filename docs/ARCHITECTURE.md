# Architecture and data boundaries

## Interface presentation

The final workspace uses local CSS, system fonts, terminal-style headings and square-cornered controls. No external font service or visual library is required. The three summary cards display the current saved report's violation, affected-element and needs-review totals; a textual summary retains the same information for assistive technology. Impact colors supplement the finding's existing text labels. Presentation changes do not alter scan policies, storage, manual results or local-copy boundaries.

## Request flow

```mermaid
flowchart TD
  UI[Local English interface] --> API[Express API on localhost]
  API --> SLOT[One scan / crawl / copy job]
  SLOT --> LOAD[Validated DNS and pinned HTTP transport]
  LOAD --> STATIC[Restricted static Chromium context]
  STATIC --> AUDIT[axe / contrast / semantics / keyboard / previews]
  AUDIT --> DB[(SQLite schema 4)]
  API --> REVIEW[Explicit human observations and revisions]
  REVIEW --> DB
  SLOT --> COPY[Isolated offline copy / undo / rescan]
  COPY --> DB
  DB --> SNAPSHOT[Read transaction]
  SNAPSHOT --> EXPORT[JSON / static printable HTML]
```

The browser interface uses same-origin requests. The server binds to 127.0.0.1 and rejects unexpected Host and Origin values. A shared job slot rejects competing work with 429. Crawl work runs in the background with saved updates; disconnect cancellation protects single URL/copy jobs. Graceful shutdown cancels active crawls before closing storage.

## Modules

| Module | Responsibility |
| --- | --- |
| src/app.ts, src/server.ts | Local API, input boundaries, job coordination, startup/shutdown. |
| src/network.ts | Public-only DNS validation, pinned socket, redirects and budgets. |
| src/scanner.ts | Static loading, engine execution and preserved evidence. |
| src/contrast.ts, src/semantic-guidance.ts, src/keyboard.ts | Bounded supporting observations with manual-review limits. |
| src/remediation.ts, src/local-copy.ts | Contextual previews and a selected deterministic correction in an isolated local copy. |
| src/crawler.ts | Same-origin breadth-first sampling, deduplication, limits, cancellation and partial results. |
| src/store.ts, src/human-review.ts | Additive persistence, human-record validation and conditional revisions. |
| src/audit-export.ts | Consistent saved snapshot, escaped HTML, output limits and current local comparisons. |
| public/ | Accessible controls, filters, drafts, history, job state and downloads. |

## Storage and consistency

| Schema addition | Persistent records | Protection |
| --- | --- | --- |
| 1 | scans | Original report JSON and indexed history. |
| 2 | human_reviews | Per-audit/check record; stale revisions return 409. |
| 3 | local_copies | Separate baseline/applied HTML and hashes, selected edit, diff and audit results. |
| 4 | crawls | Job state, limits, page outcomes, saved audit IDs and stop reasons. |

Migrations are transactional and additive; a newer unsupported schema is refused. Export reads original audit, saved checklist and latest 20 copies in one transaction. Undo restores baseline bytes and clears current evidence until rescan. Original scan JSON remains immutable. This is a single-instance local application, not a cross-process job service. Review records preserve only the latest saved revision, not a complete edit history.

## Resource and trust limits

Every allowed URL request and redirect is resolved and pinned; mixed DNS answers and non-public addresses fail closed. The loader never continues an untrusted browser request directly. It preserves Host/TLS names while excluding remote credentials and cookies. Static CSP, service-worker blocking and resource restrictions remain active.

Per page: ports 80/443, four redirects per resource, 40 requests, 2 MiB response, 10 MiB total, six-second inactivity timeout and 30-second scan deadline. Per crawl: 1-10 page attempts, depth 0-2, 200 links sampled per page, 1,000 candidates, 200 requests, 50 MiB and 120 seconds. Local copies: 2 MiB HTML per version, 128 KiB displayed/downloaded patch and 30-second job deadline. Each export is capped at 16 MiB.

Local-copy rendering permits only the supplied document; all other requests are aborted. Author scripts, active content and external resources are removed/restricted. Export HTML escapes evidence, validates reference-link protocols and loads no scripts or external assets. These are local application safeguards; external deployment would need a separate design and security review.
