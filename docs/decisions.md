# Decision log

Use this log to preserve both the current choices and the questions that still need answers. A recommendation in a conversation is not automatically an approved requirement.

## Confirmed choices

| ID | Decision | Reason / evidence |
| --- | --- | --- |
| D01 | Each event is an independent installation managed by its finance IC. | User requirement: different ICs manage different events independently. |
| D02 | Preserve the official claim template's labels, column layout, styling, totals, and signature sections; allow the input-row resizing in D10. | User supplied the YC Payment Voucher Template.xlsx Drive link and clarified row resizing on 12 November 2026. |
| D03 | Maintain a separate weekly claim spreadsheet for each claimant. | User's specified folder and weekly-document workflow. |
| D04 | Store receipt images under the claimant's receipts subfolder. | User requirement. |
| D05 | Receipt numbering is shared across all people within one event, starting at 1. | User explicitly selected separate sequences per event on 12 November 2026. |
| D06 | Identify receipts across events by event code + receipt number. | Selected with D05. Event codes must be distinct wherever records are combined. |
| D07 | Use KY-Speedy-Claims as the project repository. | User supplied this repository to begin the project. |
| D08 | Export payment vouchers as PDF for printing and physical submission. | User confirmed the finance department requires printed vouchers on 12 November 2026. PDF export is needed when preparing a submission. |
| D09 | The previously described Group field means the template's Congregation field. | User explicitly selected this mapping on 12 November 2026. Preserve the official Congregation label. |
| D10 | The weekly voucher has exactly one input row per included claim: delete unused input rows and add rows when needed. Move totals/signatures accordingly and update formula/print ranges. | User explicitly clarified that one claim needs one input row and more claims require added rows on 12 November 2026. Original row counts are not limits. |
| D11 | Accept the supplied voucher prototype's one-line and long PDF export cases as manually validated in Google Apps Script. | User confirmed both work on 12 November 2026 and supplied the test folder. See the live validation record for build attribution and scope. |
| D12 | Group claims by submission week, Monday–Sunday in Asia/Singapore, rather than purchase date. | User selected submission week for the pipeline test on 12 November 2026. Purchase date is stored separately. |
| D13 | Control the Congregation question with `PIPELINE_ASK_CONGREGATION`: true shows the question; missing/null/false removes it and assigns Youth automatically. Keep the official voucher's Congregation column. | User requested this Script Property switch on 12 November 2026. |
| D14 | A weekly PDF export covers every person with claims in the current submission week, saving each person's PDF in their own folder. People without claims that week receive no output. | User clarified batch PDF completion on 12 November 2026 after the previous helper exported only the latest claimant. |
| D15 | Allow a normal Drive folder, including a shared folder, as the event's parent location through `PIPELINE_PARENT_FOLDER_ID`. Keep claims in a dedicated subfolder alongside the event's planning documents. | User requested a configurable event location and confirmed a normal Drive folder, possibly shared, on 12 November 2026. |
| D16 | Proceed with simpler deployment through a guided, copyable Setup Workbook, keeping Google authorisation and the manual receipt-upload step visible. | User accepted this next implementation step on 13 November 2026 after the single-account integration tests. Native copy and independent-account acceptance remain separate evidence. |
| D17 | Expense categories belong to one event and are entered by finance during event setup. Claimants select the category and Hardcopy/E-receipt on the form. | User clarified Games/Decor/etc. are categories within one event, chose claimant selection, and requested an event-specific list at startup on 13 November 2026. On 15 November, the user clarified additions after submissions: an event already using categories can append names/unused letters through Prepare, retaining active mappings and existing snapshots. The existing tracker's columns were supplied; its sheet and complete category-letter mapping have not yet been supplied. |
| D18 | Add permanent Cancel claim with a required reason, retained receipt number/original record, exclusion from active vouchers, and new numbers for corrected submissions. Use existing restricted admin access without a separate finance-role layer. | User approved implementation on 15 November 2026 and explicitly deferred finance-only access checks. User also chose to retain existing permissions: record cancellation reason/time without collecting operator identity. Earlier PDFs remain historical snapshots; payment adjustments are separate. |
| D19 | Collect PayNow / Bank account explicitly and strike through the unchosen voucher-label term; legacy unspecified methods are not inferred. | User requested the form choice and corresponding sheet formatting; authorised implementation on 1 December 2026. |
| D20 | Default to SGD only. Offer an optional setup step to enter one alternate code (for example IDR) and proposed finance-set SGD-per-unit rate; retain original amount/currency/rate with each claim and keep voucher totals in SGD. | User chose the finance-set rate and later requested an explicit optional setup sequence. Confirm the draft, then Prepare to apply it. Later setup changes affect future claims. |
| D21 | Allow recorded previous-week PDF selection; every manual export creates a separate file retaining earlier snapshots. | User requested past-week re-export and preservation of earlier PDFs. |
| D22 | Offer optional Sunday-evening automatic exports, off by default; default Singapore hour 20 means approximately 20–21. Late claims need manual re-export. | User chose Sunday evening during implementation. This does not close/freeze the week. |
| D23 | Provide reviewed corrections with reasons/original history and resumable claimant-folder regeneration, preserving numbers, cancellations and retained originals/PDFs. Raw response-cell edits are not supported corrections. | User requested complete reconstruction and asked how to repair validation errors; authorised all planned tasks on 1 December 2026. |
| D24 | Maintain a linked six-guide handbook centred on the Finance User Guide. | User requested documentation for other users. New local features require independent native acceptance, including another IC's onboarding. |
| D25 | Finance entry requires the real claimant email, current Singapore entry week and one digital receipt. Keep source/reason/time distinct from Google-verified Form identity. | User confirmed all three policies on 3 December 2026; historical entry/import is deferred. |
| D26 | Print A4 original receipt pages at 100%; number only in a finance-reviewed blank margin. Block if no safe label region. | User clarified full-size originals and explicitly approved margin review on 3 December 2026. |
| D27 | Backup photos print side by side using an adjustable 80 mm default width; original-held Hardcopy backups are excluded and replaced by fixed 80 × 120 mm attachment spaces sharing A4 sheets. Missing/unknown originals need explicit labelled-backup review. | User clarified compact backup/physical-receipt layouts and approved the proposed dimensions on 3 December 2026. |
| D28 | Add only `script.container.ui` to the original five OAuth scopes for the custom Sheets finance/receipt dialog; keep operator identity uncollected. | Google’s official Ui.showModalDialog documentation requires it. The user explicitly approved this permission on 3 December 2026 after the initial five-scope assumption was corrected. The user subsequently authorised private synthetic Google installation/testing before a push. That run uses the six approved scopes; the distribution template and official master remain untouched, and public rollout remains unapproved. The user subsequently confirmed the requested PDF visual review; the main private save/recovery flow and cleanup completed. Browser-tool restrictions were respected without bypasses. These results do not approve rollout or complete the full acceptance matrix. |
| D29 | New claims use independent event-wide category receipt counters (Games G1/G2, Hospitality H1), shared by Forms and finance entry. Retain the private global identity and full reference. Existing numbers are not migrated; retries, cancellations, corrections and rebuilds preserve assigned numbers. | User requested replacing the visible receipt numbering with category sequences on 3 December 2026. Compatibility policy avoids silently changing previously filed receipts/PDFs; see the [plan](CategoryReceiptNumberingPlan.md). Local implementation only; native output acceptance pending. |

