# API reference

| Method and path | Behavior |
| --- | --- |
| GET /api/health | Application and schema status |
| GET /api/progress | Stage tracking |
| POST /api/scans | Scan {"url":"https://example.com"}; returns 201 and a stored report |
| POST /api/scans/demo | Scan {"example":"issues"}, "accessible", "contrast", "semantics", "keyboard" or "remediation" |
| GET /api/scans?limit=20&offset=0 | Paginated history; limit 1 to 100 |
| GET /api/scans/:id | Saved report or 404 |
| GET /api/scans/:id/export/json | Download the audit with fresh saved human and local-copy records |
| GET /api/scans/:id/export/html | Download a self-contained printable HTML report |
| GET /api/scans/:id/print | Open the printable report inline |
| GET /api/scans/:id/review | Human checklist and saved records; unsaved items default to Not tested |
| PUT /api/scans/:id/review/:checkId | Save one checklist record with its current revision; stale writes return 409 |
| GET /api/scans/:id/copies | Up to 20 recent local copies for this audit |
| POST /api/scans/:id/copies | Create and audit a copy using {"recommendationIds":["saved-recommendation-id"]} |
| GET /api/copies/:id | Saved copy metadata, hashes, diff and offline audit evidence |
| POST /api/copies/:id/undo | Restore offline baseline using {"revision":1}; stale writes return 409 |
| POST /api/copies/:id/rescan | Audit current copy using its latest revision |
| GET /api/copies/:id/html | Download the current local HTML |
| GET /api/copies/:id/patch | Download the baseline-to-applied patch; 422 if over 128 KiB |
| POST /api/crawls | Start {"url":"https://example.com","maxPages":5,"maxDepth":1}; returns 202 and a job ID |
| GET /api/crawls | Latest 20 saved crawls |
| GET /api/crawls/:id | Current or saved status, page audit IDs, failures, limits and exclusions |
| POST /api/crawls/:id/cancel | Request cancellation; returns 202, or 409 if no longer running |

One scan, crawl or local-copy creation/rescan runs at a time; concurrent jobs return 429. Only ports 80/443 are supported for URL scans. Per-page limits: 4 redirects per resource, 40 request attempts, 2 MiB per response, 10 MiB total, 6-second resource inactivity timeout, 30-second scan deadline. A crawl additionally has a 120-second deadline, 200 request attempts and 50 MiB total response budget. Local, private, reserved and mixed public/private DNS results are rejected. Requests connect to validated IPs while preserving the HTTP Host and TLS server name. No remote credentials or cookies are forwarded.

SQLite schema 4 adds crawl records beside scans, human reviews and local copies without rewriting them. Existing schema 1–3 databases migrate on startup; newer unsupported schemas are refused. Review requests accept up to 16 KiB with field limits; other JSON requests retain a 4 KiB limit. Exports use a read transaction, include up to 20 recent local copies with an explicit omitted count, and reject output over 16 MiB without producing a truncated file. Completed crawl pages use these ordinary scan records. On restart, unfinished crawl jobs are marked Interrupted with completed pages preserved; they do not resume automatically. Use one application instance per database.

New audits retain up to 2 MiB of rendered main-document HTML for local copies. Older or oversized audits cannot create a copy; run a new supported audit. Copies exclude scripts, active content and external resources, so comparisons use a separately audited offline baseline. They do not measure improvement on the original website. Each offline job has a 30-second deadline; it never fetches the external site or writes its files. Human checks remain Not tested for each copy.
