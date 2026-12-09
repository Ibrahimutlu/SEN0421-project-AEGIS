# SDS-09 Final Project Submission R05

ISTANBUL KÜLTÜR UNIVERSITY • FACULTY OF ENGINEERINGSOFTWARE DEVELOPMENT WITH STANDARDSFINAL PROJECT SUBMISSION AND STANDARDS EVIDENCE

| Field | Value |
| --- | --- |
| Project Title: | Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform |
| Group Number: | SDS-09; SEN0421; R05; release 1.1.0; AEGIS. |
| Applied Core Standards: | WCAG 2.1 A/AA; ISO/IEC 12207 and 25010; IEEE 29148, 1016 and 1012 as reporting frameworks |
| Source Code Repository (GitHub/GitLab): | https://github.com/Ibrahimutlu/SEN0421-project-AEGIS |
| Live Demo / Presentation Video Link: | https://youtu.be/EoMjeiWhk-k?si=Efl0Lt1uG_5jtEqE |

## Project Team and Statement of Responsibility

| Student ID | Full Name | Primary Role in Project | Responsible Standard / Module | Contribution (%) |
| --- | --- | --- | --- | --- |
| 2500002908 | Emre Men | Requirements and standards traceability | Scope and WCAG traceability | 17% |
| 2200005270 | İbrahim Mutlu | Team leader; planning, integration and release | Cross-module delivery and lifecycle review | 17% |
| 2300006148 | Alper Özkan | URL scanner and request policy | Public-only network and scanner | 16% |
| 2300008057 | Gökhan Seçkin | Findings interface and accessibility | Findings and keyboard interface | 17% |
| 2400005708 | Erdinç Karagülle | Persistence schema and history API | SQLite history and review revisions | 16% |
| 2400005048 | Göktuğ Dal | Contrast analysis and regression testing | Contrast and regression evidence | 17% |

Shares are approximate team allocations, not measured effort. Leadership responsibilities are explained in Section 1.1.

## Document Revision History

| Report | Scope | Responsible Team | Changes and Evidence |
| --- | --- | --- | --- |
| R01 | Stages 1–9 | SDS-09 | Baseline audits, saved evidence, review records and correction previews. |
| R02 | Stages 10–12 | SDS-09 | Local correction, bounded crawling and saved report exports. |
| R03–R04 | Verification | SDS-09 | Regression, installation evidence, documentation and workflow revalidation. |
| R05 final | Release 1.1.0 | SDS-09 | Final RTM, modular interface, guided onboarding, installer verification and presentation video. |

## 1. Project Overview and Life Cycle Processes (ISO/IEC 12207)

### 1.1 Problem Statement, Objective, and Scope

SDS-09 delivers the original Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform topic as AEGIS (Accessibility Evaluation and Guided Improvement System). Release 1.1.0 covers stages 1-14: six examples and bounded public static-page audits, findings and improvement workspaces, contrast/name/keyboard evidence, saved history, explicit human review, reversible local copies, bounded crawling and exports. The Windows installer adds bundled execution, an eight-step tour, a usage guide and academic terms/privacy notices.

The system runs on one Windows workstation and binds to localhost. Public URL scans omit author scripts, frames, authentication and dynamic interaction. External sites are never edited. Semantic corrections, unrestricted crawling, cloud deployment and an assertion of full WCAG conformance are outside the delivered scope.

The team leader, İbrahim Mutlu, confirmed primary cross-cutting responsibility for planning, integration across modules, release preparation and instructor delivery, and reports carrying the broader coordination and delivery workload. The group remains acknowledged through the role table. The approximate contribution allocations are not measured hours or effort shares and do not establish sole authorship.

### 1.2 Selected Standards and Tailoring Strategy

The template structures the evidence using requirements, design, verification, configuration and maintenance activities. ISO/IEC 12207 is used to organize those lifecycle activities; IEEE 29148, IEEE 1016 and IEEE 1012 guide the requirements, viewpoints and test records. ISO/IEC 25010 provides the quality categories below. This is project-scale tailoring, not a clause-by-clause audit or certified process compliance.

