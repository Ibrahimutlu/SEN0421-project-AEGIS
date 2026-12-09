# SDS-09 — Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform

**Course:** SEN0421 · **Project code:** SDS-09 · **Product name:** AEGIS (Accessibility Evaluation and Guided Improvement System).

The heading above is the original course topic and the authoritative project title. AEGIS names its implementation; it does not replace SDS-09 or the original assignment name in the repository, documentation or final submission. See [project identity](docs/PROJECT_IDENTITY.md).

**Windows delivery:** Extract `AEGIS_SDS09_Final.zip`, read `START_HERE.txt` and run `AEGIS-Setup.exe`. The installer includes the runtime and browser, six examples, guide, tour, terms and notices. No separate Node.js installation is needed by the evaluator. The ZIP excludes course reports. See [installation instructions](installer/README.md).

**SEN0421 final project / group SDS-09.** AEGIS is a local workspace for WCAG 2.1 A/AA audits, saved evidence, explicit human review and reversible corrections to an offline copy. The Stitch-based carbon/platinum interface provides separate workspace modules, a mobile navigation menu, a visible improvement directory, recommendation search and removable filters. Controls use 6px radii and panels use 8px radii. Short transitions respect reduced-motion preferences. Product branding uses AEGIS; historical report titles, storage identifiers and package paths retain SDS-09.

