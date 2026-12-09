# SDS-09 — Windows installer for the Accessibility Audit and Automatic Remediation Platform

**Original course topic:** Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. **Course:** SEN0421. **Product:** AEGIS. See [project identity](../docs/PROJECT_IDENTITY.md).

AEGIS 1.1.0 is a per-user Windows 10/11 x64 academic application. The installer includes Node.js 24.12.0, the matching Chromium build, application dependencies, six example fixtures, the eight-step tour, guide, terms, privacy information and upstream notices. No npm command or separate browser installation is needed by the evaluator. The installer and launcher are not digitally signed.

## Evaluator workflow

1. Run `AEGIS-Setup.exe`, read the academic evaluation terms and complete installation. Administrator access is not required for the default folder.
2. Open AEGIS from the Desktop or Start menu. Choose **Start guided tour** or **Open usage guide**. Help and the Terms, Privacy and Team tabs remain available in the footer.
3. Run the issue example (5 violation rules), then the corrected example (0). Zero automated findings does not establish full WCAG conformance.
4. Run the remediation example. Open **Improvements**, select **Normalize the declared language tag**, then continue to **Local copy**. Creating the corrected copy changes 6 violation rules to 5. Undo and rescan return the copy to 6. The source fixture is preserved.
5. Inspect evidence, record actual human observations, export a report and reopen a saved audit from History. All six examples remain available. Public URL scans require Internet; the examples work offline.
6. Close all installed AEGIS windows to stop its local service, or use **Stop AEGIS** from the Start menu. **AEGIS Automated Checks** runs the bundled verification suite and writes its result under the user-data logs folder.

Installed binaries default to `%LOCALAPPDATA%\Programs\AEGIS`. Audits, browser profile and diagnostic logs live under `%LOCALAPPDATA%\AEGIS`. Uninstall removes program files and shortcuts but keeps this separate user-data folder. Back up that folder while AEGIS is stopped. The portable Desktop package continues to use its existing `data` and `logs` folders; no history migration is performed.

## Rebuilding

Use the repository's pinned dependencies and a previously prepared portable package. Install the official Inno Setup compiler separately and inspect its publisher signature. This repository does not automatically download or execute a compiler. The build script uses the Windows .NET Framework C# compiler for the small launcher; no new runtime SDK is needed by the recipient.

```powershell
node scripts/build-handbook.mjs
# Optional: AEGIS_PORTABLE_ROOT, AEGIS_INSTALLER_PAYLOAD, INNO_COMPILER,
# AEGIS_INSTALLER_OUTPUT override the defaults in prepare-installer.mjs.
node scripts/prepare-installer.mjs
& .\tmp\installer-tools\inno\ISCC.exe /DPayload="C:\absolute\payload" /DOutputFolder="C:\absolute\output" installer\AEGIS.iss
node scripts/verify-installer.mjs
```

`AEGIS_SETUP_EXE` selects the EXE tested by the last command. Installer verification uses an isolated scratch installation and user-data folder, checks scans/copies, single-instance startup, restart, reinstall and retained data after uninstall. It does not assert fresh-OS compatibility, publisher reputation, or completed human accessibility checks. The final report and previous contribution allocations are excluded from the installer and remain separately controlled.

The Terms and Team view describe İbrahim Mutlu's primary cross-cutting planning, integration and delivery responsibilities as leader-reported. They do not invent measured effort percentages or replace other members' contributions.
