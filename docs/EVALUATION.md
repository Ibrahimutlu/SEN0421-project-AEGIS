# SDS-09 — Instructor evaluation walkthrough

**Project:** Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. **Product:** AEGIS · **Course:** SEN0421. See [project identity](PROJECT_IDENTITY.md).

This guide is the shortest path from the repository to observable project results. Start the application using the README's Windows source instructions, or START.cmd from the separately supplied Desktop package. Open the local address printed by the server.

## 1. Inspect a controlled audit

Under Scan a page, leave Scan source as Example with known issues and choose Start audit. Wait for Audit completed and saved.

Expect five rule groups and five affected elements. The live summary cards repeat the saved automatic totals. Open a finding and inspect its rule, selector, HTML, WCAG reference and correction guidance. The same counts are available in the textual summary for assistive technology.

Use the top navigation or the audit section links to move between findings, improvements, local copies, evidence, human checks and export. Enter 1.4.3 in Rule or criterion: only the contrast finding remains. This search also matches recommendation titles and text. Remove an active filter chip or use Clear filters to restore the complete list. Filters affect the display, not the saved audit or export.

## 2. Compare the corrected example

Choose Corrected example and run another audit. Expect zero selected automatic violations. Both audits appear in Saved audits.

This is a fixture result, not a declaration of full accessibility. Incomplete checks and human judgments remain distinct.

## 3. Demonstrate a reversible local correction

1. Run Remediation preview examples.
2. In Suggested improvements, choose Normalize the declared language tag. The matching finding is filtered, expanded and focused automatically, including when earlier filters would have hidden it. You can also search its title under Rule or criterion.
3. Inspect the existing-language condition and diff. Select Apply this reviewed language-format correction to a local copy.
4. Choose Continue to local copy. Local remediation workspace opens; choose Create local copy. The selection message explains when the action is ready.
5. Compare Offline baseline and Applied copy: six rule groups become five. Download the local HTML or patch if desired.
6. Choose Undo local change, then Rescan local copy. The offline result returns to six.

The comparison uses two isolated offline renderings. It does not overwrite the original audit, source fixture or external website. The supported correction normalizes an existing language declaration; labels, colors, image meaning and semantic decisions remain manual.

## 4. Record an observation without inventing a pass

Open Human verification checklist. Choose a check, leave Result as Not tested, enter a short note and choose Save check. Load another audit, then reopen the saved one: its note remains.

Pass or Fail requires actual performance of the selected check, reviewer/environment information, observations, evidence and explicit confirmation. Automatic results do not complete the checklist. Follow HUMAN_VERIFICATION.md for real keyboard and screen reader sessions.

## 5. Export and verify persistence

Save observations first. Select Download JSON report, Download HTML report or Open printable report. Inspect the original findings, saved human status and current local-copy comparison. Unsaved drafts are excluded.

Stop the application with Ctrl+C, or STOP.cmd in the Desktop package. Restart it and open Saved audits. Original evidence and saved records must still be available. Use one instance per database.

## 6. Optional public scan and crawl

Choose Public web address and enter https://example.com. The application performs a real static public request. Read the resulting scope and any blocked-resource/partial-result information; live counts may differ as the site changes.

For a crawl, expand Limited site crawl and enter a permitted public seed. Choose three maximum page attempts and depth one. Observe page outcomes, limits and the stop reason. Only eligible discovered links in the exact origin are followed; a seed without eligible links may yield only one page. Cancellation and page failures retain completed audits.

As a negative check, use http://127.0.0.1/ as a public-scan destination. It must be rejected. The local application address itself is intentionally not an eligible public target.

The repeatable automated crawl demonstration uses a controlled in-memory graph instead of a changing external site. It produces two completed pages and one failed page while retaining the completed work.

## 7. Repeat automated verification

From the repository root:

```powershell
npm.cmd run verify
npm.cmd run test:ui
npm.cmd run test:regression
npm.cmd run test:ergonomics
npm.cmd run demo:delivery
```

From the supplied Desktop package, RUN-TESTS.cmd runs the equivalent gates with its included runtime.

| Gate | Expected evidence |
| --- | --- |
| verify | TypeScript succeeds; 56 tests pass with zero failures |
| test:ui | Six fixtures plus filters, history, human notes, correction, crawl and export workflows pass |
| test:regression | 14 states; keyboard journeys at 1440/320 px and additional 390/768 px layouts |
| test:ergonomics | Recommendation search, chip removal, recovery from conflicting filters, focused keyboard navigation, local 6/5/6 comparison, reduced motion and square controls at four widths |
| demo:delivery | Fixture counts 5/0; offline counts 6/5/6; crawl outcomes 2 completed / 1 failed |

Generated screenshots/results are in artifacts/ for a source run. The Desktop package also writes logs/verification-result.json and per-step logs. Preserve a failure's output before retrying. Do not change the database to manufacture a pass.

## Find the submission material

- reports/instructor-template/final/: final R05 PDF, editable Word and authoring source.
- Final report section 2: local requirement IDs, priorities and traceability to modules/test groups.
- Final report section 3: context, module composition and information model.
- Final report section 4: quality targets, observed results and WCAG evidence/remaining human work.
- reports/evidence/Final_Interface/: validation of the final dark, square-cornered interface.
- reports/evidence/R05_Final/: preserved final package, installation-boundary, browser and relocation records.
- docs/ARCHITECTURE.md, STANDARDS_MAP.md and LIMITATIONS.md: implementation boundaries and standards interpretation.

The presentation link is pending the user's recording. The final report reserves a Live Demo / Presentation Video Link field for that URL. Historical report scopes and peer-score entries are preserved.

## Modular workspace navigation

New and reopened audits start in Improvements. Select a recommendation to open Findings and its exact remediation. Use Local copy, Evidence, Human checks and Export report in the audit navigation for dedicated modules. All tools restores the combined inspection view. Use New audit to return to source selection; History opens saved audits. At narrow widths, Menu exposes the main navigation; Escape closes it and restores focus. Draft notes and selected corrections survive module switches.

## Navigate findings without traversing the full list

Open Findings. Select a rule in the left index, or use Previous finding/Next finding. On mobile, use Choose a finding. Only the selected detail is displayed; Affected element discloses raw HTML and the failure explanation. The navigation controls remain reachable while reviewing long details. Filters and the selected correction remain available. The moving bottom glow can be paused using Pause glow; its pause preference survives reload. Motion is disabled by the system reduced-motion preference.
