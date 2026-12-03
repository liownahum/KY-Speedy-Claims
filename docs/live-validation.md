# Live validation

## Confirmed result

On 12 November 2026, the user confirmed that both the one-line export and a long export work in a live Google Apps Script run after the PDF-header fixes. This accepts the current voucher prototype's rendering/export path for those manually tested cases.

- Corresponding latest delivered source: `f059c70fdaf2b776ce86abb32d1c819152426981`.
- Delivered script/manifest bundle fingerprint: `b591b9bb8f8ee25f229cb29fee42091b5e4e0104faa11c6c93764a2ac0be7046`.
- User-supplied user-supplied private live-test evidence folder (link retained privately).
- Evidence attribution: user-run manual validation. The folder required Google sign-in from the assistant's browser, so its files were not independently inspected or copied into this repository.

| Case | Result | Scope |
| --- | --- | --- |
| One-line voucher | User confirmed working | Short export after removing unused input rows and correcting header layout |
| Long voucher | User confirmed working | Expanded voucher export; exact claim count not specified |

The build reference identifies the latest supplied code at the time of confirmation. It is not a claim that the user independently checked a source hash. No assumption is made that the long run contained exactly 31, 75, or 200 claims.

## Issues covered by this iteration

The live-test sequence exposed and corrected Drive v2/v3 import compatibility, the stale Congregation validation rule during row deletion/writes, and duplicated/clipped PDF headings. The final confirmation followed the replacement script that disables frozen-row repetition and sizes title rows appropriately.

The same source has 46 passing local tests covering row-count boundaries, cent totals, receipt identities, strict dropdowns, original-template protection, import branches, and PDF request/error handling. Local service-model tests remain separate from native visual evidence.

## Multi-person pipeline report

On 12 November 2026, the user reported testing multiple people and said folder handling/numbering and receipt numbering appeared to work. The latest delivered code at that point was the optional-congregation bundle with source fingerprint prefix `10e408dbd6e1`, based on `aad77d7` plus local congregation-switch changes. The exact installed fingerprint, claimant count, and receipt counts were not independently confirmed. This is user-run manual evidence, not an assistant inspection of the protected Google resources.

The user then observed that PDF export generated only the latest claimant's PDF and clarified that it must cover all people with claims in the current week. At the time of that report, the batch-export change had local tests only. The single-account native run below subsequently exercised its one-claimant path; multi-person batch coverage remains outstanding. The earlier user report does not establish simultaneous submissions, upload ownership/access boundaries, retries after interrupted processing, or an independent second-IC installation.

## Browser-assisted native integration run — 13 November 2026

The user explicitly authorised browser-assisted testing, personally signed in and completed Google's permission review, and later chose to finish with that account only. The assistant operated the actual Apps Script, Forms, Drive, Sheets, and PDF-preview interfaces in a newly created, separate test event. All names, payment details, descriptions, and receipt images were fictional. This is directly observed native evidence, rather than a local service substitute or a script-created FormResponse.

- Source commit: `8e8eade98a374ba6d2d853e21121ffe57c43c541`.
- Installed bundle fingerprint: `071a8392e8420370ddc53a303f2dbbb8e4e008f59c282f02e7fe7220a18d070a`.
- The installed `Code.gs` was copied back through the editor and matched the supplied 52,500-character bundle exactly after newline normalisation. The installed manifest matched the supplied manifest as parsed JSON, including Advanced Drive v2 and the Singapore timezone.
- The upload question was added through the editor: Required, one file, Image/PDF, 10 MB. Email collection was explicitly changed from Responder input to Verified; repeated responses remained enabled.
- Private screenshots, copied synthetic register/voucher ranges, and before/after recovery evidence were retained outside the repository. Account identifiers and private resource links are intentionally omitted here.

