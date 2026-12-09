# Progress reporting and illustrative assessment

## Instructor templates and confirmed responsibilities

The team leader confirmed the existing six-person responsibility allocation for the new instructor-template R01 adaptation and individual midterm answer sheets. This confirms assigned roles only, not code authorship, observed contributions or effort hours. Historical reports keep their original statements about the then-proposed allocation.

The instructor-template adaptation is a separate copy under reports/instructor-template/R01/ and retains R01, release 0.6.0 and stages 1 through 9. It is not a new R02 or a final submission. Preserve the original active R01 files, report sequence and illustrative score ledger. The answer sheets also use that same baseline, introduce explicitly local FR/NFR identifiers and test aliases, and distinguish automated results from pending human validation. Dates and schedules remain omitted. Effort is not measured; do not invent hours or contribution percentages.

At the user's request, shorter versions of the six midterm answer sheets are available under reports/instructor-template/R01_short/, bundled as SDS-09_Six_Midterm_Short_Answers_EN.zip. Each has five pages including the original question prompts and instructor rubric. These concise answers retain the role allocation, four requirements and RTM, two viewpoints and a structural diagram, three quality characteristics with quantitative targets, and two risks with V&V measures. The detailed seven-page originals remain available unchanged.

The instructor's three unmodified templates are retained under reports/templates/. Use IKU_Final_Project_Submission_Template_EN.docx when the user requests the final submission. Development is complete through stage 14, but that does not silently extend the historical R01. A final submission needs its own current evidence and the instructor template's requirements, design, quality, test and standards sections.

## Progress report sequence

Use sequential IDs R01, R02 and so on. At the user's explicit request, the former current report was reassigned as the first report R01. R01 covers stages 1 through 9 in release 0.6.0. Create a new report only when the user requests it; scheduled development does not issue reports or scores.

The active ledger contains R01, R02, R03, R04 and final R05. R01 retains scores 10, 8, 9, 8, 10 and 9 in roster order. R02 records 9 for all six members. R03 records 8, 9, 9, 9, 9 and 10 in roster order. R04 records 9 for every member. All scores are illustrative. Earlier withdrawn drafts and their ledger are archived under reports/archive/before-first-report-reset/ and do not contribute to active totals. The user requested the final report. R05 records 9, 10, 9, 10, 8 and 8 in roster order and closes the series; each member totals 45 across five reports, averaging exactly 9.00.

The matching IKU progress report editions are in reports/instructor-template/progress/ as editable Word files and PDFs. R01 preserves the stage 1–9 baseline. R02 covers the next reporting period, stages 10–12, and leaves regression, packaging and delivery evidence for later reporting. Its percentage is cumulative milestone coverage, not a new assertion about implementation state. All roadmap stages were already implemented and verified independently of these report periods. The original R01, earlier template adaptation, final delivery package and unmodified instructor templates are retained. Evidence for the new editions is in reports/evidence/R02_IKU/. Actual submission dates are left blank.

R03 covers stages 13–14: startup and regression verification, packaging, installation and handoff documentation. It follows the same IKU template and records the work packages, assigned responsibilities, risks and follow-up validation. It does not certify accessibility or claim that real screen reader checks were performed. Existing reports are unchanged. Evidence for R03 is in reports/evidence/R03_IKU/. The assessment series remains open.

R04 follows R03 with fresh revalidation of existing workflows across stages 1–14, requirements and standards review, risk follow-up and integrity checks on the retained delivery archive. It adds no implementation stage or final acceptance claim. TypeScript and all 56 automated tests, the six-fixture interface suite, the 14-state regression suite and the controlled demonstration passed again. Archive checksum and CRC validation is current; fresh installation evidence remains historical in R03. Actual human keyboard and screen reader checks remain pending. R04 uses the same instructor template, omits calendar dates and reporting frequency, and preserves every earlier report and assessment. Evidence is in reports/evidence/R04_IKU/. The series remains open; next report R05.

For the standalone report rendering helper, set REPORT_RENDERER_PATH to the absolute path of render_docx.py. Put PDF tools on PATH, or supply PDF_TOOLS_DIR. This keeps machine-specific installation paths out of the repository.

Each report must record the confirmed stage scope, SDLC activities and their evidence, standards mapping, test results, proposed or verified team responsibilities, limitations and next work. Preserve the instructor's reporting requirement as a note. All report content is English. Team leader: İbrahim Mutlu, 2200005270. The full roster is docs/team.json.

Before describing an individual contribution as completed, obtain evidence such as a commit, review or task record. The current responsibility allocation is confirmed, but it must not be presented as verified authorship.

For an illustrative score entry:

```powershell
node.exe --import tsx scripts/evaluate-team.ts R05
```

On the final report only:

```powershell
node.exe --import tsx scripts/evaluate-team.ts R05 --final
```

The ID is an example; use the next actual sequential ID. Existing IDs return their existing entry without changing the ledger. Do not overwrite historical report files unless the user explicitly requests a revision; preserve a backup and revision record. The active Markdown is the authoring source for the reassigned R01. Earlier prepare-report.py and prepare-report-r02.py templates are historical snapshots preserved in the archive; do not use them to overwrite this report. Adapt the layout and content explicitly for later reports.

