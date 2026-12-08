# SDS-09 Final Project Submission R05

ISTANBUL KÜLTÜR UNIVERSITY • FACULTY OF ENGINEERINGSOFTWARE DEVELOPMENT WITH STANDARDSFINAL PROJECT SUBMISSION AND STANDARDS EVIDENCE

Project Title: | Accessibility Audit and Local Remediation Platform
Group Number: | SDS-09; Final submission R05; release 1.0.0
Applied Core Standards: | WCAG 2.1 A/AA; ISO/IEC 12207 and 25010; IEEE 29148, 1016 and 1012 as reporting frameworks
Source Code Repository (GitHub/GitLab): | https://github.com/Ibrahimutlu/SEN0421-project
Live Demo / Presentation Video Link: | Video link pending.

Project Team and Statement of Responsibility

Student ID | Full Name | Primary Role in Project | Responsible Standard / Module | Contribution (%)
2500002908 | Emre Men | Requirements and standards traceability | Scope and WCAG traceability | 17%
2200005270 | İbrahim Mutlu | Team leader, integration and planning | Integration and lifecycle review | 17%
2300006148 | Alper Özkan | URL scanner and request policy | Public-only network and scanner | 16%
2300008057 | Gökhan Seçkin | Findings interface and accessibility | Findings and keyboard interface | 17%
2400005708 | Erdinç Karagülle | Persistence schema and history API | SQLite history and review revisions | 16%
2400005048 | Göktuğ Dal | Contrast analysis and regression testing | Contrast and regression evidence | 17%

The team leader confirmed the role allocation. Contribution shares are approximate team allocations totaling 100%.

Document Revision History

Report | Scope | Responsible Team | Changes and Evidence
R01 | Stages 1–9 | SDS-09 | Baseline audits, saved evidence, review records and correction previews.
R02 | Stages 10–12 | SDS-09 | Local correction, bounded crawling and saved report exports.
R03–R04 | Verification | SDS-09 | Regression, installation evidence, documentation and workflow revalidation.
R05 final | Release 1.0.0 | SDS-09 | Final RTM, architecture, evidence and self-contained Windows package.

1. Project Overview and Life Cycle Processes (ISO/IEC 12207)

1.1 Problem Statement, Objective, and Scope

SDS-09 helps student reviewers and developers identify accessibility barriers, retain evidence and inspect a narrow, reversible correction. It combines six controlled examples and public static-page audits with findings filters, contrast/name/keyboard observations, persistent history, explicit human review, local-copy comparison, bounded crawling and JSON/HTML exports. The delivered scope is stages 1–14 in release 1.0.0.

The system runs on one Windows workstation and binds to localhost. Public URL scans omit author scripts, frames, authentication and dynamic interaction. External sites are never edited. Semantic corrections, unrestricted crawling, cloud deployment and an assertion of full WCAG conformance are outside the delivered scope.

1.2 Selected Standards and Tailoring Strategy

The template structures the evidence using requirements, design, verification, configuration and maintenance activities. ISO/IEC 12207 is used to organize those lifecycle activities; IEEE 29148, IEEE 1016 and IEEE 1012 guide the requirements, viewpoints and test records. ISO/IEC 25010 provides the quality categories below. This is project-scale tailoring, not a clause-by-clause audit or certified process compliance.

WCAG 2.1 Level AA, including Level A, is the implemented audit target. The ISO/IEC 40500 edition adopting WCAG 2.0 and the edition adopting WCAG 2.2 remain distinct from that chosen target. STANDARDS_MAP.md records supported evidence and the human interpretation still required. Technical safeguards and the single-workstation scope replace unsupported claims about regulated domains or enterprise infrastructure.

2. Software Requirements Specification (SRS, IEEE 29148 framework)

2.1 Stakeholder and User Requirements (StRS)

