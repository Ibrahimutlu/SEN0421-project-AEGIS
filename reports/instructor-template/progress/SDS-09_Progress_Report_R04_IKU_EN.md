# SDS-09 Progress Report R04

Reporting scope: revalidation of existing stages 1–14; no new implementation stage.

## 1 Executive Summary

Following R03, this period reviewed requirements and standards traceability, repeated workflow checks and confirmed the integrity of the retained delivery archive. Fresh verification passed 56 automated tests, the six-fixture interface suite and 14 application states. The controlled demonstration reproduced local correction, undo and partial crawl results. The period focused on verification and maintenance of the existing release. Actual human keyboard and screen reader validation remains pending.

## 2 Completed Work Packages and Standard Mapping

| ID | Work | Standard or criterion | Assigned owners | Evidence |
| --- | --- | --- | --- | --- |
| WP-13 | Review requirements, acceptance evidence and outstanding human checks. | WCAG 2.1 A/AA; SDLC traceability | Emre Men; İbrahim Mutlu | SCOPE.md; STANDARDS_MAP.md; ACCEPTANCE.md |
| WP-14 | Repeat scanner, request-policy, history and saved-review verification. | WCAG evidence integrity; public-only requests | Alper Özkan; Erdinç Karagülle | Fresh TypeScript check; 56 automated tests |
| WP-15 | Recheck findings, local copy, crawling and export workflows. | WCAG 2.1.1, 2.4.3, 2.4.7, 3.1.1, 4.1.2 | Gökhan Seçkin; Göktuğ Dal | Six fixtures; 14 checked application states |
| WP-16 | Repeat the controlled demonstration and verify the retained archive. | Verification traceability; release integrity | İbrahim Mutlu; Göktuğ Dal | Offline counts 6/5/6; ZIP checksum and CRC |

The role allocation is confirmed. Individual authorship was not verified and effort was not measured.

## 3 Team responsibilities and effort

| Student ID | Member | Role | Project work reviewed in assigned area | Effort |
| --- | --- | --- | --- | --- |
| 2500002908 | Emre Men | Requirements and standards traceability | Requirements and WCAG mapping reviewed against acceptance evidence. | Not measured |
| 2200005270 | İbrahim Mutlu | Team leader, integration and planning | Integrated verification results and maintenance priorities reviewed. | Not measured |
| 2300006148 | Alper Özkan | URL scanner and request policy | Public request, redirect and crawl safeguards rechecked by tests. | Not measured |
| 2300008057 | Gökhan Seçkin | Findings interface and accessibility | Findings, local copy, crawl and export interface workflows rechecked. | Not measured |
| 2400005708 | Erdinç Karagülle | Persistence schema and history API | Saved audit, review and restart behavior rechecked by tests. | Not measured |
| 2400005048 | Göktuğ Dal | Contrast analysis and regression testing | Contrast, responsive regression and demonstration results rechecked. | Not measured |

## 4 Risks and Mitigation

| ID | Risk | Impact | Detection | Mitigation |
| --- | --- | --- | --- | --- |
| RSK-10 | Automatic checks can leave real interaction barriers unresolved. | High | Review the seven untested human checks. | Keep keyboard and screen reader checks pending until actual observations exist. |
| RSK-11 | Sampled static pages do not represent every live application state. | High | Inspect scan scope and incomplete results. | Retain static-mode limits; plan human review of dynamic and authenticated states. |
| RSK-12 | An archive integrity check can be mistaken for a new installation test. | Medium | Separate current checks from R03 installation evidence. | Record checksum/CRC rechecks only; keep platform and download limitations visible. |

## 5 Next Reporting and Validation Steps

| ID | Plan | Criterion | Owner |
| --- | --- | --- | --- |
| PLN-08 | Perform human keyboard and screen reader checks; retain observations per criterion. | WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 4.1.2 | Gökhan Seçkin; team |
| PLN-09 | Review instructor feedback and prioritize evidenced defects or guidance changes. | Requirements traceability; maintenance review | İbrahim Mutlu; Emre Men; team |

## 6 Illustrative peer assessment

| Member | Student ID | Score out of 10 |
| --- | --- | --- |
| Emre Men | 2500002908 | 9 |
| İbrahim Mutlu | 2200005270 | 9 |
| Alper Özkan | 2300006148 | 9 |
| Gökhan Seçkin | 2300008057 | 9 |
| Erdinç Karagülle | 2400005708 | 9 |
| Göktuğ Dal | 2400005048 | 9 |
