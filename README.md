# SDS-09 Accessibility Audit and Remediation Platform

Course: SEN0421. Primary target: WCAG 2.1 Level AA, including Level A.

## Start

Open Start.cmd, then visit http://127.0.0.1:4210.

```powershell
npm.cmd ci
npm.cmd run setup
npm.cmd start
```

Requires Node.js 24.12 or newer. Chromium is downloaded during setup. No API key or cloud account is required. The server listens only on 127.0.0.1. PORT can override 4210. SDS09_DB_PATH can override data/scans.sqlite.

## Implemented through stage 14

- Public HTTP/HTTPS page audits with validated and pinned destination IPs, redirect checks and restricted resource loading.
- Six controlled fixtures: known issues, a corrected page, contrast boundary cases, name/ARIA defects, keyboard behavior and remediation previews.
- Violation and needs-review findings; impact, rule/criterion and element filters; WCAG links and HTML evidence.
- SQLite history that persists across restarts, paginated listing and saved report retrieval.
- Contrast samples with colors, exact ratios, normal/large text thresholds and uncertain-background review states.
- Rule-specific explanations for accessible names, form labels, ARIA roles/structure and state/property problems.
- Image context evidence with declared alternatives and a separate human-review status; no generated descriptions or automatic decorative/informative classification.
- Observed Tab and Shift+Tab order, sampled focus styles and visibility, and possible-trap evidence with explicit review requirements and traversal limits.
- A saved human verification checklist with Not tested/Pass/Fail states, reviewer, environment, observations and evidence references. All checks begin untested; completed records require an explicit performed confirmation.
- Context-specific remediation recommendations and code diffs, with mechanical candidates distinguished from human decisions. All previews remain Not applied; meanings, names and states are not guessed.
- User-selected language-format corrections in separate offline local copies, with before/after audits, SHA-256 hashes, an HTML download, a bounded patch, undo and rescan. Saved copies survive restart.
- Limited same-origin crawling with page/depth controls, URL deduplication, cancellation, partial-failure results and separately saved page audits. Crawl records and completed pages survive restart.
- JSON and self-contained printable HTML audit exports with findings, saved human records and offline local-copy comparisons; English interface, documentation and reports.
- A source archive with a lockfile and hashes, an isolated installation verifier, startup failure tests and keyboard/responsive regression checks.
- A course delivery package with user guide, architecture, standards mapping, acceptance evidence, controlled demonstration and technical course report.

URL mode renders static HTML/CSS. Site scripts, frames, service workers and signed-in states are excluded. A blocked resource is recorded and the result is labeled partial. Complex color effects require manual review. Automated results do not establish full WCAG conformance.

## Verify

```powershell
npm.cmd run verify
npm.cmd run test:ui
npm.cmd run test:regression
npm.cmd run demo
npm.cmd run demo:delivery
npm.cmd run progress
node.exe --import tsx scripts/verify-public-url.ts
```

The last command performs an optional live scan of example.com. Core tests use controlled transport fixtures. UI checks cover filters, history, export, contrast, semantic explanations, image context, keyboard traversal evidence, human review editing and validation, remediation diffs and decision classes, local copy selection/undo/rescan/downloads, limited crawls, cancellation and saved page audits, saved and legacy records, keyboard entry and desktop/mobile accessibility. These automated checks do not perform a human screen reader test.

Open a saved audit and expand **Human verification checklist** to record checks. See [the human verification guide](docs/HUMAN_VERIFICATION.md) for scope, test preparation and saving evidence. Reviews are kept per audit; a new audit starts untested.

Expand **Remediation** inside a finding to inspect a recommendation, its conditions and code diff. See [the remediation guide](docs/REMEDIATION.md). For a supported, reviewed language-format correction, select its checkbox and expand **Local remediation workspace** to create a copy. See [the local copy guide](docs/LOCAL_REMEDIATION.md) for downloads, undo, rescans and offline limits. Names, labels, image descriptions, roles, states and colors remain human decisions.

Expand **Limited site crawl**, enter the canonical seed address, choose 1–10 page attempts and depth 0–2, then start. Results show each completed page, failure and stop reason. **Cancel site crawl** preserves completed audits. See [the crawling guide](docs/CRAWLING.md) for exact origin, discovery and resource boundaries. Redirects to another scheme, hostname or port are rejected; enter the final site's address explicitly if needed.

Use **Export this audit** to download JSON or HTML, or open a printable report in a new tab. The export reads the original audit and current saved human/local-copy records together; unsaved form edits are excluded. HTML includes all original findings and human records, plus local before/after/current comparisons. JSON retains the complete supporting evidence. Use the browser Print command for paper or PDF. See [the export guide](docs/AUDIT_EXPORT.md).

## API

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

## Project records

Start with [the user guide](docs/USER_GUIDE.md). The course handoff is described in [DELIVERY.md](docs/DELIVERY.md), with [architecture](docs/ARCHITECTURE.md), [standards mapping](docs/STANDARDS_MAP.md), [test evidence](docs/TEST_EVIDENCE.md), [demonstration](docs/DEMO.md) and [limitations](docs/LIMITATIONS.md). The technical course report covers the delivered system; the existing R01 retains its original stage 1-9 progress coverage and assessment.

See [the source release guide](docs/RELEASE.md) for archive creation, clean-install verification, upgrades and startup failures. [Regression verification](docs/REGRESSION.md) describes the automated keyboard and responsive gate. Build with npm.cmd run release:package and verify the extracted archive with npm.cmd run release:verify. Course reports remain separate from this application archive.

- docs/ROADMAP.md: stages and acceptance criteria.
- docs/progress.json: machine-readable completion state.
- docs/DAILY_LOG.md: completed work and verification evidence.
- docs/SCOPE.md: scope and standards mapping.
- docs/team.json: team roster and proposed responsibility allocation.
- docs/assessment-ledger.json: simulated assessment history and balancing state.
- reports/: English course progress reports.
- artifacts/: generated scan evidence and screenshots, excluded from Git.
- data/: local SQLite history, excluded from Git.

The daily development plan ends after all 14 stages and the delivery review pass. Further implementation or another progress report begins with a new user instruction. Machine-readable completion remains in docs/progress.json.

The original project brief is C:\Users\ibrah\Desktop\Yönerge.txt and was not changed. Its deliverables section is blank; the roadmap defines the implementation scope used here.
