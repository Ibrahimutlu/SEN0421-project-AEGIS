# Limited site crawling

The crawler samples static HTML pages within one exact origin. It stores each completed page as an ordinary audit with independent findings, human review defaults and local-copy eligibility. It also preserves a crawl record with page outcomes, limits, skipped-link counts and the reason work stopped. It does not establish whole-site coverage or WCAG conformance.

## Use

Open **Limited site crawl** beneath the single-page form. Enter the seed address, choose **Maximum page attempts** and **Maximum link depth**, then choose **Start site crawl**. The default is five attempts and one link level. The seed is depth 0. The result area updates while the job runs; **Open page audit** loads a completed page into the existing findings interface. Its human checklist begins Not tested.

Choose **Cancel site crawl** to stop pending browser/network work. Completed audits remain in history, while the unfinished page and overall job show cancellation. Closing or reloading the browser tab does not cancel the background job; reopen the workspace to retrieve it. **Reload saved crawls** retries unavailable status and refreshes records from another view. The latest 20 jobs are listed without deleting older records. There is one active scan/crawl/local-copy job per application instance.

## Discovery and scope

Only main-document `a[href]` and `area[href]` links are discovered, in document order, up to 200 per page. Download links, unsupported protocols, credentials, oversized URLs and other origins are skipped. Relative links resolve against the final audited document URL. Forms, scripts, frames, shadow trees, sitemaps, robots directives and dynamic states are outside this implementation. No links are clicked and no forms are submitted.

Origin means the normalized scheme, hostname and effective port. An HTTP-to-HTTPS redirect or a redirect to a different hostname is outside the seed origin, even if it belongs to the same organization. Document redirect destinations are checked before resolution/transport, and each permitted hop still receives the existing public-address validation and IP pinning. Enter the canonical final origin as the seed when a site normally redirects across origins. Automatic document navigations after initial loading are blocked in crawl mode. Static subresources retain the existing separately validated loader; a public CDN can supply CSS/images/fonts, while private or unsupported resources are blocked and disclosed in the page audit.

The queue uses breadth-first traversal. URL fragments are removed; URL parsing normalizes standard scheme/host/default-port and dot-segment forms. Query strings, parameter order, path case and trailing slashes are preserved because they can identify different documents. Exact normalized URLs are queued once. A redirect target already audited is not audited again; the redirect fetch may still occur before its final URL is known. Failed page attempts are not retried automatically. A failure does not stop unrelated queued pages unless a job limit or cancellation is reached.

## Limits

| Boundary | Limit |
| --- | --- |
| Attempted pages, including failures and redirect aliases | User choice 1–10; default 5 |
| Link depth | User choice 0–2; default 1 |
| Link sample | First 200 anchors per page, with truncation disclosed |
| Candidate URL set | 1,000; additional candidates are excluded |
| URL length | 2,048 characters |
| Overall crawl deadline | 120 seconds |
| Overall request attempts | 200, including redirects and validated subresources |
| Overall response bytes | 50 MiB |
| Per-page request attempts and response bytes | 40 and 10 MiB |
| Single response and redirect chain | 2 MiB and four redirects |
| Resource inactivity and per-page deadline | Six seconds and 30 seconds |

Page and aggregate budgets are charged together. Request counts include attempts stopped during DNS validation; they are not counts of successfully fetched pages. Response budgets account for streamed bytes, including redirects. The first applicable boundary stops further work. Depth, page, candidate and sampled-link limits produce explicitly Limited results. Queue exhaustion can still include failed pages or excluded resources, so the partial flag and per-page outcomes must be inspected.

The crawler does not strip query parameters, infer canonical links, merge translations or deduplicate identical bodies under different addresses. Counts describe this bounded queue, not a complete inventory. Repeated links excluded at depth boundaries can contribute repeated skip counts; skip counts are observations rather than unique-page totals.

## API and stored results

`POST /api/crawls` accepts only `url`, `maxPages` and `maxDepth`. It returns 202 with a job ID. Omitted limits use defaults; invalid or additional options are rejected. `GET /api/crawls/:id` retrieves status; `POST /api/crawls/:id/cancel` requests cancellation. Concurrent scan/crawl/copy jobs return 429. Host/origin checks and the 4 KiB JSON limit also apply. No filesystem path, custom resolver, request header or arbitrary network option is accepted from the browser.

States are Running, Cancelling, Completed, Limited, Cancelled, Failed and Interrupted. Each attempted page has its URL, depth, outcome, optional final URL, saved scan ID and error. Stop reasons distinguish queue exhaustion, discovery/page/request/byte limits, deadline, cancellation and interrupted sessions. A crawl with no completed audit is Failed unless it was explicitly cancelled or hit the overall deadline. A successful automatic page audit never sets a human verification result.

Schema 4 adds a `crawls` table without rewriting existing scans, reviews or local copies. Completed pages remain normal scan records and survive restart. Graceful shutdown cancels active crawls before closing storage. Startup marks previous unfinished jobs Interrupted and preserves completed audit links; pending queues are not resumed. Start a new crawl to continue. Run one application instance per database; cross-process job scheduling is outside scope. There is no automatic retry, archival deletion, authentication or external publication.

## Verification

Controlled transport tests run the real static browser loader against a bounded graph with duplicate links, redirect aliases, private resources, an outside-origin redirect, a failed page and a depth boundary. They verify that disallowed targets never reach transport and completed pages remain available. Additional tests cover input validation, query/fragment-safe URL parsing, candidate and link caps, page/depth and aggregate budgets, changed DNS answers, cancellation during DNS, overall deadline, saved partial results, concurrent jobs, schema migration/rollback and restart recovery. UI checks cover start/limits, page errors, opening saved audits, untested human defaults, cancellation, saved-job selection, status failure/retry and desktop/mobile layouts. These are software tests, not human keyboard or screen reader passes.
