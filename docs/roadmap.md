# Build roadmap

## Current local extension — 0.4.0-preview.1

Finance entry and receipt print packs are implemented locally under D25–D27. The new actions, independent Receipt type upgrade, shared physical attachment sheets, 100% A4 pages, reviewed labels and chunked receipt transfers require native Google acceptance. Historical import remains deferred. See [workflow and limits](FinanceEntryAndReceipts.md).

The setup sequence offers **Set up currency (optional)** before Prepare: SGD only by default, or one alternate code such as IDR with a proposed finance-set SGD-per-unit rate. Confirmation saves a draft in the existing currency cells; Prepare applies it. The new dialog needs its own native acceptance; single-account preview.1 evidence is recorded separately.

The authorised implementation covers payment-method selection/strikethrough, one finance-rate alternate currency, recorded past-week PDFs, optional Sunday-evening scheduling, reviewed corrections, claimant-resource reconstruction and the six-guide handbook. Existing cancellation and PDF retention remain. Preview.1 native evidence covers normal single-account operations and unclipped signature text on short PDFs; longer layouts and the full account/calendar/failure matrix remain open.

Before release acceptance, run [new-feature native acceptance](form-pipeline-test.md#new-feature-native-acceptance): verify both payment labels, mixed SGD/alternate amounts and rounding, rate snapshots after changes, previous-week selection, old PDF retention, real Sunday timer delivery/continuation, corrections including rejected raw responses, regeneration preserving cancellations/originals and missing-byte reporting. Include an independent finance IC installing from the [Quick Start](QuickStart.md), plus concurrent submissions and realistic multi-person batches.

This is implementation/documentation progress, not a claim of Google deployment, public distribution or a published website. Historical milestones/evidence below retain their build/date scope.

## Milestone 0: Document the scope

**Current work:** capture the agreed workflow, separate confirmed decisions from proposals, and identify the evidence needed for a build.

Deliverables: README, [requirements](requirements.md), [decision log](decisions.md), and this roadmap. These are planning documents, not a working installation.

## Milestone 1: Prove the template and account setup

This is the first implementation milestone. Use synthetic claim data and two Google accounts representing different finance ICs.

Status on 12 November 2026: the user confirmed that the latest prototype works for both a one-line and a long export in live Google Apps Script. The copy/fill/resize/export path is validated for those manual samples. See the [live validation record](live-validation.md) for the supplied build, evidence folder, attribution, and remaining cases.

Live testing exposed and resolved the Drive API version mismatch, stale dropdown validation, and repeated/clipped PDF headers. The [developer prototype](prototype.md) also has 46 passing local checks. Exact counts for the long native test were not supplied; the complete boundary matrix, unusual text cases, and second-account setup are not implied by the confirmation.

The voucher-rendering part is accepted for the reported short/long cases. Basic multi-person submissions, folder handling, and receipt numbering have since been reported working by the user. Milestone 1 remains open for upload ownership/access checks and an independent second-account installation.

### Official template check

- Obtain the blank original and identify the header cells, claim-entry range, formulas, signatures, and print area.
- Confirm the required finance submission format.
- Fill one synthetic claimant and receipt, deleting surplus unused input rows while preserving the official labels, styling, total, and signature areas.
- Compare the generated/exported result visually with the official original.
- Implement the confirmed dynamic-row rule: exactly one input row per included claim; add rows before the total when needed. Keep receipt identities stable, preserve helper lists and validation, and update footer/formula/print boundaries.
- Verify that only the chosen payment voucher range is exported. A generic export of this workbook produced three Letter-size pages and split the full voucher's totals/signature area; explicitly scoped A4 export produced one intact full-voucher page.
- Test 1, 2, 7, 8, 30, and 31 claims plus a larger multi-page voucher. Check exact row counts, all claim values, totals, footer positions, helper-list preservation, and readable PDF pagination. Test long names, payment details, and descriptions while retaining the official labels and signature lines.

### Independent installation check

- Copy the prepared submission form under the second IC's account.
- Test the receipt-upload question and identify the owner and destination of the uploaded file.
- Connect the new response destination and install the processing trigger under that IC.
- Confirm an actual browser-submitted test response reaches only that event's resources.
- Confirm the second event continues to function without the first IC granting access to live records.
- If form copying cannot reliably initialise uploads, document and validate the short manual step.

Do not treat a programmatically submitted FormResponse as proof of trigger behaviour: Google documents that script/API submissions do not trigger the usual form-submit automation.

**Exit evidence:** one correctly rendered claim example, a recorded second-account test, and a precise onboarding sequence including unavoidable user actions.

## Milestone 2: Complete one event's claim processing

Build configuration, registers, claimant lookup, global-within-event numbering, receipt routing, weekly document creation, and claim-row insertion.

Current implementation: a standalone test setup creates the event resources; the owner manually adds one receipt-upload question, then activates the form trigger. Processing uses collected email, submission weeks in Singapore time, persisted per-event numbers, original upload file IDs, and staged voucher replacement in a stable weekly workbook. Manual retry and PDF export for all current-week claimants are included. The user reported successful multi-person submissions, folder handling, and receipt numbering. Native testing on 13 November 2026 verified single-account processing, one-claimant PDF exports, completed retries, setup/trigger reuse, own-account folder relocation, and a controlled render-failure recovery. See the [validation record](live-validation.md) and [pipeline live-test guide](form-pipeline-test.md). Multi-person batch export, cross-account access, other recovery boundaries, concurrency, and second-account installation remain pending.

Acceptance scenarios:

| Scenario | Required result |
| --- | --- |
| First claim from a new person | Person folder, receipts folder, and weekly document created; header and first row filled. |
| Same person and week | Existing resources reused; one new claim row inserted before the total, with formula and footer updated. |
| Same person and a new week | New weekly document; existing person and receipts folders reused. |
| Different people submit together | Distinct receipt numbers; no duplicate folders or weekly documents. |
| Same submission processed again | Same assigned number; no duplicate rows or files. |
| Failure after a number/file/row is created | Recovery resumes with saved IDs and number; completed actions are not repeated. |
| Different event | Separate data and sequence; event code distinguishes the receipt reference. |
| Week boundary and late purchase | Routing follows the explicitly chosen rule and timezone. |
| Only one claim | Exactly one input row; unused input rows removed; total, signature areas, and helper values preserved. |
| More claims than the template's initial rows | Add input rows to the same weekly voucher, preserving every receipt and updating totals, validation, footer positions, and print range. |
| Long voucher spans physical pages | Every claim is legible and printed once; totals/signature area remains usable. Starting row count does not force a separate voucher. |
| Export the current week | One PDF in each claimant's folder for everyone with claims that week; no output for people without current-week claims. |

**Exit evidence:** successful real Forms-to-Drive-to-Sheets tests with synthetic data, including recovery and concurrent submissions.

On 15 November 2026, permanent claim cancellation was added locally: reason/audit, retained numbers and receipts, active voucher rebuilds, pending repair and fresh numbers for separate replacements. Existing restricted admin access applies. The 1 December preview.1 run subsequently checked normal cancellation and exclusion after retry/regeneration/export; all-cancelled and interrupted cases remain in the [acceptance checklist](form-pipeline-test.md#cancellation-acceptance-checklist).

## Milestone 3: Package guided setup

Implementation on 13 November 2026: a bound-workbook preview now provides event inputs, form-setting acknowledgements, preparation/activation/status menus, retry/export results, and safeguards against inherited event IDs in a copy. All 150 local tests pass. A copy of the private blank native template passed preparation, activation, a browser claim, status, empty retry, and PDF export using one account. The template stayed blank. This is not a public distribution or a second-IC installation pass. See the [guided setup guide](setup-workbook.md).

- Provide event inputs in the Setup Workbook.
- Enter a per-event category/letter list in KY Categories. An event already using categories may append new names/unused letters after submissions by running Prepare; keep existing mappings and snapshots intact. Initial category-enabled submission was checked in the preview.1 native run; used-form additions still need their own check. Category receipt serials are implemented locally in 0.4.0-preview.2; native acceptance is pending. External finance-tracker mapping still needs the tracker layout and mapping review.
- Create/configure the event folder, template copy, registers, response destination, form, and triggers.
- Let the IC enter an existing normal Drive event-folder link as the parent location. Both initial guided preparation with an own-account parent and existing-root relocation were exercised natively. Shared-folder access and a visual folder picker remain to be validated/built.
- Save resource IDs, settings, and software/template versions for that installation.
- Make repeated or interrupted setup reuse its resources.
- Display a setup summary and a test-submission check.
- Provide an on-demand voucher PDF action with explicit sheet/range/paper settings and a saved submission revision.
- Document ownership, authorisation, recovery, and handover.

**Exit evidence:** a second person can install and submit a working test claim using only the guide and setup interface, without editing source code or file IDs.

## Milestone 4: Publish the handbook and pilot

The linked Quick Start, Finance User Guide, Claimant Guide, Recovery Guide, Handover Guide and Developer Guide now provide the local handbook. Walk through them with an unfamiliar finance IC and update release notes after actual acceptance. Publish the approved documentation to GitHub Pages. Keep live records and personal information out of the site and repository.

Run one pilot event and resolve operational issues before wider rollout. Track upgrades explicitly so an existing event does not silently change its template or behaviour mid-process.

## Deferred work

Receipt OCR, automatic payment, income collection, cross-event accounting integration, and richer approval dashboards are separate future decisions.

References: [Google trigger restrictions](https://developers.google.com/apps-script/guides/triggers/installable), [GitHub Pages setup and visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site).