**For the instructor:** [Run and evaluate the project](docs/EVALUATION.md) · [Final report R05, release 1.1.0 (PDF)](reports/instructor-template/final/SDS-09_Final_Project_Submission_R05_IKU_EN.pdf) · [Final report (Word)](reports/instructor-template/final/SDS-09_Final_Project_Submission_R05_IKU_EN.docx) · [Presentation video](https://youtu.be/EoMjeiWhk-k?si=Efl0Lt1uG_5jtEqE)

**Design handoff:** [Design rules](docs/DESIGN.md) · [Stitch brief](docs/STITCH_PROMPT.txt) · [Online feasibility](docs/ONLINE_READINESS.md). The current app remains local; a published design preview does not deploy the audit backend.

## Run on Windows

Install **Node.js 24.12 or newer**. Then open PowerShell:

```powershell
git clone https://github.com/Ibrahimutlu/SEN0421-project-AEGIS.git SDS-09
cd SDS-09
npm.cmd ci
npm.cmd run setup
npm.cmd start
```

Open **http://127.0.0.1:4210**. Keep the server terminal open; press **Ctrl+C** to stop.

If Git is unavailable, use **Code → Download ZIP**, extract the archive, open PowerShell in the extracted folder and run the last three commands. You can also double-click [Start.cmd](Start.cmd) after installing Node.js.

Setup downloads the matching Chromium. No API key, cloud account, Docker or external database is needed. The verified environment is **Windows x64**; the Linux-inspired appearance does not imply a verified Linux installation.

If you received the separate prepared Desktop package, use its **START.cmd**, **STOP.cmd** and **RUN-TESTS.cmd**. Its runtime and browsers are already included. The source checkout above and the Desktop package have different launch layouts; see [PORTABLE.md](docs/PORTABLE.md).

## Guided evaluation

All controlled examples below work without contacting an external website.

| Action in the application | Expected result |
| --- | --- |
| Select **Example with known issues**, then **Start audit**. | **5** automatic rule groups; inspect the affected HTML, selector and WCAG criterion. |
| Select **Corrected example**, then **Start audit**. | **0** selected automatic violations for that fixture. |
| Run **Remediation preview examples**. In **Suggested improvements**, select **Normalize the declared language tag**. Review its conditions, select the correction checkbox, then **Continue to local copy** → **Create local copy**. | The exact finding opens automatically. Offline baseline **6** → applied copy **5**. Inspect the diff; **Undo local change** and **Rescan local copy** restore **6**. |
| Save a note under **Human verification checklist**, keeping the result **Not tested**. | The note persists without inventing a human pass. |
| Download JSON/HTML or open the printable report. | Saved findings, human status and current local-copy comparison are included. |
| Stop and restart, then open **Saved audits**. | Original audits and saved notes remain available. |

Use the [evaluation walkthrough](docs/EVALUATION.md) for exact steps, public URL scanning, bounded crawling and interpretation.

## Interface preview

Screenshots use temporary, controlled fixture data.

![AEGIS carbon/platinum workspace with source controls and modular tool access](docs/images/workspace.png)

[Finding navigator](docs/images/finding-navigator.png) · [Improvement directory](docs/images/improvements.png) · [Finding details and live summary cards](docs/images/findings.png) · [Mobile layout](docs/images/mobile.png)

## Run automated verification

```powershell
npm.cmd run verify
npm.cmd run test:ui
npm.cmd run test:regression
npm.cmd run test:ergonomics
npm.cmd run test:feedback
npm.cmd run test:onboarding
npm.cmd run demo:delivery
```

The eight bundled gates check TypeScript, **56 automated tests**, six-fixture interface workflows, **14 responsive/keyboard application states**, modular ergonomics at four widths, notification feedback and reduced motion, onboarding, and a controlled correction/crawl demonstration. The onboarding gate covers the eight-step tour, preserved drafts, Help/Terms/Privacy/Team, dialog focus and persisted welcome dismissal. Any failed check exits with a nonzero status. Screenshots and generated demonstration evidence appear under `artifacts/`.

The controlled demonstration reproduces findings **5/0**, offline correction **6/5/6**, and a crawl with **two completed pages and one failed page**. Failures preserve completed evidence.

For an optional real public-page check:

```powershell
node.exe --import tsx scripts/verify-public-url.ts
```

This requests `https://example.com` and needs Internet access. Counts from a live website depend on its current content.

## Submission and evidence

| Material | Where to look |
| --- | --- |
| Final submission R05, release 1.1.0 | [PDF](reports/instructor-template/final/SDS-09_Final_Project_Submission_R05_IKU_EN.pdf), [Word](reports/instructor-template/final/SDS-09_Final_Project_Submission_R05_IKU_EN.docx), [authoring source](reports/instructor-template/final/SDS-09_Final_Project_Submission_R05_IKU_EN.md) |
| Requirements and traceability | Final report section 2; [scope](docs/SCOPE.md) |
| Architecture and data model | Final report section 3; [architecture](docs/ARCHITECTURE.md) |
| Tests and standards evidence | Final report section 4; [standards mapping](docs/STANDARDS_MAP.md), [test evidence](docs/TEST_EVIDENCE.md) |
| Final report validation | [Release 1.1.0 final-submission records](reports/evidence/Final_Submission_1_1/) |
| Earlier report sequence | [R01–R04](reports/instructor-template/progress/) and [reporting policy](docs/REPORTING.md) |
| Installer and current package verification | [Installer delivery records](reports/evidence/Installer_Delivery/); [earlier portable R05 records](reports/evidence/R05_Final/) |
| Team and assigned responsibilities | [Team roster](docs/team.json); final report front matter |

**Presentation video:** [Watch the SDS-09 / AEGIS project presentation](https://youtu.be/EoMjeiWhk-k?si=Efl0Lt1uG_5jtEqE). The same supplied URL belongs to the final report's **Live Demo / Presentation Video Link** field. This is a recorded presentation; the application remains local rather than a hosted public service.

## Implemented scope

- Static public-page audits with checked DNS, pinned requests, redirect/resource limits and cancellation.
- Findings filters; contrast, accessible-name/ARIA and bounded keyboard evidence.
- SQLite history, explicit human observations and stale-write protection.
- A selected deterministic correction in an isolated local copy, with diff, undo and rescan.
- Exact-origin crawling with depth/page limits and retained partial outcomes.
- Saved JSON, inert HTML and printable exports.

The server listens on **127.0.0.1**. Public scans exclude page scripts, frames, authentication and dynamic interaction. A failed scan remains an error, not an empty successful result. Zero automatic violations does not establish WCAG conformance. Real keyboard usability and screen reader checks remain separate.

## Data and troubleshooting

Source/portable history is stored in `data/scans.sqlite`. Installed AEGIS keeps its data and logs under `%LOCALAPPDATA%\AEGIS`, separately from its program files; uninstall retains that user-data folder. Stop the application before backing up the **entire data folder**, including any WAL/SHM files. Source control excludes local history, installed dependencies, downloaded browsers and generated application artifacts.

| Issue | Next action |
| --- | --- |
| Node version rejected | Install Node.js 24.12+ and reopen the terminal. |
| Chromium missing | Run `npm.cmd run setup`, then retry. |
| Port 4210 is busy | Stop the other instance, or set `$env:PORT=4211` before starting. |
| Public URL rejected | Use a permitted public HTTP/HTTPS host on port 80/443. Private/reserved destinations remain blocked. |
| Scan or export fails | Keep the error/evidence and retry after resolving the cause. Do not reset the database. |

Further detail: [user guide](docs/USER_GUIDE.md) · [human verification](docs/HUMAN_VERIFICATION.md) · [API reference](docs/API.md) · [release/install guide](docs/RELEASE.md) · [limitations](docs/LIMITATIONS.md).

## Repository map

| Path | Purpose |
| --- | --- |
| `src/` | API, scanner, request policy, storage, review, correction, crawl and export modules |
| `public/` | Dark workspace interface and live audit presentation |
| `fixtures/`, `tests/` | Six controlled examples and automated checks |
| `scripts/` | Verification, screenshots, demonstration and release tools |
| `docs/` | Requirements, architecture, operation, evaluation and standards records |
| `reports/` | Final/progress documents and preserved verification summaries |
| `portable/` | Source helpers for the separately prepared Windows package |

Run `npm.cmd run docs:screenshots` to recreate the documentation images from an in-memory test store. The [roadmap](docs/ROADMAP.md) defines the 14-stage delivery scope; [progress.json](docs/progress.json) records the final reporting state.
## Windows installer delivery

Evaluators can use **AEGIS-Setup.exe** without installing Node.js or a browser. The per-user installer bundles the runtime, six examples, an eight-step guided tour, usage guide, academic evaluation terms, privacy information and third-party notices. Start with **Start guided tour** on the home screen. See [installation and evaluator instructions](installer/README.md) for data locations, the 5/0 and 6/5/6 verification journeys, automated checks and uninstall behavior. The executable is not digitally signed. The final course report is a separate deliverable.
