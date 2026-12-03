# KY Speedy Claims User Guide

KY Speedy Claims helps the person in charge of an event's finances collect expense claims. Claimants fill in a Google Form and upload a receipt. The system files the receipt and adds the expense to that person's weekly payment voucher.

**Finance ICs use a setup spreadsheet. Claimants only need the form link.** You do not need to write code to use a prepared setup spreadsheet.

This is the main finance reference. Use the [Quick Start](QuickStart.md) for onboarding, share the [Claimant Guide](ClaimantGuide.md) with submitters, and use the [Recovery Guide](RecoveryGuide.md) or [Handover Guide](HandoverGuide.md) when needed. The [Developer Guide](DeveloperGuide.md) is for technical maintainers. Before rollout use the [manual test plan](RolloutTestPlan.md) and a private [results checklist](RolloutTestResults.md).

**Where is KY Claims?** It is a menu at the **top of Google Sheets, beside Help**. Click it to see actions such as Start / open setup and Prepare event. There is no bottom sheet tab named KY Claims.

| Name | Where to find it | What it is for |
| --- | --- | --- |
| **KY Claims** | Menu at the top, beside Help | Run setup, correction, recovery, cancellation and PDF actions. |
| **KY Setup** | Sheet tab at the bottom | Enter event settings and find the form/register links. |
| **KY Categories** | Sheet tab at the bottom | Enter this event's category names and letters. |
| **KY Results** | Sheet tab at the bottom | Read the latest action results, including correction, recovery and PDF exports. |

