# Self-contained Windows desktop package

The final delivery provides a separate Desktop layout: app/ with the locked dependency tree, runtime/ with Node.js and npm, browsers/ with matching Chromium downloads, tools/, reports/, logs/ and data/. The final interface refresh updates public/ with the dark, square-cornered workspace; backend, fixture and test behavior is retained.

START.cmd selects an available localhost port and opens the bundled Chromium. STOP.cmd uses a package-specific local named pipe to request the application's existing graceful SIGINT shutdown. RUN-TESTS.cmd invokes the included Node.js directly for type checks, all automated tests, interface, regression and controlled demonstration steps. Paths are resolved relative to the package, including the browser cache and database; no globally installed Node.js is needed for those entry points.

The app and browser files must remain together. Fixture workflows require no installation or Internet download. Public URL work still requires network access. The package is verified on Windows x64; it does not bundle assistive technology or certify accessibility. Follow TEST_GUIDE_EN.html at its root for expected results and app/docs/HUMAN_VERIFICATION.md for real human checks.

The user's existing workspace database is excluded. Package scans use data/scans.sqlite; back up the whole data folder after stopping the app. Automated tests use their own temporary/in-memory stores. Existing source installation and release guides remain available for development workflows.

The source helpers under portable/ are copied into this prepared layout. They are not standalone launchers for a Git checkout: use the repository root Start.cmd or the README commands for source installation. The evaluation walkthrough is docs/EVALUATION.md, and final interface records are under reports/evidence/Final_Interface/.
