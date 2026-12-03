# Test before public rollout

Use this manual acceptance suite for **0.4.0-preview.1** with the [test results sheet](RolloutTestResults.md). It tests the real Google Form, Drive files, weekly spreadsheets and printed PDFs. The automated suite is a separate check; its passing results do not mark these cases PASS.

**Start here:** ask the maintainer to install the matching preview in a blank test template, follow the [Quick Start](QuickStart.md), then run **M01–M16 in order**. Run the remaining cases in the separate copies described below. Keep the main test event for the Sunday and following-week checks. No manual Google result in this pack has been completed on your behalf.

## Prepare your test space

- Use only fictional names, payment information and receipts. Never test in the distribution master or an event containing actual claims. Keep the test resources private; do not post collected account emails, payment details or receipt links in GitHub issues/results.
- Have two Google accounts available for the two claimant identities, or ask a second tester to submit. Different display names on one account still identify **one** person. Use the account that will operate finance for setup. Independent setup by another finance IC is tested separately in M24.
- Record the version in KY Setup B27, the installed Code.gs source fingerprint (ask the maintainer), account roles privately, event code, run time and each actual receipt reference. Updating GitHub does not update the Google template or existing event copies.
- Use a fresh event code such as `UAT26A` and title `SYNTHETIC Rollout Test - DO NOT PAY`. Leave congregation collection off initially. Add categories **Games / G** and **Hospitality / H**. Set alternate currency B35 to **MYR**, rate B36 to **0.30**. Keep Sunday exports **off** until M29.
- Make four different sample receipts, including at least one actual image (use C1) and one actual PDF (use C2). The Hardcopy/E-receipt dropdown alone does not test these file formats. Each should visibly say **SYNTHETIC - TEST ONLY - NOT PAYABLE** and include a fictional merchant, purchase date, item and amount matching C1–C4 below. Later submissions need another upload; do not reuse a saved Drive upload ID. A newly uploaded sample file is sufficient; there is no OCR check matching its printed amount to the form answer.
- Put main test submissions in the same actual Singapore Monday–Sunday week. Call its Monday date **W0**; read it from Claims rather than guessing. Use an older valid purchase date, such as `2020-01-01`, to confirm purchase date does not decide the week. **W1** means the next actual submission week.

Allow more than one session: M01–M28 and M33–M36 can be prepared immediately, while genuine Sunday/week-boundary evidence takes real elapsed time. A main sequence crossing into a new week must be restarted or its per-week expectations recalculated; do not alter stored timestamps to force it to fit.

### Main claim data and checkpoints

Map account A to **SYNTHETIC Alex**, account B to **SYNTHETIC Bea**. Payment details for both: `TEST ONLY - NOT PAYABLE`. Keep each person's header identical across submissions until M12 explicitly corrects it. Use one receipt per response.

| Label | Account / name | Payment method | Original amount | Category / receipt type | SGD amount |
| --- | --- | --- | --- | --- | --- |
| C1 | A / SYNTHETIC Alex | PayNow | SGD 12.50 | Games / Hardcopy | 12.50 |
| C2 | A / SYNTHETIC Alex | PayNow | SGD 7.25 | Hospitality / E-receipt | 7.25 |
| C3 | B / SYNTHETIC Bea | Bank account | SGD 4.00 | Games / Hardcopy | 4.00 |
| C4 | A / SYNTHETIC Alex | PayNow | MYR 50.00 at 0.30 | Games / E-receipt | 15.00 |
| C5, added in M09 | A / SYNTHETIC Alex | PayNow | MYR 10.00 at the new 0.40 rate | Games / E-receipt | 4.00 |
| C6, repaired in M15 | A / the corrected Alex header from M12 | Bank account | SGD 1.00 after correction | Games / Hardcopy | 1.00 |

For descriptions use `C1 Test stationery`, `C2 Test refreshments`, etc. Do not enter the label as a receipt number; the system assigns numbers. If these are the only accepted responses, C1–C5 receive event-wide numbers **1–5**. C6 initially fails validation and receives **6 only after correction**. Record the actual references if you intentionally add other submissions.

