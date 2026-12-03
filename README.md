# KY Speedy Claims

KY Speedy Claims helps an event's finance IC collect receipt submissions, organise them in Google Drive, and prepare each claimant's weekly claim document using the finance department's standard template.

**Status:** Source preview **0.4.0-preview.2** adds category receipt numbers: Games G1, G2; Hospitality H1. This numbering change is locally tested and has not been installed or tested in Google. See the [numbering plan and native checklist](docs/CategoryReceiptNumberingPlan.md). The preceding **0.4.0-preview.1** added finance entry for another claimant and numbered A4 receipt print packs. The main flow completed in an authorised private synthetic Google copy: Form/finance entry, same-name claimant separation, currency snapshots, ordinary retry, a user-reviewed seven-page receipt pack, and recovery of the same saved PDF/index after reload. Cleanup was confirmed. The full native matrix remains incomplete; independent accounts, additional failure/limit cases and physical printing remain open. The distribution template and official voucher master are unchanged. Publishing this source does not update Google installations or approve public rollout. See the [validation record](docs/live-validation.md) for exact build, user-review attribution and remaining checks.

Event setup now includes **KY Claims → Set up currency (optional)** before Prepare. Choose SGD only, or enter one alternate currency code such as IDR and a proposed finance-set rate in SGD per unit. Review the draft, then Prepare to apply it. The current program is installed only in the separate private test copy. The optional currency dialog still needs its full native choice/cancellation/draft checks; observed underlying conversion does not complete those cases.

## Intended experience

A [guided Setup Workbook preview](docs/setup-workbook.md) now implements this setup/menu interface. Its copied-workbook workflow passed native testing under one account; an independent finance IC's installation remains to be tested. A maintainer installs its bound script once in a blank template; finance ICs then use their own copies. Follow the [User Guide](docs/UserGuide.md) for the workbook workflow, or the [standalone test guide](docs/form-pipeline-test.md) for an existing script-based installation.

The **KY Categories** tab accepts each event's category names and letters. Prepare uses this list for the optional Expense category dropdown. New submissions require Receipt type even without categories; legacy unanswered receipts remain unknown until reviewed. Initial category-enabled submissions were exercised in the preview.1 single-account run; adding categories after submissions still needs its own native check. New claims use each category’s letter and its own increasing receipt counter across the event, shared by Form and finance entry. Existing receipts keep their saved numbers; cancellations and corrections never recycle or change an assigned number. Connecting an existing finance tracker remains separate work.