The reviewer runs a fixture or permitted public URL, reads original findings, filters evidence, records actual human observations and exports a saved snapshot. The team maintainer restarts the application without losing history and repeats the supplied checks. The instructor reviews requirements, architecture and reproducible evidence. One scan/crawl/copy job runs at a time; stale human-review writes are rejected instead of silently replacing saved notes.

2.2 Functional (FR) and Non-Functional Requirements (NFR)

Each requirement below specifies an observable result or a bounded policy. FR/NFR identifiers are local to this final RTM; TC identifiers group the existing automated suites and the outstanding manual check. Priority expresses delivery importance. The implementation tests retain their original descriptive names.

2.3 Requirements Traceability Matrix (RTM)

ID | Type | Testable Requirement | Priority | Module | Test Group
FR-01 | FR | Audit six fixtures or a permitted public URL; preserve findings and incomplete checks. | High | Scanner | TC-01,02
FR-02 | FR | Filter findings by type, impact, criterion and element without changing saved evidence. | High | Findings UI | TC-07
FR-03 | FR | Save audits and retrieve the original evidence after restart. | High | Store/API | TC-03,08
FR-04 | FR | Keep unperformed human checks Not tested; validate observations and reject stale writes. | High | Human review | TC-03,07
FR-05 | FR | Correct the supported existing language format in a local copy; support diff, undo and rescan. | High | Local copy | TC-04,07
FR-06 | FR | Crawl exact-origin links with page/depth bounds; retain completed pages after failures. | High | Crawler | TC-05,07
FR-07 | FR | Export consistent saved JSON and inert printable HTML, including current review/copy evidence. | High | Export | TC-06,07
NFR-01 | NFR | Reject non-public/mixed DNS and unsafe redirects; pin every permitted request. | Critical | Network | TC-02,05
NFR-02 | NFR | Refuse a newer database schema and preserve existing records on migration failure. | Critical | Store/startup | TC-03,08
NFR-03 | NFR | Exercise UI keyboard flows at 1440/320 px and layouts at 390/768 px; retain manual scope. | High | UI/keyboard | TC-07,09
NFR-04 | NFR | Enforce page and crawl resource limits; cancel work and disclose partial results. | High | Network/crawl | TC-02,05
NFR-05 | NFR | Start and test from the included Windows runtime, dependencies and browser files. | High | Portable tools | TC-08

3. Software Design Description (SDD, IEEE 1016 framework)

3.1 Context Viewpoint

The reviewer interacts only with the local application. Validated public GET requests feed a restricted static browser; human observations enter as explicit records. Audit/history data stays in SQLite, and downloads are written only when the user requests an export. No hosted service or account system is involved.

3.2 Composition & Logical Viewpoint

The English interface calls the Express API. app.ts validates input and coordinates the shared job slot; network.ts resolves and pins public destinations; scanner.ts runs axe-core plus bounded contrast, semantics and keyboard observations. local-copy.ts performs isolated corrections, crawler.ts samples exact-origin pages, store.ts persists evidence, and audit-export.ts builds an escaped saved snapshot.

Key contracts include GET /api/health, GET /api/progress, POST /api/scans, saved-audit retrieval, conditional human-review updates and saved export endpoints. Failures remain explicit API errors or partial crawl outcomes. ARCHITECTURE.md and the tests document exact routes, budgets and concurrency behavior.

3.3 Information Viewpoint

Schema 4 stores original scan JSON, per-audit human reviews, separate local copies and crawl job outcomes. Reviews and copies refer to an audit identity; crawl page outcomes retain saved audit IDs. Migrations are additive and transactional. A stale revision returns 409, unsupported newer schemas are refused, and original audit evidence is preserved.

The data folder is local to this Desktop package and starts without the workspace user database. Stop the application before backing up or moving the entire folder, including any SQLite WAL/SHM files. Review notes retain their latest saved revision; no complete edit-history retention or independent reviewer-identity verification is claimed.

4. Quality Assurance, Testing, and Standards Compliance Evidence (ISO/IEC 25010 & IEEE 1012)

4.1 ISO/IEC 25010 Product Quality Evaluation Table