| Checkpoint in W0 | Active Alex rows / SGD total | Active Bea rows / SGD total | Combined SGD total |
| --- | --- | --- | --- |
| After M04: C1–C4 | 3 / 34.75 | 1 / 4.00 | 38.75 |
| After M09: add C5 | 4 / 38.75 | 1 / 4.00 | 42.75 |
| After M11: correct C4 to MYR 60 at its original rate | 4 / 41.75 | 1 / 4.00 | 45.75 |
| After M14: cancel C2 | 3 / 34.50 | 1 / 4.00 | 38.50 |
| After M15: repair and accept C6 | 4 / 35.50 | 1 / 4.00 | 39.50 |

These are active voucher totals. Cancelled amounts remain in the register for history; an unfiltered sum of its Amount column is not the active total.

## Main sequence — use the same test event

### M01 — Installed version, menu and blank setup

Follow [Quick Start](QuickStart.md) to copy the matching blank test template. Open **KY Claims → Start / open setup**.

**Pass:** version is 0.4.0-preview.1; KY Claims is a top menu; KY Setup, KY Categories and KY Results are bottom tabs. Event links are blank before preparation. Currency/schedule inputs exist, Sunday exports are off, and opening setup again preserves entered settings and unrelated notes/tabs. The blank distribution master stays blank.

### M02 — Reject invalid settings before creating an event

Before the first successful Prepare, try a blank/invalid event code, then MYR with an empty rate, then duplicate category letters. Restore valid values after each attempt. Choose **1. Prepare event / apply settings** each time.

**Pass:** each invalid setting produces a clear message and no prepared event links. Valid settings then prepare successfully. Do not delete resources/properties to restart an interrupted preparation.

### M03 — Form checks, activation guard and repeat preparation

Try Activate before both manual checks. In the form editor add exactly one required Receipt upload question: one file, Image/PDF, suitable size. Set Verified email collection, repeated submissions and intended responder access. Inspect generated payment, currency and category choices and receipt help. Tick both checks, then activate. Prepare and Activate again with unchanged settings; refresh the workbook.

**Pass:** early activation refuses with guidance; checked activation opens the form. Event/form/register/folder links remain the same on repeats. A maintainer can confirm one `onClaimFormSubmit` trigger in the same project. A browser submission, not running that handler manually, proves delivery.

### M04 — Real submissions, event-wide numbering and weekly grouping

Submit C1, C2, C3 and C4 **in that order**, using the correct signed-in account each time. Wait for processing and refresh status; inspect Claims and the per-person weekly workbooks.

**Pass:** all four reach DONE; numbers are event-wide 1–4, including across accounts. Alex has one W0 workbook with exactly 3 rows and SGD 34.75; Bea has a separate W0 workbook with exactly 1 row and SGD 4.00. Both older purchase dates still route to W0. Form confirmation alone is insufficient. No PDF should be assumed automatically created by a submission.

### M05 — Filed receipts and original conversion information

Open the register's receipt/workbook links and each person's Receipts folder. Inspect Claims columns W–Z.

**Pass:** each receipt is under the right person and named with its assigned number and extension. Each row links to the right weekly workbook. W–Z show payment method, original currency, original amount and SGD per original unit. C4 retains MYR 50.00 and 0.30, with SGD 15.00 in the voucher/register amount. Its description includes foreign amount/rate context. Receipt contents remain readable.

### M06 — Export both people and verify payment labels

Choose **Export current-week PDFs**, then open both PDFs from KY Results.

**Pass:** two PDFs, correct people, rows and checkpoint totals. Alex's voucher crosses out **Bank A/c** only; Bea's crosses out **PayNow** only. The selected method remains legible in the sheet and PDF. The official template's labels, total and signature areas remain intact. Save these original PDF links privately.

### M07 — Inspect the reported signature clipping

At normal print size and enlarged view inspect the bottoms of **Prepared by** and **Payment approved by**, including the descender in “by”. Also inspect Verified by, totals, headings and the final claim row. Print or use print preview if printing is your actual workflow.

**Pass:** every letter is fully visible, signature space remains usable, and there are no cut-off rows or unexpected blank pages. Do not mark PASS from the Google Sheet alone; inspect the exported PDF. Use M25 for long and page-boundary cases.

### M08 — Re-export without replacing old PDFs

Run **Export current-week PDFs** again without changing claims. Open the old and new files.

**Pass:** a new PDF for each person has a different file ID/link; earlier files still open with unchanged content/totals. Another manual export is deliberately another snapshot, even when claims are unchanged. This does not test scheduled deduplication.

