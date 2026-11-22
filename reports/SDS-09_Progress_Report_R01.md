# Accessibility Platform Progress Report

SEN0421 | Project SDS-09 | Report R01 | Stages 1 through 9

Release 0.6.0

Team leader: İbrahim Mutlu | Student ID 2200005270

## 1 Progress and stage achievement

Stages 1 through 9 are complete. The local application scans public pages in restricted static mode, explains accessibility findings, stores audit history and human review records, samples keyboard behavior and previews contextual remediation diffs. Stages 6 through 9 provide accessible-name and ARIA guidance, keyboard evidence, persistent human verification and remediation suggestions.

This report records SDLC achievement, standards alignment and team responsibility allocation as required by the instructor.[[FN]] Nine of fourteen milestones are complete; this count is not an effort-weighted completion percentage.

| Stage | Delivered capability | Acceptance evidence |
| --- | --- | --- |
| 1 | Environment and sample audit | Known fixture yields five rule violations; corrected fixture yields zero automatic violations. |
| 2 | Public URL scanning | Pinned destination connections, checked redirects/resources, limits and negative network tests pass. |
| 3 | Findings interface | Filters, WCAG links, HTML/selectors and separate needs-review findings pass browser checks. |
| 4 | Scan history | SQLite migration, paginated list/detail APIs and restart persistence pass. |
| 5 | Contrast analysis | Exact ratio and size-boundary checks pass; uncertain backgrounds remain for review. |
| 6 | Accessible names and ARIA | Name, label, role and state explanations retain engine evidence; image meaning stays manual. |
| 7 | Keyboard behavior | Tab and Shift+Tab samples expose order, indicator concerns and possible traps with limits disclosed. |
| 8 | Human verification | Seven-item checklist persists notes and evidence; stale edits are rejected; defaults remain Not tested. |
| 9 | Remediation suggestions | At least five contextual recommendation families provide diffs; mechanical and semantic decisions remain distinct. |

The application targets WCAG 2.1 A/AA. Automated findings, keyboard samples and suggested changes do not establish conformance. Real human keyboard and screen reader checks remain unperformed.

<!-- pagebreak -->
## 2 SDLC progress and standards alignment

The project uses an iterative cycle of bounded requirements, implementation, verification and recorded evidence. Scope and acceptance criteria are maintained in docs/SCOPE.md and docs/ROADMAP.md. The current release is a verified local prototype.

| SDLC activity | Verified achievement | Evidence |
| --- | --- | --- |
| Requirements | Fourteen milestones, acceptance criteria and explicit scope limits recorded. | SCOPE.md and ROADMAP.md |
| Design | Separate browser, API, scan engine, network policy and SQLite store; review records use revision checks. | app.ts, scanner.ts, network.ts, store.ts |
| Implementation | Stages 1 through 9 delivered with English interface, explanations and documentation. | Release 0.6.0 source and fixtures |
| Verification | TypeScript, 33 tests and six browser fixture workflows pass. | Section 3 and R01 evidence |
| Maintenance | Local startup, legacy-report fallbacks and schema migration preserve existing audits. | Start.cmd and persistence tests |

### Architecture and evidence flow

The browser requests a scan through Express. The loader validates destination addresses, pins connections and supplies checked responses to Chromium. Axe-core findings are supplemented by contrast samples, semantic guidance, keyboard evidence and remediation previews. The resulting audit is stored in SQLite. Human checks are saved separately so review edits do not rewrite original automated evidence. Downloads combine the saved audit with a fresh checklist snapshot.

| Requirement or standard | Implementation and verification | Qualification |
| --- | --- | --- |
| WCAG 2.1 A and AA | Axe tags wcag2a, wcag2aa, wcag21a and wcag21aa; controlled fixtures. | Automatic rules cover applicable machine-checkable conditions. |
| WCAG 1.4.3 | Luminance calculation, 4.5:1 and 3:1 thresholds; exact text-size boundaries. | Visual composition and exceptions need review. |
| WCAG 1.1.1 and 4.1.2 | Contextual image inventory and name, label, role and state explanations. | Meaning and actual announcements require human checks. |
| WCAG 2.1.2, 2.4.3 and 2.4.7 | Bounded bidirectional focus traversal with order and visibility samples. | Samples are review evidence, not confirmed human outcomes. |
| ISO IEC 40500 editions | Distinct editions adopt WCAG 2.0 and WCAG 2.2. | Neither edition equals the project's WCAG 2.1 target. |

The network safeguards follow the OWASP SSRF prevention guidance cited in Section 5. No security, ISO or accessibility certification is claimed.

<!-- pagebreak -->
## 3 Verification results

The current verification passed TypeScript and all 33 tests with zero failures. Browser verification passed six fixture audits and the workflows below. Tests use temporary or in-memory stores. Production scan history is preserved. Locked dependencies remain unchanged; Node.js 24.12.0 provides the tested built-in SQLite API.