WCAG 2.1 Level AA, including Level A, is the implemented audit target. The ISO/IEC 40500 edition adopting WCAG 2.0 and the edition adopting WCAG 2.2 remain distinct from that chosen target. STANDARDS_MAP.md records supported evidence and the human interpretation still required. Technical safeguards and the single-workstation scope replace unsupported claims about regulated domains or enterprise infrastructure.

## 2. Software Requirements Specification (SRS, IEEE 29148 framework)

### 2.1 Stakeholder and User Requirements (StRS)

The reviewer runs a fixture or permitted public URL, reads original findings, filters evidence, records actual human observations and exports a saved snapshot. The team maintainer restarts the application without losing history and repeats the supplied checks. The instructor reviews requirements, architecture and reproducible evidence. One scan/crawl/copy job runs at a time; stale human-review writes are rejected instead of silently replacing saved notes.

### 2.2 Functional (FR) and Non-Functional Requirements (NFR)

Each requirement below specifies an observable result or a bounded policy. FR/NFR identifiers are local to this final RTM; TC identifiers group the existing automated suites and the outstanding manual check. Priority expresses delivery importance. The implementation tests retain their original descriptive names.

### 2.3 Requirements Traceability Matrix (RTM)

| ID | Type | Testable Requirement | Priority | Module | Test Group |
| --- | --- | --- | --- | --- | --- |
| FR-01 | FR | Audit six fixtures or a permitted public URL; preserve findings and incomplete checks. | High | Scanner | TC-01,02 |
| FR-02 | FR | Search and filter findings; navigate to the exact recommendation without changing saved evidence. | High | Findings UI | TC-07,10 |
| FR-03 | FR | Save audits and retrieve the original evidence after restart. | High | Store/API | TC-03,08,11 |
| FR-04 | FR | Keep unperformed human checks Not tested; validate observations and reject stale writes. | High | Human review | TC-03,07 |
| FR-05 | FR | Correct the supported existing language format in a local copy; support diff, undo and rescan. | High | Local copy | TC-04,07 |
| FR-06 | FR | Crawl exact-origin links with page/depth bounds; retain completed pages after failures. | High | Crawler | TC-05,07 |
| FR-07 | FR | Export consistent saved JSON and inert printable HTML, including current review/copy evidence. | High | Export | TC-06,07 |
| FR-08 | FR | Provide a guided tour, usage guide, terms, privacy and team information; preserve drafts. | High | Help/onboarding | TC-10 |
| FR-09 | FR | Show a bounded finding-status glow with text meaning, pause and reduced-motion support. | Medium | Interface feedback | TC-10 |
| NFR-01 | NFR | Reject non-public/mixed DNS and unsafe redirects; pin every permitted request. | Critical | Network | TC-02,05 |
| NFR-02 | NFR | Refuse a newer database schema and preserve existing records on migration failure. | Critical | Store/startup | TC-03,08 |
| NFR-03 | NFR | Exercise UI keyboard flows at 1440/320 px and layouts at 390/768 px; retain manual scope. | High | UI/keyboard | TC-07,09,10 |
| NFR-04 | NFR | Enforce page and crawl resource limits; cancel work and disclose partial results. | High | Network/crawl | TC-02,05 |
| NFR-05 | NFR | Install, start and test with the bundled Windows runtime/browser; preserve user data on reinstall and removal. | High | Installer/launcher | TC-08,11 |
| NFR-06 | NFR | Keep installed user data separate; opening the app reuses its window and closing it stops the service. | High | Installer/launcher | TC-11 |

## 3. Software Design Description (SDD, IEEE 1016 framework)

### 3.1 Context Viewpoint

The reviewer interacts only with the local application. Validated public GET requests feed a restricted static browser; human observations enter as explicit records. Audit/history data stays in SQLite, and downloads are written only when the user requests an export. No hosted service or account system is involved.

### 3.2 Composition & Logical Viewpoint

The English modular interface calls the unchanged Express API. app.ts validates input and coordinates the shared job slot; network.ts resolves and pins public destinations; scanner.ts runs axe-core plus bounded contrast, semantics and keyboard observations. local-copy.ts performs isolated corrections, crawler.ts samples exact-origin pages, store.ts persists evidence, and audit-export.ts builds escaped saved snapshots. handbook.js supplies local help and a non-destructive tour.