| Case | Observed result | Scope |
| --- | --- | --- |
| Fresh setup and activation | Setup completed, linked the response destination, and activation reported ACTIVE. | Separate standalone project; no missing-destination exception. |
| Two actual browser submissions | Amounts 12.50 and 7.25 reached DONE with receipt numbers 1 and 2. | Same verified account and identical fictional name/payment details. |
| Weekly workbook reuse | Both Claims rows linked to the same workbook; it contained exactly two claim rows and total 19.75. | One person in one submission week. |
| Purchase date versus submission week | October purchase dates submitted on 13 November routed to week starting 2026-11-09. | Does not test crossing Monday midnight. |
| Receipt routing | Drive showed 1.png and 2.png in the saved claimant Receipts folder. | Same-account access; cross-account ownership/access was not established. |
| Completed retry scan | Retry returned an empty result; the two completed records remained unchanged. | No pending work at that point. |
| Repeated setup/activation | Setup retained the same resource links and ACTIVE state; the trigger page showed exactly one onClaimFormSubmit trigger after reactivation. | Trigger visibility under the operating account. |
| Existing-root relocation | Applying a normal Drive parent-folder link moved the same claims root into that folder; saved resource links were retained and a later browser submission was processed. | Own-account folder; initial creation under a parent and shared-folder permissions remain separate cases. |
| Controlled render failure | Temporarily renaming only the installation's disposable template worksheet caused receipt 3, amount 0.25, to record ERROR with the expected missing-template message after filing its receipt. | The official master was not edited. This is not a timeout or uncertain-write test. |
| Incomplete-week export safeguard | While claim 3 was incomplete, export reported zero PDFs and one failed claimant rather than omitting the claim. | One claimant; isolation of another claimant's successful export was not tested. |
| Recovery after restoration | Restoring the worksheet name and retrying the original response reached DONE with the same receipt number 3, receipt-file link, and weekly workbook link. The workbook had exactly three claim rows and total 20.00; Drive showed one numbered receipt file for each of 1, 2, and 3. | Tests recovery from this specific post-filing render failure. The template copy was restored and saved. |
| PDF export and retained revisions | Revision 2 exported two claims/19.75; revision 3 exported three claims/20.00. Both files remained in the claimant folder. Each preview showed one page with the expected claims, total, headers, and signature areas. | Single-claimant batch path; visual browser preview, not a physical print or measured paper-size check. |

No production code changes were needed for these scenarios. The long-description failure found in the preceding local review remains unresolved and was not exercised in this native run. These passes do not establish multi-person batch export, simultaneous submissions, every failure boundary, or production readiness.

## Guided workbook native run — 13 November 2026

After the user requested simpler deployment, a separate private blank spreadsheet was prepared with the new bound installer. The user completed Google's permission review. A test copy was then created using Google Sheets **Make a copy**, under the same operating account. No code or manifest was pasted into the copy. All claim/payment/receipt content was fictional.

- Source: local guided-installer changes based on commit `8e8eade98a374ba6d2d853e21121ffe57c43c541`.
- Installed bundle fingerprint: `4f1b9fc50b37eaab8f400dffa7e44708f2925b77a45f2dd0018b796df62378da`.
- The template's installed Code.gs was copied back through the editor and matched the 71,663-character supplied bundle after newline normalisation. The supplied manifest retained the existing scopes, Advanced Drive v2, and Singapore timezone.
- The source blank template and test copy remain private. Screenshots and copied ranges are retained outside the repository; account identifiers and resource links are omitted here.

| Case | Observed result | Scope |
| --- | --- | --- |
| Bound menu and initialisation | All six KY Claims actions appeared; Start / open setup created/reopened the interface. | Native Google Sheets; authorisation still requires the operator. |
| Blank-template copy | The copied workbook retained the bound menu and created its own form, register and root folder. | One account copying a blank controller; not a second IC or a configured-controller copy. |
| Guided preparation | Event code/title, an own-account normal parent-folder link, and congregation disabled were supplied in the sheet. Prepare populated event links and form-check instructions. | Initial preparation with a parent selected; no shared-folder/access-boundary test. |
| Activation guard | Before the two checkboxes were ticked, Activate displayed the receipt/responder-check message and did not activate. | Manual acknowledgements are required, but do not automatically verify every Form setting. |
| Form configuration and activation | Receipt upload was added manually: Required, one Image/PDF, 10 MB. Verified email was selected, repeat responses remained allowed, both checks were ticked, and Activate changed Stage to Accepting submissions. | Native form editor and workbook menu. |
| Actual browser submission | A 12.50 claim with an October purchase date reached DONE, number 1, event reference GSET261113-000001, week starting 2026-11-09, and Youth. | One claimant and one submission, delivered by the installed trigger. |
| Status and retry menus | Refresh showed one completed and zero incomplete records. Retry displayed No pending responses found in KY Results. | Empty retry scan; recovery evidence belongs to the earlier standalone run above. |
| PDF menu and preview | KY Results reported Exported 1, Failed 0, Skipped 0, with PDF/workbook links and total 12.50. Drive preview showed one page, one receipt row, total 12.50, headers and signature areas intact. | Single-claimant path and browser visual review; no physical print or multi-person batch test. |
| Source remained blank | After the copy processed its claim, the template still had blank event code/title/folder input, unchecked options/checks, no event links, and zero completed/incomplete counts. | Observed isolation for this blank-template copy. Local tests cover additional inherited-property and binding cases. |

