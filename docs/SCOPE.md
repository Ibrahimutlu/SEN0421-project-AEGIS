# Scope and technical decisions

## Project brief

**Original title:** Accessibility (WCAG 2.1 / ISO/IEC 40500) Audit and Automatic Remediation Platform. **Project code:** SDS-09 · **Course:** SEN0421 · **Product:** AEGIS. This full title remains authoritative; see [project identity](PROJECT_IDENTITY.md).

SDS-09 is an accessibility audit and automatic remediation platform for course SEN0421. The brief names contrast, screen reader compatibility and keyboard navigation. Its deliverables section is empty, so the roadmap defines the implementation scope.

## Target and standards

The primary target is WCAG 2.1 Level AA, including Level A. Automated checks include WCAG 2.0 A/AA and WCAG 2.1 A/AA tags. Each finding preserves the rule, impact, HTML evidence, selectors and applicable WCAG criteria. Incomplete checks remain separate.

- WCAG 2.1: https://www.w3.org/TR/WCAG21/
- Contrast minimum 1.4.3: https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
- ISO/IEC 40500:2012 adopts WCAG 2.0: https://www.iso.org/standard/58625.html
- ISO/IEC 40500:2025 adopts WCAG 2.2: https://www.w3.org/news/2025/web-content-accessibility-guidelines-wcag-2-2-approved-as-iso-iec-international-standard/

The brief places WCAG 2.1 and ISO/IEC 40500 together, but they are not identical editions. The application does not claim ISO certification or legal compliance. SDLC records organize requirements, design, implementation and verification; they do not claim certified compliance with an SDLC process standard.

## Architecture

English HTML/CSS/JavaScript interface -> Express API -> Playwright/axe-core and contrast sampler -> SQLite report store. Node.js 24.12+, TypeScript and pinned dependencies. The built-in SQLite module is experimental in the tested Node version; data migrations are versioned and newer schemas are refused.

The URL loader resolves each destination, rejects non-public or mixed DNS answers and connects directly to an approved IP. It preserves Host and TLS server name and validates each redirect. The browser receives intercepted responses, never an unchecked network continuation. A restrictive content security policy disables site scripts, frames, workers, connections and form actions. Service workers and downloads are disabled. Only static HTML/CSS/image/font GET requests are allowed.

Limits: four redirects per resource, 40 requests, 2 MiB per response, 10 MiB total, six-second resource inactivity timeout and 30-second scan deadline. Every blocked resource is recorded. Ports are restricted to 80 and 443. The local application rejects cross-origin and unexpected Host requests. These are application-level safeguards; deployment outside localhost would require network isolation and further review.

## Contrast interpretation

Relative luminance follows WCAG: sRGB linearization with the 0.04045 boundary, then the ratio (lighter + 0.05)/(darker + 0.05). Normal text requires 4.5:1; text at least 24 CSS px or bold text at least 18.6667 CSS px requires 3:1. Decisions use unrounded ratios.

The sampler examines up to 500 visible HTML elements containing direct text. It records foreground/background colors, size, weight, ratio and threshold. Gradients, background images, transparency, blending, generated content, unsupported colors and detected overlaps are referred for review. Disabled controls are not applicable. Logo/incidental-text exceptions and actual visual composition require human judgment. SVG text and canvas text are not automatically certified. Axe findings remain authoritative automated rule results; sample statuses provide additional evidence.

## Accessible names and ARIA

New scans attach English explanations to supported name, label, role/structure and state/property findings. Each explanation identifies what to inspect and what still requires human verification. Rule evidence and WCAG links are preserved. Unsupported rule IDs retain their original engine guidance without an invented category.

Image context records preserve declared alt, aria-label, aria-labelledby and role values for up to 100 visible img or image-input elements in the main document. Every item remains needs-human-review with purpose not determined, including images with existing or empty alternatives. Link/control context and declared hidden/presentational intent are observations, not verified classifications. CSS backgrounds, SVG/canvas and shadow-tree images require separate review. Declared ARIA text is not presented as a computed accessible name. The cap and its truncation are disclosed.