Quality Area | Concern | Implemented Solution | Metric / Acceptance Target | Observed Result
Functional suitability | Correctness | Fixture audits and controlled correction/crawl demonstration. | Known/corrected findings 5/0; offline before/applied/restored 6/5/6. | PASS; reproduced by bundled runtime.
Security | Integrity and request policy | Public-only pinned requests; escaped exports; local copies. | All policy, hostile-content and evidence-preservation tests pass. | PASS in selected tests; no security certification.
Reliability | Recoverability | SQLite migrations, revision checks and startup failures. | Preserve prior evidence; refuse newer schemas; recover job slot. | PASS in restart/failure suites.
Maintainability | Testability | Typed modules, lockfile and repeatable verification entry point. | TypeScript check and all 56 automated tests pass. | PASS; coverage/complexity percentages not measured.
Interaction capability | Keyboard and responsive use | Keyboard journeys, overflow and selected automated accessibility checks. | 14 states; 1440/320 px journeys; 390/768 px layouts. | PASS for sampled automation; human checks pending.

Budgets are enforced behavior, not measured load-test speed: per page, 40 requests, 2 MiB/response, 10 MiB total and a 30-second deadline; crawls allow 1–10 page attempts, depth 0–2, 200 requests, 50 MiB and 120 seconds. No percentile latency, throughput or concurrent-user capacity is claimed.

4.2 Verification and Validation Test Results (IEEE 1012)

Test ID | Requirement | Level | Input / Precondition | Expected Evidence | Result
TC-01 | FR-01 | Integration | Known/corrected fixtures | Five issue rules; zero corrected rules; incomplete evidence retained. | PASS
TC-02 | FR-01; NFR-01,04 | Unit / integration | Unsafe DNS, redirect, resource and cancellation cases | Reject unsafe destinations, pin requests and apply budgets. | PASS
TC-03 | FR-03,04; NFR-02 | Integration | Temporary SQLite stores; revisions and failed migrations | Preserve original audits/reviews; refuse stale/newer-schema writes. | PASS
TC-04 | FR-05 | Integration | Supported language-format fixture | Offline counts 6/5/6; exact undo; original audit unchanged. | PASS
TC-05 | FR-06; NFR-01,04 | Integration | Controlled same-origin graph and failing page | Two completed pages, one failed page; bounded partial evidence. | PASS
TC-06 | FR-07 | Integration | Saved reviews/copies and hostile text | Consistent JSON/static HTML; escape evidence; reject oversize exports. | PASS
TC-07 | FR-02,04–07; NFR-03 | System | Six fixtures and responsive keyboard workflows | 14 states; no observed page errors in the automated run. | PASS
TC-08 | FR-03; NFR-02,05 | System | Bundled Node/Chromium; startup and portable package | Type checks, 56 tests, interface, regression and demo pass. | PASS
TC-09 | NFR-03 | Manual validation | Actual keyboard usability and NVDA/VoiceOver tasks | Document real observations and evidence per selected criterion. | NOT TESTED

TC-01 maps to scanner/semantics/contrast tests; TC-02 to network/scanner; TC-03 to api/human-review; TC-04 to local-copy/remediation; TC-05 to crawler; TC-06 to audit-export; TC-07 to verify-ui/verify-regression; TC-08 to startup tests and tools/run-checks.mjs. Logs are supplied under logs/ and reports/evidence/. All automated steps passed in the Desktop copy; this does not count as the manual TC-09.

4.3 Domain-Specific Standard Compliance Checklist

This checklist maps selected WCAG criteria to implemented support. A Supported or Partial entry describes tools and evidence; it does not certify a page, the application, all criteria, or the exported PDF. Human judgments remain required for meaning, behavior and assistive technology.