### M09 — Rate changes affect later submissions only

Change B36 to **0.40**, choose Prepare, and submit C5. Keep Alex's current PayNow header for this step. Refresh and export again.

**Pass:** C4 stays MYR 50 at 0.30 = SGD 15.00; C5 uses 0.40 = SGD 4.00. Alex's W0 total is 38.75, with 4 rows. The earlier PDF remains unchanged. M34 separately tests delayed-response history; simply rerunning a DONE claim is not that test.

### M10 — Abort correction/cancellation/rebuild prompts

Open **Review / correct a claim**, then cancel an input or decline its preview. Repeat for Cancel claim and Rebuild a person's claims folder. Record the original counts, values and links first.

**Pass:** no correction/cancellation/rebuild is applied, numbers/links/totals remain unchanged, and the action reports no change. Read-only previews may read sources or initialise metadata tabs; compare business records rather than treating an empty metadata tab as an accepted claim.

### M11 — Correct an existing foreign amount

Choose **Review / correct a claim**, identify C4, select `Amount`, enter `60.00` and a fictional correction reason. Inspect the before/after preview, then confirm.

**Pass:** preview shows MYR 50 → 60, historical rate 0.30 and SGD 15 → 18. C4 keeps its number/reference. Alex now has 4 active rows totalling SGD 41.75. Original/before/after information, reason and time are retained; ask the maintainer to inspect history read-only if needed. A fresh export contains 41.75; old PDFs are retained.

### M12 — Correct the shared weekly name/payment header

Use C1 and choose multiple labels separated by commas: `Full name, Payment method, Payment details`. Enter **SYNTHETIC Alex Corrected**, **Bank account**, and **TEST ONLY - CORRECTED - NOT PAYABLE**. Review the affected-claim count before confirming. Export current-week PDFs again and inspect the new PDF, not a retained older snapshot.

**Pass:** all 4 active Alex claims in W0 have the agreed header; numbers and 41.75 total stay fixed. The sheet/PDF crosses out PayNow. Bea is unchanged. An older folder's display name need not change immediately; the weekly header is the check. All later Alex submissions in this sequence must use this corrected header.

### M13 — Refresh and retry completed work

Record row counts, numbers, workbook/receipt links and totals. Choose **Retry incomplete submissions**, then Refresh status.

**Pass:** completed responses are not duplicated, moved again or renumbered. No phantom claim is added. With no pending work, an empty retry result is expected. Use M26 for a real incomplete claim.

### M14 — Cancel one claim, retain its history

Cancel C2 with reason `SYNTHETIC duplicate purchase`. Review the exact reference/person/week/amount before confirming. Retry incomplete submissions and export W0 again.

**Pass:** C2 stays in Claims as CANCELLED, retaining number, original amount and receipt. Its cancellation audit has reason/time, operator **Not recorded**, and update UPDATED. Alex's active voucher has 3 rows totalling SGD 34.50; Bea stays 4.00. No retry revives C2. The new PDF excludes C2 and older PDFs remain.

### M15 — Repair a response rejected before reservation

Submit C6 under account A using the corrected header from M12, but deliberately enter amount **0** and purchase date **2026-99-99**. Its sample receipt should show the intended SGD 1.00. Find the raw response in Forms and confirm no accepted Claims record/number was created. Open Review / correct a claim, select its displayed R-number (NEXT/BACK changes pages), choose `Amount, Purchase date`, and enter **1.00**, **2020-01-01**, with a reason.

**Pass:** correction accepts all invalid fields together and creates one record only. In the uninterrupted main sequence its number is 6, Alex has 4 active rows totalling SGD 35.50, and Bea stays 4.00. A pre-reservation rejection does not by itself block otherwise-ready PDFs; finance must review raw responses too. Never fix this test by editing response-sheet cells or State JSON.

### M16 — Regenerate the person's complete folder

Record Alex's old folder, receipt, weekly-workbook and PDF links. Choose **Rebuild a person's claims folder** and enter account A's collected email. Review weeks and any raw responses to import/skip, then confirm.

