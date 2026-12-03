# Updates, handover and event closure

Use this guide with your technical helper. The [Finance User Guide](UserGuide.md) covers daily operation and the [Recovery Guide](RecoveryGuide.md) covers interrupted work.

## Update an existing event

1. Record the installed version shown in KY Setup, the current event links and the last known good bundle. Resolve or record outstanding claims/recovery work.
2. Have the technical helper install the reviewed complete program in the **same bound Apps Script project**, using the matching manifest. Keep existing event settings, properties, register and files. Do not start a new event or clear saved IDs to apply an update.
3. Reopen the workbook and choose **Start / open setup**. If new options conflict with existing content in rows 34–42, move that unrelated content with the technical helper before retrying.
4. Check the event, form, register and claims-folder links still identify the intended installation. Apply settings with Prepare and check the generated payment/currency choices; earlier claims must retain their information and numbers.
5. Check submission-trigger ownership and the optional Sunday schedule. Use a separate synthetic event to test the new build, then follow the agreed acceptance plan before collecting real claims.

Existing event copies do not update when the repository or blank distribution template changes. The currency dialog introduced in 0.3.0-preview.2 and the finance/receipt interface added in 0.4.0-preview.1 still need installation and native checks. Preview.1's [recorded one-account results](live-validation.md#browser-assisted-operations-acceptance--1-december-2026) cover its tested operations only; follow the remaining [native acceptance cases](form-pipeline-test.md#new-feature-native-acceptance) for account/access, timing, longer layouts and recovery boundaries.

## Install the finance-entry and receipt-pack preview

Build and install the complete **0.4.0-preview.1 Code.gs** in the same bound event project. It embeds the HTML interface, receipt compositor and pinned browser library. Preserve all existing properties, IDs, register data and permissions; the explicitly approved display/run-custom-dialog permission (`script.container.ui`) requires replacing appsscript.json as well as Code.gs and completing Google’s permission review. The original five permissions remain; operator identity is not collected. Run Start / open setup, then Prepare to add the independent Receipt type question while preserving legacy unknowns and custom question IDs. Do not recreate the event to upgrade. Native acceptance is still pending.

The private register gains guarded FinanceDrafts, ReceiptHandling and ReceiptPackJobs/ReceiptPackParts metadata only when those actions run. Claims A:Z remain in place. Keep the new Receipt packs output folder and its digital manifests, as well as transfer files needed for interrupted jobs. Real receipts and payment details stay in the restricted installation. See [the new workflow and native checklist](FinanceEntryAndReceipts.md).

## Hand an existing event to another finance IC

Prepare a short handover record containing:

- Event code/title, operating account, installed version and links to the setup workbook, form editor, register, claims root and current person resources.
- Current categories, congregation mode, alternate currency/rate and whether Sunday export is enabled, including its Singapore hour and last result.
- Incomplete claims, pending corrections/cancellations/rebuilds, missing receipts and any already printed/submitted PDFs needing replacement.
- The last finance submission, where retained PDF snapshots are stored, and who will check future exports. Approval/payment status is managed outside this system.
- The technical contact and links to this handbook.

Changing Drive sharing alone does not transfer the account that runs installable submission or clock triggers. Coordinate account permissions and trigger replacement with the technical helper, avoiding duplicate triggers. Test access, actual form delivery, receipt copying/routing and PDF export under the intended operating account before retiring the earlier account. Different-account ownership/handover has not been established by the historical single-account test.

Do not distribute a configured event workbook as a blank template. A new event needs a fresh blank-template copy and a distinct event code. Never copy internal IDs from the previous installation to connect a new controller.

## Close an event

1. Agree the final submission deadline with finance and close the form through its editor when appropriate.
2. Review all weeks, resolve incomplete claims/recovery and check cancellation exclusions.
3. Export and visually inspect the final PDFs, including any late Sunday submissions. Retain earlier snapshots and identify the versions actually submitted.
4. Untick **Enable Sunday exports?** in KY Setup B38 and choose **Apply weekly export schedule**. Confirm the schedule is disabled. This does not close the form or stop the submission trigger by itself.
5. Retain the restricted event records and handover notes according to your organisation's agreed policy. No automatic deletion or retention period is supplied by this preview.

The application prepares vouchers; it does not approve claims, execute or reverse payments, or enforce a paid/closed-week state. Arrange any later correction or payment adjustment with finance and retain its replacement PDF history.
