# Human verification guide

Human verification records observations made by a reviewer. The application does not perform a screen reader session, infer a human result from automated findings or certify conformance. Leave a check **Not tested** until it has actually been performed. If a check is inapplicable or only partly covered, keep that status and explain the scope in notes.

## Prepare the check

1. Open the saved audit in SDS-09. Note its target and the page version or state you will inspect.
2. Open the target in the browser used for the review. For a controlled example, open the corresponding file in fixtures/. The original page may behave differently from a static URL scan: author scripts, frames and signed-in states are excluded from scanner rendering.
3. Record the operating system, browser and versions. For a screen reader check, also record the actual reader, version, navigation mode and relevant settings. Use its documented commands. Do not record NVDA or VoiceOver results merely because either program is installed.
4. Identify the sampled tasks, controls, dialogs, errors and other page states. A recorded result applies only to the scope and environment you describe.

## Checklist

| Check | What to observe | WCAG criteria |
| --- | --- | --- |
| Operate every function | Reach and operate sampled functions using the keyboard, including component-specific keys. | 2.1.1 |
| Follow visible, meaningful focus | Follow forward/reverse focus through the task and inspect the actual focus indicator. | 2.4.3, 2.4.7 |
| Leave every component | Verify usable keyboard exits from sampled dialogs, menus and embedded content; record the exit keys and focus destination. | 2.1.2 |
| Navigate page structure | With a screen reader, inspect headings, landmarks and reading sequence in sampled regions. | 1.3.1, 2.4.6 |
| Hear names, roles and states | With a screen reader, operate sampled controls and record meaningful labels, roles and state changes. | 3.3.2, 4.1.2 |
| Hear errors and status updates | Trigger sampled errors/status updates and record actual announcements and focus behavior. | 3.3.1, 4.1.3 |
| Review image alternatives in context | Compare sampled alternatives with the purpose of images and image controls. | 1.1.1 |

The checklist covers selected concerns, not the complete WCAG success criteria or an entire site. A focus loop may be an intentional modal interaction if a usable exit exists. A CSS focus change or an automated zero-violation result does not replace these observations.

## Save observations

Expand **Human verification checklist** and select **Check to record**. Choose **Not tested**, **Pass** or **Fail**. For Pass/Fail, provide every required field and select **I performed this check in the environment above**. Use observations to describe actual behavior and evidence to supply reproducible steps, quotations of announcements or a local file reference. Avoid entering credentials or unrelated personal information.

Evidence is stored as text. The application does not upload files, open paths, fetch links or verify that a referenced file exists. Keep supporting files in a location available to the team and identify them precisely. Draft preparation notes and references can be saved with Not tested, without claiming that a check took place.

Choose **Save check** and wait for **Check saved**. Each item is saved independently. Saved records are linked to that audit and survive application restart. They do not alter its original automated findings or update another audit. A new audit begins untested.

Unsaved edits survive switching checks or audits within the current page, but a browser reload loses those drafts. A revision conflict preserves the current text and refuses to overwrite the other view's record. Copy any edits you need, then use **Discard edits and reload checklist** to review the latest saved record before editing again. This action discards unsaved drafts for the current audit. Saved records retain only the latest edit per check.

**Download JSON report** includes the original audit plus a fresh saved humanReview snapshot. Save edits before downloading. If the checklist cannot be loaded, retry using the reload action; unavailable data is not treated as an untested checklist.

## Current evidence

The feature's storage, API and interface have automated tests with synthetic data. No real human keyboard or screen reader checks are claimed by those tests. Actual review results must be entered by the person who performs them.

References: [W3C WAI Easy Checks](https://www.w3.org/WAI/test-evaluate/preliminary/), [WCAG-EM overview](https://www.w3.org/WAI/test-evaluate/conformance/wcag-em/), [Understanding WCAG 2.1](https://www.w3.org/WAI/WCAG21/Understanding/).