## Proposed choices awaiting confirmation or prototype evidence

| ID | Topic | Proposed default | What must be resolved |
| --- | --- | --- | --- |
| P01 | Week closure | Submission-week grouping is confirmed in D12 | Decide any additional operational cutoff, closed-week handling, and exceptions. |
| P02 | Submission unit | One receipt per submission and one claim row | Confirm whether split allocations or several separate receipts are required. |
| P03 | Identity | Verified email, or a stable member ID | Confirm available accounts and whether anyone submits on another person's behalf. |
| P04 | Payment information | Explicit method and reviewed corrections are defined in D19/D23 | Native formatting/correction acceptance remains; collect the name, not an NRIC number. |
| P05 | Uploads | Required images; optional PDF / multiple pages if needed | Confirm allowed formats, file limits, and page naming. |
| P06 | Setup packaging | Copyable Setup Workbook with attached Apps Script and a guided setup action | Prototype copy behaviour and authorisation under a second account. |
| P07 | Number display | Superseded by D29: category numbers such as G1/H1, numeric legacy records retained | Native Google/printed output for category numbers still needs review. |
| P08 | Closure/approvals/payment | Reviewed correction and permanent cancellation/replacement coexist per D18/D23 | Agree approval/payment states, closed-week handling and who may reopen a week. |
| P09 | Currency | SGD plus one finance-rate alternate currency per D20 | Native conversion/rounding and historical-rate acceptance remain. Additional currencies and actual-card-charge policies are separate work. |
| P10 | Documentation website | GitHub Pages handbook using repository documentation | Decide publication timing and content visibility; no site is published yet. |
| P11 | Template distribution | Preserve supplied XLSX master in Drive and pin its version | Validate conversion of a working copy to native Sheets. Confirm redistribution before adding the template file itself to the public repository. |
| P12 | Base layout | Use the full-page voucher as the initial layout for the prototype, resized per D10 | Choose the production base layout; its original 30 rows do not impose a limit or require switching to a separate voucher. |
| P13 | Voucher date | Explicit date at PDF preparation | Confirm whether finance expects preparation date, submission date, or week-ending date. |
| P14 | PDF snapshots | Generate on demand and retain each submitted revision | Define re-export naming and how later corrections are linked to earlier submissions. |
| P15 | Production PDF pagination | Prototype uses A4 portrait, fit to width, and no frozen-row repetition; user accepted the supplied short/long samples | Any additional continuation-heading requirements and full native boundary/text cases remain separate from acceptance of those samples. |

## Immediate inputs needed

1. Which base layout to use in production and how to handle long descriptions.
2. Any specific finance requirements for page breaks and repeated headings on longer printed vouchers.
3. What date belongs in the voucher's Date field.

The source template, printed/PDF output requirement, and dynamic input-row rule have been received. There is no outstanding question about what happens at the original template's last input row: add another input row. See [voucher template findings](voucher-template.md) for verified details and limitations.

Resolve remaining operational questions before implementing the affected behaviour. Work on documentation and account/template feasibility can proceed in parallel with these decisions.