**Pass:** a replacement person folder and W0 workbook are created. Filed receipt links change to new copies; weekly-workbook links change to replacements. Existing claim references/numbers, correction history and C2 cancellation survive. Alex's active voucher still has 4 rows/35.50; C2's retained receipt is copied for history but remains non-payable. Old folders/workbooks/PDFs still exist. Run a manual export, open the fresh PDFs in the replacement folder and verify these totals. The rebuild does not copy old PDF snapshots into the new folder. Bea is unchanged. Reopen the form and submit normally only when no recovery is pending.

## Isolated cases — separate disposable copies

Each case below has its own event/code or a clearly recorded baseline. Do not add these submissions to the main arithmetic sequence. Record each result independently.

| ID | What to do | Pass conditions |
| --- | --- | --- |
| M17 | In a separate copy use **Set up currency (optional)** and choose No, review and confirm, then Prepare. Submit SGD2.50. Reopen the currency step, choose Yes and enter IDR with the illustrative rate0.00008, review, confirm and Prepare. Submit IDR100000 with the same weekly header and a fresh synthetic receipt. Separately cancel at the choice/code/rate prompts and decline confirmation; try invalid code/rate, recording draft cells before/after. | New events default to SGD only even if the step is skipped. No gives SGD only; Yes adds IDR after Prepare, with SGD8.00 for the IDR claim and combined10.50. Saved drafts alone do not change the form; Cancel/decline/invalid input preserve both existing cells and event settings. No extra resources, triggers or receipt numbers from the setup dialog. Existing claims keep their rate snapshots. |
| M18 | Prepare an event with a blank category list; submit normally. In that already-used event try adding its first category list. | No category/receipt-type collection for the original no-category mode; enabling categories after use stops for migration review, preserving its form/records. |
| M19 | In an event already using categories and with a saved claim, append **Transport / T**, then Prepare and submit using Transport. Try renaming/removing an older mapping and restore it afterwards. | Same form gains the new choice, old snapshots remain; changing/removing active mappings refuses. Editing the dropdown alone is not the supported update path. |
| M20 | Before activation enable Ask for congregation, Prepare and inspect available choices. Submit under each intended mode in separate copies; compare the off/default mode. | On: required supported choice is retained; off: Youth is used without asking. Correct congregation appears in sheet/PDF. |
| M21 | Select an ordinary finance-owned Drive parent folder and Prepare. Then change to another ordinary permitted parent and Prepare again. | Claims root is placed/moved as configured; resource IDs, receipts and numbers survive. Shared Drives are unsupported; do not treat access to a normal shared folder as Shared Drive evidence. |
| M22 | In a disposable event use MYR rate **0.50**, submit MYR **0.01**, then try zero, negative, 3-decimal amount, invalid date, missing required answers, missing upload and too many uploads. Separately use rate **0.001** with MYR **0.01**. | Half-cent rounds to SGD 0.01. Invalid input is blocked by the form or rejected by processing, with no payable invalid row/number. Below-one-cent conversion rejects; it is not rounded up to a fabricated minimum. Record whether rejection happened in the browser or after submission. |
| M23 | Give one person's second same-week submission a conflicting name/payment header, then correct the agreed header using the menu. | Conflict is visible; person's PDF is blocked while a reserved claim is incomplete. Correction retains numbers, applies the consistent active weekly header and makes a correct combined voucher. Other people's PDFs can still succeed. |
| M24 | Another intended finance IC independently copies the matching blank template and follows Quick Start under their own account. | Independent resources/trigger ownership, actual browser upload delivery and checked PDF work without the original IC's private resources. Record every point requiring help. Copied originals are not modified. |
| M25 | Submit readable wrapped descriptions and enough claims to test 1, 2, 30, 31 and a multipage/page-boundary voucher. Use a separate event; record totals from its own data. | Exactly N active input rows for N claims, no truncated description, total/signatures preserved, reported Prepared by/Payment approved by clipping absent on every PDF. No forced fit to one page. Text requiring over 400px row height is a known rejection limit, not promised long-text support. |
| M26 | With a maintainer, rename only the disposable event's **Pristine voucher template - TESTCODE** tab from Payment Voucher (full) to TEMP_TEST_UNAVAILABLE. Submit one valid claim; observe ERROR and explicitly try a new PDF export to check that it is blocked. Restore the exact tab name and Retry incomplete submissions. | No incomplete PDF, same reserved number/receipt/workbook on recovery, one final voucher row. Never rename the official master or a real event's template. Restore in the same test session even if the case fails. |
| M27 | Using that same reversible template-tab failure in a fresh disposable event, try an existing-claim correction, a cancellation and a folder rebuild, one at a time with restoration between cases. For cancellation start with at least two active same-week claims so one remains and rebuilding actually needs the template. | Correction/rebuild interruptions block affected exports; **Retry interrupted recovery** completes them after restoration. Cancellation remains CANCELLED/PENDING and uses **Retry incomplete submissions**. No duplicated numbers, revived cancellation, missing active expense or overwritten old PDF. Journal/record details are checked read-only by a maintainer. |
| M28 | Ask a maintainer to arrange a genuinely inaccessible disposable receipt before previewing a rebuild; also try an event containing only invalid/unrecorded responses. Restore access after testing. | Known missing/access failure or zero processable records refuses **before** starting/blocking a recovery or allocating a new number. Renaming/moving a receipt does not make it missing: its file ID is stable. If reliable access revocation cannot be arranged, record BLOCKED; do not delete a receipt to force this test. |

