# Remediation previews

New audits include recommendations for supported findings, with the observed element, surrounding text excerpt, WCAG links, review conditions and a code diff. Open **Remediation** under a finding to inspect a preview. The existing finding filters also control which previews are shown. JSON downloads preserve the recommendations with the audit; saved reports without this field remain unchanged and show an explicit fallback.

Every preview is **Not applied**. Generating one does not change the page, source files, automated findings or human checklist results. A reviewed mechanical candidate can now be selected for a separate local copy with diff, undo and before/after rescans. See [the local remediation guide](LOCAL_REMEDIATION.md). The original recommendation remains a record of the original audit. No external website is modified or published.

## Decisions

| Pattern | Preview | Decision |
| --- | --- | --- |
| Missing page language | A language attribute with a reviewed-language token | Human decision |
| Limited malformed language declaration | Existing two-letter language/region declaration normalized from an underscore to a hyphen and canonical casing | Deterministic candidate under the conditions below |
| Missing image alternative | An alternative-text token on the actual image or image input | Human decision; decorative purpose and wording are not inferred |
| Unnamed button, link or input button | A reviewed-purpose aria-label illustration preserving existing attributes | Human decision; useful visible native text may be preferable |
| Unlabelled field or select | A reviewed visible label tied to a unique existing or reserved ID | Human decision; label wording and existing references need inspection |
| Invalid role | A reviewed-role token on the reported element | Human decision; native semantics, structure and interaction must be designed together |
| Missing checkbox role state | A token for the actual checked state | Human decision; the component must update it during interaction |
| Invalid expansion state | A token for the actual expansion state | Human decision; current visibility and update logic must be checked |
| Contrast | A scoped CSS color illustration and, where supported, a sampled candidate ratio | Human decision; color meaning, cascade, exceptions and all states need review |

The known-issues fixture produces five distinct recommendations for language, image alternative, control name, field label and contrast. The remediation fixture includes a language-format candidate and five human-decision previews. The semantics fixture covers role and state examples. Unsupported rules retain their engine evidence without an invented diff.

## Mechanical candidate boundaries

The current mechanical pattern is limited to an existing HTML root language declaration of the form two letters, underscore, two letters, such as en_US. The canonical value must differ only in separator and letter casing, and the browser's locale implementation must support it. A root with xml:lang or an XML document is excluded. Unknown or unsupported declarations receive a human-review template instead. No language or region is inferred from the text, URL, filename or project language.

This candidate corrects declaration syntax; it does not prove that the declared language matches the content. Confirm the meaning and original value before making any change, then rescan and check actual pronunciation. Fields, names, image descriptions, roles, state values and color choices remain human decisions. A syntactically valid attribute or an automated zero-violation result is not evidence of useful meaning or full conformance.

## Reading the diff

DOM previews show serialized opening tags from the current rendered document, including preserved attributes. Label templates may also show a proposed preceding label. Browser serialization can differ from the source file's formatting. The diff headers identify an observed/proposed DOM preview rather than a real source file. This is not a patch that can be applied blindly to the original file.

CSS previews illustrate a selector and computed foreground color. For a definite contrast violation, a matching unique solid-color sample may supply a black or white foreground candidate meeting the sampled threshold. The ratio is calculated without rounding the decision. Uncertain samples and incomplete findings retain a reviewed-color token and no candidate ratio. Computed CSS is not an authored stylesheet: locate the original rule and inspect specificity, inheritance, visual effects, other affected elements and interactive states before choosing an edit. A calculated candidate is not a verified visual pass.

Tokens enclosed in double braces must be replaced with reviewed values. They deliberately do not supply guessed English text, decorative classifications or default ARIA states. Do not copy a token as the final accessible name, alternative, language or state. New field IDs are reserved across previews and checked against the current document, but existing references and IDs must still be reviewed before use.

## Scope, storage and limits

The collector reads the current main-document HTML and creates code strings; it does not insert or clone live elements, load preview images or execute preview markup. The interface renders diffs as text. Only selectors resolving to one main-document HTML element can receive a preview. Frame/shadow target paths, ambiguous selectors, unsupported element patterns and oversized snippets are skipped with reasons. Original findings remain available.

At most 100 supported finding nodes are sampled. The opening-tag limit is 2,000 characters; a complete proposed fragment must be at most 4,000 characters. Truncation, skipped nodes and the unsupported-node count are disclosed in JSON and the interface. Context text excerpts are bounded and marked with an ellipsis when shortened. The collector does not identify authored source locations, traverse shadow trees or verify unopened interaction states.

Recommendations are saved inside new audit JSON under remediation; original history records are preserved. SQLite schema 3 adds separate local copies to the existing scans and human review tables. The production database is not rewritten to backfill old previews or HTML snapshots. Human checklist records stay separate and are never promoted by a recommendation, local correction or calculated ratio.

## Verification

Controlled tests verify at least five distinct recommendation families, actual selectors and code diffs, explicit semantic tokens, narrow language-format guards, preserved attributes and quoted markup, unique reserved IDs, ambiguous/oversized/nested targets, unsupported rules, sampling limits and uncertain/incomplete contrast. A controlled in-memory language edit is rescanned to verify the syntax candidate while other defects remain. Read-only audit tests compare the document before and after preview collection. Interface checks cover filtering, both decision classes, text rendering, stored history, export, legacy records and desktop/mobile layouts.

These are software tests. They do not establish a real human keyboard or screen reader pass.

References: [Declaring language in HTML](https://www.w3.org/International/questions/qa-html-language-declarations), [ECMA-402 locale canonicalization](https://tc39.es/ecma402/#sec-intl.getcanonicallocales), [W3C labeling controls](https://www.w3.org/WAI/tutorials/forms/labels/), [W3C image alternative decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/), [WCAG contrast minimum](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html).