Key contracts include GET /api/health, GET /api/progress, POST /api/scans, saved-audit retrieval, conditional human-review updates and saved export endpoints. Failures remain explicit API errors or partial crawl outcomes. ARCHITECTURE.md and the tests document exact routes, budgets and concurrency behavior.

### 3.3 Information Viewpoint

Schema 4 stores original scan JSON, per-audit human reviews, separate local copies and crawl job outcomes. Reviews and copies refer to an audit identity; crawl page outcomes retain saved audit IDs. Migrations are additive and transactional. A stale revision returns 409, unsupported newer schemas are refused, and original audit evidence is preserved.

Installed program files default to %LOCALAPPDATA%/Programs/AEGIS. Audits, browser profile and logs are separate under %LOCALAPPDATA%/AEGIS; uninstall preserves that user-data folder. The portable edition retains its own data/ and logs/ folders. Neither delivery contains the developer history database. Stop the service before backing up the data folder, including SQLite WAL/SHM files. Saved revisions are preserved; complete review edit history and independent reviewer identity verification are not claimed.

### 3.4 Interface, Guidance and Feedback

Release 1.1.0 separates New audit, Findings, Improvements, Local copies, Evidence, Human checks, History and Export report, while retaining All tools. A searchable improvement directory opens the exact finding and correction, including Normalize the declared language tag. Active filter chips, clear actions, an indexed single-finding view, Previous/Next controls and a mobile selector reduce repeated scrolling. Selecting a reviewed correction exposes Continue to local copy and the next action.

The carbon/platinum interface uses local fonts, restrained 6 px controls and 8 px panels, visible focus and reduced-motion behavior. A pausable bottom glow reflects original finding counts, proportion and impact; filters do not rewrite it. Text status accompanies the glow, and the custom cursor was removed. The eight-step tour explains the tools without starting scans, applying fixes or saving human results. Help includes the guide, terms, privacy, team responsibilities and third-party notices; the tour preserves unsaved notes.

## 4. Quality Assurance, Testing, and Standards Compliance Evidence (ISO/IEC 25010 & IEEE 1012)

### 4.1 ISO/IEC 25010 Product Quality Evaluation Table

| Quality Area | Concern | Implemented Solution | Metric / Acceptance Target | Observed Result |
| --- | --- | --- | --- | --- |
| Functional suitability | Correctness | Fixture audits and controlled correction/crawl demonstration. | Known/corrected findings 5/0; offline before/applied/restored 6/5/6. | PASS; reproduced by bundled runtime. |
| Security | Integrity and request policy | Public-only pinned requests; escaped exports; local copies. | All policy, hostile-content and evidence-preservation tests pass. | PASS in selected tests; no security certification. |
| Reliability | Recoverability | SQLite revisions; isolated startup, reinstall and uninstall checks. | Preserve saved audits on restart/reinstall and retain data after uninstall. | PASS on the tested Windows x64 machine; fresh OS not verified. |
| Maintainability | Testability | Typed modules, lockfile and repeatable verification entry point. | TypeScript check and all 56 automated tests pass. | PASS; coverage/complexity percentages not measured. |
| Interaction capability | Keyboard and responsive use | Modular tools, finding navigator, keyboard flow, tour and motion controls. | 14 states; four viewport widths; sampled automated dialog/focus checks. | PASS in sampled automation; real assistive-technology checks pending. |

Budgets are enforced behavior, not measured load-test speed: per page, 40 requests, 2 MiB/response, 10 MiB total and a 30-second deadline; crawls allow 1–10 page attempts, depth 0–2, 200 requests, 50 MiB and 120 seconds. No percentile latency, throughput or concurrent-user capacity is claimed.

### 4.2 Verification and Validation Test Results (IEEE 1012)

