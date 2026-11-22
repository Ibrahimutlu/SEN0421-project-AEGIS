# Local remediation copies

Stage 10 applies one explicitly selected, reviewed language-format correction to a separate offline copy. It produces automatic before/after evidence, a code diff, downloadable HTML and patch, undo and a fresh rescan. It does not edit the original audit, source files or an external website.

## Use the workspace

1. Run a new audit, or load a saved audit that includes a captured HTML snapshot. The **Remediation previews** fixture supplies a supported example.
2. Expand **Remediation: Normalize the declared language tag** under the language finding. Inspect the existing declaration, proposed value and review conditions. The application only normalizes a supported existing two-letter language/region value such as `en_US` to `en-US`; it cannot determine the actual language of the content.
3. Select **Apply this reviewed language-format correction to a local copy**. Filtering the findings does not discard the selection. Semantic recommendations have no application checkbox.
4. Expand **Local remediation workspace** and choose **Create local copy**. The server creates and audits a static offline baseline, changes the selected attribute, audits the result and saves both versions separately from the original scan. Nothing is saved if creation or the targeted syntax check fails.
5. Inspect the baseline/applied counts, current audit, hashes and diff. Choose **Download local HTML** for the current version or **Download local patch** for the baseline-to-applied change. A patch targets the generated offline HTML, not the website's authored source.
6. Choose **Undo local change** to restore the exact offline baseline bytes. The current audit is cleared, while the original before/after evidence remains visible. Choose **Rescan local copy** to record the restored version's findings. In the controlled fixture, the language syntax finding returns after undo.
7. Reload the application or saved audit and open the workspace to retrieve the saved copy. **Reload saved copies** refreshes changes from another view. A stale revision returns a conflict instead of overwriting another operation. To apply the correction again after undo, create a new copy from the original audit's recommendation.

The **Offline baseline** and **Applied copy** counts preserve the creation comparison, including after undo. **Current local audit** describes the current version, or asks for a rescan after restoration. A change from six to five rule violations means one automatic rule was resolved under those offline conditions; it is not full accessibility conformance. Human checks remain **Not tested** and require a fresh review.

## Snapshot and offline boundaries

The input is serialized rendered main-document HTML, captured before keyboard probing. It is not an authored file, repository or full website archive. A snapshot must have a matching SHA-256 hash and fit the 2 MiB UTF-8 limit. Older saved audits are never backfilled. Oversized or unavailable snapshots show an explanation and cannot create a copy; a new audit is needed. The copy must still match the exact existing language attribute and cannot have an XML language declaration.

The browser processes the copy locally with no external fetches. The only fulfilled browser request is the supplied main document; all others are aborted. Author scripts, frames, workers, connections and form actions are blocked. Sanitization removes scripts, embedded/active content, resource links, refresh/policy metadata, event handlers, form destinations, unsafe links and remote media attributes. A fresh load of the sanitized HTML applies the same policy before the baseline and applied audits. Original policy metadata is removed so its restrictions do not survive only in the first audit.

Inline CSS and permitted data images can remain; external stylesheets, images, fonts, scripts and dynamic states are excluded. Layout, colors, focus behavior and finding counts can therefore differ from the original audit. Uncertain and incomplete findings remain review items. The browser's isolated CSP permits automation timers while `script-src 'none'` prevents author scripts; this is distinct from allowing page scripts. Download responses use a restrictive sandbox header, and the HTML also includes resource/script restrictions in a CSP meta element. Meta CSP cannot supply every header-only control. Following a link manually after opening a downloaded file is outside the audit operation.

The current correction family changes only the existing root `lang` value's separator and casing. Missing declarations, names, labels, image meaning, roles, states and contrast choices remain human decisions. Unsupported or stale selections fail without an arbitrary replacement. The API accepts saved recommendation IDs only, never client HTML, file paths or arbitrary attribute edits.

## Storage, limits and failures

Schema 3 adds a separate `local_copies` table alongside scans and human reviews. Original audit JSON and review notes are preserved through migration. Each copy stores both versions, hashes, selected edit, sanitation counts, baseline/applied automatic audits, current audit and revision. These records survive application/store restart. The interface lists the latest 20 per original audit; this limit does not delete older records.

Each creation or rescan shares the application's single active scan slot and has a 30-second deadline. A disconnected client cancels browser work. Concurrent jobs return 429. A stale revision or snapshot returns 409; unsupported input returns 400; an unprocessable or oversized copy returns 422. A failed operation does not promote the stage or change the original scan. Undo remains revision-protected even if another view is rescanning; the stale rescan cannot overwrite it.

HTML is capped at 2 MiB per version. A complete unified diff is capped at 128 KiB; if larger, the interface discloses the omission and disables patch download while the full current HTML remains downloadable. Download the applied version before undo if both files are needed for inspection. Diff code is rendered as text in a keyboard-focusable scrolling region, never inserted into the application document. No production database is reset to satisfy these limits.

## Verification

Controlled tests cover selection validation, unknown/semantic edits, snapshot hash/size/stale-context rejection, blocked author scripts and external requests, consistent fresh-load policy, additive migration and rollback, preserved original reports and human notes, saved-copy restart, exact baseline restoration, rescan, revision conflicts, concurrency and downloaded hashes/patches. Interface checks cover explicit selection across filters, copy creation, downloads, undo, rescan, reload, legacy records and desktop/mobile accessibility. These are automated software checks; they do not establish a human keyboard or screen reader pass.

References: [Language declarations in HTML](https://www.w3.org/International/questions/qa-html-language-declarations), [CSP meta delivery and its limitations](https://www.w3.org/TR/CSP3/#meta-element), [Playwright request fulfillment](https://playwright.dev/docs/api/class-route#route-fulfill).