Existing saved audits are read without rewriting their report JSON. The interface identifies audits that predate image context evidence. Human observations use the separate checklist records described below.

Sources: [Name Role Value](https://www.w3.org/WAI/WCAG21/Understanding/name-role-value.html), [Labeling Controls](https://www.w3.org/WAI/tutorials/forms/labels/), [Image alternative decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/).

## Keyboard behavior

Each new audit records real Playwright Tab and Shift+Tab steps in the current main-document state. The report preserves direction, sequence, selector, HTML snippet, declared text, tabindex, focus-visible state, bounding rectangle, viewport presence, ancestor visibility, a center-point overlap check and sampled CSS before/after focus. Declared text is context evidence, not a computed accessible name. Positive tabindex values are flagged for review; differences between DOM, visual and focus order do not alone establish a failure.

Traversal begins at a document boundary in each direction. A temporary focus marker and at most four preparation keys reach that boundary; the marker is removed before sampling. This avoids skipping the lowest positive tabindex when starting from a programmatically focused body. If preparation is intercepted or the boundary cannot be reached, the sample is incomplete rather than a pass. Focus and scroll restoration is attempted and its outcome is recorded; focus-event side effects cannot be undone.

Limits: 32 recorded steps per direction, 200 candidate elements and a shared five-second budget checked between actions. Stop reasons, unvisited candidates, entry preparation counts and truncation are exported. Frames and shadow hosts stop traversal for separate testing. Candidate counts do not define the expected number of native tab stops: radio groups and other native controls can have their own navigation rules.

The focus-style signal compares outline, shadow, border, text and background properties with an unfocused sample. Outline-property changes are ignored when neither state paints an outline. A change is evidence only; it does not establish visible contrast, sufficient area or accessibility. No change, opacity-zero ancestors, out-of-viewport focus and center-point coverage produce human-review concerns. Pseudo-elements, clipping, animations and other composition effects can escape this sample.

Repeated focus without a document boundary is reported as a possible keyboard trap. The probe does not activate controls or try Escape, arrow keys or documented exit shortcuts. An intentional modal loop may be valid when a usable exit exists. All keyboard evidence retains needs-human-review status, including samples with no concerns. URL mode continues to disable author scripts and frames, so dynamic traps and unopened interaction states are excluded. Real keyboard operation and NVDA/VoiceOver checks remain unperformed.

The controlled keyboard fixture deliberately reverses two elements with positive tabindex, removes one focus outline and prevents Tab on one button. Tests cover observed priority order, both traversal directions, possible traps, a single native stop without a false trap, invisible focus, excluded controls, sampling limits, intercepted preparation, marker cleanup and focus/scroll/attribute restoration. Existing saved audits without keyboard evidence remain unchanged and show an explicit fallback in the interface.

Sources: [Focus Order](https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html), [Focus Visible](https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html), [No Keyboard Trap](https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html), [Playwright keyboard input](https://playwright.dev/docs/api/class-keyboard).

## Human verification records

The seven-item checklist covers keyboard operation, meaningful and visible focus, component exit methods, screen reader structure, names/roles/states, errors/status announcements and image meaning. Each item includes instructions and WCAG links. It is a partial review; completing every item does not establish full WCAG conformance or cover every component, state, device or assistive technology combination.

Records start not-tested, including audits with zero automated violations and legacy reports. Pass and fail require a reviewer, environment, observation notes, evidence text and an explicit performed confirmation. Draft notes may be saved while a check remains not-tested. The application records the user's assertion; it cannot establish who performed the check, validate the contents of a reference, or independently verify a screen reader session. No automated scan sets a human result.

Schema 2 adds a foreign-key-linked human_reviews table beside the existing scans table. Migration leaves original report JSON and scan history unchanged. GET review requests provide catalog defaults without inserting records. Each save uses a conditional revision check; stale or duplicate initial writes return 409 without overwriting the saved record. The latest record per item survives restart, including not-tested notes. This is not a full history of earlier review edits. A new scan has its own untested checklist; results are never copied forward automatically.

The form retains unsaved edits when switching checks or audits within the current page. Browser reload closes those unsaved drafts. The explicit discard/reload action refreshes saved records; a load failure hides the form and disables download rather than presenting an empty checklist as known data. Evidence and notes use text controls and text rendering. References are neither fetched nor uploaded, so recording evidence does not trigger remote resource loading. JSON downloads fetch a fresh saved checklist snapshot; unsaved drafts are excluded.

Tests use temporary or in-memory databases and explicitly synthetic records. They verify all states, required observations, field/body limits, local-origin protection, competing writers, per-audit isolation, schema 1 migration with byte-identical original JSON, restart persistence, form validation, draft switching, conflict recovery, safe text, unavailable data and download contents. These tests do not count as human keyboard or NVDA/VoiceOver checks. See [the human verification guide](HUMAN_VERIFICATION.md).

Sources: [W3C WAI Easy Checks](https://www.w3.org/WAI/test-evaluate/preliminary/), [Status Messages](https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html), [WCAG-EM overview](https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/).

## Remediation recommendations

Supported findings receive element-specific English recommendations, bounded DOM or computed-CSS diffs, conditions and manual verification steps. The known-issues fixture covers five distinct categories; additional patterns cover role/state problems and a narrow declared-language syntax candidate. Names, labels, image meaning, roles, states and colors remain human decisions. Every recommendation is not-applied, including deterministic candidates; incomplete findings are never promoted to confirmed failures or human passes.

Previews are read-only code strings collected before keyboard probing. They preserve current attributes and do not insert live markup or modify source files. DOM serialization and computed-style examples are distinguished from source-file patches. At most 100 supported finding nodes are sampled, with explicit snippet limits, skipped reasons, unsupported counts and truncation. Ambiguous selectors and frame/shadow targets do not receive invented diffs. Legacy report JSON remains unchanged; new reports save their previews with the audit. See [the remediation guide](REMEDIATION.md) for exact patterns, language-format guards, contrast calculations, limitations and source references.

## Local remediation

New audits capture at most 2 MiB of rendered main-document HTML before keyboard probing, with its SHA-256 hash and an explicit unavailable state when oversized. User selection of one supported language-format recommendation creates a separate static copy. The server validates the saved recommendation and snapshot hash, checks the current root attribute and requires the local rescan to remove the targeted syntax violation. It accepts no arbitrary edit, HTML, path or destination from the client. The narrow language-format conditions above still apply; no semantic text or state is generated.

The copy is processed in an isolated browser with author scripts, frames, workers, external resources, connections, form submissions and automatic navigation restricted. The only fulfilled request is the supplied local main document; every other browser request is aborted. Active/resource elements and attributes are removed, and the sanitized HTML is loaded afresh before the baseline audit so original document policies do not bias the comparison. Both baseline and changed copy use the same offline policy and a shared 30-second operation deadline. Inline CSS and permitted data images can remain. Missing external styles, images and fonts can substantially change findings; offline counts are not compared with the original website.

SQLite schema 3 adds local_copies through an additive migration. Each record preserves baseline/applied HTML, hashes, the original snapshot hash, edit metadata, separate automatic audits and a patch capped at 128 KiB. Undo restores exact offline baseline bytes and clears the current audit until rescan. Revision checks protect competing writes and stale rescan results. The original audit JSON and human records are not updated. Saved copies survive restart; the interface lists the most recent 20 for an audit. HTML and patches are downloaded locally; no source path or external website is written or published. See [the local copy guide](LOCAL_REMEDIATION.md).

Software tests verify explicit selection, semantic/unknown edit rejection, malformed and stale context, integrity/size limits, no external requests or author-script execution, consistent policy on fresh loads, patch/HTML downloads, exact undo, rescan, revision conflicts, concurrency, migration rollback and restart persistence. Human checks for each copy remain untested; actual keyboard and assistive technology checks must be repeated.

## Limited site crawling

Stage 11 adds a breadth-first static crawl within the seed's exact scheme/host/port origin. The user chooses one to ten page attempts and depth zero to two. Main-document anchor links are sampled up to 200 per page; normalized URLs are deduplicated without fragments while preserving query strings and path semantics. Candidate URLs are capped at 1,000. Redirect aliases already audited are skipped before another browser audit. Off-origin document redirects are rejected before resolution/transport, and automatic document navigation is blocked in crawl mode.

Every page and allowed subresource retains the pinned transport, DNS/IP validation, redirect checks, static rendering and original per-page resource limits. Additional crawl-wide budgets limit work to 120 seconds, 200 request attempts and 50 MiB of response data. Pages run sequentially and share the application's single scan/copy job slot. Page failures are recorded while other candidates continue; cancellation and deadlines interrupt current network/browser work and retain completed audits. Human checks remain independent and untested.

Schema 4 adds crawl metadata beside the existing tables. Each completed page uses the normal saved-audit workflow, including filters, human review records and local-copy options. Status, page errors, limit reasons, queued/skipped counts and partial flags persist. Startup marks unfinished jobs Interrupted instead of implying completion or automatically resuming them. Tests cover a real controlled static graph, same-origin redirects, DNS changes, deduplication, limits, cancellation, partial persistence, concurrency, migration/rollback and desktop/mobile interface behavior. This is a bounded sample rather than a complete site inventory; see [the crawling guide](CRAWLING.md).

## Audit export

Stage 12 provides JSON downloads, self-contained HTML downloads and an inline printable view for each saved audit, including completed crawl pages. A SQLite read transaction snapshots the original audit, current saved human records and the latest 20 local copies without updating them or the schema. Export format version, generation time, copy counts and explicit omissions are recorded. Original top-level JSON audit fields remain compatible with existing downloads; humanReview, exportInfo and localRemediation contain the saved context.

Both formats identify the target, original scan time, export time, engine/version, standard, rendering scope, complete original violation/incomplete findings and saved human records. HTML summarizes contrast, image, keyboard and preview scope; JSON retains the full evidence. Local comparisons preserve offline baseline/applied counts and rule IDs alongside the current state. An undone copy without a rescan is explicitly unknown, and no local human pass is copied from its source audit. These comparisons do not measure the live website.

HTML escapes evidence and observations, validates reference-link protocols and loads no scripts, images, fonts or external styles. Responsive screen styles and A4 print styles wrap code, preserve table headings and number printed pages. Downloads have attachment/no-store headers, and export output is capped at 16 MiB with failure instead of silent truncation. Tests cover fresh saved records, immutable original data, undo/rescan, explicit copy limits, legacy/incomplete evidence, malicious markup, byte limits, read failures/rollback and desktop/mobile/print workflows. Browser-generated PDFs are a print option; HTML checks do not certify PDF tagging or assistive technology behavior. See [the audit export guide](AUDIT_EXPORT.md).

## Delivery and remaining validation

Regression includes startup failures, keyboard/responsive checks and a fresh application installation. Reused download caches are recorded explicitly. These are automated checks of selected states; real NVDA/VoiceOver sessions and human keyboard usability remain pending. The course handoff includes user/design/standards guides, acceptance evidence, a controlled demonstration and a technical course report. Existing progress reports retain their own confirmed coverage and are generated only on explicit request. See DELIVERY.md, RELEASE.md and REGRESSION.md for the handoff and verification boundaries.

## References

- axe-core engine and incomplete checks: https://github.com/dequelabs/axe-core
- Browser installation: https://playwright.dev/docs/browsers
- SSRF prevention and destination binding: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- Node SQLite API: https://nodejs.org/download/release/v24.12.0/docs/api/sqlite.html
