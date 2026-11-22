# Demonstration

## Reproducible controlled demonstration

After installation and browser setup, run npm.cmd run demo:delivery. It uses an in-memory store and controlled fixtures/transport, makes no request to an external website and does not touch production history. Outputs are written under artifacts/delivery-demo/.

| Step | Expected observation |
| --- | --- |
| Known issues | Five automatic rule violations; original JSON and static HTML export. |
| Corrected example | Zero automatic rule violations; seven human checks remain untested. |
| Reviewed language-format change | Offline baseline six rules; applied copy five rules; HTML and patch saved. |
| Undo and rescan | Exact baseline restored; current count returns to six; historical applied result stays distinct. |
| Controlled crawl | Two pages saved, one HTTP 503 page failed, duplicate link deduplicated and outside-origin link excluded. |

result.json contains assertions and explicit humanChecksPerformed=false. A failure returns a nonzero exit; do not describe missing output as a pass. Counts concern the controlled fixtures and engine version, not arbitrary public pages.

## Classroom interface walkthrough

1. Open Start.cmd and the printed local address. Select Example with known issues, start, inspect rule/impact/element filters and a WCAG reference.
2. Run Corrected example and explain the difference between zero automatic violations and an untested human checklist.
3. Run Contrast test cases, Accessible names and ARIA examples, and Keyboard behavior examples. Show uncertain evidence and possible traps without claiming human validation.
4. Run Remediation preview examples. Select the reviewed language-format correction, create a local copy, inspect the diff and download it. Undo, rescan and compare current versus historical applied counts.
5. Save a clearly described untested observation. Reload the saved audit and download JSON/HTML. Show that an unsaved draft is excluded from export.
6. For live crawling, use an authorized public site and canonical origin. Set small limits, inspect partial results, then cancel. Public-page outcomes are variable; the controlled command supplies repeatable crawl evidence without external access.

Use the skip link and keyboard navigation to demonstrate the application's own controls. A demonstration of these controls is not a target-page screen reader session. See USER_GUIDE.md and the packaged evidence for exact boundaries.