Scores are simulations, never measured contribution or instructor grades. Every report totals 54 points across six members, maintaining a team average of 9.00, and each score stays between 8 and 10. Before the final report, cumulative deviations from 9 per report stay between -1 and 1. The final entry cancels those deviations, giving every member an identical final average of 9.00 regardless of the eventual report count. The ledger test verifies this invariant across several series lengths.

R01 final artifacts: reports/SDS-09_Progress_Report_R01.pdf and .docx. The Markdown file is the editable authoring source. Rendered page images in tmp/ are internal QA. Microsoft Word rendered the DOCX to PDF because bundled LibreOffice is unavailable on Windows; the packaged renderer's rasterization and bundled Poppler produced the page images. All five final pages were visually inspected.

The R01 assessment section contains only the descriptive illustrative-assessment heading and a table of member, student ID and score out of 10. The user requested removal of cumulative means because this is the first report. Keep scoring mechanics in the internal ledger documentation, not in the report body.

The user requested removal of the word simulation from the visible R01 heading. Use 5 Illustrative peer assessment; retain the internal illustrative ledger basis and existing score values.

Reports omit calendar dates, creation timestamps and any development or report-generation schedule or frequency. The internal development log and technical request timeouts remain operational records. Distinguish standard editions by their adopted WCAG version without displaying edition years. PDF metadata must not contain creation or modification dates.

The earlier scale conversion and the later first-report reset are both recorded in the ledger revision history. The active R01 totals 54 points. Scores remain illustrative simulations, not measured contributions or instructor grades. The reassignment changes report identity and assessment history; it does not change implemented stages or the scope of the supplied report.

## Earlier R05 portable-package revision

The earlier R05 revision used the supplied IKU final-project template and covered stages 1–14 with the final RTM, context/information diagrams, quality evidence, verification groups, WCAG mapping, deployment and retrospective. That revision's nine-page Word/PDF pair and authoring source used the canonical reports/instructor-template/final/ paths. Its pages were visually inspected. Source template fonts, table patterns and package parts were preserved except the documented content/core/link/diagram additions. Dates and timestamps were omitted. This paragraph records the earlier rendering; it does not prescribe the current revision's page count. Real human accessibility validation remains pending.

The separate Windows x64 Desktop package includes Node.js 24.12, the locked dependency tree, matching Chromium downloads, source, tests, reports, a readable guide and START/STOP/RUN-TESTS command files. Type checks, all 56 tests, the interface suite, 14-state regression and demonstration passed using its bundled runtime. Actual command-file startup/shutdown, fixture scans and history restart passed after relocation to a path containing spaces. No global runtime, npm installation command or browser download was required. Existing installed components were copied; a fresh operating system is not claimed. Existing workspace history is excluded. Evidence is in reports/evidence/R05_Final/.

At the earlier front-matter revision, the user set approximate contribution allocations of 17, 17, 16, 17, 16 and 17 percent in roster order, totaling 100 percent. The demonstration field was renamed Live Demo / Presentation Video Link and temporarily held a pending-link value. The original report was backed up locally; its identity, peer-score ledger and remaining sections were retained. GitHub publication was paused at that report revision; the later installer/source release has since been pushed. The current supplied video and report authorization below supersede the former pending-link state.

## Authorized final R05 revision for release 1.1.0

The synchronized R05 Word, PDF and Markdown now cover release 1.1.0. The final PDF has 11 visually reviewed pages, with working repository and presentation hyperlinks. The original template styles and diagrams are preserved; calendar dates and document date metadata are absent. Content and integrity checks are recorded in reports/evidence/Final_Submission_1_1/manifest.json.

Use **Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform** as the Project Title. Keep **SDS-09** and **SEN0421** on the cover and identify **AEGIS — Accessibility Evaluation and Guided Improvement System** separately as the implemented product. The earlier shortened title must not replace the full original course topic. See [project identity](PROJECT_IDENTITY.md).

The leader has supplied [the project presentation video](https://youtu.be/EoMjeiWhk-k?si=Efl0Lt1uG_5jtEqE) and explicitly requested the final report update. Put that URL in Live Demo / Presentation Video Link. Update Word, PDF and Markdown together at the existing canonical R05 paths under reports/instructor-template/final/. Preserve the retained instructor template and record final-submission validation under reports/evidence/Final_Submission_1_1/.

The current revision must cover the modular interface, exact improvement navigation, single-finding explorer, responsive layouts, bounded and pausable findings glow, native cursor, eight-step tour and help/legal/team information. Explain the per-user Windows installer, bundled runtime/browser, separate retained user data, verified native startup/Help/Tour behavior and portable alternative. Keep the recorded 56 tests, eight verification gates, six fixtures and 5/0 plus 6/5/6 outcomes traceable to reports/evidence/Installer_Delivery/. Do not convert same-machine installation evidence into a fresh-operating-system claim or mark pending human assistive-technology checks as passed.

Record the leader-confirmed broader planning, integration, release and instructor-delivery responsibility separately from measured effort. Preserve the existing approximate contribution allocations and illustrative score ledger unless the user explicitly authorizes changes. The instructor delivery ZIP remains report-free; the final report is supplied separately. Repository publication must be verified by the task completing the report rather than assumed by this policy document.
