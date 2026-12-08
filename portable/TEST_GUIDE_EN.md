# SDS-09 desktop test guide

This Windows x64 package includes Node.js 24.12, the locked application dependencies, matching Chromium, source code, fixtures, tests and final report. Keep the entire folder together. Controlled examples work without installation or an Internet connection. Public website scanning requires Internet access.

## Start and stop

1. Double-click START.cmd in the package root. Keep its console open.
2. The included Chromium opens the application. The console prints the local address and selects an available port automatically. If the window does not open, copy that address into a browser.
3. Use STOP.cmd or press Ctrl+C in the server console to stop gracefully. Close the browser window afterward. Use one application instance per package.

The folders runtime, browsers, app and tools are required. Your saved audits are kept in data/scans.sqlite. Before moving or updating, stop the application and back up the entire data folder, including any WAL/SHM files. The package begins without the workspace's user database.

## Run all automated checks

Double-click RUN-TESTS.cmd. It checks TypeScript, runs all 56 automated tests, exercises the interface, runs 14-state responsive/keyboard regression and repeats the controlled delivery demonstration. Wait for the final passed or failed message. The window pauses so that you can read it.

Open logs/verification-result.json: passed must be true and every step exitCode must be 0. Per-step text files contain detailed output. Generated screenshots and controlled demonstration files are in app/artifacts/. These automated runs use temporary or in-memory stores; they do not fill your normal audit history. Actual keyboard usability and screen reader checks are separate.

## Guided application checks

| Check | Steps | Expected result |
| --- | --- | --- |
| Known defects | Under Scan a page, choose Example with known issues and press Start audit. | Audit completed and saved; five automatic rule groups. Expand each finding to inspect its selector, HTML and criterion. |
| Corrected fixture | Choose Corrected example and start the audit. | Zero selected automatic violations. This result is scoped to the example and automated rules. |
| Filters | Reopen the known-issues audit. Try Finding type, Impact, Rule or criterion and Element or selector. Enter 1.4.3 for a criterion filter, then clear it. | Only matching findings appear; clearing filters restores the list. The stored audit and exports retain the complete evidence. |
| Contrast | Run Contrast test cases and inspect measured evidence. | Exact normal/large-text thresholds and uncertainty are visible. Complex backgrounds remain review items. |
| Names and ARIA | Run Accessible names and ARIA examples; expand explanations and image context. | Name, label, role and state evidence stays distinct. Image purpose and suitable alternative text remain reviewer decisions. |
| Keyboard evidence | Run Keyboard behavior examples and expand Keyboard behavior evidence. | Sampled order, focus signals, possible traps and probe limits are shown. Interpret this evidence together with an actual human check. |
| Human notes | Expand Human verification checklist, choose a check, keep Result as Not tested, enter a note and select Save check. Reopen the audit. | The saved note persists, while the result stays Not tested. Do not use Pass or Fail for an unperformed check. |
| Local correction | Run Remediation preview examples. Expand Remediation: Normalize the declared language tag, inspect the condition and select the reviewed-language checkbox. Under Local remediation workspace select Create local copy. | Offline baseline has six rule groups; applied copy has five. Inspect/download the HTML or patch. Only a separate local copy changes. |
| Undo and rescan | In the saved local copy select Undo local change, then Rescan local copy. | Baseline bytes are restored. The new current offline audit returns to six rule groups; original audit evidence remains unchanged. |
| History and restart | Save an audit and a Not tested note. Use STOP.cmd, restart with START.cmd, and open Saved audits. | The audit, original evidence and saved note remain available. |
| Export | Save notes first. Use Download JSON report, Download HTML report and Open printable report. | Saved evidence, human status and current local-copy comparison are included. Unsaved notes and display filters are excluded. Print from the printable view if needed. |
| Public URL | Choose Public web address and use an HTTP/HTTPS page on a public host. | A permitted static scan or a clear failure. Author scripts, signed-in and dynamic states are outside this scan. Findings depend on the page. |
| Restricted URL | Enter http://127.0.0.1/ as a public-scan target. | The address is rejected. A failed scan must not appear as a successful empty audit. |
| Limited crawl | Expand Limited site crawl. Use a permitted public seed, three page attempts and depth one. Start and observe outcomes; try cancellation while work is active. | Only discovered links in the exact origin are considered. Limits and stop reasons are visible; failures/cancellation retain completed pages. A page without eligible links may produce only one page. |

The automated demonstration uses a controlled in-memory site graph to reproduce two completed crawl pages and one failed page without depending on a live website.

## Perform the remaining human checks

Use app/docs/HUMAN_VERIFICATION.md. Review the actual page state using Tab, Shift+Tab, Enter, Space and component-specific keys. Observe meaningful focus, task completion and exits from components. For a screen reader, record the actual reader, version, browser, navigation mode, tasks and announcements. A Windows reviewer can use their own supported screen reader; this package does not bundle or simulate one.

Record Pass or Fail only after performing the selected check. Supply the reviewer, environment, observations, evidence and performed confirmation. Otherwise leave Not tested and document the scope in notes. An automated zero count does not establish full WCAG conformance.

## Troubleshooting and evidence

- If the application closes immediately, read the console message and logs/application.log. Confirm that runtime/node.exe and the browsers folder remain together with the app.
- If the package is already running, use STOP.cmd before starting another instance. A free local port is chosen automatically.
- If a public page fails, distinguish a rejected address, DNS/network error, timeout or blocked resource from an empty successful scan. Use the controlled examples to separate an installation issue from a website-specific issue.
- If a test fails, preserve logs/ and the failing screenshot/result before retrying. Do not replace the database or mark the check passed.
- reports/ contains the final Word/PDF, earlier progress reports, retained template and verification summaries. app/docs/ contains the architecture, release, standards and feature guides.
