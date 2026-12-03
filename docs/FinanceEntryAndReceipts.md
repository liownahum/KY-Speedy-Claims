# Finance entry and numbered A4 receipt packs

Current source **0.4.0-preview.2** adds category receipt numbers (Games G1, G2; Hospitality H1), with [local compatibility policy and native checks](CategoryReceiptNumberingPlan.md). The numbering change is not yet installed or tested in Google. The following native observations describe the preceding **0.4.0-preview.1**. The main flow completed in an explicitly authorised private synthetic Google copy: finance entry, one Form submission, ordinary retry after a render fault, and a seven-page receipt pack reviewed by the user and saved with its digital index. Reopening the dialog after a reload near save completion recovered the same saved output. The distribution template and official voucher master are unchanged. The full native matrix, independent-account acceptance and physical printer output remain unfinished; see the [build-attributed observations](live-validation.md#private-finance-entry-and-receipt-pack-run--3-december-2026). Existing installations still need the complete rebuilt Code.gs and matching manifest.

## Access and agreed policies

Use the existing finance-only controller, script project and Drive access. There is no separate role database: anyone trusted with script editing can run its functions. Menu visibility is not a security boundary. The manifest retains the original five scopes and adds exactly one scope explicitly approved on 3 December 2026: `https://www.googleapis.com/auth/script.container.ui`, required to display/run custom content in the finance dialog. Replace both Code.gs and appsscript.json and complete Google’s permission review when installing. Operator email/identity is not collected.

Finance must enter the claimant’s real email. The email identifies the claimant; a name alone never merges people. Finance-entered identity is explicitly **not Google verified**. One digital image/PDF remains required even when the paper original is held. Entries use the current Monday–Sunday Singapore week, with actual entry time separate from purchase date. This release does not backdate entries or import old receipt numbers. Keep an existing installation’s records and IDs during an upgrade.

## Add a claim for someone

1. Open the prepared, active event controller and choose **KY Claims → Add claim for someone**.
2. Enter the claimant’s real email. **Look up this week’s details** can fill existing name/payment information for that exact email; check the result with the claimant. Same-name people with different emails remain separate.
3. Enter name, payment method/details, purchase date, description, original amount/currency, congregation/category where used, and Hardcopy/E-receipt origin.
4. Paste one accessible Google Drive receipt-file link or ID and give the reason finance is entering it. The file must be nonempty, an image/PDF, and at most 10 MiB. Finance needs read/copy access. A file already linked as an original or filed copy cannot become a second claim.
5. Choose **Review this claim**. Check the claimant, week, original amount/rate/SGD amount and selected receipt. No receipt number or filing occurs before accepted confirmation.
6. Tick the review confirmation and choose **Add this claim**. Check the saved reference/status and open the filed receipt and weekly voucher. The selected source file is preserved; the installation receives a numbered copy.
7. Use **Start a new claim** only for a genuinely separate claim. A lost acknowledgement uses the saved draft/resume action or **Retry incomplete submissions**, keeping its original ID and number.

The same email routes consistently across Form and finance entries. Name/payment conflicts within a week require reviewed correction of existing claims. A week, setting, source-file or claimant-state change between preview and confirmation requires a fresh preview. Entry reason/time and finance provenance survive correction, cancellation and regeneration. No notification email is sent.

## Review receipt handling

Choose **KY Claims → Prepare receipt print pack** and one recorded week. Leave the claimant filter empty for all claimants, or select the people needed. The pack keeps canonical event allocation order, including gaps, and prints each saved category number (or legacy numeric number) alongside its full event reference. Its digital index retains both. It never renumbers from one.

Receipt origin describes how the receipt was issued. **Physical original received** separately records whether finance holds the paper. An uploaded photo does not prove possession. Use the supported controls, a reason, and **Save handling changes**; do not edit Claims State JSON or raw response cells. Reasons and UTC times are audited. Legacy records with unknown origin need classification; this does not alter their financial amounts.

| State | Pack treatment |
| --- | --- |
| Active, complete E-receipt | Include the receipt by default. |
| Hardcopy and original received | Exclude backup bytes and reserve a numbered physical attachment space. An include-backup choice cannot bypass this rule. |
| Hardcopy and original missing/unknown | Needs review. Explicitly request a labelled backup and enter a reason if finance chooses to use one. |
| Unknown/legacy origin | Classify or deliberately leave excluded with a visible review warning. |
| Cancelled, incomplete or pending recovery | Cannot be included as a printable receipt. Resolve the problem first; cancelled claims stay excluded. |
| Missing/inaccessible/unsupported/corrupt selected source | A referenced error blocks a complete pack. It is never silently omitted. |

**Mark selected hardcopy originals received** supports a bulk possession update. Individual controls also let finance reverse an incorrect possession status with a reason, choose exclusions, adjust photo width or rotate. Updating handling never cancels or changes an amount. Previous pack inclusion is shown as **Included in pack**, never Printed.

## Physical size and paper use

- Original A4 receipt PDF pages keep their physical dimensions at **100%**. Every source page remains in order and vector content is retained. A4 portrait/landscape and ordinary rounding within 0.3 mm are accepted; larger pages fail rather than shrink.
- A full-page source needs a genuinely blank region for its full reference/name/page label and pack footer. Open the original, enter the region’s millimetre coordinates from the top-left after rotation, and explicitly confirm it is blank **on every source page**. Review the resulting preview. No safe region, or a region too small for the whole label, blocks output; the program does not cover receipt text or secretly shrink the page.
- Backup photos use an adjustable **80 mm print width**, arranged side by side with other small receipts. Choose 210 mm for an A4 portrait original image, or 297 mm for landscape, and a reviewed blank label region. The width is measured after the selected rotation. Photos do not reliably encode paper dimensions; enter the measured width if 80 mm is inappropriate. Supported widths are 20–297 mm. Rotation is explicit; aspect ratio is preserved.
- Physical originals held by finance reserve **80 × 120 mm** spaces, rotated to 120 × 80 mm when selected. Several spaces share A4 sheets. Attach the actual paper in the numbered space after printing; no extra blank A4 sheet is automatically created for every physical receipt. If a real original exceeds the assumed space, arrange it separately and review the submission with finance.
- Long photos continue across labelled fragments at the selected width, with every segment preserved. Readability takes priority over density. Low-resolution warnings require visual review; there is no OCR or automatic legibility guarantee.

Every rendered receipt/source page/continuation and attachment space carries its canonical event reference and claimant name. Payment account details are not added to page labels. Source receipts themselves can of course contain their own original information.

## Preview and save

1. Save any changed handling/size/label decisions with a reason, then select eligible receipts/spaces. Resolve or inspect review warnings and exclusions.
2. Choose **Prepare selected pack**. Receipt bytes transfer in bounded chunks to the finance browser. Composition runs there using a bundled offline library, without a CDN or external receipt processor.
3. Open the PDF preview and inspect **every page at actual size / 100%**. Check full-size originals, all source pages and continuations, reference/name labels, blank-margin placement, selected photo widths, attachment spaces and any low-resolution warnings.
4. Tick the review confirmation, then **Save reviewed PDF and digital index**. This publishes a separate derived PDF and JSON digital index under the event’s **Receipt packs** folder. The index maps references/source pages/fragments to output pages and records exclusions, handling, source hashes, layout choices and output checksum.
5. Open the saved PDF again before printing. Use actual-size/100% printer settings for the agreed dimensions; printer margins and hardware still require a real print check. Creating/downloading a PDF does not record physical printing, approve a claim or make payment.

Initial bounds: **20 receipts/spaces**, **40 source pages**, **80 output pages**, **10 MiB per receipt**, **20 MiB total source bytes**, **16 million pixels per image**, **25 MiB output**. Transfers use at most 300,000 base64 characters per call. These are application limits; Google service quotas/latency may impose practical lower limits and still require native testing. Split large packs rather than bypass a limit.

Print sources are PNG, JPEG or unencrypted flattened PDF. Other images can be stored as claim attachments but print packs reject unsupported formats visibly. PDF forms/annotations are rejected to avoid omitting visible appearances; obtain a properly flattened receipt source through the supported records process. Encrypted/corrupt sources also block output. No first-page-only conversion or Drive thumbnail is used.

## Recovery and history

The dialog retains the current entry/pack operation reference in the same browser tab’s session storage, scoped to its event; it does not put real receipt data in this repository. Resume an interrupted operation before starting another. Partial pack uploads resume the same saved job after deterministic recomposition and review. A saved output whose acknowledgement was lost returns its existing PDF/index rather than creating another logical export. Browser/session loss can require the technical helper to identify the saved job in private metadata; do not re-enter a claim blindly.

Changed canonical claims, handling, recovery state, event settings or source hashes invalidate an unsaved pack. Prepare and review a new job after such changes. A previously saved pack is a historical snapshot and remains unchanged; a deliberate repeat export creates another retained PDF/index. Earlier packs are not evidence that finance printed or submitted them. Temporary transfer files remain private to support recovery; no automatic retention/deletion policy is introduced.

Normal retries discover incomplete canonical finance entries without a Form response. If Form discovery fails, an explicit result reports that unregistered responses could not be checked. Whole-person reconstruction stops for unavailable Form access rather than treating it as an empty response set. See the [Recovery Guide](RecoveryGuide.md).

## Build and verification

Use Node.js 20 or later and the repository commands:

```sh
npm test
npm run check
npm run bundle
npm run bundle -- --pipeline
npm run bundle -- --installer
git diff --check
```

All three bundle modes include the new server modules and an embedded FinanceUi.html, ReceiptPackRenderer.js and vendored **pdf-lib 1.17.1** UMD. The build verifies SHA-256 `0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f`; preserve its MIT licence and vendor notice. A single full Code.gs installation is sufficient; no separately deployed website is required. The dialog’s additional `script.container.ui` permission was explicitly approved and is included in the local manifest. Existing installations need both Code.gs and appsscript.json plus Google’s permission review. The current six-scope program is installed only in the separate authorised private test copy; no distribution-template or official-master update has been performed. See the [Developer Guide](DeveloperGuide.md) and [Handover Guide](HandoverGuide.md).

Local synthetic tests establish the tested logic, browser composition and service-substitute recovery. The separate private Google run has observed receipt numbers 1–7: one Form claim and six finance claims, with explicit finance provenance, same-name/different-email routing, MYR conversion, original-file preservation and retry retaining number 7. An initial native dialog defect omitted form fields while its controls were disabled; capturing the entered fields before disabling the controls fixed that path, and later Google entries succeeded. For receipt packs, the user replied “results look good” after being asked to review all seven pages at 100%, and the review checkbox was observed checked. The native save/reload/resume flow returned one saved PDF and one digital index for the same job; Drive showed a seven-page PDF and exactly those two output files. The index records two 80 × 120 mm physical spaces on page 1, every PDF source page, 80 mm photos including three contiguous long-image fragments, and portrait/landscape originals at scale 1. Independent checks of the saved JSON index matched all five digital-source hashes/byte counts to the local fixtures and verified page/fragment/physical-slot/A4/blank-margin coordinates. This is user-attributed visual acceptance plus native/index observations, not an independently downloaded output-PDF checksum or physical print measurement. Reload occurred near save completion, so interrupted partial-upload recovery, deliberate new export and index-write failure remain untested natively. The synthetic Form was closed, automatic exports disabled, zero clock triggers observed, the template fault restored, and the temporary cleanup helper removed with exact final code readback. Earlier browser-tool blob-preview restrictions were respected without a workaround; manual review is now complete. Record each [F01–F12 native case](RolloutTestPlan.md#finance-entry-and-receipt-pack-native-acceptance--040-preview1) against its actual evidence; these observations do not pass the full matrix. No production receipts should be sent to SOC workers; only approved sanitised source/synthetic fixtures are used.