| Test ID | Requirement | Level | Input / Precondition | Expected Evidence | Result |
| --- | --- | --- | --- | --- | --- |
| TC-01 | FR-01 | Integration | Known/corrected fixtures | Five issue rules; zero corrected rules; incomplete evidence retained. | PASS |
| TC-02 | FR-01; NFR-01,04 | Unit / integration | Unsafe DNS, redirect, resource and cancellation cases | Reject unsafe destinations, pin requests and apply budgets. | PASS |
| TC-03 | FR-03,04; NFR-02 | Integration | Temporary SQLite stores; revisions and failed migrations | Preserve original audits/reviews; refuse stale/newer-schema writes. | PASS |
| TC-04 | FR-05 | Integration | Supported language-format fixture | Offline counts 6/5/6; exact undo; original audit unchanged. | PASS |
| TC-05 | FR-06; NFR-01,04 | Integration | Controlled same-origin graph and failing page | Two completed pages, one failed page; bounded partial evidence. | PASS |
| TC-06 | FR-07 | Integration | Saved reviews/copies and hostile text | Consistent JSON/static HTML; escape evidence; reject oversize exports. | PASS |
| TC-07 | FR-02,04–07; NFR-03 | System | Six fixtures and responsive keyboard workflows | 14 states; no observed page errors in the automated run. | PASS |
| TC-08 | FR-03; NFR-02,05 | System | Bundled Node/Chromium and portable verification entry point | All eight gates pass, including 56 tests and the controlled demonstration. | PASS |
| TC-09 | NFR-03 | Manual validation | Actual keyboard usability and NVDA/VoiceOver tasks | Document real observations and evidence per selected criterion. | NOT TESTED |
| TC-10 | FR-02,08,09; NFR-03 | System | Modular navigation, filters, dialogs, motion and draft scenarios | Exact recommendation; preserved draft; eight-step tour; native cursor; pause/reduced motion. | PASS |
| TC-11 | FR-03; NFR-05,06 | System | Isolated installer path and fresh headed profile on this Windows x64 machine | Install, launch, Help/Tour reuse, last-window stop, restart/reinstall persistence and retained uninstall data. | PASS |

TC-01 to TC-06 map to scanner, network, review, local-copy, crawl and export suites. TC-07 uses verify-ui/verify-regression; TC-08 uses startup and the bundled runner. TC-10 adds verify-ergonomics, verify-feedback and verify-onboarding. TC-11 uses installer and native-window evidence. Eight gates passed: types, tests, interface, regression, ergonomics, feedback, onboarding and demonstration. reports/evidence/Installer_Delivery records those results; native-window checks are separate from headless API tests. Manual TC-09 remains NOT TESTED.

### 4.3 Domain-Specific Standard Compliance Checklist

This checklist maps selected WCAG criteria to implemented support. A Supported or Partial entry describes tools and evidence; it does not certify a page, the application, all criteria, or the exported PDF. Human judgments remain required for meaning, behavior and assistive technology.

| WCAG 2.1 | Concern | Evidence Status | Implementation and Limits |
| --- | --- | --- | --- |
| 1.1.1 | Text alternatives | Partial; human context required | semantic-guidance.ts; image context and preserved alt/name evidence. |
| 1.3.1; 3.3.2; 4.1.2 | Structure, labels, name/role/state | Partial; announcements pending | Scanner rules, semantic explanations and explicit human checklist. |
| 1.4.3 | Text contrast | Selected measurement supported | contrast.ts; exact thresholds; uncertain backgrounds remain review items. |
| 1.4.10 | Reflow | Sampled UI evidence | Responsive regression at 320/390/768/1440 px; other content/states require review. |
| 2.1.1; 2.1.2; 2.4.3; 2.4.7 | Keyboard, exits, order and focus | Sampled automation; manual pending | keyboard.ts; bounded traversal, focus observations and system journeys. |
| 3.1.1 | Language of page | Narrow correction supported | local-copy.ts; normalize an existing declared language format; actual language needs review. |
| 4.1.3 | Status messages | Implementation; screen reader pending | Status/alert semantics and saved observations; actual announcements not tested. |

## 5. Configuration Management, Deployment, and Retrospective

### 5.1 Version Control, Branching Strategy, and CI/CD Pipeline

The canonical GitHub repository preserves descriptive commits, the original SDS-09 topic and AEGIS product identity. R01-R04 remain historical; R05 records release 1.1.0. package-lock.json pins dependencies. Local release gates cover eight verification steps plus installer/native-window checks. The report links the supplied presentation recording. No enforced PR policy, hosted CI/CD pipeline, GitFlow process or external application deployment is claimed.