For M26/M27, a PDF created before the injected failure is intentionally retained. A blocked **new** export is the check; the system cannot withdraw files already shared or printed. For a permanently unavailable source after recovery has already started, stop and ask the maintainer to resolve the saved operation; do not clear pending markers yourself.

## Real-time checks — keep the main test event

### M29 — Configure, repeat and disable Sunday automation

In KY Setup tick B38, set B39 to **20**, choose **Apply weekly export schedule**, then apply unchanged settings again. Check B40 and ask the maintainer to inspect project triggers. Untick/apply and check that it is disabled; then re-enable for M30.

**Pass:** one weekly export trigger, not duplicates; hour is Singapore Sunday approximately 20:00–21:00; disabling removes the weekly/continuation handlers without deleting the submission trigger or earlier PDFs. A copied event must initialise and explicitly apply its own schedule. No guarantee of an exact minute is expected.

### M30 — Observe the real Sunday trigger and a late claim

Keep complete test claims for the **actual current submission week** before Sunday evening. Record current totals, close the workbook and wait for the enabled Sunday window. Reopen and Refresh status; inspect B41, execution evidence and saved PDFs. After the successful scheduled export, submit another valid claim using the current consistent header, then manually export that same week.

**Pass:** real time-driven execution occurred under the intended operating account and produced the right per-person PDFs; a later manual PDF includes the late claim while the scheduled snapshot remains unchanged. Record the late claim amount and new expected total. A manual run of the handler or a “schedule enabled” message does **not** pass real clock delivery. If no current-week claims exist, a successful empty run does not pass PDF creation.

### M31 — Cross a real Monday boundary and export W0

Keep the main event's genuine W0 claims. In the following actual week W1, submit a new valid claim using an older purchase date. Choose current-week export, then **Export another week's PDFs** and select W0 twice. After M30, use the recorded W0 total including its late claim.

**Pass:** W1 receives its own weekly workbook, keeps the same person identity/folder, and uses the next **event-wide** receipt number. Current export contains W1 only; the selected W0 export contains W0 only, including retained corrections/cancellation exclusions, with fresh files each time. Prior PDFs remain. Rebuild the person again to check multiple real weeks. Changing purchase date, raw response cells, state timestamps or the computer clock is not cross-week evidence. Existing synthetic past-week records in the same upgraded event can be used if their provenance/version is recorded.

### M32 — Sunday deduplication and more-than-ten-person continuation

This case needs a maintainer and at least **11 genuinely distinct collected claimant emails**, each with ready claims in the actual scheduled week. After a successful scheduled export, observe its continuation/retry or have the maintainer run the scheduled handler again unchanged. For one person, have the maintainer rename the disposable pristine template tab, submit an extra valid claim so it becomes ERROR, and observe that person blocked from export. Restore the exact template tab name AND run Retry incomplete submissions before the scheduled retry passes finish. PDF export itself does not render, so merely renaming a template after all claims are DONE is not an export failure. If bounded retries finish first, record the PARTIAL result and later recovery separately rather than claiming automatic success. Retain execution times and person-by-person file IDs.