All 150 individual local tests across ten files passed with this source, including 17 installer tests. The preview needs independent second-IC acceptance before the guided-setup milestone is closed. It does not fix the known long-description failure or settle production correction/date policies.

## Event category setup extension — 13 November 2026

The user requested categories that vary by event, entered during setup. The version 0.2.0-preview.2 extension adds KY Categories, category/letter validation, required Expense category and Receipt type questions, stored choices, and visible register columns P:R. All 167 individual local tests across ten files pass. Tests cover independent lists, invalid/partial/duplicate input, active mapping protection and additions, question reuse, response validation, snapshot retention on retry, copied-table reset, and register migration without overwriting foreign data.

- Installed blank-template bundle fingerprint: `d1557c376123e77e5b0dfd25d10ddad417436ec7dcc810fec3d4b3146f4aa10c`.
- The installed 81,532-character Code.gs was copied back through the editor and matched the supplied bundle after newline normalisation. The manifest/scopes were unchanged.
- Native initialisation exposed a chained `setFrozenRows(...).hideColumns(...)` error: setFrozenRows returned no sheet. The calls were separated and the local substitute was corrected to return void. Reopening setup then completed successfully from the interrupted BUILDING layout.
- In Google Sheets, the assistant observed the category-name/letter table, instructions and empty blue input rows. KY Setup showed version 0.2.0-preview.2, blank event settings/links and zero claim counts. The distribution template remained unconfigured and private. Screenshots and copied ranges were retained outside the repository.

This is native layout/initialisation evidence only. No new category-enabled form was prepared or submitted in this run; category/receipt-type dropdown delivery and their end-to-end Google persistence still need live validation. Earlier native submission results above apply to their attributed older builds. No finance-tracker sync or G1/H1 serial allocation is implemented yet.

## Menu and worksheet guidance — 15 November 2026

The user reported looking for a KY Claims worksheet tab. Native inspection confirmed KY Claims is the top menu beside Help, while KY Setup, KY Categories and KY Results are the program's worksheet tabs. The User Guide and workbook guidance now explicitly distinguish these locations, including what to do if the top menu itself is missing.

The blank template was updated with bundle fingerprint `f5e9568ddd3533b87e7aad6bb0dc2e0825cc621d2633a8bce50236c1ee5aacf6`. The installed 82,221-character Code.gs was copied back and matched the supplied bundle after newline normalisation. Start / open setup finished successfully, retaining blank event fields, and the top menu was opened to inspect its actions alongside the bottom tabs. The manifest/scopes were unchanged. Private screenshot evidence is retained outside the repository. All 22 setup-workbook tests, syntax/manifest/document-link checks and three bundle modes passed. This wording change did not include new claim submissions or expand the earlier processing evidence.

## Cancellation extension and template update — 15 November 2026

Version `0.2.0-preview.3` adds permanent cancellation with reason and UTC time, retained original records/numbers/receipts, active voucher rebuilding, a zero-total non-payable notice for empty weeks, and recovery for pending cancellation updates. Corrected submissions receive new numbers. Access uses the existing restricted admin documents; no separate finance-role check was added. The user chose to keep the current permissions: no operator identity API is called, new cancellation records leave `by` empty, and Cancelled by displays Not recorded. The manifest remains unchanged.

All **192 individual tests across ten files** pass locally, including cancellation/replay, exact remaining totals, no-number reuse, legacy register upgrades, prompt abort/confirmation, empty-week publication/cleanup recovery, pending export guards, canonical repairs without raw Form responses, corrected headers, and recovery after cancelling a render-blocking description. Syntax/manifest/docs checks and all three bundle modes pass. Bundle source fingerprint: `1c85cd9d810deed4ec3e10aa8c1b97057d786640401bce655b465adb01c06165`.

