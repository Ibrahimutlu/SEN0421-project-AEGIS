# Regression verification

Stage 13 checks a source installation and the application's own controls. It does not create a course progress report or record human accessibility passes.

| Area | Executable evidence | Boundary |
| --- | --- | --- |
| Types and service behavior | npm.cmd run verify; tests/ | Temporary/in-memory databases and controlled transports; no production-history reset. |
| Installation | npm.cmd run release:verify | New application folder and npm ci; optional reused download caches are identified in the result. Existing Windows/Node environment. |
| Entry point | tests/startup.test.ts | Real child server, invalid/occupied ports, unusable/newer database, absent Chromium, history after restart. |
| Feature integration | npm.cmd run test:ui | Six fixtures, filters, saved reviews/conflicts/drafts, local copies/undo/rescan, crawl/cancellation, export and printable HTML. |
| Keyboard | npm.cmd run test:regression | Actual Tab, Shift+Tab, Enter, Space, arrows and text entry; no pointer activation in the scripted journey. |
| Responsive layout | Both interface suites | 1440, 768, 390 and 320 CSS-pixel viewports; page overflow, table keyboard scrolling and screenshots. |
| Own automatic accessibility | Both interface suites | axe WCAG 2.1 A/AA rules in tested visible states; incomplete rules remain review evidence. |
| Release integrity | RELEASE-MANIFEST.json and .sha256 | Explicit source selection, byte lengths and SHA-256; dependencies, data and course reports excluded. |

## Keyboard journey

The skip link moves focus to the main region without adding a sequential tab stop. The journey selects the remediation fixture, starts the audit, filters findings, traverses backward, opens a recommendation, selects a language-format correction, creates an offline copy and reaches the code-diff region. It opens contrast evidence, scrolls the narrow table by keyboard, saves an explicitly untested observation, downloads JSON and opens history. A synthetic scan failure verifies the visible error, released controls, unchanged human status and a successful retry.

The journey runs at 1440 px and 320 px. Each visited target must be keyboard-reachable, intersect the viewport and expose the configured focus outline in computed styles. These observations do not establish that a person perceived the indicator or found the workflow understandable. Screenshots support visual inspection; no screen reader is driven by these scripts.

## Evidence and gate

artifacts/stage13/result.json contains state checks, focus observations, incomplete-rule IDs and humanChecksPerformed=false. Screenshots show skip focus, local-copy focus, human records, table scrolling, errors and responsive layouts. The clean-install workspace contains independently generated evidence. artifacts/clean-install/result.json and per-step logs identify the archive, hash, workspace and exit codes.

Complete stage 13 only after verify, UI, keyboard/responsive checks and fresh installation pass, and screenshots are inspected. Record actual outcomes and limitations in DAILY_LOG.md. If the release source changes, rebuild the archive and verify that final archive again.

Real NVDA/VoiceOver sessions, human keyboard usability, PDF tagging, non-Windows installation and full WCAG conformance remain outside this automated gate. IP pinning, checked redirects/subresources, static rendering, budgets, concurrency, migrations and offline-copy safeguards retain their negative tests.

A warm download cache does not reuse node_modules or application data: npm ci still constructs a new dependency tree from the archive's lockfile. Record cache-backed verification separately from a successful cold download. Retain any interrupted installation evidence rather than overwriting it with a passing result.