**Pass:** processing continues in bounded batches, targets the saved week across continuation, retries failed people, and does not create another PDF for unchanged **scheduled successes**. Other people can succeed while one fails; final/partial errors are visible. A first scheduled run may create a PDF even if that person already had a manual export, because manual exports do not set scheduled-success markers. A manually invoked handler checks scheduler logic only, not real clock delivery. Without 11 identities or a real across-midnight continuation, record those subchecks BLOCKED; simulated automated coverage is separate evidence.

## Maintainer-assisted edge cases and handover

| ID | What to do | Pass conditions |
| --- | --- | --- |
| M33 | Cancel every active claim in one disposable person's week. Retry/replay, export that week, then submit a fresh replacement. | Zero-total **NO ACTIVE CLAIMS — DO NOT SUBMIT** notice, no payable PDF for the all-cancelled week, old receipts/PDFs retained, no resurrection; replacement gets a fresh number and supports the agreed new header. |
| M34 | In a disposable event, preserve an actual foreign response before its first successful reservation, change the rate, then process/correct it. Ask a maintainer to arrange/record trigger timing; do not edit response timestamps. Also inspect an older missing-known-rate case if available. | Delayed unreserved input uses the known original-submission-time rate; a recorded same-currency correction keeps its snapshot. Missing historical rate stops for review. If real timing cannot be controlled safely, mark BLOCKED and cite local regression coverage separately. |
| M35 | With the maintainer in disposable resources, change a relevant record/settings through supported actions between correction preview and confirmation; try unsupported changes such as restoring a cancelled claim or changing event identity after preparation. | Stale correction refuses without overwriting newer data; cancelled claims stay cancelled; fixed event code/title cannot change an existing installation into another event. Do not manufacture this by editing State JSON. Separate automated fault tests cover crash windows that cannot be reproduced safely by hand. |
| M36 | Follow the [Handover Guide](HandoverGuide.md) with the intended new operating account if handover is in scope. Confirm access and creator of submission/clock triggers, complete a fresh browser submission and checked PDF. Perform the upgrade/copy subchecks below. After all cases, including M37, close the test forms and disable Sunday exports in every test project. | Permissions/actual delivery work for intended account, one effective trigger of each enabled type, restricted finance files, and no effect on the blank master or other events. Sharing a workbook alone is not proof of trigger transfer. Record deferred ownership changes explicitly rather than guessing. |
| M37 | In a new disposable event submit SGD 2.50 from account A and SGD 3.75 from account B at nearly the same time using two browsers/devices. Then send two simultaneous A responses, SGD 1.00 and SGD 2.00, with A's identical header. | Four unique event-wide numbers 1–4, no duplicated/lost claim or upload, correct links; receipt processing order is not promised. A has exactly 3 weekly rows/SGD 5.50 and B has 1/SGD 3.75. Inspect actual trigger status and export both PDFs. If a lock/service failure needs retry, record that occurrence and verify same-number recovery rather than silently marking the original delivery PASS. |

### M36 subchecks — updates and copied configured controllers

Record these separately from account handover and final cleanup:

1. **Upgrade:** if existing installations will be supported, have the maintainer update an existing **synthetic** earlier-build event in its same bound project, following Handover Guide. Retain properties/resources; do not downgrade or modify a real event to manufacture this case. Open setup, Prepare, inspect new questions and submit through the browser. Pass requires retained event/form/register/folder IDs and existing claim numbers, preserved custom wording, no inferred payment method on old unspecified vouchers, and correct new processing. Legacy/new same-week payment headers can conflict: use the supported header correction or submit in a genuine new week, then check both old and new results. If no safe earlier test event exists, record this compatibility subcheck BLOCKED and do not claim upgrade acceptance.
2. **Configured copy:** copy a configured **synthetic** controller into its own bound script project. Before Start / open setup, try Prepare/retry/export. Pass requires a binding instruction/refusal and no action on the source event. Initialise the copy, then check blank new-event settings/links/results/categories and that original resources remain intact. Do not distribute a configured workbook as the blank template. An unrelated existing worksheet should survive initialisation.
3. **Finish:** identify which account owns each enabled trigger, complete the intended handover checks, then close/disable every test installation. A new template copy and an existing event upgrade are different acceptance cases.

## Recording results and deciding readiness

