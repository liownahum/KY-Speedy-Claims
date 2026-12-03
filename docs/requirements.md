# Requirements

This document distinguishes user requirements from implementation proposals. Unconfirmed choices are listed in the [decision log](decisions.md).

## Problem

Different events have different finance ICs. Each IC needs an independent claims workflow without manually assembling folders, spreadsheets, and automation. Within an event, claims must connect consistently to their weekly claim documents, receipt images, and consolidated expenditure records.

## Confirmed requirements

### Event independence and setup

- Different finance ICs can operate separate event installations.
- Automate creation and configuration of the files and folders needed for an event as far as Google permits.
- The IC should use a guided interface rather than edit source code or manually connect file IDs.
- Preserve documentation of the system, plan, and decisions in this repository.
- Allow the IC to select an existing normal Drive event folder, including a folder shared with them, using `PIPELINE_PARENT_FOLDER_ID` (D15). Place the claims folder and finance resources inside that location. Rerunning setup for an existing installation relocates the same claims folder without replacing its files or resetting receipt numbering.

### Standard weekly claim document

- One weekly claim spreadsheet per claimant, created when first needed.
- Header contains the claimant's full name, payment details and explicit PayNow/bank-account method. Strike through the unused method in the standard label without redesigning the template.
- Claim columns are receipt number, description, group, and amount.
- Description combines event title and item description.
- Use the finance department's standardised template, preserving its labels, column layout, styling, totals, and signature sections.
- The claim input section must contain exactly one row per included claim. For one claim, delete all other unused input rows. Add input rows when more are needed. This resizing is explicitly authorised by the user.
- Shift the totals and footer with the resized input section, update the total formula to cover all included claims, and derive the print range from the resulting layout. The original input-row count is not a limit and does not require a separate voucher.
- Preserve each existing receipt number when resizing; receipt numbers are independent of worksheet row positions.
- Preserve helper lists and apply the intended row styling and congregation validation to all new input rows. Deleting unused rows must not destroy helper data.
- The official document labels the group column Congregation; the user confirmed these are the same field.
- Export the payment voucher as a PDF when preparing physical submission. Preserve the template's signature/approval areas for the proper signatories.
- Select the intended voucher sheet and print range explicitly, and validate A4 pagination. Do not export unrelated worksheets or dropdown helper cells.
- Retain the editable weekly source and associate exported PDFs with their source revision. Allow recorded past-week selection; retain old PDFs on every manual re-export.
- Offer optional Sunday-evening exports, off by default, default20–21Singapore time. Persist bounded batch progress, skip unchanged successful scheduled exports and expose failures. Late Sunday claims require a later manual export; the schedule does not close the week.
- Investigate second-last-line clipping and verify the affected native PDF visually; local layout regressions alone do not close the issue.
- Export a PDF for every person with claims in the current Monday–Sunday submission week, saving each PDF in that person's folder. Do nothing for people with no claims that week; do not fall back to their latest older claim (D14).

### Submission processing

- Collect the claim's information and a receipt picture using Google Forms.
- Find the claimant; create their named folder if it does not exist.
- Find their spreadsheet for the relevant week; create it from the template and fill the header if needed.
- Use the submission timestamp to choose a Monday–Sunday week in Asia/Singapore; purchase date is separate.
- Add the new claim to that weekly document.
- Store receipts in a receipts subfolder within the person's folder.
- Rename the receipt using the allocated receipt number, retaining its file extension.
- Use that same receipt number in the claim document and central register.

### Numbering

- Each event has a separate sequence starting at 1.
- All people within the event share that sequence; it does not reset per person or week.
- The cross-event reference combines event code and receipt number.
- Example: `CAMP26-000001` and `DINNER26-000001` are different references.
- Event codes must be distinct within the reporting scope when collating multiple events.

## Proposed first-version design

These details are proposals until confirmed or validated by the feasibility prototype.

### Inputs

| Input | Proposed use |
| --- | --- |
| Verified email or member ID | Stable claimant identity; names are display labels |
| Full name | Folder label and Pay to field; use name as stated by the template, without collecting an NRIC number |
| Payment details/method | PayNow or Bank account selection, matching details and reviewed same-week header corrections |
| Purchase date | Expense date retained separately from submission time |
| Event title | Description component; may be preconfigured per event |
| Item description | Description component |
| Congregation | Official template's group field; use Youth by default. Only ask the claimant when `PIPELINE_ASK_CONGREGATION` is true, validating against the template's congregation list (D13). |
| Amount claimed / currency | Original positive two-decimal amount in SGD or one alternate currency; finance-set rate retained per claim and SGD voucher totals |
| Receipt upload | Required image; decide whether to accept PDF and multiple pages |

One submission represents one receipt and one claim row. Multiple pages of the same receipt, if supported, share a receipt number with page suffixes on their filenames. Multiple independent receipts require separate submissions. Allocation of one receipt across multiple groups is outside the initial proposal and needs a separate design if required.

### Event expense categories