WCAG 2.1 | Concern | Evidence Status | Implementation and Limits
1.1.1 | Text alternatives | Partial; human context required | semantic-guidance.ts; image context and preserved alt/name evidence.
1.3.1; 3.3.2; 4.1.2 | Structure, labels, name/role/state | Partial; announcements pending | Scanner rules, semantic explanations and explicit human checklist.
1.4.3 | Text contrast | Selected measurement supported | contrast.ts; exact thresholds; uncertain backgrounds remain review items.
1.4.10 | Reflow | Sampled UI evidence | Responsive regression at 320/390/768/1440 px; other content/states require review.
2.1.1; 2.1.2; 2.4.3; 2.4.7 | Keyboard, exits, order and focus | Sampled automation; manual pending | keyboard.ts; bounded traversal, focus observations and system journeys.
3.1.1 | Language of page | Narrow correction supported | local-copy.ts; normalize an existing declared language format; actual language needs review.
4.1.3 | Status messages | Implementation; screen reader pending | Status/alert semantics and saved observations; actual announcements not tested.

5. Configuration Management, Deployment, and Retrospective

5.1 Version Control, Branching Strategy, and CI/CD Pipeline

Git preserves the main source history and descriptive commits. R01–R04 are retained as historical reports; the final evidence is a separate R05 edition. package-lock.json fixes dependency versions. Verification is a local release gate: type checking, automated tests, interface checks, regression and demonstration. No enforced PR-review policy, hosted CI/CD pipeline, GitFlow process or external deployment is claimed.

5.2 Deployment & User Guide

1. Keep the entire SDS-09_Final folder together on a Windows x64 workstation. Node.js 24.12, installed dependencies and the matching Chromium revision are included; fixture workflows need no installation or network download.

2. Double-click START.cmd. It selects an available localhost port, prints the address and opens the included browser. Keep its console open. Choose an example under Scan a page and select Start audit.

3. Run Example with known issues (five rule groups), then Corrected example (zero selected automatic violations). Run Remediation preview examples, select the reviewed language-format candidate, create a local copy and compare 6/5 findings. Undo and rescan returns the offline example to six.

4. Test finding filters, saved-audit reopening, human notes kept Not tested, and JSON/HTML/printable exports. Public URL scans and exact-origin crawling require Internet access; the controlled automated crawl demonstration uses an in-memory transport.

5. Double-click RUN-TESTS.cmd for all automated checks. Read logs/verification-result.json and per-step text logs. Use STOP.cmd or Ctrl+C for a graceful shutdown. Save the complete data folder before moving or upgrading the package. TEST_GUIDE_EN.html gives expected outcomes and actual human-test procedures.

5.3 Key Takeaways and End-of-Term Retrospective (Lessons Learned)

Keeping automated findings, incomplete checks and human observations separate made the evidence more useful than a single pass count. Comparable offline baselines and byte-preserving undo prevented a local correction from being confused with a live-site change. DNS pinning, explicit request budgets and additive schema tests exposed boundary cases early.

The final Windows package improves repeatability by including the tested runtime and browsers. Remaining work includes real keyboard usability and screen reader sessions, other operating systems, dynamic/authenticated-state requirements and accessible-PDF validation. Wider deployment or additional automatic correction families need their own requirements and tests. The final report records delivered engineering scope; instructor acceptance remains a separate decision.

6. Illustrative peer assessment

Member | Student ID | Score out of 10
Emre Men | 2500002908 | 9
İbrahim Mutlu | 2200005270 | 10
Alper Özkan | 2300006148 | 9
Gökhan Seçkin | 2300008057 | 10
Erdinç Karagülle | 2400005708 | 8
Göktuğ Dal | 2400005048 | 8

References and evidence locators

WCAG 2.1 recommendation and numbered success criteria

W3C confirmation: ISO/IEC 40500 edition adopting WCAG 2.2

Project evidence: app/docs/SCOPE.md, ARCHITECTURE.md, STANDARDS_MAP.md, ACCEPTANCE.md, HUMAN_VERIFICATION.md and LIMITATIONS.md; app/tests/ and app/scripts/; logs/verification-result.json; reports/evidence/. The supplied instructor template determines this document structure.