### 5.2 Deployment & User Guide

1. Extract AEGIS_SDS09_Final.zip and run AEGIS-Setup.exe on a Windows x64 workstation. Read the academic terms and complete the default per-user installation. Node.js 24.12, Chromium, dependencies and all six examples are included; no separate runtime download is needed. The installer and launcher are unsigned.

2. Open AEGIS from the Desktop or Start menu. Choose Start guided tour or Open usage guide. Footer actions retain Help, Terms, Privacy and About & team. The app uses localhost; public scans need Internet, while built-in examples work offline. The Start menu also exposes Help, Tour, Stop AEGIS and Automated Checks.

3. Run the known-issues and corrected examples for five and zero selected violation rule groups. For remediation, open Improvements, choose Normalize the declared language tag, inspect the diff, select the reviewed correction and continue to Local copy. Create local copy gives an offline 6-to-5 comparison; Undo local change and Rescan local copy return the current copy to six. The original audit is preserved.

4. Inspect Evidence and keep unperformed Human checks as Not tested. Save actual observations before exporting JSON, HTML or a printable report. History reopens saved audits. Watch the linked presentation on the cover for the supplied demonstration. The report does not assert that the recording establishes complete accessibility.

5. Run AEGIS Automated Checks from the Start menu and inspect the user-data logs/verification-result.json and per-gate logs. Closing the installed app window stops the service; Stop AEGIS provides an explicit alternative. Reinstall preserves audits and uninstall retains %LOCALAPPDATA%/AEGIS. Back up data while stopped. The portable SDS-09_Final folder remains available through START.cmd, STOP.cmd and RUN-TESTS.cmd.

The application ZIP deliberately excludes course reports and personal scan history; this R05 Word/PDF submission is supplied separately. Program binaries, guide, source snapshot, notices and verification records are included in the application delivery. Installer and ZIP SHA-256 values and entry inventories support integrity checks. Same-machine installation and isolated profile checks passed; a fresh operating system and other platforms were not validated.

### 5.3 Key Takeaways and End-of-Term Retrospective (Lessons Learned)

Keeping automated findings, incomplete checks and human observations separate made the evidence more useful than a single pass count. Comparable offline baselines and byte-preserving undo prevented a local correction from being confused with a live-site change. DNS pinning, explicit request budgets and additive schema tests exposed boundary cases early.

Release 1.1.0 improves discovery, explains corrections in context and makes the local workflow easier to demonstrate through the installer, guide, tour and linked presentation. The original audit engine, API behavior, network controls and stored-evidence boundaries are retained. Remaining work includes actual keyboard usability and screen reader sessions, fresh-OS/other-platform validation, dynamic/authenticated states and accessible-PDF review. Broader hosting or correction families require separate requirements and tests; instructor acceptance remains separate.

## 6. Illustrative peer assessment

| Member | Student ID | Score out of 10 |
| --- | --- | --- |
| Emre Men | 2500002908 | 9 |
| İbrahim Mutlu | 2200005270 | 10 |
| Alper Özkan | 2300006148 | 9 |
| Gökhan Seçkin | 2300008057 | 10 |
| Erdinç Karagülle | 2400005708 | 8 |
| Göktuğ Dal | 2400005048 | 8 |

## References and evidence locators

[WCAG 2.1 recommendation and numbered success criteria](https://www.w3.org/TR/WCAG21/)

[W3C confirmation: ISO/IEC 40500 edition adopting WCAG 2.2](https://www.w3.org/news/2025/web-content-accessibility-guidelines-wcag-2-2-approved-as-iso-iec-international-standard/)

Repository docs/SCOPE.md, ARCHITECTURE.md, STANDARDS_MAP.md, PROJECT_IDENTITY.md and HUMAN_VERIFICATION.md; installer/README.md; tests/ and scripts/. Current delivery evidence: reports/evidence/Installer_Delivery/ and reports/evidence/Final_Submission_1_1/. Installed logs: %LOCALAPPDATA%/AEGIS/logs; portable logs: logs/. The supplied instructor template controls this structure. The presentation and canonical repository are linked on the cover.