The private blank Google setup template's bound Code.gs was updated through its editor. The installed **92,845 characters** were copied back and matched the bundle after newline normalisation. The installed manifest was read back and matched the unchanged source manifest as parsed JSON. **Start / open setup** completed successfully. Native copied ranges confirmed unchanged blank event inputs, blank event links, version 0.2.0-preview.3 and zero cancelled claims. **Cancel claim** opened its receipt/reference prompt without additional authorisation; closing the prompt returned **Cancel claim closed. No changes made.** No event was prepared, no claims were submitted or cancelled, and no real data was processed. Private UI screenshots and copied verification text remain outside the repository in `/tmp/ky-cancellation-template-20261115/`.

This establishes native installation, layout refresh and prompt/abort behaviour only. Reduced/empty voucher rebuilding, register cancellation persistence, canonical recovery and revised PDF snapshots still need the [cancellation acceptance run](form-pipeline-test.md#cancellation-acceptance-checklist) with synthetic claims. Earlier native submission results do not validate these cancellation effects.

## Claimant-facing form wording — 15 November 2026

The user supplied a completed event form as the wording reference and requested removal of the generated form's test-phase presentation. Version `0.2.0-preview.4` uses the configured event title in the claimant form title/greeting, Full name as per NRIC and PayNow Number or Bank A/c number labels, clearer purchase-date/short-description/amount guidance, a generic finance-IC category contact, receipt-photo/content guidance and a receipt-only confirmation. Event-specific categories remain configured through KY Categories. Existing custom wording and saved question IDs are preserved; recognised legacy defaults can be upgraded on Prepare. The upload question/settings remain manual; only missing generic help is added. No new permission or claimant-data field was introduced.

All **197 individual tests across ten files** pass locally. Added coverage checks legacy active-form upgrades with unchanged IDs/claims/open state, custom wording preservation, interrupted question-ID recovery with old/new labels, and receipt guidance. Source/manifest/docs checks and all three bundle modes pass. Bundle fingerprint: `a3c987d07b5a6eaada31c717aaea7096de09854159a2eb2f653c7211d9dd80e0`.

The blank Google setup template's bound Code.gs was replaced and copied back, matching all **95,603 characters** after newline normalisation. Its installed manifest was read back and matched unchanged source JSON. Start / open setup completed successfully; copied ranges confirmed version 0.2.0-preview.4 with unchanged blank event inputs and links. Setup guidance now directs sample submissions to a separate copy rather than the real event's receipt sequence. Screenshots and verification text remain privately outside the repository under `/tmp/ky-form-wording-20261115/`.

A private synthetic preview workbook was copied from the template. Its first setup action required the new copy's own Google authorisation; that prompt was cancelled without granting access. The preview remains unconfigured: no event resources or claims were created through it. Consequently, freshly generated form rendering and native upload-help application were not verified in this run. The supplied reference form was inspected only, with no edits or submission. No existing event form, responses, receipt numbers or voucher was changed.

## Remaining work

These confirmations do not validate the complete claims workflow. Still outstanding:

- Multi-person batch PDF export, skipping people with no current-week claims, and per-person failure isolation.
- Adding categories to an already-used form, plus the external finance-tracker integration once its layout is available. Initial category-enabled submission was subsequently exercised in the 1 December run below.
- Receipt-upload ownership and permissions across accounts, plus independent installations under another account and copies of already-configured controllers.
- Recovery at additional failure boundaries, including timeouts and uncertain acknowledgements; the missing-template case above is narrower evidence.
- Native week-boundary evidence, including Monday midnight in Singapore and reuse across different weeks.
- Concurrent submissions, corrections, and the unresolved long-description failure.
- Congregation-mode changes and shared-folder access/relocation.
- Installation under a second finance IC's independent Google account.
- Any specific production continuation-heading requirements, long-name/description cases, and a fully documented native run matrix.

Each future PDF still requires its own print review; `needsPrintReview: true` remains intentional. The larger setup/account milestone remains open until the second-account and form-upload checks are completed.


## 1 December 2026 — operations and recovery preview

At implementation time, `0.3.0-preview.1` had local regression coverage for currency/payment, selected-week exports, schedule checkpoints, correction/regeneration interruptions and padded signature rows. The user clarified that the bottoms of **Prepared by** and **Payment approved by** were clipped. The renderer gives that shared row font-based vertical padding, without altering the official source template, labels or row positions. The native run below subsequently checked short exported PDFs. The distribution blank template remains on its earlier build; updating GitHub does not update that template or existing installations.

## Browser-assisted operations acceptance — 1 December 2026

The user authorised browser-assisted testing and personally completed Google's permission review. A separate private synthetic controller copy received the reviewed build; the distribution template and official voucher master were not changed. All claimant names, payment text and expense content were fictional. One real signed-in account supplied collected identity throughout, so this is one claimant, not several identities created by changing names.

- Source commit: `11eef53e57984cfd6b1b3c29eec45d9b752c889d`; version `0.3.0-preview.1`.
- Installed source fingerprint: `de9ba90907e788512f608c4f1159357f9d12f5900ae210176a953ba1fbafa277`.
- Code.gs editor readback matched all 163,084 characters. Manifest JSON matched the supplied manifest and retained the original five scopes. No operator-identity permission was added.
- Event `UAT261201A`; genuine submission week `2026-11-30`; Games/G and Hospitality/H; congregation collection off (Youth); MYR initially 0.30, then 0.40 SGD per unit.
- Private Google links are kept in the local ignored results artifact, not this public record. No collected account email, raw response ranges or receipt images are included here.

| Check | Native observation | Limit |
| --- | --- | --- |
| Setup validation | Invalid code, missing alternate rate and duplicate category letter were rejected before event links were created; valid preparation succeeded. | One new installation under the operating account. |
| Activation and form | Activation before the manual checks refused. Required one-file Image/PDF upload, Verified email, repeated responses and restricted owner-only audience were inspected; activation and actual browser-trigger delivery worked. | Does not establish access for another respondent or IC. |
| Numbering and grouping | SGD 12.50, SGD 7.25 and MYR 50 received numbers 1, 2 and 3 and reached DONE in the same weekly workbook. Older purchase dates did not change their submission week. | The plan's second-account C3 was omitted. |
| Currency rate change | Receipt 3 retained MYR 50 × 0.30 = SGD 15. Later receipt 4 used MYR 10 × 0.40 = SGD 4. The actual four-row voucher total was 38.75. | Not the delayed-unreserved-response history test. |
| Historical-rate correction | Preview and applied record changed receipt 3 from MYR 50 to 60 at its original 0.30 rate, producing SGD 18. Same reference; four active rows/41.75. Stored correction entries retained before/after amounts, reason and UTC time. | Normal completed correction; no injected interruption. |
| Shared header correction | Name, payment details and method changed consistently on all four active claims; all returned to DONE, preserving amounts and numbers. The new PDF crossed out PayNow. An earlier PayNow PDF crossed out Bank A/c. | Both payment states belong to one claimant at different times. |
| Cancellation | Receipt 2 became CANCELLED, retaining number and receipt. Reason/time, Not recorded actor and UPDATED voucher repair were visible. Active voucher became three rows/34.50; later retry/regeneration did not revive it. | No all-cancelled week or interrupted cancellation in this build's native run. |
| Rejected-response repair | A real browser response with amount 0 and invalid date remained unrecorded and was listed with a validation error. Correcting both fields together allocated number 5 once, reached DONE, and produced four active rows/35.50. | Raw output-sheet cells and State JSON were not edited. |
| Aborted actions and completed retry | Review/cancellation inputs were cancelled; a rebuild preview was declined. A declined rebuild left business rows unchanged. Retry reported no pending responses and preserved all five numbers, statuses and receipt/workbook links. | Does not exercise interrupted-recovery retry. |
| Whole-person regeneration | Replacement folder/workbook and distinct receipt-copy links were created. All five receipt files, including cancelled number 2, were listed by number. Numbers, cancellation, correction entries and four active rows/35.50 survived. Old and replacement folders remained visible; the original PDF still opened with its earlier 12.50 contents. | One genuine week; missing-source and interrupted-rebuild cases remain untested. |
| Manual export and week selector | Current-week and selected-recorded-week exports each produced fresh PDF links for four rows/35.50. The replacement folder contained both separate manual snapshots. Original earlier PDF remained unchanged. | Selecting the current recorded week does not prove a genuinely previous-week export. |
| Signature clipping | Native one-row and four-row, one-page PDFs were visually inspected. Prepared by, Payment approved by, Verified by, totals and final claim text were visible without clipped bottoms. | No physical print, 30/31-row or multipage/page-boundary acceptance. |
| Schedule configuration | Google showed one onClaimFormSubmit trigger and one exportScheduledClaimVouchers trigger. Edit view showed Every Sunday, 8–9 pm, GMT+08:00. Reapplying retained one weekly trigger. Disabling removed it and left the submission trigger. | No real Sunday execution, scheduled deduplication or continuation run was observed. |
| Cleanup | Responder page explicitly reported no longer accepting responses. Schedule input/status were FALSE/Automatic exports disabled; Google showed only the submission trigger. | Test files were retained for review, not published. |

Local receipt transfer repeatedly stalled. C1 used an image and C2 a PDF; subsequent test responses used fresh copies of those known synthetic receipts through the Forms My Drive picker. Their printed fixture amounts can differ from the later form input. This tests receipt copying/routing and the entered currency amounts, not OCR or receipt-content matching.

No source fix was needed for the completed native paths. This run does not approve public rollout. The [37-case plan](RolloutTestPlan.md) still requires independent-account/multi-person and concurrency evidence, genuine Sunday/week transitions, longer PDFs, configuration variants, missing-source preflight and additional recovery/failure boundaries. The known 400px text-height guard remains. The unexecuted [results template](RolloutTestResults.md) intentionally remains a blank reusable template.

## Optional currency dialog — preview.2 source checks

The subsequent `0.3.0-preview.2` source adds **Set up currency (optional)** before Prepare, with an SGD-only choice or an alternate code/proposed finance rate and confirmation. Source fingerprint: `c02e9d9a972cfc02a727b04004dcd4c34f0fa407fc499697b13c8d50dd5249e3`; installer Code.gs is 167,076 characters. Local checks passed 275 individual tests across 12 files, including 41 setup cases, plus syntax/manifest/docs checks and all three bundle modes. The manifest and conversion rules are unchanged.

At the preview.2 source-check stage, this dialog had not been installed or exercised in Google. The later private 0.4.0 installation below includes the dialog, but does not yet establish all its individual choice/cancellation/draft cases. Preview.1 results above retain their original build attribution. Use [M17](RolloutTestPlan.md#isolated-cases--separate-disposable-copies) for SGD-only, IDR/small-rate, cancellation and draft/application checks after installing the matching program. Repository publication does not update the distribution template, existing events or the closed synthetic test event.

## Private finance-entry and receipt-pack run — 3 December 2026

The user explicitly authorised installing and testing `0.4.0-preview.1` in a separate private synthetic Google copy before any repository push. The distribution blank template and official voucher master remain untouched. This run uses fictional claimant/payment/expense content and synthetic receipts; private account emails, Google resource links, receipt images and raw evidence are excluded from this tracked record. Two typed claimant emails below exercise finance routing under the operating account; they do not establish independent-account Form delivery or another finance IC’s installation.

The tested program includes the six approved OAuth scopes: the original Drive, Sheets, external-request, Forms and trigger-management scopes plus `script.container.ui` for the finance dialog. Operator identity is not collected. The corrected bundle’s source fingerprint is `86dc08af56a5814087ccc291da528ad512178d4ec4eb1fb66c0b271ff53c896b`. After cleanup, exact native editor readback matched all **809,174 Code.gs characters**, and the matching six-scope manifest was read back. Repository publication does not update Google installations, and these observations do not approve public rollout.

| Check | Native observation | Limit |
| --- | --- | --- |
| Form receipt origin without categories | Actual browser submission reached DONE as receipt 1 with receipt type collected independently of an empty category list. | One operating account; not cross-account delivery or a legacy-form upgrade. |
| Finance entry and routing | Finance-entered receipts 2–7 reached DONE. Two claimants with the same display name and different typed emails received separate weekly workbooks. | Typed finance identities are explicitly not Google-verified respondent identities. |
| Entry week and older purchases | Older purchase dates remained separate from the current Singapore entry week. | No historical import, backdating or actual week-boundary test. |
| Finance currency snapshots | MYR 50 at 0.30 produced SGD 15; MYR 10 at 0.30 produced SGD 3. | Does not complete the optional currency dialog’s choice/cancellation/draft cases or every rate-history boundary. |
| Prefill and unconfirmed input | Same-week claimant lookup supplied existing details. Invalid zero amount and a declined preview allocated no receipt number. | Does not establish every invalid field or concurrency boundary. |
| Original receipt preservation | Finance entries used numbered installation-owned copies while the selected originals were preserved. | No physical printing or real receipt processing. |
| Interrupted manual claim and ordinary retry | A deliberate rename of only the disposable pristine full-voucher worksheet caused receipt 7 to reach ERROR. Restoring it and choosing the ordinary retry menu action brought the same claim to DONE, retaining its ID, number, receipt-copy link and weekly workbook. | One injected render failure; not proof of every acknowledgement, missing-source or regeneration boundary. |
| Same-draft retry | Repeating the saved draft acknowledgement returned the same DONE receipt 7. | No simultaneous double-click/concurrent-submission test. |

The first native finance preview exposed a browser defect: disabling the input fieldset before reading FormData produced an empty field object. The program now captures entered fields before disabling the controls, and subsequent actual Google finance entries succeeded. The corrected build attribution above covers those successful entry paths.

The Google-hosted renderer reported **seven selected positions, six digital source pages and seven A4 output pages**. Bulk original-received Yes choices and No/explicit-backup choices with reasons were exercised. The user replied **“results look good”** after being asked to review all seven PDF pages at 100%; the review checkbox was subsequently observed checked. This is user-attributed visual acceptance, not an assistant claim of independently inspecting every native PDF page.

The embedded blob preview initially showed about:blank; browser-tool download was unsupported/timed out and opening the blob link was blocked by that tool’s security policy. No workaround was attempted. The user’s manual review resolved that review boundary. Saving was observed at **chunk 3 of 3**. After reload and reopening the dialog, **Resume previous pack** returned the same SAVED PDF and digital index, with one saved history job. The actual Drive output folder showed exactly one PDF and one JSON index for that job; the PDF opened in Drive with seven pages. Reload occurred near final completion: this proves recovery of an existing saved output after an uncertain acknowledgement, **not** an interrupted partial upload.

The saved native index records ten mappings: two 80 × 120 mm physical spaces share output page 1; receipt 3’s PDF pages map to output pages 2/3; receipt 4’s 80 mm image maps to page 4; receipt 5’s 80 mm long image has three contiguous fragments spanning pixel ranges 0–1288, 1288–2576 and 2576–3000 on output pages 4/5; receipt 6’s portrait and receipt 7’s landscape originals map to pages 6/7 at scale 1. The index records six digital source pages and `includedNotPrinted: true`. Its output size/hash fields are renderer/server-reported; no independently downloaded native-PDF checksum or physical paper measurement was performed. A separate check compared the saved native JSON index against the local synthetic fixture manifest: all five digital-source hashes and byte counts matched, every source page retained its natural dimensions/scale 1, all seven recorded pages were A4 within 0.3 mm, the long-image ranges covered 0–3000 without gaps, and both physical slots had no source ID/backup content. Label coordinates at top 5 mm with height 20 mm lay within the fixtures’ 30 mm blank margin. These are index/source-contract checks, separate from the user’s PDF visual review and from actual output-PDF byte verification.

**The main private native flow and cleanup are complete; the full acceptance matrix remains incomplete.** The [F01–F12 record](RolloutTestPlan.md#finance-entry-and-receipt-pack-native-acceptance--040-preview1) retains partial results for unrun subchecks. Interrupted partial upload, deliberate repeat export, index-write failure, additional source/label/limit negatives, independent accounts, calendar behaviour and actual-size printing remain outside these observations. The disposable template fault was restored; the synthetic Form was closed and its closed respondent page verified. Schedule cells were FALSE / 20 / Automatic exports disabled and zero native clock triggers were observed. The temporary cleanup helper was removed before the exact final source readback. No user PDF-review question remains. This test introduced no distribution-template/master change or further permission; subsequent repository publication is separate from Google installation.