For an event already using categories, finance can [add a category after claims have been submitted](docs/UserGuide.md#update-the-expense-categories): append a new name/unused letter in KY Categories and run Prepare event / apply settings. Existing mappings and saved claims stay intact. Do not add options only in the form editor; enabling categories for an already-used event that had none requires migration review.

**Cancel claim** records a permanent cancellation reason and audit details, retains the original number/receipt, and rebuilds the active voucher without the cancelled amount. Separate replacement submissions receive new numbers; reviewed corrections retain an existing claim's number and history. Existing admin document access applies. The preview.1 Google run checked normal cancellation, audit persistence, exclusion after retry/regeneration and revised PDFs; all-cancelled weeks and interrupted cancellation remain open. See the [cancellation guide](docs/UserGuide.md#cancel-a-claim-and-submit-a-replacement) and [Recovery Guide](docs/RecoveryGuide.md).

New claimant forms use **Your event title Claims Submission Form** with the supplied reference form's name/payment labels and friendly purchase-date, description, category and receipt guidance. The event name and finance contact remain reusable; categories still come from each event's setup. Existing custom wording and question IDs are retained when recognised old defaults are upgraded. Use a separate blank-template copy for sample submissions, then a fresh copy for the real event.

1. A finance IC copies the setup workbook, enters event settings, optionally chooses an alternate currency and rate, and authorises setup.
2. Setup prepares the event's folders, submission form, registers, template copy, and automatic processing.
3. A claimant submits claim details and a receipt through Google Forms.
4. Processing assigns a receipt number, files the receipt, and adds the claim to the correct person's weekly document.
5. The finance IC reviews claims and uses the central register to prepare consolidated expenditure information.

Each event operates independently under its finance IC's Google account. Receipt numbering is shared across all people within an event, starting at 1. Across events, the reference is the event code plus receipt number, for example `CAMP26-000001`. Event codes must be distinct wherever records will be combined.

## Project documentation

**Before rollout:** follow the [manual acceptance suite (37 existing + 12 new cases)](docs/RolloutTestPlan.md) and keep a private copy of the [test results checklist](docs/RolloutTestResults.md). It includes exact sample totals, the reported signature clipping, corrections/recovery, previous weeks and real Sunday scheduling. The original checklist remains a reusable record; its finance/receipt extension records the partial private run and unfinished checks. Publishing this repository does not complete acceptance or update a Google installation.

Start with the guide for your role:

| Guide | Use it for |
| --- | --- |
| [Quick Start](docs/QuickStart.md) | First-time finance onboarding and readiness checklist. |
| [Finance User Guide](docs/UserGuide.md) | Main reference for setup, claims, payment/currency, PDFs, Sunday schedules and daily operation. |
| [Claimant Guide](docs/ClaimantGuide.md) | Short instructions to share with the respondent form link. |
| [Recovery Guide](docs/RecoveryGuide.md) | Choosing retry, correction, cancellation or folder reconstruction and checking the results. |
| [Handover Guide](docs/HandoverGuide.md) | Safe updates, account/trigger handover and event closure. |
| [Developer Guide](docs/DeveloperGuide.md) | Architecture, data contracts, implementation, deployment and verification. |
| [Rollout Test Plan](docs/RolloutTestPlan.md) | Step-by-step feature acceptance using fictional data before public use. |
| [Rollout Test Results](docs/RolloutTestResults.md) | Private run record, expected totals, evidence, defects and release decision. |

The [setup-workbook guide](docs/setup-workbook.md) is the installer bundle's entry point. Supporting references are [requirements](docs/requirements.md), [decisions](docs/decisions.md), [roadmap](docs/roadmap.md), [voucher template](docs/voucher-template.md), [prototype](docs/prototype.md), [voucher-only live test](docs/manual-test.md), [form/recovery/schedule acceptance](docs/form-pipeline-test.md), [observed native validation](docs/live-validation.md) and [iterations](docs/iterations.md).

Finance can use **Add claim for someone** and **Prepare receipt print pack** in the restricted controller. See the [finance entry and receipt printing guide](docs/FinanceEntryAndReceipts.md) for the workflow, limits and current native-validation scope. The [original implementation plan](docs/FinanceEntryAndReceiptPrintingPlan.md) retains its planning history; the agreed policies and physical attachment spaces supersede its automatic-fit proposal.

## Current milestone

The official template has been supplied and inspected. Finance requires a printed payment voucher, so the submission output is a PDF prepared for printing. A blank full-page voucher has been verified as a single A4 PDF using an explicit sheet and print range.

Each weekly voucher must have exactly one input row per included claim. Delete unused input rows and add rows when needed, preserving the official headings, styling, totals, and signature sections. The original template's row counts are starting layouts, not claim limits.

The copy/fill/resize/export path has passed the user's historical short/long samples. The 1 December preview.1 Google run independently exercised one claimant's normal operations, retained current/selected-recorded-week PDFs, and fully visible signature labels in one-row and four-row PDFs. Claims use submission weeks, Monday–Sunday in Singapore time. The preview.2 currency dialog, multi-person batches, shared-folder access, concurrency, independent-IC installation, genuine prior weeks, real Sunday execution, longer PDFs and additional failure boundaries still need acceptance. Selecting the current recorded week and configuring a timer do not establish calendar delivery.

## Local development

Use Node.js 20 or later. No dependency installation is needed for the local checks:

```sh
npm run check
npm test
npm run bundle
```

`src/` is the Apps Script project. `test/` exercises vouchers, pipeline setup/activation, register persistence, submission grouping/numbering, file routing, and retry behaviour using in-memory Google service substitutes. These tests do not establish native Google layout fidelity, authorisation, trigger delivery, or file-upload behaviour.

The bundle command prepares a single Code.gs, appsscript.json, and quick-start guide under local/live-test. Code.gs embeds the finance HTML and pinned MIT pdf-lib browser runtime; no CDN or separate HTML installation is required. Google requires `script.container.ui` for this dialog; the user explicitly approved that single additional scope on 3 December 2026. Existing installations must replace both Code.gs and appsscript.json, then complete Google’s permission review. Preserve the bundled vendor licences. The bundled manifest uses Drive API v2; the importer supports either v2 or v3. Updating GitHub does not replace code already pasted into a Google project.

For the new submission test, use `npm run bundle -- /absolute/path/to/form-test --pipeline` to include the form-testing guide. Replace both the script and manifest; the pipeline requires Forms and trigger-management permissions too.

Use `npm run bundle -- --installer` for the setup-workbook bundle and its maintainer guide. It creates ignored `local/setup-workbook/`; no web-app deployment is required. Cancellation keeps the existing permissions and records the reason and time without collecting the operator's identity. Existing installations need the matching manifest as well as Code.gs. The manifest now contains six approved scopes, including the dialog permission; operator identity remains uncollected. Installation and testing have begun only in a separate private synthetic copy, leaving the distribution template and existing event installations unchanged.

The form defaults Congregation to Youth without asking the claimant. Set Script Property `PIPELINE_ASK_CONGREGATION` to `true` and rerun `setupClaimPipeline` to show the dropdown; remove the property or set it to `false` and rerun setup to return to Youth automatically. This setting can also be applied to an active form. See the [form guide](docs/form-pipeline-test.md#changing-the-congregation-setting).

Set `PIPELINE_PARENT_FOLDER_ID` to your existing event folder's ID or full folder link and run `setupClaimPipeline` to place the claims folder alongside your planning documents. This also relocates an existing installation's claims folder while retaining its files, links, and receipt numbers. Normal Drive folders shared with the IC are supported; Workspace Shared Drives are not. See the [event folder guide](docs/form-pipeline-test.md#choosing-the-event-folder) for access requirements and moving an installation.

Run `exportWeeklyClaimVouchers()` to save a PDF in every current-week claimant's folder, or supply a recorded Monday date for another week. People without claims in that Singapore submission week are skipped. The previous `exportLatestClaimVoucher` entry point runs the current-week batch. The guided menu offers both week choices; every manual export preserves older snapshots. Sunday automation is optional, off by default and configured through the menu. See the [weekly export guide](docs/form-pipeline-test.md#export-all-current-week-claimants) for results, retries, and PDF revisions.

Do not redesign the official output document. The input Google Form and internal registers are separate from that standardised document.

## Data and templates

This repository is for source code, documentation, approved blank templates, and synthetic examples. Real submissions, receipt images, payment details, credentials, and event records belong in the event's restricted Google Drive workspace.

A blank Excel template may be versioned here if permitted. A native Google Sheets master can remain in Drive, with its version and field mapping documented here. Never overwrite the official master during processing.

## Documentation website

GitHub Pages is planned as a handbook built from these docs. Publishing it is a later task; creating these files does not enable or publish a site.
