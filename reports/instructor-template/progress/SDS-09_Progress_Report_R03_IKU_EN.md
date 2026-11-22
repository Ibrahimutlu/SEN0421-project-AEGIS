# SDS-09 Progress Report R03

Reporting scope: stages 13–14

## 1 Executive Summary

This period extends R02 with regression evidence, installation checks and handoff documentation. The team added startup validation, keyboard and responsive checks, and a source package with integrity records. User guidance, architecture, standards mapping and a repeatable demonstration support review of the delivered workflows. Verification covers 56 automated tests and 14 application states; actual human keyboard and screen reader validation remains pending.

## 2 Completed Work Packages and Standard Mapping

| ID | Work | Standard or criterion | Assigned owners | Evidence |
| --- | --- | --- | --- | --- |
| WP-09 | Stage 13: startup failures, keyboard journeys and responsive regression. | WCAG 2.1.1, 2.4.3, 2.4.7; verification evidence | Gökhan Seçkin; Göktuğ Dal | 56 tests; REGRESSION.md; 14 checked states |
| WP-10 | Stage 13: source archive, lockfile and isolated installation checks. | Release integrity and repeatable verification | Alper Özkan; Erdinç Karagülle | RELEASE.md; file hashes; installation result |
| WP-11 | Stage 14: user guide, architecture, standards and limitations. | WCAG 2.1 A/AA; SDLC traceability | Emre Men; İbrahim Mutlu | USER_GUIDE.md; ARCHITECTURE.md; STANDARDS_MAP.md |
| WP-12 | Stage 14: controlled demonstration and delivery package checks. | Acceptance evidence and handoff integrity | İbrahim Mutlu; Göktuğ Dal | DEMO.md; ACCEPTANCE.md; ZIP manifest and CRC |

## 3 Team responsibilities and effort

| Student ID | Member | Role | Project deliverables in assigned area | Effort |
| --- | --- | --- | --- | --- |
| 2500002908 | Emre Men | Requirements and standards traceability | Requirements and standards traced into acceptance and handoff documents. | Not measured |
| 2200005270 | İbrahim Mutlu | Team leader, integration and planning | Integration, release evidence and review of the delivery package. | Not measured |
| 2300006148 | Alper Özkan | URL scanner and request policy | Network safeguards reviewed with installation and failure evidence. | Not measured |
| 2300008057 | Gökhan Seçkin | Findings interface and accessibility | Responsive and keyboard journeys reviewed across four viewport widths. | Not measured |
| 2400005708 | Erdinç Karagülle | Persistence schema and history API | Saved evidence and database preservation verified across startup failures. | Not measured |
| 2400005048 | Göktuğ Dal | Contrast analysis and regression testing | Regression, controlled demonstrations and comparison results reviewed. | Not measured |

## 4 Risks and Mitigation

| ID | Risk | Impact | Detection | Mitigation |
| --- | --- | --- | --- | --- |
| RSK-07 | Browser downloads and platform differences can interrupt setup. | Medium | Isolated application installation and startup tests. | Declare reused caches and the tested Windows environment; retain failed attempts. |
| RSK-08 | Automatic UI checks can miss human usability barriers. | High | Keyboard journeys and automatic rule checks. | Keep incomplete findings visible and actual screen reader checks pending. |
| RSK-09 | An outdated archive or unintended file can enter the handoff. | High | Source hashes, ZIP CRC and manifest comparison. | Use explicit packaging lists; exclude history, secrets and installed dependencies. |

## 5 Next Reporting and Validation Steps

| ID | Plan | Criterion | Owner |
| --- | --- | --- | --- |
| PLN-06 | Perform and record human keyboard and screen reader checks. | WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 4.1.2 | Gökhan Seçkin; team |
| PLN-07 | Review instructor feedback and refine evidence and user guidance. | Standards traceability and documented acceptance | İbrahim Mutlu; Emre Men; team |

## 6 Illustrative peer assessment

| Member | Student ID | Score out of 10 |
| --- | --- | --- |
| Emre Men | 2500002908 | 8 |
| İbrahim Mutlu | 2200005270 | 9 |
| Alper Özkan | 2300006148 | 9 |
| Gökhan Seçkin | 2300008057 | 9 |
| Erdinç Karagülle | 2400005708 | 9 |
| Göktuğ Dal | 2400005048 | 10 |
