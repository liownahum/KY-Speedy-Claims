# Google Form pipeline: manual live test

For a guided, ordered finance-user test sequence with sample amounts and a results checklist, start with [Test before public rollout](RolloutTestPlan.md). This page provides supplementary standalone and maintainer-level checks.

For finance ICs using the setup spreadsheet, follow the plain-language [User Guide](UserGuide.md). This page covers standalone Apps Script setup and its focused pipeline test checklist; the [Developer Guide](DeveloperGuide.md) explains configuration, implementation and wider acceptance cases.

The user has reported successful multi-person submissions, folder handling, and receipt numbering after the earlier short/long voucher exports. Native testing on 13 November 2026 verified the single-account pipeline, one-claimant PDF batch path, own-account folder relocation, and recovery from a controlled render failure; a separate copied setup workbook also passed the single-account workflow. See [live validation](live-validation.md). Multi-person batch export, cross-account ownership/access, other recovery boundaries, concurrency, and independent second-IC installation still need their own evidence. Use fictional names/payment details and sample receipts. The [guided Setup Workbook](setup-workbook.md) is available as a preview.

## 1. Update the Apps Script project

Use the account that will own this test event. You can reuse the voucher prototype project if it has not already been configured for another event, or create a separate standalone project at [Google Apps Script](https://script.google.com/).

1. Replace the whole contents of `Code.gs` with the new pipeline bundle's `Code.gs`. Avoid keeping duplicate copies of the same functions in other script files.
2. In Project Settings, enable **Show appsscript.json manifest file in editor**. Replace that file with the supplied `appsscript.json` too. Save both files.
3. The bundle uses the Advanced Drive service **v2**, which worked in the voucher test. It now also requests Forms and trigger-management permissions. Authorise the updated project when prompted.
4. Optional: before the first setup, set Script Properties `PIPELINE_EVENT_CODE` and `PIPELINE_EVENT_TITLE`. Defaults are `TEST` and `KY Claims Test`. Use a distinct code for each event whose accounts will be combined. A project supports one event; do not change these values after setup.
5. Optional: set Script Property `PIPELINE_ASK_CONGREGATION` to `true` to ask claimants for their congregation. Leave it unset, or set it to `false`, to omit that question and automatically use **Youth** in the register and payment voucher.
6. Optional: set Script Property `PIPELINE_PARENT_FOLDER_ID` to the existing event folder's ID or its full `https://drive.google.com/drive/folders/...` link. Setup creates the claims folder inside it, alongside your planning documents. Leave it unset for the original My Drive location on a new installation.

The original template ID is built in. If necessary, set `PIPELINE_TEMPLATE_ID` to an accessible pristine native Sheets or XLSX copy of the same official template. The source master is copied, never filled directly.

## 2. Create the event resources

Select **setupClaimPipeline** and click Run. The execution log returns:

- `formEditUrl`: edit the new form.
- `formSubmitUrl`: use this link to submit claims later.
- `registerUrl`: check processing and errors here.
- `folderUrl`: the test event's Drive folder.
- `parentFolderUrl`: the selected event folder containing the claims folder, or null for the default location.

Setup creates a pristine template copy, a Claims Register, and a form with five required text questions, required Payment method / Currency dropdowns and email collection. Enabling `PIPELINE_ASK_CONGREGATION` adds a Congregation dropdown; a nonempty category list adds category/receipt-type dropdowns. It links the form's raw response tab to the register. Setup saves resource IDs as it progresses; running it again normally reuses them. It keeps an unfinished form closed to submissions.

### Choosing the event folder

In **Project Settings → Script Properties**, set `PIPELINE_PARENT_FOLDER_ID` to your existing event folder's ID or full folder link, then run **setupClaimPipeline**. The finance IC needs permission to create files and folders there. Setup checks the destination before creating or moving resources; an invalid or inaccessible location does not fall back to My Drive.

The selected folder remains your event's planning folder. A dedicated claims folder is created inside it, containing the register, form, template copy, and claimant folders. Weekly workbooks and exported PDFs stay in the corresponding claimant folders. Other planning documents are left in place.

For an existing installation, rerunning setup moves the same claims folder and all its contents under the selected event folder. Existing file IDs, links, receipt numbers, form responses, and processing state are retained. The active form stays open and keeps its upload question and trigger. If a move fails, fix access and rerun setup; do not delete the old folder or its saved IDs. Removing the property afterward leaves the existing claims folder where it is; it does not move it back to My Drive. To relocate it again, set another event folder and rerun setup.

Use a normal Google Drive folder, which may be shared with the finance IC. Workspace **Shared Drives** are rejected because [Google Forms does not support file-upload questions in forms stored there](https://support.google.com/docs/answer/7322334?hl=en). The existing Advanced Drive service and Drive permission are used; this update does not add manifest scopes. Choose a destination with the intended finance access: files and folders can [inherit access from their parent folder](https://support.google.com/drive/answer/7166529?co=GENIE.Platform%3DDesktop&hl=en), including access to claim and payment details.

### Changing the congregation setting

In Apps Script **Project Settings → Script Properties**, use:

| Property | Value | Result after rerunning setup |
| --- | --- | --- |
| `PIPELINE_ASK_CONGREGATION` | `true` | Create or reuse one required Congregation dropdown, with the official template's options. |
| `PIPELINE_ASK_CONGREGATION` | `false`, blank, `null`, or property deleted | Remove the Congregation question and use Youth automatically. |

Only `true` enables the question; letter case and surrounding spaces are ignored. After changing the property, run **setupClaimPipeline** again in the same project. This also works for an **ACTIVE** installation: the form remains open, its upload question and trigger stay in place, and its existing resources are reused. Running **activateClaimPipeline** also applies the setting. **showClaimPipelineStatus** reports the applied `askCongregation` and `defaultCongregation` values.

Review or process outstanding submissions before switching modes: unreserved responses are interpreted using the applied form settings. Claims already saved keep their recorded congregation and receipt number, including when retried. Disabling the question requires Youth to be an allowed congregation in the voucher template; otherwise setup stops before removing it. The Congregation column remains on the official payment voucher in both modes.

## 3. Add the receipt-upload question

Open `formEditUrl` in the Google Forms editor:

1. Add exactly one **File upload** question named **Receipt**. Accept Google's upload prompt.
2. Set **Required**, maximum **1 file**, and allow **Image** and **PDF** files. Choose a suitable size limit, such as 10 MB.
3. Check that email collection is enabled; choose **Verified** collection where available so identity comes from the signed-in account. Keep **Limit to 1 response** off: each receipt needs a separate submission.
4. Check responder access allows your test account(s). Account or organisation restrictions may affect external claimants and uploads.

Google's Apps Script Forms service cannot create the file-upload question. Activation detects its presence, while you must check its Required/type/count settings in the editor. See [Google's upload automation example](https://developers.google.com/apps-script/samples/automations/upload-files).

## 4. Activate and submit through the actual form

Run **activateClaimPipeline**. This publishes/opens the form and installs one form-submit trigger under your account. Repeating activation reuses that trigger.

Open `formSubmitUrl` in a browser and submit a sample receipt:

| Field | Test value |
| --- | --- |
| Full name | SAMPLE - DO NOT SUBMIT |
| PayNow Number or Bank A/c number | SAMPLE ONLY - NOT PAYABLE |
| Payment method | PayNow |
| Currency of amount entered | SGD |
| Purchase date | 2026-10-01, or another valid YYYY-MM-DD date |
| Item description | Test item 1 |
| Amount | 12.50 |
| Congregation | Youth automatically; choose a dropdown option only when `PIPELINE_ASK_CONGREGATION` is enabled. |
| Receipt | One sample image or PDF |

Do not run `onClaimFormSubmit` from the script editor. It needs the real submission event. Script/API-created FormResponses do not prove that the installed trigger runs; see [Google's trigger restrictions](https://developers.google.com/apps-script/guides/triggers/installable#restrictions).

Wait for the submission execution to finish, then open the register's **Claims** tab. A successful first claim has status **DONE**, receipt number **1**, reference **TEST-000001** (or your event code), and links to the receipt and weekly workbook. Form confirmation means the form received the response; it does not establish successful processing.

## 5. Check the results

| Test | Expected result |
| --- | --- |
| First receipt | One person folder named for the claimant, a Receipts subfolder, one weekly workbook, correct header, one input row, total 12.50. Receipt renamed `1.jpg`, `1.png`, `1.pdf`, etc. |
| Submit a second receipt using the same account, identical full name/payment details, amount 7.25 | Receipt number 2; same folder and same workbook URL; exactly two input rows; total 19.75. |
| Use an older purchase date | Grouping still uses the current **submission** week. Purchase date is retained in stored claim data. |
| Submit through a second account | Receipt number 3 across the event; a separate person folder/week workbook. Use a different sample name so the folders are easy to distinguish. |
| Run retryPendingClaimSubmissions after successful processing | Completed responses skipped; no extra numbers, receipt copies, or claim rows. |
| Run setupClaimPipeline and activateClaimPipeline again | Existing resources and the single trigger reused; active form remains open. |
| Set PIPELINE_PARENT_FOLDER_ID and rerun setupClaimPipeline | Claims folder appears inside the selected event folder; its existing contents and links remain usable. Rerunning setup again creates no replacement folder. |
| Run exportWeeklyClaimVouchers | Saves one PDF for each person with claims in the current submission week, in that person's folder. Logs each result and a summary. Inspect every PDF before printing. |
| Person has claims only in another week | No PDF created for that person; other weeks' files are untouched. |

For a submission on 12 November 2026, the week start is **2026-11-09**. Weeks run Monday–Sunday in **Asia/Singapore**. For this test only, the voucher Date is the week-start date; the finance department's final date policy remains undecided. Two claims from different submission weeks create separate weekly workbooks; crossing that boundary is covered locally but still needs native evidence.

The weekly workbook ID stays the same. Processing renders a fresh voucher tab from the pristine template, verifies it, saves its identity, then removes the prior generated tab. Manually added non-reserved tabs are retained, but edits to the generated Voucher tab are replaced by the next claim. If another tab already uses the name Voucher, the generated tab uses an available name such as Voucher (2). PDFs are generated on demand; each export gets a new revision filename.

### Add a category after submissions

This checklist applies to an event that already has a non-empty category list. The extension has local test coverage; this is a native acceptance procedure, not a report of a completed Google test.

1. Prepare/activate a synthetic event with Games/G and Hospitality/H, then submit a claim in Games. Record the form ID, question IDs, trigger count and saved claim's category, letter, receipt type and receipt number.
2. In the guided workbook, append Transport/T in **KY Categories** and choose **KY Claims → 1. Prepare event / apply settings**. For a standalone installation, append the same entry to the `PIPELINE_CATEGORIES` JSON array and run `setupClaimPipeline`.
3. Expect the same active form and category/receipt-type question IDs, one unchanged submission trigger, and Transport in the required Expense category dropdown. Reactivation is unnecessary.
4. Submit a fresh browser response selecting Transport. Expect DONE with Transport/T in the saved payload and register, the next event-wide receipt number, and reuse of the existing claimant/week workbook when identity/week match. Earlier claims retain their original categories and receipt types.
5. Try changing an existing category name/letter or removing its row, and try adding a duplicate letter/name. Expect rejection; do not proceed to submissions until the original list is restored and applied. Perform deliberate invalid-choice tests only in disposable test events.
6. For a pending reserved claim, apply a valid addition and retry. Its existing category/letter/receipt-type snapshot and receipt number must remain unchanged. Do not manufacture pending states by editing a real register.

Do not add an option only in the Form editor: the processor validates against the applied event configuration, so an unknown choice can be rejected before a claim is reserved. Enabling categories for a form that originally had none and is already active or has responses stops for migration review; do not clear configuration or responses to bypass that guard. The [User Guide](UserGuide.md#update-the-expense-categories) gives the operator steps; the [Developer Guide](DeveloperGuide.md#configuration-and-event-folder-placement) describes configuration (see its category paragraphs).

### Export all current-week claimants

Replace `Code.gs` with the latest bundle, then select **exportWeeklyClaimVouchers** and Run. This code update does not require a new manifest or rerunning setup. The week is fixed when the run starts, using Monday–Sunday in Asia/Singapore. The batch selects every person with saved claims in that week, then exports each person's weekly voucher into their own existing folder. No PDF, folder, or weekly workbook is created for a person with no claims that week. An event with no current-week claims returns zero exports.

Each person's result includes `EXPORTED` or `ERROR`, their identity, and either the PDF/workbook links and totals or the reason for failure. The final summary includes `week`, `peopleWithClaims`, `exported`, `skipped`, `failed`, and `results`. One failure does not stop the remaining people. Incomplete claims block that person's PDF so it cannot silently omit an expense; resolve those claims and retry processing before exporting again. Missing or inconsistent weekly metadata requires review.

Submissions can continue between people in the batch. People first submitting after the batch starts, or new claims arriving after their PDF was generated, are included by running the export again. Each run retains a separate PDF snapshot with week, workbook revision, and a unique suffix; previous PDFs are not overwritten. The old **exportLatestClaimVoucher** function remains available as an alias, but now performs this same batch export instead of selecting only the latest submission. This export entry point remains manual; the optional Sunday schedule is configured separately and is off by default.

## If a submission fails

- An earlier setup bundle stopped with **The form currently has no response destination.** while reading a new form's destination. Replace `Code.gs` with the corrected bundle and rerun **setupClaimPipeline** in the same project. It reuses saved resources and links the register; keep Script Properties and existing resources intact. This fix does not change the manifest.
- Check the **Claims** status and **Last error**, plus Apps Script **Executions**. The raw **Form Responses** tab is separate from processed Claims.
- Run **retryPendingClaimSubmissions** after fixing a service/access problem. It attempts up to ten incomplete responses or pending cancellation updates per run, retaining reserved receipt numbers and stored file IDs. Each run continues after the last attempted work item and wraps around, so repeatedly invalid early submissions do not block later claims. Failed attempts advance this saved position too; completed and fully cancelled claims are skipped. If the cursor is absent from the current work list, selection restarts from the first pending item. Cancellation updates use saved claim data even when the raw Form response has been deleted.
- Invalid date/amount, missing email, or an incorrect file count can fail before a Claims row is reserved. The raw response remains in Forms; retry output shows the error. Use the reviewed correction flow for supported answer errors, including the listed unrecorded response; preserve the original raw response. See the new-feature matrix below.
- Conflicting full name/payment details for the same person/week are flagged for review. Previous details are not silently overwritten. Retrying alone cannot resolve that conflict; cancel incorrect claims and arrange corrected replacements with matching details, preserving the audit history.
- Do not delete or edit Claims rows, State JSON, People, Weeks, generated helper tabs, or saved Script Properties. They hold the receipt sequence and recovery state. Hiding State JSON is for readability, not an access control.
- **showClaimPipelineStatus** prints the setup links again.

This is a test installation. Reviewed corrections, cancellation/replacement and claimant regeneration are separate actions. Direct editing of response/register cells, approval/payment states, paid/closed-week enforcement and automatic correction/recovery scheduling remain unsupported. Rare failures between Google resource creation and saving its ID can leave an unused file/folder requiring review; the services do not provide one transaction across Forms, Drive, and Sheets. Keep event resources restricted to the finance IC during testing.

Record the observed receipt numbers, workbook reuse, totals, upload owner/location, retry result, and PDF appearance. The independent second-finance-IC installation and simultaneous-submission cases remain additional live tests.

## Building this bundle from the repository

Use Node.js 20 or later:

```sh
npm run check
npm test
npm run bundle -- /absolute/path/to/form-test --pipeline
```

This produces `Code.gs`, `appsscript.json`, and this guide as `START-HERE.md`. Updating GitHub does not update the code already pasted into your Apps Script project.

## Cancellation acceptance checklist

The 15 November blank template received the earlier cancellation update and its prompt/abort check. A separate preview.1 synthetic event subsequently passed normal cancellation, audit persistence and exclusion after retry/regeneration/export; see [live validation](live-validation.md#browser-assisted-operations-acceptance--1-december-2026). Repeat the checklist for your installed build, including the outstanding all-cancelled and interruption cases. Guided installations use **KY Claims → Cancel claim**. A standalone operator wrapper can call `cancelClaimSubmission(1, 'SYNTHETIC wrong amount')`. Keep existing properties/resources and the matching manifest; cancellation adds no permission or operator identity collection.

1. Submit 12.50 and 7.25 for one person/week; export and retain the 19.75 PDF. Cancel receipt 1 with a reason. Check CANCELLED, unchanged number/payload/receipt link, UTC time, Cancelled by showing Not recorded, and UPDATED in S:V. The stable weekly workbook should have exactly one claim row, receipt 2 and total 7.25. Export a new 7.25 PDF and confirm the earlier PDF remains unchanged.
2. Retry and replay the cancelled response: no revived claim, no receipt movement or new number. Submit a corrected replacement with a fresh upload; it receives the next event-wide number. Check other people/weeks were untouched.
3. Cancel the remaining active claims. Check the zero-total NO ACTIVE CLAIMS notice, no current-week PDF for that person, and separate cancelled counts. Submit a replacement and check the same workbook is reused; a new submission may establish different headers after all conflicting active claims were cancelled. Separately test the reviewed correction flow for changing active headers without cancellation.
4. Close each prompt or decline confirmation: no state change. Blank reasons, unknown numbers and another event's full reference must fail without cancellation.
5. In disposable test resources only, interrupt voucher rebuilding/cleanup. Check the canonical claim stays CANCELLED with update PENDING and PDF export blocked. Restore the resource, retry, and verify UPDATED without changing the audit, number or file IDs. Check a failed claim without a weekly workbook can be cancelled without creating one.

Earlier PDFs/printed submissions must be replaced manually. Use Export another week’s PDFs for past weeks; cancellation does not reverse payments. Record native outcomes and the installed source fingerprint separately.

## New-feature native acceptance

This is a procedure for **0.3.0-preview.2**, not an executed result checklist. The [preview.1 record](live-validation.md#browser-assisted-operations-acceptance--1-december-2026) covers its observed single-account paths; it does not pass the new currency dialog or remaining cases for this build. Use a separate synthetic installation, retain the installed fingerprint/version and matching manifest, and record actual results in [live validation](live-validation.md). Keep private account/payment/upload evidence outside the repository.

| Case | Run and inspect | Required evidence |
| --- | --- | --- |
| Independent finance onboarding | Another intended finance IC follows Quick Start using only a fresh blank-template copy and their account. | Correct permissions, independent resources/trigger ownership, real browser response and reviewed PDF; note every point requiring assistance. |
| Payment method | Submit separate PayNow/bank-account cases, then an old unspecified record and a conflicting same-week method. | Correct unused term struck through in sheet and PDF; unspecified remains unspecified; conflict requires review and does not silently change prior headers. |
| Alternate currency | Use Set up currency (optional) to confirm SGD only, then cancel/decline other attempts and check draft preservation. Configure IDR with an illustrative small rate, then MYR/0.30 and Prepare; submit MYR50 and SGD12.50 with matching headers. | Original amount/currency/rate retained, SGD15.00 and12.50, combined27.50; original foreign context visible and readable. |
| Rounding and limits | In a disposable event, exercise half-cent rounding, more than two amount decimals, rate precision, zero/overflow and conversion below one cent. | Exact accepted totals and clear rejection before an invalid payable row. |
| Historical rate | Keep one recorded foreign claim and one unreserved/delayed response, then change rate. Retry/review them and submit a later response. | Saved claim retains rate; delayed response uses known original-time rate; later response uses new rate. Unknown earlier rate explicitly requires review. |
| Past-week export | Export a recorded earlier week and current week twice each. | Correct week/person/amounts and new file IDs; earlier PDFs remain unchanged. No fallback to an unrelated latest week. |
| PDF clipping | Reproduce bottom clipping of the **Prepared by / Payment approved by** row and test 1,2,30,31 claims, wrapped text and a page-boundary voucher. | Visual inspection of actual PDFs: all lines, final claims, total, signatures and page breaks readable; source master unchanged. An unavailable reproduction remains an explicit gap. |
| Reviewed correction | Correct amount/description, then name/payment across several active same-week claims; include a raw rejected response needing multiple fields. | Preview/reason, original history, unchanged existing numbers, next number only for newly accepted response, correct active voucher and separate revised PDF. |
| Stale/aborted correction | Cancel each prompt; then change relevant data between preview and confirmation in disposable resources. | Abort makes no edits; stale plan is rejected rather than overwriting newer state. Cancelled claims cannot be revived. |
| Correction interruption | Introduce a controlled disposable render/access failure after saving correction work, then restore access and use Retry interrupted recovery. | Affected PDF blocked during pending work; resume preserves reason/history/numbers and yields one correct active voucher. |
| Full regeneration | Give one synthetic person multiple weeks, foreign claims, corrections, a cancellation and prior PDFs; rebuild by collected email. | New person/workbook resources and receipt copies, correct active rows/totals, original resources/PDFs retained, no revived cancellation or reassigned number. |
| Missing receipt and rebuild interruption | Make only a disposable source unavailable; interrupt and resume the rebuild. | Explicit missing-file/error report and export block while pending; no fabricated receipt, omitted active expense or duplicate numbering. |
| Real Sunday trigger | Enable evening hour20 using Apply, close the workbook and observe actual clock-trigger execution. | Run approximately20–21SGT, owner/account recorded privately, PDFs and refreshed last-run result. A manual handler run is not clock-trigger evidence. |
| Batches and continuation | Use more than ten people, one failed person and a run continuing across midnight in disposable tests. | Saved target week survives continuation, work resumes, bounded retries/visible partial failure, unchanged successful scheduled output skipped. |
| Later Sunday changes | Submit/correct after the scheduled person's export, then manually export that week. | Fresh updated manual PDF; scheduled snapshot retained; late claim is not presented as included in the earlier snapshot. |
| Schedule disable/copy/handover | Apply off; inspect trigger removal. Initialise a copied controller and review another operating account. | Disabled schedule stops new timer work; copy does not operate original event; no claim that sharing alone transfers triggers. |

Also repeat existing setup/retry/cancellation/master-protection checks and simultaneous-submission cases. Local substitute tests and visually reviewed earlier builds cannot substitute for these native observations. Record every blocked/unrun case explicitly rather than treating it as a pass.


## Finance entry and receipt-pack native acceptance

The 0.4.0-preview.1 source requires the 12 new F01–F12 checks in the [rollout test plan](RolloutTestPlan.md#finance-entry-and-receipt-pack-native-acceptance--040-preview1). Use the [results extension](RolloutTestResults.md#finance-entry-and-receipt-packs--native-result-extension) and [workflow guide](FinanceEntryAndReceipts.md). The user authorised a separate private synthetic Google installation and testing. The 3 December run records F02 PASS under one finance account, F01/F03–F10/F12 PARTIAL and F11 NOT RUN; see the [build-attributed observations](live-validation.md#private-finance-entry-and-receipt-pack-run--3-december-2026). The user confirmed the requested all-page 100% review of the seven-page PDF. Native save and reload/resume recovered the same saved PDF/index with one history job; the output folder contained exactly one PDF plus one JSON. Cleanup and exact final source readback completed. This recovery occurred near save completion, so interrupted partial upload, deliberate repeat export, index-write failure, full negatives/limits and physical printing remain unrun. Initial browser-tool blob restrictions were respected without bypasses. Source implementation alone does not authorise further deployment or rollout. Confirm the complete embedded HTML/library bundle, same-event upgrade, actual browser RPC transfers, manual/Form numbering and recovery, physical attachment sheets, every mixed PDF source page,100% sizes/blank-margin labels, stale-state rejection and retained output/index idempotency. Existing scope/account/timer cases stay separate.
