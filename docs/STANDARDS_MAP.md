# Standards and requirements traceability

The implemented target is WCAG 2.1 Level AA, including Level A. Engine tags select WCAG 2.0/2.1 A/AA rules. Automated findings retain criteria and original evidence; incomplete checks remain separate. This mapping describes support and review responsibilities, not certified conformance.

| Concern | WCAG criteria | Implemented evidence | Remaining human work |
| --- | --- | --- | --- |
| Image meaning | 1.1.1 | image-alt findings and declared image context. | Decide purpose, equivalent meaning and decorative treatment. |
| Structure and labels | 1.3.1, 3.3.2, 4.1.2 | Label/name/ARIA guidance and DOM evidence. | Verify actual relationships and announcements in relevant states. |
| Text contrast | 1.4.3 | Exact ratio/size boundaries and uncertain-background review. | Judge composition, exceptions and excluded text. |
| Responsive application | 1.4.10 | 320/390/768/1440 px layout and overflow observations. | Review zoom, user needs and untested content/states. |
| Keyboard and exits | 2.1.1, 2.1.2 | Tab/Shift+Tab sample, possible traps and seven-item checklist. | Operate controls, test exit shortcuts and dynamic states. |
| Order and focus | 2.4.3, 2.4.7 | Sequence, tabindex, sampled styles, bounds and overlap signals. | Judge logical order and actual indicator perception. |
| Language | 3.1.1 | Language findings; narrow existing en_US to en-US correction. | Confirm the content's actual language. |
| Status and errors | 4.1.3 | Application status/alert semantics and saved review instructions. | Verify real assistive technology announcements. |

The ISO/IEC 40500 edition adopting WCAG 2.0 differs from the edition adopting WCAG 2.2. Neither makes WCAG 2.1 an identical ISO edition. The project keeps its chosen WCAG 2.1 scope; it does not claim the full WCAG 2.2 scope, ISO certification, legal compliance or certified adherence to an SDLC process standard.

## SDLC traceability

| SDLC work | Project evidence |
| --- | --- |
| Requirements | Read-only project brief, SCOPE.md, ROADMAP.md and bounded acceptance criteria. |
| Design | ARCHITECTURE.md, request policy, schema migrations and explicit automated/human separation. |
| Implementation | src/, public/, six fixtures and additive local features. |
| Verification | tests/, UI/keyboard scripts, installation and controlled delivery demonstration. |
| Delivery and maintenance | USER_GUIDE.md, RELEASE.md, manifest/checksums, backups, limitations and acceptance review. |

Confirmed responsibilities are recorded in team.json. The team leader confirmed the allocation for the instructor-template report and individual midterm answer sheets; this is not proof of member authorship or observed performance. The separate illustrative assessment series ends with final R05. It is not a measurement of observed performance; earlier report scopes and scores are preserved.

## Primary references

- [WCAG 2.1 recommendation](https://www.w3.org/TR/WCAG21/).
- [ISO/IEC 40500 edition adopting WCAG 2.0](https://www.iso.org/standard/58625.html).
- [W3C confirmation of the ISO edition adopting WCAG 2.2](https://www.w3.org/news/2025/web-content-accessibility-guidelines-wcag-2-2-approved-as-iso-iec-international-standard/).