- Finance enters an event-specific category name/letter list during setup; claimants select the category and Hardcopy/E-receipt on the form (D17).
- An event already using categories may add another unique category and unused letter after submissions exist. Apply the list through Prepare event / apply settings on the same installation.
- Active category names and letters remain fixed; only additions are supported. Existing claims retain their category, letter and receipt type, and each category has its own increasing receipt number across the whole event, shared by all claimants, weeks and entry routes (G1, G2; H1). Existing receipt numbers remain fixed; cancellation and category correction do not recycle or change them.
- The form choices and processor's applied configuration must agree. Editing only the form's dropdown is not a supported category update.
- Enabling categories on an already-active or already-used form that originally had none requires migration review. Tracker serial allocation and external finance-tracker synchronisation remain separate work.

### Registers and configuration

The proposed event workbook stores:

- Event configuration: event ID/code, name, owner, groups, currency, timezone, week rule, and installed software/template versions.
- People: stable identity, display name, payment profile, and folder IDs.
- Claims: submission ID, receipt number/reference, claimant, dates, week, description, group, amount, and file/document links.
- Weekly documents: claimant + week, document ID, header snapshot, and open/closed state.
- Processing state: allocated number, completed stages, errors, and recovery information.

Keep the original form responses as an input record. Store Drive IDs rather than relying on folder names as lookup keys.

### Processing reliability

- Protect shared number allocation and resource creation against simultaneous submissions.
- Persist the submission-to-receipt-number assignment so retries reuse it.
- Prevent repeated processing of a submission from creating duplicate rows, receipts, or weekly documents.
- Record partial progress: Drive and Sheets updates are not one atomic operation.
- Provide a way to find and retry incomplete submissions.
- Retain voided numbers with their reason; do not recycle them.
- Detecting repeated processing is separate from flagging a person who submits the same receipt in a new submission.
- Re-running setup must reuse existing resources and avoid duplicate processing triggers.

### Access and ownership

The IC authorises their installation under the account intended to operate the event. Registers and payment details are restricted to authorised finance users. Any claimant access must be limited to their own appropriate documents. Handover of automation requires explicit treatment because sharing a file does not transfer the trigger creator's identity.

## Boundaries

- This workflow collects claims and supports expenditure reporting; income collection needs a separate design.
- Approval, payment execution, receipt OCR, and cross-event accounting integration are not initial implementation commitments.
- Reviewed corrections retain original/before/after values and a required reason, preserve existing numbers, and rebuild affected vouchers. Previously rejected raw responses can be validated/corrected without editing response-sheet cells. Name/payment header corrections cover the person's active week.
- Complete claimant regeneration uses available raw/canonical/correction/cancellation records, preserves originals and PDFs, copies available receipts, reconstructs weekly vouchers and reports missing bytes or invalid raw responses. Pending recovery blocks affected exports and can be retried.
- Permanent cancellation remains available with a required reason, retained number/details/receipt, exclusion from active vouchers, and a new number for a separate replacement submission. Existing admin document access applies; no separate finance-role check. Approval/payment states, paid/closed-week rules and duplicate-expense detection still need explicit operational rules.
- Provide quick-start, finance, claimant, recovery, handover and maintainer guides; centralise navigation in the Finance User Guide and update instructions alongside features.
- A documentation site does not execute the Google automation.
- See [voucher template findings](voucher-template.md) and the [live validation record](live-validation.md) for original ranges, authorised row resizing, and successful short/long voucher export evidence. The [form pipeline](form-pipeline-test.md) is ready for manual native testing; local checks do not establish upload ownership or trigger delivery.

## Known platform constraints to validate

- Google Forms API cannot create file-upload questions. Prototype copying a prepared form into another IC's account. Provide a guided manual upload-question step if necessary.
- File-upload questions require Google sign-in; upload forms cannot be stored in a Shared Drive.
- Automatic triggers run as their creator. The IC must authorise access; this cannot be silently automated.
- Check the chosen Google account's permissions and quotas during the prototype.

References: [Forms upload questions](https://developers.google.com/workspace/forms/api/reference/rest/v1/forms#fileuploadquestion), [upload requirements](https://support.google.com/docs/answer/7322334?hl=en), [automatic triggers](https://developers.google.com/apps-script/guides/triggers/installable), [upload routing example](https://developers.google.com/apps-script/samples/automations/upload-files), [locking example](https://developers.google.com/apps-script/reference/lock/lock), [quotas](https://developers.google.com/apps-script/guides/services/quotas).


## Finance entry and receipt printing — agreed 3 December 2026

Finance may enter a claim for another person in its restricted controller, using that person’s real email and the current Singapore entry week. Require one digital image/PDF, reviewed preview and entry reason; preserve finance provenance without claiming Google verification. Form and finance entries share event numbering, exact money snapshots, cancellation/correction/regeneration and fair canonical retry. No historical import is included.

Receipt origin is independent of categories. Record physical possession separately with audit reason/time. Hardcopy originals held by finance exclude backup bytes and reserve numbered 80 × 120 mm attachment spaces, arranged side by side. Missing/unknown originals require a deliberate labelled-backup choice. Backup photos use an adjustable 80 mm print width rather than one fit-to-page image. Original A4 PDFs print at 100% with a finance-reviewed blank label region; no safe label region blocks the pack. Preserve every selected PDF page, numeric references and readable labels. Retain each deliberate export with its source/mapping/exclusion manifest; retry the same job without another logical output. No operator identity, external receipt processor or actual automatic printing. The user explicitly approved the required `script.container.ui` dialog scope on 3 December 2026; this is the only added scope, and existing installations require the matching manifest and permission review. See [workflow and limits](FinanceEntryAndReceipts.md).
