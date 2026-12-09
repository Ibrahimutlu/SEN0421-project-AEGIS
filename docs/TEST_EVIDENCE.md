# Test evidence and interpretation

## Ergonomic workspace revision

Current records are in reports/evidence/Ergonomic_Interface/. The Desktop package passed all six bundled gates: type checking, 56 tests, six-fixture UI integration, 14 keyboard/responsive states, the new ergonomics journey and controlled delivery demonstration. The ergonomics gate verifies recommendation-title search, removable filters, recovery from conflicting filters, keyboard activation with focus on the exact recommendation, a continuation link into local copies, the 6/5/6 comparison, reduced motion and square controls at 1440/768/390/320 px. The keyboard regression now moves forward from saved human observations to export, matching the revised document order.

Visual review covered the generated interface and keyboard screenshots, including suggestion navigation, local diffs, human forms, crawl results/cancellation, export, errors, focus and narrow layouts. These are automated Chromium and visual QA results; no human or assistive-technology check was marked performed. Historical evidence and course reports are retained.

## Final interface refresh

The current dark, square-cornered interface is revalidated separately under reports/evidence/Final_Interface/. The source verification and the prepared Desktop package pass TypeScript and the existing 56 tests. The package also runs the six-fixture interface suite, 14-state keyboard/responsive suite and controlled demonstration with its bundled Node.js and Chromium. Documentation screenshots use an in-memory store; summary-card values are checked against the actual fixture report. Desktop/mobile screenshots cover findings, correction, review forms, crawling, exports, focus indicators and table scrolling. Human checks remain unperformed. Historical R05 installation/package records below retain their original scope.

The final manifest snapshots and their report sources retain exact file bytes through .gitattributes, so Git newline conversion does not invalidate their recorded SHA-256 values.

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

## Stitch integration

Current validation is reports/evidence/Stitch_Interface/. All six bundled gates passed; the source UI gate was repeated after final variable-font installation. Four-width ergonomics now verifies dedicated modules, preserved unsaved drafts, mobile Menu/Escape, exact recommendation focus, local correction 6/5/6, reduced motion and the supplied 6px/8px radii. Legacy integration and keyboard journeys explicitly use the public All tools mode. Screenshot review covered both dedicated modules and the combined view. Earlier square-interface evidence remains historical.

## Ambient feedback

Current records are reports/evidence/Ambient_Feedback/. Seven bundled gates passed, including test:feedback. It exercises clean/loaded/scanning/error/recovery states, original-data behavior under filters, bounded glow intensity, pointer hover/press/keyboard exit, touch exclusion and reduced-motion behavior. Synthetic high-load evidence is isolated from user history. UI contrast was checked with fully opaque panel entrance text. No human verification result was changed.

## Finding navigator and drifting feedback

reports/evidence/Finding_Navigator/ records the current seven-gate Desktop result. Added assertions for one visible finding, index/Previous/Next navigation, collapsed raw evidence, mobile selector behavior and automatic accessibility samples at 1440/768/390/320 px. Feedback checks verify actual changing glow transforms, persisted pause, native cursor-only UI and reduced motion, in addition to prior color/error/recovery behavior. No human accessibility result was inferred.
## AEGIS installer delivery

The current delivery records are in reports/evidence/Installer_Delivery/. The eight bundled gates cover type checks, 56 tests, six-fixture UI integration, 14 responsive/keyboard states, modular ergonomics, feedback, onboarding and the controlled demonstration. Help/tour dialogs and the leader card were visually reviewed at desktop/mobile widths. An actual native executable was opened with a fresh isolated profile; the initial workspace, duplicate Help/Tour commands and service shutdown after last-window closure were observed separately from the headless API checks. Installer verification covers install, restart, repeated launch, reinstall, local-copy 6/5/6 behavior and uninstall retaining user data. No fresh-OS, signature-reputation or completed human assistive-technology pass is asserted. The ZIP helper requires matching installer hashes and eight successful gates, excludes course reports and private state, and verifies every ZIP entry and its hash using an independent archive listing.