| Check | Result | Evidence |
| --- | --- | --- |
| Build and regression | TypeScript and 33 tests pass, including the revised assessment ledger. | R01/verification.txt |
| Network and API | Private/reserved/mixed DNS, rebinding, pinned sockets, redirects, budgets, deadlines, cancellation and concurrency pass. | network, scanner and API tests |
| Persistence | Schema migration retains audit JSON; restart and revision-conflict tests pass; newer schemas are refused. | API and human-review tests |
| Semantics and contrast | Defect explanations, image review caps, exact ratios and normal/large/bold boundaries pass. | semantics and contrast tests |
| Keyboard evidence | Both directions, controlled traps, native boundaries, caps and restoration pass. | keyboard tests |
| Human review records | Required observations, explicit performed confirmation, state persistence and audit isolation pass. | human-review tests |
| Remediation previews | Five recommendation families, language guards, attribute preservation, safe text and preview limits pass. | remediation tests |
| Browser workflows | Filters, history, JSON, draft switching, conflicts, legacy fallbacks and unavailable-state recovery pass. | R01/ui-verification.txt |
| Interface accessibility | Tested desktop and 390 px mobile states have zero automatic violations, no page errors and no page-level overflow. | Browser script and screenshots |

### Interpretation of the results

Black on white calculates to 21:1; white on white to 1:1. RGB 119 119 119 on white is below 4.5:1 for normal text but above 3:1 for qualifying large text. Decisions use unrounded values. Gradient, transparency and unresolved visual effects remain for manual review.

The remediation fixture produces one narrow language-format candidate and five previews requiring human decisions. A temporary test page with the syntax change loses html-lang-valid on rescan while unrelated defects remain. The production feature only previews changes; applying fixes, undo and before/after rescans remain stage 10 work.

Browser tests exercise the checklist with synthetic records and do not assert human passes. Actual keyboard operation, NVDA and VoiceOver checks remain Not tested. A zero-violation automatic result is not a conformance certificate.

<!-- pagebreak -->
## 4 Team responsibilities and remaining work

İbrahim Mutlu is the confirmed team leader. The allocation below is proposed for team confirmation. Individual authorship or measured contributions require supporting commits, review notes or task records.

| Member | Student ID | Proposed responsibility |
| --- | --- | --- |
| Emre Men | 2500002908 | Requirements and standards traceability |
| İbrahim Mutlu | 2200005270 | Team leader, integration and planning |
| Alper Özkan | 2300006148 | URL scanner and request policy |
| Gökhan Seçkin | 2300008057 | Findings interface and accessibility |
| Erdinç Karagülle | 2400005708 | Persistence schema and history API |
| Göktuğ Dal | 2400005048 | Contrast analysis and regression testing |

### Operational scope and limitations

The application listens on localhost and scans one page at a time. Public URL scans use static HTML and CSS with author scripts, frames and service workers disabled. Authenticated and interactive states are outside the current scope. Blocked resources are disclosed because they can affect rendering.

The loader permits public HTTP/HTTPS on ports 80/443, four redirects per resource, forty requests, 2 MiB per response and 10 MiB per scan. The inactivity timeout is six seconds and the scan deadline is thirty seconds. Local API Host and origin checks remain enforced.

SQLite schema 2 stores human reviews separately from original scan JSON. Only the latest saved edit per checklist item is retained. Unsaved form drafts do not survive browser reload. Evidence references are plain text and are not independently validated. The tested Node SQLite API is experimental.

Contrast, image, keyboard and remediation inventories have explicit caps. Dynamic behavior, frames, shadow trees, unsupported patterns and ambiguous source contexts need further review. Remediation previews show current DOM or computed CSS, rather than authored source locations.

### Remaining milestones

Stage 10 adds selected deterministic fixes to local copies with diffs, undo and rescans. Stage 11 adds bounded same-origin crawling. Stage 12 expands exports to JSON and printable HTML with complete scope and comparison evidence. Stage 13 covers regression and packaging. Stage 14 supplies the user guide, architecture, standards mapping, demonstration and course delivery package.

Stage 10 is the next implementation task. The existing JSON download is a baseline and does not complete stage 12. Human keyboard and screen reader checks require a reviewer to perform and record them.

<!-- pagebreak -->
## 5 Illustrative peer assessment

| Member | Student ID | R01 score out of 10 |
| --- | --- | --- |
| Emre Men | 2500002908 | 10 |
| İbrahim Mutlu | 2200005270 | 8 |
| Alper Özkan | 2300006148 | 9 |
| Gökhan Seçkin | 2300008057 | 8 |
| Erdinç Karagülle | 2400005708 | 10 |
| Göktuğ Dal | 2400005048 | 9 |

### References

1. W3C. Web Content Accessibility Guidelines 2.1. https://www.w3.org/TR/WCAG21/
2. W3C WAI. Understanding Contrast Minimum 1.4.3. https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
3. W3C WAI. Understanding No Keyboard Trap 2.1.2. https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html
4. W3C WAI. Evaluating Web Accessibility Overview. https://www.w3.org/WAI/test-evaluate/
5. ISO. ISO IEC 40500 edition adopting WCAG 2.0. https://www.iso.org/standard/58625.html
6. W3C. Web Content Accessibility Guidelines 2.2. https://www.w3.org/TR/WCAG22/
7. OWASP. Server Side Request Forgery Prevention Cheat Sheet. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
8. Deque Systems. axe-core accessibility engine. https://github.com/dequelabs/axe-core
9. ISO. ISO IEC 40500 edition adopting WCAG 2.2. https://www.iso.org/standard/91029.html
