# User guide

## Start and retain history

Install Node.js 24.12+ and extract the application archive into a new folder. Run Start.cmd on Windows, or run npm.cmd ci, npm.cmd run setup, then npm.cmd start. Open the printed localhost address. The default is http://127.0.0.1:4210. Setup downloads the matching Chromium browser; existing downloads can be reused. No API key is needed. See RELEASE.md for failures, cache settings and backup instructions.

Use one application instance per database. Audits are saved in data/scans.sqlite. Before moving or upgrading, stop the application and back up the entire data folder, including any WAL/SHM files. Do not replace an existing database with an empty one. PORT changes the local listening port; SDS09_DB_PATH selects a database path.

## Audit a page

1. Under Scan a page, choose a controlled example or Public web address.
2. For a public page, enter an HTTP/HTTPS address using port 80 or 443. Private and reserved destinations are rejected.
3. Choose Start audit. The result is saved automatically. A failed scan shows an error; it does not create a successful empty audit.
4. Review the target, rendering scope and any partial-result explanation before interpreting counts.

URL mode loads static HTML/CSS with site scripts, frames and authenticated states excluded. A live website can differ from this rendering. One scan, crawl or local-copy job runs at a time.

## Read findings

Use Finding type to separate Violations from Needs review. Impact, Rule or criterion and Element or selector narrow the visible list. Each finding preserves the rule, WCAG references, selector and HTML evidence. Filtering changes the display, not the saved audit or export.

Expand explanations for names, labels and ARIA. Image alternatives needing context review preserves declared text without deciding an image's purpose. Contrast evidence shows measured pairs and thresholds; uncertain backgrounds remain review items. Keyboard behavior evidence shows sampled Tab/Shift+Tab order, focus signals, possible traps and traversal limits. These observations require interpretation in the actual page state.

## Record human checks

Expand Human verification checklist. Choose a check and record observations. Leave Result as Not tested for unperformed work; notes can be saved in that state. Pass or Fail requires reviewer, environment, notes, evidence and confirmation that the check was performed. For a screen reader, record its version and navigation mode.

Choose Save check. A concurrent-edit error preserves your draft; review the saved version before using Discard edits and reload checklist. Draft switching is supported within the page, but unsaved text does not survive browser reload. References are plain text, not uploaded or independently verified. A new audit starts with a new untested checklist. See HUMAN_VERIFICATION.md.

## Create a local correction

Run Remediation preview examples. Open Remediation: Normalize the declared language tag, inspect its condition and select the reviewed language-format checkbox. Open Local remediation workspace and choose Create local copy.

Compare Offline baseline, Applied copy and Current local audit. In the controlled example, the automatic count changes from six to five. Download the HTML or patch. Undo local change restores exact baseline bytes and clears the current result until Rescan local copy records it; the example returns to six. Saved local copies survive restart.

Only the existing root language declaration's separator/casing is eligible. Names, labels, descriptions, states and colors require human decisions. Copies exclude active content and external resources; the comparison concerns the offline baseline. External sites and source files are not edited. Older audits without a valid snapshot cannot create a copy. See LOCAL_REMEDIATION.md.

## Crawl a limited sample

Expand Limited site crawl. Enter the canonical seed address, select 1-10 page attempts and depth 0-2, and choose Start site crawl. Depth 0 is the seed. Only discovered static links in the exact scheme/hostname/port origin are followed. Redirects outside that origin are rejected.

Read each page outcome and the stop reason. Failed pages do not discard completed audits. Cancel site crawl retains completed work. Open page audit loads a saved page into the ordinary audit workflow. Saved jobs can be reloaded; an interrupted queue does not automatically resume. See CRAWLING.md.

## Export and revisit

Save human notes before exporting. Download JSON report contains full saved evidence; Download HTML report produces a self-contained readable file. Open printable report opens the same saved information in a new tab for browser printing or PDF. Exports include saved human records and up to 20 recent local-copy comparisons with omissions disclosed. Unsaved notes and display filters are excluded.

Saved audits lists stored results. Opening a historical audit preserves its original evidence; newer fields missing from an old audit are identified explicitly. Downloaded files can contain target HTML and reviewer observations; store and share them according to the team's needs. See AUDIT_EXPORT.md.

## Interpretation

Zero automatic violations is a result for the selected rules, rendering and states. It does not certify WCAG conformance, screen reader compatibility, legal compliance or an accessible PDF. Real human keyboard and assistive technology checks remain required.
