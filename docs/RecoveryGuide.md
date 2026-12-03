# Troubleshooting and recovery

Start in the event's setup workbook. Choose **KY Claims → Refresh status**, read **Next step / last error**, and inspect **Claims register → Claims** and **KY Results**. A form confirmation is separate from successful processing.

## Choose the right action

| Situation | Action | Expected result |
| --- | --- | --- |
| A service/access problem interrupted processing; answers are correct | Fix the cause, then **Retry incomplete submissions** | Processing continues from the saved claim, retaining its receipt number. One run attempts up to ten items. |
| Name, payment, amount or another supported answer is wrong | **Review / correct a claim** | A preview identifies changes; confirmation with a reason saves correction history and rebuilds the affected voucher. |
| A claim should no longer be included | **Cancel claim** | Permanent exclusion, retained number/receipt/history, rebuilt active voucher. |
| A person's generated folders or weekly workbooks need reconstruction | **Rebuild a person’s claims folder** | Recovery uses saved claims, form responses and history, retaining original resources and prior PDFs. |
| A correction or folder rebuild stopped partway | Fix the cause, then **Retry interrupted recovery** | Continue the existing recovery rather than starting a different operation. Review its results before exporting. |
| A previous week's voucher changed | **Export another week’s PDFs** | A new PDF for the selected week; earlier PDFs remain unchanged. |

Do not repair claims by editing the Form Responses cells, Claims rows, hidden State JSON, People/Weeks records or generated Voucher cells. Response-sheet edits are not read as approved corrections; generated voucher edits can be replaced by the next update.

## Finance entries and receipt packs

An interrupted finance entry uses **Retry incomplete submissions** or the same saved draft confirmation. The canonical entry keeps its number, rate and provenance without a raw Form response. If the selected source changed before its saved copy was verified, restore the reviewed bytes/access before retrying; the program does not silently accept different receipt content.

Receipt-pack transfers use a saved job and bounded chunks. Use the dialog’s resume action for that operation after an interrupted transfer or lost save acknowledgement. A changed claim, handling decision, receipt or event setting requires a new reviewed preview. Deliberately creating another pack retains a separate snapshot. Do not delete partial jobs/transfer files as a repair. Correct the underlying issue and follow [receipt-pack recovery](FinanceEntryAndReceipts.md#recovery-and-history).

If Form response discovery fails, canonical finance retries can still proceed, but the results explicitly report that unregistered responses could not be checked. Restore Form access before whole-person regeneration; an unavailable Form never means there were no responses.

## Correct information

Category receipt numbers such as **G1** are accepted for correction and cancellation. **RAW1** identifies a listed incomplete response; it is distinct from a category number such as **R1**. Category corrections retain the original assigned receipt number and audit the corrected category.

1. Agree the intended information with the claimant and find the receipt number or full event reference. For a response rejected before receiving a number, choose its listed **RAW1, RAW2…** entry in the correction action or ask the technical helper to identify its original Form response ID. The prompt lists twenty incomplete responses per page; enter NEXT or BACK to view more.
2. Choose **KY Claims → Review / correct a claim**, select the claim and enter one or more field labels separated by commas. Correct all invalid fields together.
3. Enter the corrected value. Supported fields include name, payment details/method, purchase date, description, congregation, category, receipt type, amount and currency.
4. Review the preview summary and affected-claim count, check the corresponding register entries, and enter a reason. Name/payment header changes apply to the person's active claims in the same week so their voucher has one consistent header. Check every affected claim before confirming.
5. Read KY Results and open the resulting weekly voucher. An existing claim retains its receipt number; a previously rejected response receives one only when accepted. Original values and the reason remain in history.
6. Export the affected week again and replace any previously prepared or submitted copy. Earlier PDFs are not changed or withdrawn automatically.

A foreign amount correction retains that claim's historical rate when the currency stays the same. Changing the currency can change the converted SGD amount; check the preview. Editing the event's exchange rate alone changes future claims, not recorded claims. Cancelled claims stay cancelled; use an agreed new submission if needed.

## Rebuild a person's folder

1. Find their collected email in Claims. This identifies the person even when their name was entered incorrectly.
2. Resolve intended information corrections first, then choose **KY Claims → Rebuild a person’s claims folder**.
3. Enter the email. The preview checks receipt access first; known missing receipts stop the operation before records change. Review the affected weeks, previously unrecorded responses to import with new numbers, and responses that still need correction before proceeding.
4. Check KY Results. The rebuild creates replacement person resources, copies available receipts and rebuilds weekly vouchers. It preserves original resources/PDFs, claim numbers, cancellation status and correction history.
5. Open the new receipt and weekly-workbook links for every affected week. Check counts, amounts, details and cancelled exclusions. Use **Retry interrupted recovery** after resolving a reported failure.
6. Create replacement PDFs for the affected weeks only after recovery completes and the vouchers have been checked.

Missing or permanently deleted receipt bytes cannot be recreated from form answers. A raw response that never passed validation needs correction; rebuilding is not permission to guess its values. Missing resources, incomplete recovery or conflicting records must be reviewed rather than silently omitted from a payable PDF.

## Common symptoms

| What you see | What to do |
| --- | --- |
| No bottom tab named KY Claims | Use the top menu beside Help. KY Setup is the settings tab. |
| No KY Claims menu | Open an editable prepared copy in desktop Sheets, wait and reload. If absent, ask the technical helper to check its installed program. |
| Form received a response but no Claims row exists | Check Forms Responses and use the correction/review flow for rejected submissions. Avoid a duplicate submission until reviewed. |
| Name/payment conflict | Compare the person's active claims for that week; correct the agreed header information. Retry alone does not change saved answers. |
| Exchange-rate setting rejected | Use a three-letter code other than SGD and a positive SGD-per-unit rate with at most six decimal places. Apply with Prepare. |
| The original foreign rate is unknown | Ask finance/your technical helper to review the original submission time. The program does not substitute today's rate when no historical rate is known. |
| PDF export blocked | Resolve the stated incomplete claim, pending cancellation or interrupted recovery first. Other people's PDFs may still export. |
| Manual export stopped | Inspect results and saved PDFs before running it again. A manual rerun creates new files. |
| Sunday export missing or incomplete | Check B40/B41 after Refresh status and the operating account's access. Use manual export for urgent output; ask the technical helper to inspect trigger executions. |
| A PDF clips a line, footer or signature | Keep the affected PDF and report the week, claimant reference, program version and action time privately. Do not use it for submission until the layout is checked. |

If an error persists, give the technical helper the action, error text, approximate time and affected references. Share private finance details only through the intended restricted channel. The [Developer Guide](DeveloperGuide.md) explains the stored-state and recovery contracts; the [native checklist](form-pipeline-test.md#new-feature-native-acceptance) separates required Google checks from historical evidence.
