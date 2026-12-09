# SDS-09 — Online feasibility for the Accessibility Audit and Automatic Remediation Platform

**Original course topic:** Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. **Product:** AEGIS · **Course:** SEN0421. See [project identity](PROJECT_IDENTITY.md).

AEGIS can technically become a hosted service, but this revision is a local application. This assessment does not publish or expose it.

## Current code evidence
- src/server.ts binds the HTTP server to 127.0.0.1.
- src/app.ts rejects non-local Host values and accepts only an http same-origin Origin value. A public HTTPS domain requires a deliberate trusted-host/origin and proxy policy.
- All requests currently share one ReportStore and a single in-process scan/crawl/copy slot. There is no account/session layer or per-user ownership boundary. Exposing this directly would share stored evidence and operations.
- Chromium and Node.js 24.12+ execute server-side. SQLite requires durable local storage; starting another instance does not create a coordinated job queue.
- Public page fetching already validates and pins DNS/IPs, blocks private addresses and limits redirects/resources. These protections must remain in any hosted design.

## Practical routes
1. Visual prototype: Stitch-generated frontend can be presented online. This demonstrates the interface; actual scans, storage and local-copy operations still require the backend.
2. Restricted instructor/team demo: one managed Node/Chromium instance, durable SQLite volume, HTTPS reverse proxy, explicit host/origin policy and authentication before all application routes. Retain one job slot, restrict users, apply request quotas and verify backup/restart behavior. This is the smallest credible live-scanning deployment.
3. Public multi-user service: identity and audit ownership, isolated user data and exports, job queue/workers, job quotas and rate limits, abuse controls, retention/deletion rules, restricted browser workers, durable storage and deployment monitoring. Add negative access-control, proxy/origin and concurrency tests before deployment.

Static HTML hosting alone cannot execute the current scanner. A long-running Node/Chromium service or equivalent worker infrastructure is required. No hosting cost or provider suitability has been measured. Deployment is a separate task from the present branding/design handoff.

## Stitch references
- https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/
- https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/
- https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-updates/

Google describes image/text-led design, reusable DESIGN.md rules and web publishing/export. Those design/publishing capabilities do not establish that AEGIS's backend is configured or deployed.

## Next implementation milestone

The Stitch interface remains connected to the existing local API. The recommended next milestone is a restricted instructor/team demonstration, with authentication before every application/API route, explicit trusted host and HTTPS origin handling behind a reverse proxy, one durable SQLite volume, one worker/job slot, quotas and backups. Verify unauthorized requests, hostile Host/Origin values, persistence after restart and existing network restrictions before exposing the service. Public multi-user operation remains a later milestone requiring per-user record ownership and queued workers. The UI migration alone does not satisfy these deployment requirements.
