# Course delivery package

The delivery archive is delivery/SDS-09_Course_Delivery.zip with a separate SHA-256 file. Read START_HERE.md inside it. The application source archive is application/SDS-09-1.0.0.tar.gz; extract it and follow USER_GUIDE.md or Start.cmd. Node and matching browser downloads are prerequisites, not bundled binaries. Production scan history is excluded.

The package includes the technical course report, user guide, architecture, standards/SDLC traceability, limitations, acceptance matrix, controlled demonstration and actual test/installation evidence. The supplied R01 is preserved under progress-reports/ with its original stage 1-9 scope. The technical course report describes the delivered system and does not add an R02 or a peer-score entry.

## Rebuild

Run npm.cmd run verify, npm.cmd run demo:delivery and npm.cmd run release:package. Verify the source archive with npm.cmd run release:verify, using explicit cache options from RELEASE.md where necessary. The install verifier also runs the UI, keyboard and delivery demonstration suites.

Generate the technical PDF with scripts/build-course-report.py using Python with reportlab and pypdf. Render it with pdftoppm, inspect every page and record the inspection in the PDF check evidence. Build the final ZIP with scripts/package-delivery.py. Document generation is optional for running the application and requires a separate Python environment. App dependencies remain locked.

The source manifest and ZIP manifest list byte lengths and hashes. Compare the ZIP against its adjacent .sha256 file, then inspect manifest.json inside it. The package verifier reopens the finished ZIP and checks every entry. No database, credentials, original course source files, installed packages or browser binaries are bundled.

After all 14 stages pass and the handoff is verified, stop the daily development automation. Future maintenance and any additional progress report require a new user instruction. Existing illustrative assessment values are preserved; this package does not settle or reinterpret them as measured contributions.
