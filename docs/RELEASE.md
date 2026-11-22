# Installing a source release

The archive contains the application, exact dependency lock, fixtures, verification scripts and project documentation. It excludes installed dependencies, downloaded browsers, scan history, temporary files, secrets and course-report artifacts. Node is not bundled. Keep the archive and its SHA-256 file together.

## Requirements

- Node.js 24.12 or newer, with npm.
- Windows with its built-in tar command, or a compatible tar command.
- Internet access for the locked npm dependencies and matching Chromium download. No API key or cloud account is required.
- One application instance per database.

The verified platform is Windows and Chromium. Other operating systems are not certified. Node's built-in SQLite API is experimental in the tested runtime. Development dependencies are required to run TypeScript with tsx; do not install with --omit=dev.

## Build and verify

```powershell
npm.cmd run verify
npm.cmd run test:ui
npm.cmd run test:regression
npm.cmd run release:package
npm.cmd run release:verify
```

The package command produces artifacts/SDS-09-1.0.0.tar.gz and its .sha256 file. RELEASE-MANIFEST.json lists each source file's size and SHA-256. The packager uses an explicit file list and rejects symbolic links and excluded data paths. Packaging alone does not certify that tests passed.

The install verifier checks the checksum and manifest, extracts into a new folder under tmp/, installs exact dependencies, and runs verification, UI and keyboard/responsive suites. By default it uses an empty npm cache and Chromium directory. For unavailable or slow downloads, explicit --browser-cache and --npm-cache paths may reuse matching downloaded packages. For example, npm.cmd run release:verify -- --browser-cache C:\Users\ibrah\AppData\Local\ms-playwright. The extracted application and node_modules are always new; the result records every reused cache path. A cache-backed run does not verify a cold browser download.

Logs and result.json are written under artifacts/clean-install/. Failed checks return a nonzero exit status. The isolated workspace remains available for diagnosis; the production database is never used. This tests a fresh application installation on the existing Windows/Node environment, rather than a fresh operating system. Installation steps have a ten-minute timeout; on Windows, the verifier stops the timed-out child process tree.

## Install in a new folder

```powershell
Get-FileHash -Algorithm SHA256 .\SDS-09-1.0.0.tar.gz
Get-Content .\SDS-09-1.0.0.tar.gz.sha256
tar -xzf .\SDS-09-1.0.0.tar.gz
Set-Location .\SDS-09
npm.cmd ci
npm.cmd run setup
npm.cmd start
```

Compare the two hash values before extraction. Open the local address printed by the server. Start.cmd performs installation and browser setup on Windows. The default address is http://127.0.0.1:4210. PORT selects another local port; 0 requests an available port. Invalid settings fail before creating a database.

## Preserve an existing installation

Stop the application and back up its entire data directory, including any SQLite WAL/SHM files. Extract the release into a separate folder. Keep the existing database in place and point SDS09_DB_PATH to its absolute path, or copy the stopped backup into the new installation's data folder. Never replace existing history with an empty directory. Keep the backup until the expected history is available.

Schema 4 migrations preserve scans, human records and local copies; temporary-database tests cover them. A newer unsupported schema is refused. Do not change its version or delete history to bypass the error. Installing an older source archive does not roll back an upgraded database.

## Failures

| Symptom | Action |
| --- | --- |
| Node version rejected | Install Node.js 24.12 or newer and reopen the terminal. |
| EADDRINUSE | Stop the other application or choose another PORT. |
| Database cannot open | Check SDS09_DB_PATH and write access; retain the original database and backup. |
| Database schema is newer | Use a compatible application version; do not reset the database. |
| Chromium executable missing | Run npm.cmd run setup and retry. Use the same PLAYWRIGHT_BROWSERS_PATH during setup and startup if set. |
| Audit or export fails | Read the visible error and server log, resolve the cause and retry. A failed scan does not create a successful empty result. |
| Public URL rejected | Use a supported public HTTP/HTTPS address on port 80/443. Private, reserved, mixed-DNS and outside-origin crawl destinations remain blocked. |

Installation and interface tests do not complete human checks. An actual reviewer must perform and record keyboard usability and screen reader observations.
