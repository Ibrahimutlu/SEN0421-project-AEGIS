# Audit export

Stage 12 exports one saved audit with its current saved human records and local remediation comparisons. This feature works for fixtures, public page audits and completed crawl pages. It does not generate a course progress report, assign team scores or extend an existing report's stage coverage.

## Download or print

1. Run an audit or open a saved audit, including a completed page from a crawl.
2. Save any human checklist edits that should appear. Form drafts are excluded from every export.
3. In **Export this audit**, choose **Download JSON report**, **Download HTML report** or **Open printable report**.
4. The printable option opens a new tab with the same HTML report. Use the browser Print command to print or save as PDF. If the browser blocks the tab, allow it or download the HTML file and open it locally.

Exports include every original finding, regardless of the current interface filters. Each request reads the latest saved records; another view's saved updates are included even if the current form is older. Each file is internally consistent, but separately requested files may reflect later revisions. Audit time and export time are labeled separately in UTC. Existing audit JSON and human records are never rewritten by export.

If checklist data cannot be loaded in the interface, all three export controls are disabled until reload succeeds. If a server-side snapshot fails, an error is shown instead of a file with invented empty records. Missing audits return 404, unsupported formats return 400, oversized output returns 422 and snapshot failures return 500. The existing local Host/origin checks still apply.

## Contents

| Area | JSON | Printable HTML |
| --- | --- | --- |
| Target, ID, audit time, engine and standard | Original saved fields | Labeled metadata |
| Export time and format version | exportInfo | Metadata and footer |
| Rendering/network scope | Full saved evidence | Scope, partial-rendering state and blocked-resource reasons |
| Violations and incomplete checks | Complete original rule/node/check evidence | All original findings, criteria links, selectors, escaped HTML and engine checks |
| Human verification | Current saved checklist with revisions and defaults | Instructions, status, reviewer, environment, saved time, notes and evidence text |
| Contrast, images, keyboard and previews | Full evidence when present | Counts, scope, limits and keyboard review concerns; complete samples remain in JSON |
| Local corrections | Latest 20 copies with metadata, diff and full offline audit results | Offline baseline/applied/current counts and rule IDs, selected edits, hashes, state and limitations |

Human results are saved user assertions. Not tested remains Not tested; a zero-violation scan does not complete a human checklist. Evidence references and observation notes are plain text; they are not fetched or verified. Automated export tests do not establish that a person operated a keyboard or screen reader.

## Local comparison semantics

The original scan and a local copy have different scopes. Copies exclude active content and external resources, so comparisons use their separately audited offline baseline. The report identifies baseline, applied and current versions, their scan times, engine versions, rule counts, review counts, selected edits and hashes. Rule IDs absent or newly present in the applied version are reported without claiming complete conformance or a live-site change.

After undo, historical baseline/applied evidence is preserved. If no fresh rescan exists, the current result explicitly says Not rescanned rather than reusing the applied result. A later rescan includes its actual current findings. Every local copy's human status remains Not tested; its original audit's checklist is not promoted or copied to it.

At most the latest 20 copies are included, ordered by creation time and ID. The total and omitted count are explicit. Older copies are retained in the database. Raw before/after local HTML is excluded from the export; use the workspace's separate HTML downloads. The JSON retains a bounded patch when available and states when the existing 128 KiB patch limit was reached. The original audit's captured rendered HTML remains in JSON for compatibility; it is displayed only as evidence where a finding references it, never executed in printable HTML.

## Safety, size and printing

The server uses one read transaction for the audit, human records and copy metadata. Export adds no tables and does not create or update database records. It does not revisit the audited website, re-run an engine, follow a reference or write source files. Downloads are produced in memory with attachment and no-store headers. The inline view also disables caching.

All HTML evidence and observations are escaped. Only HTTP/HTTPS reference links without credentials become clickable; invalid protocols remain text. Reports contain inline CSS and no scripts, embedded pages, images, external fonts or styles. A restrictive content policy reinforces these limits. Manually following a reference is a separate user action. Legacy audits show unavailable newer evidence instead of fabricated data.

Each encoded output is capped at 16 MiB of UTF-8 bytes. An oversized export fails as a whole rather than silently dropping finding nodes or producing an incomplete file. JSON can be larger than HTML because it preserves supporting samples and the original captured HTML. Copy inclusion limits are independent of this output cap.

Screen styles wrap long text and code on mobile. Print styles target A4, repeat table headers, keep table rows together and add page numbers in browsers supporting page-margin counters. Browser print settings can change pagination, backgrounds, headers and footers; disable additional browser headers/footers when they duplicate the report's numbering. Generated PDF tagging and assistive technology behavior depend on the browser and are not certified by HTML accessibility checks. PDF generation is a browser print option; this stage does not add a server PDF service or course report generator.

## Verification

Six acceptance tests cover current saved records, unchanged audit/copy evidence, offline comparisons, exact undo/rescan states, explicit copy limits, download/inline headers, invalid/missing requests, failed-read rollback, inert hostile HTML/URLs, Unicode and byte limits, and legacy/incomplete records. Interface tests download both formats, exclude unsaved notes, open a printable tab without an opener, check restored-copy results, recover from export failures and verify unavailable-checklist controls. Desktop/mobile automatic checks and screenshots cover both the controls and the report. The print check saves a controlled fixture to A4 PDF for visual inspection; it is test evidence rather than a new course progress report.
