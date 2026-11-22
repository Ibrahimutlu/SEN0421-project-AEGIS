# Test evidence and interpretation

The verification suite contains 56 automated tests. The delivery includes the actual type-check/test log, installation result, UI log, keyboard regression observations and controlled demonstration result. Inspect exit codes and archive hashes in the machine records; a filename alone does not establish success.

| Evidence | What it establishes |
| --- | --- |
| verify.log | TypeScript and 56 tests: network negatives, findings, contrast, semantics, keyboard, persistence, human records, local copies, crawl, export and startup. |
| installation/result.json | Checksums, fresh extraction, npm ci, browser setup and full verification steps; explicit cache paths and exit codes. |
| installation/ui.log | Six-fixture integration, history, filters, human drafts/conflicts, local-copy workflow, crawl/cancellation and exports/print. |
| regression/result.json | Four viewport widths and 14 application states, actual keyboard input, computed focus indicators, incomplete rules, overflow and page errors. |
| demonstration/result.json | Controlled 5/0 issue/corrected counts; 6/5/6 offline baseline/applied/restored counts; two saved crawl pages and one failed page. |
| manifest.json | Delivered file sizes and SHA-256 values; the ZIP has a separate checksum. |

## Negative and persistence evidence

Tests reject private/reserved/mixed DNS, rebound redirects and unpinned requests. They retain byte/request/deadline limits, cancellation and concurrency. Migration tests preserve original JSON, human notes and local-copy/crawl records across restart, reject newer schemas and roll back failures. Stale review/copy revisions cannot overwrite later edits. Offline-copy tests block active content and external resource requests. Export tests treat hostile evidence as text, preserve incomplete checks, use consistent saved records and reject oversized output.

Startup tests use real child processes and temporary databases. They cover invalid ports before database creation, occupied-port cleanup, unusable/newer storage, missing Chromium, repeated failed scans without false records and saved history after restart. Test files run at concurrency four; grouped startup cases have independent exit deadlines. These test budgets are separate from unchanged production scan limits.

## Installation qualification

The successful installation uses a new application folder and new node_modules constructed by npm ci. Existing matching browser and npm download caches can be reused and are explicitly recorded. An earlier empty-cache npm installation downloaded 85 packages successfully; its separate browser download was interrupted after slow progress. That failed attempt remains in the evidence. Successful cold-browser download, fresh operating-system installation and non-Windows behavior are not claimed.

## Accessibility qualification

The interface checks use axe WCAG 2.1 A/AA rules and actual automated keyboard input. Tested layouts are 320, 390, 768 and 1440 CSS pixels. Screenshot review and computed focus styles support application QA; incomplete contrast signals remain review items. Zero automatic violations applies only to the sampled states. Human keyboard usability, NVDA/VoiceOver sessions and PDF accessibility certification remain unperformed. No demonstration record changes a human check to Pass or Fail.

Audit evidence may retain actual audit times and engine versions for reproducibility. The technical course report omits calendar dates and report schedules. The R01 progress report and its original evidence are preserved separately and are not silently extended to later stages.