Use a private copy of [Rollout Test Results](RolloutTestResults.md). Mark each case **NOT RUN**, **PARTIAL**, **PASS**, **FAIL**, **BLOCKED** or **N/A**. PARTIAL means only the stated subchecks have native evidence; remaining subchecks are not passed. Include date/time, installed version/fingerprint, actual references/totals, evidence and restoration of any temporary failure. Do not put private evidence in this repository. A test changing multiple things should record which subchecks passed or failed rather than a blanket PASS.

- Any wrong recipient/amount, repeated or lost number, missing active claim, resurrected cancellation, exposed finance access, lost receipt or clipped payable PDF blocks rollout until corrected and retested.
- Public multi-person use needs real multi-person/browser-upload/access and PDF evidence. New-user distribution needs M24. Any feature enabled for launch needs its acceptance checks; in particular Sunday automation needs M29–M30 and supported batch-size checks. If disabling/deferring a feature, record finance's decision, limit the rollout accordingly and communicate the limitation. Do not mark an untested core function N/A merely to get a green checklist.
- Whole-week and recovery promises need their respective real checks. If time/account/fault cases cannot be completed yet, report the limited scope of a private pilot instead of calling the full product ready. Tests in service substitutes do not prove native Google behaviour.
- The final sign-off records the exact tested commit/build, unresolved failures/limitations, feature settings and person authorising a pilot/public release. Passing this document does not itself publish the template, grant access, approve claims or make payments.

## Automated suite for the maintainer

From the repository root with Node.js 20 or later, run:

```sh
npm run check
npm test
npm run bundle
npm run bundle -- --pipeline
npm run bundle -- --installer
```