In this guide, **KY Claims → Prepare…** means open the top menu, then choose that action. If the menu is missing, see [troubleshooting](#troubleshooting). A spare blank Sheet1 tab is not used for setup.

**Version 0.4.0-preview.1 is a source preview.** Its main finance-entry and receipt-pack flow passed a private synthetic Google run, including user review of seven PDF pages, saving the PDF/index and recovering the same output after reload. The full acceptance matrix remains incomplete. Existing installations must install the matching code and manifest; publishing source does not update them. The earlier private single-account 0.3.0-preview.1 run checked normal payment/currency, corrections, cancellation, regeneration, retained PDFs, short-PDF signatures and timer configuration. Keep each result tied to its [recorded build and scenarios](live-validation.md). Use a separate synthetic event before real collection and include an independent finance IC in acceptance.

## Find what you need

| I want to… | Go to |
| --- | --- |
| Start an event as the finance IC | [Set up an event](#set-up-an-event) |
| Enter this event's category list | [Set up expense categories](#set-up-expense-categories) |
| Add a category after the event starts | [Update the expense categories](#update-the-expense-categories) |
| Claim an expense | [Submit an expense](#submit-an-expense) |
| Check whether a claim was processed | [Check claims and find receipts](#check-claims-and-find-receipts) |
| Prepare vouchers for printing | [Create the weekly PDFs](#create-the-weekly-pdfs) |
| Deal with an incomplete claim | [Retry incomplete submissions](#retry-incomplete-submissions) |
| Correct information or rebuild a folder | [Recovery Guide](RecoveryGuide.md) |
| Set up Sunday exports | [Schedule weekly exports](#schedule-weekly-exports) |
| Update or hand over the workbook | [Handover Guide](HandoverGuide.md) |
| Cancel an incorrect claim | [Cancel a claim and submit a replacement](#cancel-a-claim-and-submit-a-replacement) |
| Fix a problem | [Troubleshooting](#troubleshooting) |

## Before you start

If you are the finance IC, have these ready:

- The Google account you will use to manage the event. Keep using that account for setup and finance tasks.
- The **blank KY Speedy Claims setup template**, supplied by the person who maintains the system. This guide calls that person your **technical helper**.
- A short event code, such as **CAMP26**, and an event name, such as **Youth Camp 2026**. Use a different code for each event.
- The expense categories for this event, with a different letter for each, such as **Games → G** and **Hospitality → H**.
- Optionally, a Google Drive folder where you want to keep the event's claims. You must be able to add files and folders there.
- A sample receipt and made-up name and payment details for testing.

Use Google Sheets on a computer for setup. Make a separate copy of the blank template for each event.

Claims contain personal and payment information. Keep the setup spreadsheet, register and claims folders accessible only to the intended finance team. If you choose an existing shared folder, people who can open that folder may also be able to open the claims inside it. A normal Drive folder can be used; a Google Workspace **Shared Drive** cannot be used in this version.

## Set up an event

### 1. Make your own copy

1. Open the blank setup template supplied by your technical helper.
2. In Google Sheets, choose **File → Make a copy**.
3. Give the copy a clear name, such as **Claims — Youth Camp 2026**.
4. In your copy, look along the top menu bar for **Help**, then **KY Claims**. Open **KY Claims → Start / open setup**. Do not look for KY Claims among the sheet tabs at the bottom.
5. Complete Google's permission review using the event's Google account. If you are unsure about the project or requested access, check with your technical helper before continuing.

The system needs permission to create the event's form, organise receipts, update spreadsheets and create PDFs. If Google asks you to run the menu action again after granting permission, choose **Start / open setup** again.

You should now see a tab named **KY Setup** at the bottom. If the **KY Claims** menu is missing, reload the spreadsheet. If it is still missing, ask your technical helper to check that you have the prepared template.

### 2. Fill in the blue cells

In **KY Setup**, enter:

| Setting | What to do | Example |
| --- | --- | --- |
| Event code | Enter a short code with no spaces. Use letters, numbers, hyphens or underscores; start with a letter or number. | CAMP26 |
| Event title | Enter the event's name. This is added to descriptions on the voucher. | Youth Camp 2026 |
| Event folder link (optional) | Open the event's folder in Drive, copy its address from your browser, and paste it here. Leave this blank to create the claims folder in My Drive. | Your event planning folder's link |
| Ask for congregation? | Tick to let claimants choose their congregation. Leave unticked to use **Youth** for every claim. | Unticked for a Youth-only event |
| Alternate currency (optional), B35 | Use Set up currency (optional), or enter one three-letter code other than SGD. Blank means SGD only. | IDR or MYR |
| SGD for 1 alternate unit, B36 | Enter the finance-set rate, with up to six decimal places. | 0.30 means 1 MYR = 0.30 SGD |

Check the event code and title carefully. **They cannot be changed after you prepare the event.** For another event, make another copy of the blank template.

#### Set up expense categories

The category list belongs to this event. Games, Hospitality and Decor are groups within the same event; everyone still uses the same claim form.

1. Open the **KY Categories** tab at the bottom of your setup spreadsheet.
2. Starting at **row 6**, enter one category name in the left column and its letter in the right column.
3. Enter the complete list before you prepare and activate the form.

For example:

| Category name | Letter |
| --- | --- |
| Games | G |
| Hospitality | H |
| Decor | D |

These are examples; enter the list that suits your event. Another event can use a completely different list. Use one letter from A to Z per category, with no repeated names or letters. The category letter is separate from the event code: **CAMP26** identifies the whole camp, while **G** identifies Games within it. Leave the list empty only if the event does not use expense categories.

When you prepare the event, the form gains two required dropdowns: **Expense category**, using your list, and **Receipt type**, with **Hardcopy** and **E-receipt**. You do not need to add these questions yourself. The letter starts that category’s receipt numbers: Games/G uses G1, G2; Hospitality/H starts at H1. Each category’s counter continues across all claimants and weeks in this event, including Form submissions and finance entries. External finance-tracker synchronisation is separate.

#### Choose currencies (optional)

Before Prepare, choose **KY Claims → Set up currency (optional)**:

1. Choose **No** for SGD only, or **Yes** to add one alternate currency.
2. If Yes, enter its three-letter code, such as **IDR**, then the proposed finance rate as **SGD for 1 alternate unit**. Use a positive rate with up to six decimal places. For illustration only, IDR with `0.00008` would turn IDR 100,000 into SGD 8.00; finance supplies the actual agreed rate.
3. Review the currency/rate and confirm. The draft is saved in **B35/B36**. Cancel or decline to keep the previous values.
4. Choose **1. Prepare event / apply settings** to update the event and form. Saving the draft alone does not change the form.

You may skip this step for a new SGD-only event: its alternate currency is blank by default. You can also edit B35/B36 directly, then Prepare. Switching to SGD only does not revalue recorded foreign claims; review any outstanding raw responses before changing the permitted currency.

### 3. Prepare the event

Choose **KY Claims → 1. Prepare event / apply settings**.

Wait for the action to finish. In KY Setup, look below your settings for **Stage**, **Next step / last error**, and **EVENT LINKS**. The system creates the form, claims register and claims folder for you.

If a problem appears, keep using this same copy. Follow the message or ask your technical helper, then run Prepare again. Do not delete the files or make a replacement event to get around an error.

### 4. Check the form

Open the **Form editor** link under EVENT LINKS. Two checks need your attention before the form can accept claims.

First, add one receipt question in Google Forms:

| Setting | Choose |
| --- | --- |
| Question title | **Receipt** |
| Question type | **File upload** |
| Required | **On** |
| Maximum number of files | **1** |
| Allowed file types | **Image** and **PDF** |
| Maximum file size | A suitable limit, such as **10 MB** |

There must be exactly one file-upload question. Google requires this question to be added in the form editor.

Next, open the form's **Settings → Responses**:

- Set **Collect email addresses** to **Verified**. This identifies the claimant by their signed-in Google account.
- Leave **Limit to 1 response** switched **off**, so a person can submit more than one receipt.
- Check that the people you expect to claim can open and submit the form. Organisation restrictions may prevent people outside your organisation from responding.

If you entered categories, also check that **Expense category** shows your event's list and that **Receipt type** offers **Hardcopy** and **E-receipt**. Both should be required. If the list is wrong, edit KY Categories and run **1. Prepare event / apply settings** again before activating.

Check the required **Payment method** choices are PayNow / Bank account, and **Currency of amount entered** shows SGD plus the configured alternate currency, if any. Do not add alternative choices only in the form editor.

Return to KY Setup. Tick **I checked the receipt question** and **I checked responder settings** only after you have checked both. These boxes record your checks; the system cannot check every Google Forms setting for you.

### 5. Activate the form

Choose **KY Claims → 2. Activate form**.

The Stage should change to **Accepting submissions**. If it does not, read **Next step / last error**.

### 6. Check readiness before inviting claimants

Check the **Claimant form** link, wording, categories, required fields and responder access. New forms are titled **Your event title Claims Submission Form** and use claimant-facing instructions, without the old TEST PIPELINE message. Activation adds receipt guidance explaining hardcopy photos, e-receipts, and the purchase date/items/merchant/total a receipt should show.

If a submission test is needed, do it in a **separate copy of the blank setup template**, with a distinct test event code and fictional details/sample receipt files. A submission in the real event reserves a real receipt number; cancelling retains that number and history. After testing, make another fresh copy of the blank template for the real event, not a copy of the configured test event. You only copy the setup spreadsheet; Prepare creates its event resources.

In the separate test event:

1. Submit a sample expense for **12.50**. If the category questions appear, choose one of your categories and **Hardcopy**.
2. Submit another for **7.25**, using the same Google account and exactly the same name and payment details. If available, choose another category and **E-receipt**.
3. Back in your setup spreadsheet, choose **KY Claims → Refresh status**.
4. Open **Claims register**, then its **Claims** tab. Both entries should show **DONE**. If you used categories, check the **Expense category**, **Category letter** and **Receipt type** against what you selected.
5. Open the weekly spreadsheet linked from either entry. It should contain two claim rows with a total of **19.75**.
6. Try [creating the weekly PDFs](#create-the-weekly-pdfs) and check the result.

In a brand-new event, Games then Hospitality receive **G1** and **H1**; two Games claims receive **G1** and **G2**. Without categories they remain **1** and **2**. If you already submitted a test, the next numbers will be used. Do not delete records to restart numbering. Keep preview testing in a separate event from real claims.

Category counters span the entire event and do not restart each week or for each person. A reserved number remains used even if filing fails or the claim is cancelled. Retry uses the same number. A later category correction keeps the originally assigned receipt number and records the corrected category separately; it does not rename historical receipts. Existing numeric claims and saved PDFs stay unchanged when upgrading, and new category sequences start at 1 when no category numbers have been assigned. Do not delete register rows to reset numbering.

This behaviour is in source preview **0.4.0-preview.2**, which needs installation in Google and its own [native acceptance checks](CategoryReceiptNumberingPlan.md#native-acceptance-checklist-not-run-for-this-change). Earlier native tests used numeric receipts.

### 7. Give claimants the correct link

The **Claimant form** link is the link people use to submit expenses. The **Form editor** link is for finance to change form settings.

Share the claimant link only after activation and a successful sample submission. Before collecting real claims, ask your finance lead and technical helper to confirm that this preview meets the event's needs. The remaining limits are listed [below](#current-limits).

## Submit an expense

Give claimants the event's respondent link and the short [Claimant Guide](ClaimantGuide.md). It explains the fields, payment method, original receipt amount/currency, one-file upload and how to report a mistake. They do not need this finance workbook.

A confirmation means the form received the response; finance still needs to check processing. Claimants should keep the same signed-in account, full name, payment method and payment details across the week's submissions. A duplicate submission is not a repair for slow processing.

## Check claims and find receipts

This section and the remaining sections are for the finance IC.

Open your setup spreadsheet and choose **KY Claims → Refresh status**. KY Setup shows completed, incomplete and cancelled claim counts. A cancelled claim awaiting a voucher update also counts as incomplete. For individual details, open **Claims register → Claims**.

| Status in Claims | What it means | What to do |
| --- | --- | --- |
| **DONE** | The receipt has been filed and the weekly voucher updated. | Check the details. DONE does not mean approved or paid. |
| **PENDING** | Processing has started but has not finished. | Check again after processing finishes. If it stays pending, ask your technical helper before retrying. |
| **ERROR** | Processing stopped because something needs attention. | Read **Last error**. Fix the cause or ask your technical helper, then [retry](#retry-incomplete-submissions). |
| **CANCELLED** | The claim is permanently excluded from active vouchers. Its number, original details and receipt remain in the register. | Check the cancellation reason and **Cancellation voucher update**. If PENDING, fix the recorded cause and retry; do not use the earlier voucher. |

Use each claim's receipt link to open the filed receipt, or its weekly spreadsheet link to open that person's voucher. You can also open **Claims folder** from KY Setup and find the person's folder. It contains their **Receipts** folder, weekly spreadsheets and exported PDFs.

The register also shows **Expense category**, **Category letter** and **Receipt type**. Receipt type is independent of categories in the current build; older unanswered records remain unknown. These fields record the claimant's choices. New category claims show the same assigned category number in the register, voucher, new filed receipt filename and print-pack label/index. The full event reference remains a separate lookup reference.

If a response is missing from Claims, it may have been received but rejected before a claim record was created. Check the form's **Responses** tab and ask your technical helper to investigate. The counts in KY Setup cannot show responses that have no claim record yet.

### Receipt numbers

Receipt numbers run across **everyone in the event**. They do not restart for each person or week. For example, one person's voucher may contain receipts 1 and 3, while another person's contains receipt 2. The filed receipt is named with its number, such as **1.png** or **2.pdf**.

An event reference such as **CAMP26-000001** means receipt 1 for event CAMP26.

### How weeks work

A week runs from **Monday to Sunday, using Singapore time**. The week is based on **when the form was submitted**, rather than when the item was purchased.

For example, a claim submitted on 12 November 2026 belongs to the week starting **9 November 2026**, even if the purchase was in October. Each person has one voucher spreadsheet per submission week. More claims in that week update the same spreadsheet.

The voucher's Date currently shows the Monday of that week. Finance still needs to confirm the date to use for official submissions.

### Keep the records intact

Use the generated vouchers for review. Edits you make directly to a voucher can be replaced when the next claim arrives. Do not delete or change claim records, numbered receipts, hidden information or system-created tabs to fix an error. Use **Review / correct a claim** for an approved information correction, or **Cancel claim** when it should be excluded. See the [Recovery Guide](RecoveryGuide.md). Editing Form Responses cells does not update the processing source or its saved claim.

## Add a claim for another person and prepare receipt packs

Use **KY Claims → Add claim for someone** in the restricted finance controller. Enter the claimant’s real email, claim and payment information, one accessible Drive receipt and an entry reason. Review the server preview and confirm. This records a **Finance entry**, not a Google-verified respondent submission. It uses the current Singapore week and shares the event receipt sequence with Form submissions.

Use **Prepare receipt print pack** for one recorded week. Review/classify receipt origin and record whether the physical original is held. Original-held Hardcopy records produce numbered attachment spaces, with no backup image; missing/unknown originals need an explicit labelled-backup decision. Original A4 PDFs print at 100% using a reviewed blank margin for numbering. Photos print side by side at an adjustable 80 mm width; physical spaces are 80 × 120 mm. Open every preview page before saving. Earlier packs and their digital indexes remain available as **Included in pack**, which does not confirm printing. See [finance entry and receipt printing](FinanceEntryAndReceipts.md) for exact actions, recovery and limitations.

## Cancel a claim and submit a replacement

1. Open **Claims register → Claims** and find the incorrect claim's receipt number or full reference, such as **CAMP26-000001**.
2. In the setup spreadsheet, choose **KY Claims → Cancel claim** and enter that number or reference.
3. Enter a reason. Check the claimant, week, description, amount and reason in the confirmation, then confirm.
4. Check **KY Results** and the register. The status is **CANCELLED**; cancellation columns show the reason, time and whether the voucher update finished. Cancelled by shows Not recorded; the program does not collect the operator's identity.
5. If a separate replacement is needed after cancellation, ask the claimant for a fresh submission/upload. It receives a **new number**, using the new submission's Singapore week. The old number is never reused. To amend an active claim while retaining its number, use **Review / correct a claim** instead.

Cancellation removes the claim's row and amount from its active weekly voucher. If no receipt-ready active claims remain, the workbook shows **NO ACTIVE CLAIMS — DO NOT SUBMIT** with a zero active total. No PDF is created for a week with only cancelled claims. Original register amounts and receipts remain for history, so summing the register's Amount column without filtering out CANCELLED includes cancelled amounts.

Cancellation is permanent; there is no undo. A replay or retry cannot restore the claim. If rebuilding fails, the claim stays CANCELLED, **Cancellation voucher update** shows PENDING, and PDF export is blocked for that person/week. Resolve **Last error** and use **Retry incomplete submissions** to finish the voucher update.

Earlier PDFs and printed copies remain unchanged. Re-export the current week and replace any previously prepared or submitted voucher. For an earlier week's revised PDF, choose **Export another week’s PDFs** and select its Monday starting date. Cancelling does not reverse a payment or track whether it has been paid; arrange any payment adjustment separately.

Same-week name/payment details and payment method must match across active claims. **Review / correct a claim** previews a header correction across the person's active claims for that week. Review the affected records before confirming. Folder reconstruction is a separate action; a name correction alone does not promise every existing folder name changes.

Access uses the existing restricted admin workbooks and folders; there is no separate finance-role check. A response rejected before receiving a register row/number has no claim to cancel: select the original rejected response for review/correction, or ask your technical helper to identify it. See the [Recovery Guide](RecoveryGuide.md).

## Create the weekly PDFs

A PDF is the printable copy of a voucher. Create PDFs when you are ready to prepare the week's finance submission.

1. Open **Claims register → Claims** and check the current week's entries. Resolve incomplete claims before printing.
2. In your setup spreadsheet, choose **KY Claims → Export current-week PDFs**.
3. Open the **KY Results** tab. Check the exported, failed and skipped counts, then each person's result.
4. Open each **PDF** link. Check the claimant and payment details, receipt numbers, descriptions, congregation, amounts and total. Check every page, including the signature areas.
5. Print the checked PDFs for the finance submission.

The action creates a PDF for **each person with claims in the current Singapore week**, and saves it in that person's folder. People with no claims that week receive no new PDF. To export a previous week, choose **KY Claims → Export another week’s PDFs**, then enter a Monday date exactly as shown in its list. Check the week in KY Results before printing.

If someone's claims are incomplete, their PDF is blocked so an expense is not left out. Other people's exports can still succeed. Read that person's error, resolve it and run the action again. If you are unsure how to fix it, ask your technical helper.

Each export saves a **new PDF file**. Earlier PDFs remain in the folder. If more claims arrive after you export, export again and check that you are printing the updated file. KY Results shows only the most recent retry, cancellation or export action; the saved PDF files remain available in the claimant folders.

Creating or printing a PDF does not approve the claim or make a payment. Pending cancellation/correction/recovery updates block the affected voucher until repaired. Manual exports always create new snapshots; they do not replace previous files.

### Schedule weekly exports

1. In KY Setup, tick **Enable Sunday exports?** in B38 and enter a Singapore evening hour from 18 to 23 in B39.
2. Choose **KY Claims → Apply weekly export schedule**. Check **Schedule status** in B40. Untick B38 and apply again to disable it.
3. The default hour **20** means approximately **8–9 p.m. Sunday, Singapore time**. Google does not guarantee an exact minute. The operating account's scheduled trigger can run with the workbook closed.
4. After the run, choose **Refresh status** and check **Last automatic export** in B41. Inspect the saved PDFs before printing. Ask your technical helper about any failure; manual export remains available.

Sunday exports include claims processed by the time each person's PDF is created. Later Sunday submissions, corrections and cancellations need a later manual re-export; the schedule does not close the form or freeze the week. Scheduled retries skip unchanged successful vouchers and continue outstanding work. A manual re-export still creates a fresh PDF.

### Payment method and foreign amounts

The required **Payment method** choice records PayNow or Bank account. The unchosen part of the standard voucher label is struck through in the generated sheet and PDF. Old claims with no method remain unspecified until explicitly reviewed; do not infer a method from the payment-details text.

Finance can choose **Set up currency (optional)** during setup, select SGD only or one alternate code such as IDR, and enter the proposed **SGD for 1 alternate unit** rate. Confirm the draft in B35/B36, then run **Prepare event / apply settings**. No market rate is fetched automatically. Claimants enter the original amount and select its currency. Example: MYR 50.00 at 0.30 produces SGD 15.00. Vouchers total SGD and show the original foreign amount/rate in the description. Conversion rounds to the nearest SGD cent, with half a cent rounded up; a result below one cent is rejected.

Each claim retains its original currency, amount and rate. A later setup-rate change affects future claims only. Review outstanding raw responses before changing the allowed alternate currency. Use the correction flow for an existing claim; a same-currency amount correction retains its historical rate. Earlier SGD records stay SGD.

## Retry incomplete submissions

Use retry after the cause of a processing problem has been fixed. It asks the system to continue working on the original response.

1. Read **Last error** in the Claims register. Fix the cause or ask your technical helper for help.
2. Choose **KY Claims → Retry incomplete submissions**.
3. Read the results in **KY Results**.
4. Choose **Refresh status**, then check the affected Claims rows again. A successful claim should show **DONE**.

One run attempts up to ten incomplete responses, canonical finance entries or pending cancellation updates. A separate Form-discovery error can also appear if the configured Form cannot be read. If more remain, run it again. Completed and fully cancelled responses are skipped. A pending cancellation is repaired from its saved record and stays CANCELLED; an existing claim keeps its assigned receipt number.

Retrying will not correct a wrong amount or settle conflicting name/payment details. Review the entries with the claimant and use **Review / correct a claim**. Use cancellation when the claim should be excluded. For interrupted corrections/folder reconstruction, choose **Retry interrupted recovery**, rather than repeatedly starting a new operation. See the [Recovery Guide](RecoveryGuide.md).

## Change event settings

### Update the expense categories

Before activating a new event's form, edit **KY Categories** and choose **KY Claims → 1. Prepare event / apply settings**. The form's category dropdown will use the updated list.

**You can add another category after claims have already been submitted**, provided this event already uses categories. For example, add Transport / T to an event that already has Games / G and Hospitality / H:

1. Open the **KY Categories** tab in the same event's setup spreadsheet.
2. Add the new category on a blank row below the existing entries, with an unused letter from A to Z. Keep the existing rows.
3. Choose **KY Claims → 1. Prepare event / apply settings** from the top menu.
4. Check that preparation succeeds, then open the claimant form link and confirm the new option appears under **Expense category**.

The same form stays active; you do not need to create another event or activate it again. Existing claims retain their saved category, letter, receipt type, receipt number and other details. The new option is available for new submissions; adding it does not recategorise previous claims.

Once the form is active, keep existing category names and letters unchanged. Additions are allowed; removal, renaming or changing an existing letter is blocked. Use a new unused name and letter for a new category.

**Apply category changes through KY Categories**, rather than editing the form's choices directly. The program checks answers against its saved event list, so an option added only in the form editor can fail processing. Editing the table alone also does not update the form: run Prepare to apply it.

If an older event is already active without category questions, ask your technical helper to review the upgrade. Adding category questions to an existing active or already-used form is not supported automatically. New events should enter the list before activation.

### Choose the event folder

In KY Setup, paste the new normal Drive folder's link into **Event folder link (optional)**, then choose **KY Claims → 1. Prepare event / apply settings**.

For an existing event, this moves the same claims folder and its contents. Existing links and receipt numbers stay the same. Check **Claims folder** and **Parent event folder** afterward. Clearing the field later leaves the claims folder where it is; it does not move it back to My Drive.

Choose a folder with the intended finance access. Do not choose the claims folder itself or a folder inside it. If the move fails, check the link and your access, then try Prepare again in the same setup spreadsheet.

### Choose whether to ask for congregation

Before changing this setting, review any unprocessed responses with your technical helper. In KY Setup, change **Ask for congregation?**, then choose **KY Claims → 1. Prepare event / apply settings**.

Ticked means claimants must choose their congregation. Unticked means new claims use **Youth**. Already-recorded claims keep their recorded congregation. The Congregation column stays on the voucher in both cases.

### Start another event or change the finance IC

For another event, copy the **blank template**. Do not copy a spreadsheet containing another event's claims to give to the next finance IC.

If someone else will take over an existing event, follow the [Handover Guide](HandoverGuide.md) with your technical helper. Sharing the spreadsheet or folder alone does not transfer automatic processing or scheduled-trigger ownership.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| No bottom tab named **KY Claims** | This is expected: KY Claims is the menu at the top, beside Help. Use the KY Setup tab below for event settings. |
| No **KY Claims** menu at the top | Open your own copy of the prepared template in Google Sheets on a computer, with permission to edit it. Wait a few seconds after opening, then reload if needed. If the menu is still missing, ask your technical helper to check that the copy includes its program. Do not create or rename a sheet tab to KY Claims. |
| No **KY Categories** tab | Ask your technical helper to install the current version in this same event copy. Then choose **Start / open setup**. Do not replace an existing event with a new copy to work around the problem. |
| A copied spreadsheet asks you to start setup | Choose **KY Claims → Start / open setup** in your copy. For a new event, use the blank template. |
| Google asks you to sign in | Use the event's operating account for finance tasks, or your claimant account when submitting a receipt. |
| The form is closed | Check that the receipt question and responder settings are correct, tick both checks in KY Setup, then choose **2. Activate form**. |
| Activation asks you to check the receipt or responder settings | Complete [step 4](#4-check-the-form), then tick the two checkboxes in KY Setup. |
| Activation says settings changed | Choose **1. Prepare event / apply settings**, then try **2. Activate form** again. Event code/title cannot change after preparation. |
| Category names or letters are repeated | In KY Categories, give each category a different name and a different single letter, then run Prepare again. |
| A category is missing from the form | Add it in KY Categories, then choose **1. Prepare event / apply settings**. Editing the sheet alone does not change the form. |
| An active form refuses a category change | Keep existing names and letters. You can add a new category using an unused letter; ask your technical helper about corrections. |
| Someone cannot open the claim form | Check that they are using the right link and account. Review responder access in the form editor; ask your technical helper if organisation restrictions apply. |
| A claimant has a confirmation but no Claims entry | Check the form's Responses tab. Use Review / correct a claim for the rejected response, or ask your technical helper to identify it. Do not request a duplicate submission yet. |
| A claim says name or payment details conflict | Compare this week's entries with the claimant. Use Review / correct a claim for agreed changes; retry alone does not change saved answers. |
| The event folder cannot be opened or used | Check the folder link and whether the operating Google account can add files there. Keep using the same setup spreadsheet. |
| A PDF export failed or stopped partway | Check KY Results and the claimant folders for PDFs already created. Ask your technical helper if the cause is unclear. Another run creates new files. |
| A PDF has missing or cut-off text, a wrong total or a damaged layout | Do not print it for submission. Keep the PDF and ask your technical helper to investigate. |
| An error keeps coming back | Give your technical helper the action you chose, the error text and the approximate time. Avoid sharing real payment details or receipts in public messages. |

For correction, cancellation, folder reconstruction and scheduled-export problems, use the [Recovery Guide](RecoveryGuide.md).

## Updates and older installations

Your technical helper should install software updates using the [Handover Guide](HandoverGuide.md). Existing event copies do not update themselves when the blank template or repository changes. Keep using the same event files and records during an update.

If your existing event is operated from a code editor and has no KY Claims spreadsheet menu, ask your technical helper to use the [standalone setup and test guide](form-pipeline-test.md). Moving that event into the new setup spreadsheet needs a separate review; copying its settings into a new spreadsheet is not an upgrade.

## Current limits

This preview supports one event per setup spreadsheet, one receipt file per response, PayNow/bank-account selection and one optional alternate currency with a finance-set rate. It prepares vouchers but does not approve claims, track payments, execute/reverse payments or enforce a closed-week state. Category letters do not yet generate tracker serials or sync an external finance tracker.

Corrections retain original information and receipt numbers; cancellation remains permanent. Regeneration reconstructs available records and files while retaining original resources. It cannot recreate permanently deleted receipt bytes or guess invalid answers. Service failures can interrupt work; inspect results and use the appropriate retry action.

The preview.1 Google run visually checked fully visible Prepared by, Payment approved by and Verified by labels in one-row and four-row PDFs. Longer descriptions, 30/31-row and multipage vouchers still need native review. Check every generated PDF's final row, totals, signatures and page breaks before printing.

Single-account results apply to their recorded builds and scenarios. The preview.2 currency dialog and remaining account, calendar, layout and recovery cases need the [native acceptance run](form-pipeline-test.md#new-feature-native-acceptance), including another finance IC's installation. See [live validation](live-validation.md) for actual evidence. Finance's final Voucher Date policy remains to be settled; the current value is the submission week's Monday.