Current coverage includes pure money/week/identity logic, template rendering, storage, Drive adapters, setup/activation, PDF selection/scheduler state, correction/regeneration journals and receipt preflight. See [Developer Guide testing](DeveloperGuide.md#automated-checks) for file responsibilities. Run the same commit that supplies the installed bundle. Test reports may summarise file-level tests; count individual cases from direct test-file reports when recording the total. Keep automated PASS and manual NOT RUN separate.

For deeper standalone setup or native fault details, use [form-pipeline-test.md](form-pipeline-test.md#new-feature-native-acceptance). It supplements this operator sequence rather than replacing its result record.


## Finance entry and receipt-pack native acceptance — 0.4.0-preview.1

The authorised private synthetic run on 3 December 2026 has the scoped statuses below: F02 passed under one finance account, F01/F03–F10/F12 are partial, and F11 is not run. The user confirmed the requested seven-page visual review; the saved PDF/index were recovered as the same job after a reload near save completion. Cleanup completed. The partial upload, full negative/limit and physical-print matrix remains unfinished. The earlier 37-case matrix remains applicable. Keep private IDs/evidence outside tracked files, and see the [observed validation](live-validation.md#private-finance-entry-and-receipt-pack-run--3-december-2026) and [finance/receipt guide](FinanceEntryAndReceipts.md).

| Case | Check | Steps and expected evidence | Native status |
| --- | --- | --- | --- |
| F01 | In-place upgrade and copied-controller guards | Install matching full Code.gs in a private synthetic copy; retain IDs/counts/settings. Run Start/open setup and Prepare. Confirm legacy blank receipt origin remains unknown and custom IDs/wording survive; new no-category submissions require origin. Copied/uninitialised controllers refuse new RPCs without touching the original event. | PARTIAL — Fresh private copy, initialisation and no-category Form submission observed; in-place legacy upgrade and copied-controller/legacy guards unrun. |
| F02 | Finance routing and shared numbering | Under one finance account enter two real typed synthetic claimant identities with the same display name, plus an actual Form submission. Verify separate person identity, consistent same-email routing and one shared monotonically increasing event sequence. This does not prove cross-account Form delivery. | PASS — One finance account: actual Form receipt 1 plus finance receipts 2–7; same-name/different-email claimants use separate weekly files and shared event numbering. Independent accounts not tested. |
| F03 | Validation and preview abort | Try invalid email/date/amount/category/method and inaccessible/unsupported/empty/oversized attachment. Decline or edit preview. Verify no number or receipt filing before accepted confirmation; same-week header conflicts require review. | PARTIAL — Zero amount rejected and preview declined without allocation; other validation, attachment and conflict cases unrun. |
| F04 | Current-week and currency snapshots | Use an old purchase date but current entry time; verify current Singapore week. Preview foreign amount/rate and exact cents. Change a setting/week between preview/confirmation: refuse stale submission. New entries are not historical imports. | PARTIAL — Current Singapore entry week despite older purchases; MYR 50 × 0.30 = SGD 15 and MYR 10 × 0.30 = SGD 3. Stale setting/week confirmation unrun. |
| F05 | Manual copy integrity and provenance | Confirm original source name/location/content unchanged and numbered owned copy matches reviewed bytes. Correct, cancel and regenerate a manual claim; retain entry reason/time, unverified finance identity, number and rate. A changed source/copy blocks until restored rather than filing new bytes. | PARTIAL — Selected originals preserved; numbered owned copies and finance source/reason/time observed. Native manual correction/cancellation/regeneration and changed-byte negatives unrun. |
| F06 | Manual failure and ordinary retry | Inject a reversible synthetic filing/render fault. Normal Retry discovers the canonical finance ERROR without a Form response and retains number/file/snapshot. Verify bounded fair batches; inaccessible Form emits an explicit discovery error, and regeneration does not silently treat it as empty. | PARTIAL — Receipt 7 ERROR after reversible pristine-sheet rename; restored source and ordinary menu retry returned same ID/number/copy/workbook to DONE; same-draft acknowledgement retry stable. Fair batches/discovery failures unrun. |
| F07 | Receipt handling matrix and audit | Review E-receipt, Hardcopy Yes/No/Unknown, unknown legacy, cancelled and incomplete records. Record/reverse possession with reason/time. Held original excludes backup despite include choice and produces only a fixed slot. Missing original requires explicit labelled-backup reason. | PARTIAL — Bulk original-received Yes and No/explicit labelled-backup choices with reasons exercised. Full eligibility/audit/reversal/override matrix remains unrun. |
| F08 | Paper-saving physical-size layout | Mix two physical-original slots and two small backup photos across people, using references 2/10/11 with gaps. Verify shared A4 pages, fixed 80 × 120 mm spaces (or rotated 120 × 80 mm), selected photo widths/default 80 mm, full labels and no one-blank-page-per-physical-receipt rule. Perform a real actual-size print measurement. | PARTIAL — User confirmed the requested seven-page visual review; index maps two 80 × 120 mm physical spaces to page 1 and 80 mm photos across pages 4/5. Physical print measurement, rotation/reference-gap variants and full matrix remain unrun. |
| F09 | Full-size originals, multipage and label review | Use A4 portrait/landscape, a multipage PDF and a 210mm A4 original image. Confirm 100% dimensions and every source page in order. Missing/unsafe/too-small blank label region blocks; reviewed margin does not cover source content. Check long/Unicode names and no added payment-account labels. | PARTIAL — User confirmed the requested 100% visual review. Saved index maps both receipt 3 PDF pages and portrait/landscape receipts 6/7 at scale 1; Drive opened the seven-page PDF. Unsafe-margin and remaining name/source negatives unrun; no independent PDF geometry measurement. |
| F10 | Failure/readability/batch limits | Check long continued photos, low-resolution warning, corrupt/encrypted/annotated/unsupported receipts and 20-entry/40-source-page/20-MiB limits. No missing/cropped/duplicated page or false successful partial pack. Record real Google chunk latency/quotas at realistic batch size. | PARTIAL — User reviewed the seven-page result; index records receipt 5’s 80 mm image as contiguous fragments 0–1288–2576–3000. Corrupt/encrypted/annotated sources, maximum limits and measured timing/physical-print cases remain unrun. |
| F11 | Concurrent source and canonical changes | After preview change/cancel/correct/regenerate a selected claim, update handling or replace source bytes. Finalisation refuses stale output. Prepare a fresh preview. Earlier saved packs remain historical and unchanged. | NOT RUN — No native concurrent stale-state test performed. |
| F12 | Interrupted transfer, lost acknowledgement and history | Interrupt a multi-chunk upload; reload/reopen dialog in the same browser session and Resume previous pack, review and save same job. Simulate lost final acknowledgement/history write. One logical job retains one PDF/index. Deliberate new export retains another snapshot; index covers every source/fragment/exclusion and says inclusion, never physical printing. | PARTIAL — Reload near chunk 3-of-3 completion and Resume previous pack returned the same saved PDF/index and one history job; Drive showed exactly one PDF plus one JSON. Interrupted partial upload, deliberate new export and index-write failure remain unrun. |
