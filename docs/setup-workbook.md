# Guided setup workbook

Each event uses a separate copy of a **blank Google spreadsheet with its own bound Apps Script project**. Finance ICs use the **KY Claims** top menu beside Help. The bottom tabs are KY Setup, KY Categories and KY Results; KY Claims is not a worksheet tab.

Start with the [Quick Start](QuickStart.md), then use the [Finance User Guide](UserGuide.md) as the main reference. Share the [Claimant Guide](ClaimantGuide.md) with submitters. The [Recovery Guide](RecoveryGuide.md) and [Handover Guide](HandoverGuide.md) cover exceptional work.

## Finance entry and receipt-pack assets

The current complete Code.gs embeds the restricted finance HTML dialog and pinned pdf-lib 1.17.1 browser runtime. Install the whole rebuilt bundle; no separate HTML file, web-app deployment, CDN is required. `showModalDialog` requires `script.container.ui`; the user approved that additional permission on 3 December 2026. Replace both the complete Code.gs and appsscript.json, then complete Google’s permission review. The earlier five-scope manifest is not sufficient for this new dialog. The new menu actions are **Add claim for someone** and **Prepare receipt print pack**. Preserve the existing event/properties/register on update, and use Prepare for the independent Receipt type question. Follow [finance entry and receipt printing](FinanceEntryAndReceipts.md); native installation and chunk-transfer acceptance are still pending.

## Finance IC: start an event

1. Copy the prepared blank template under the account that will operate the event. Use desktop Google Sheets. Choose **KY Claims → Start / open setup** and complete Google's permission review.
2. Enter the blue event settings and the event's category list in KY Categories from row 6. Event code/title become fixed after preparation. Choose **KY Claims → Set up currency (optional)**: No for SGD only, or Yes to enter one alternate code (for example IDR) and the proposed finance-set **SGD for 1 alternate unit** rate. Review and confirm the draft in B35/B36. Cancel keeps previous values; a new event also defaults to SGD only if this step is skipped.
3. Choose **1. Prepare event / apply settings**. Check Stage, Next step and event links. If interrupted, resolve the error and repeat in the same copy, retaining existing resources.
4. Open Form editor and add exactly one required **Receipt** upload question: one file, Image/PDF, suitable size limit. Set **Verified** email collection, allow repeat responses and check responder access. Check the generated Payment method, Currency and category choices. Tick both manual checks only after inspecting them.
5. Choose **2. Activate form**. Stage should show **Accepting submissions**. Apply any changed event settings with Prepare before activation.
6. Check the respondent-facing form. Use a separate blank-template copy and synthetic event for sample submissions, then another fresh blank copy for the actual event. Samples in the actual event consume real numbers.
7. Share **Claimant form**, not the form editor, register or finance folders. Follow the [native acceptance checklist](form-pipeline-test.md#new-feature-native-acceptance) before relying on the new preview features.

## Routine menu actions

| Action | Purpose |
| --- | --- |
| Start / open setup | Initialise the copy or reopen its existing settings. |
| Set up currency (optional) | Choose SGD only or enter and confirm one alternate code and proposed rate; save a draft for Prepare. |
| 1. Prepare event / apply settings | Create/resume resources and apply event/category/congregation/currency settings, including the currency draft. |
| 2. Activate form | Check manual acknowledgements, install/reuse the submission trigger and open the form. |
| Refresh status | Refresh links, processed-claim counts and latest automatic-export result. |
| Add claim for someone | Review a current-week finance entry for the real claimant email, preserving source/provenance and shared numbering. |
| Prepare receipt print pack | Select/review receipts and physical attachment spaces; save a numbered A4 PDF and digital index. |
| Retry incomplete submissions | Continue up to ten incomplete responses, canonical finance entries or pending cancellation updates; report Form-discovery gaps explicitly. |
| Cancel claim | Permanently exclude a claim while retaining its original number, receipt and audit. |
| Review / correct a claim | Preview agreed changes, record a reason and rebuild affected vouchers. |
| Rebuild a person’s claims folder | Preview and reconstruct replacement person resources from available saved records/receipts. |
| Retry interrupted recovery | Continue an interrupted correction or folder rebuild. |
| Export current-week PDFs | Create fresh PDF snapshots for the current Singapore submission week. |
| Export another week’s PDFs | Choose a recorded Monday starting date and create fresh snapshots for that week. |
| Apply weekly export schedule | Apply B38/B39 or disable the existing schedule. |

KY Results shows the latest guided action, rather than a complete history of every export. PDFs remain in the claimant folders. All manual exports create new files and retain earlier snapshots. Check every page before printing.

## Currency and Sunday schedule

The form collects **PayNow / Bank account** and marks the unused voucher label with strikethrough. During setup, **Set up currency (optional)** offers SGD only or SGD plus one code such as IDR and a proposed rate. Finance supplies and confirms the rate; no market quote is fetched. The choice is saved in B35/B36 and applied by Prepare. Direct cell editing remains supported. Claimants enter original receipt amounts; SGD voucher totals use exact-cent rounding and each recorded claim retains its original amount/currency/rate. Changing setup does not revalue earlier claims.

For optional automatic PDFs, tick **Enable Sunday exports?** in B38, set B39 to an evening hour from 18 to 23 and choose **Apply weekly export schedule**. It is off by default; hour 20 means approximately 8–9 p.m. Sunday, Singapore time. Check Schedule status B40 and, after Refresh status, Last automatic export B41. Late Sunday claims or later corrections need manual re-export. The trigger does not close the week or approve payment.

## Copies and existing installations

Start / open setup binds a copied controller to its own script before its other actions work. If copied properties contain the original installation's IDs, initialisation clears only recognised copied installation settings/results, leaving original resources intact. Same-project/inconsistent bindings stop for review. Unknown properties and unrelated worksheets are preserved. Currency guidance and options use rows 34–42; existing unrelated content there must be moved before upgrade.

These guards prevent accidental reuse; they are not a security boundary against editors who change the program. Keep finance access restricted. Independent-account installation, ownership transfer and trigger creation need their own native tests.

A standalone installation cannot become spreadsheet-bound merely by moving its project file. Updating an existing event retains its project/properties/register; connecting a different controller needs maintainer review. See the [Handover Guide](HandoverGuide.md).

## Maintainer: prepare the blank template

1. Run `npm run check`, `npm test` and `npm run bundle -- --installer`. The ignored `local/setup-workbook/` output contains Code.gs, appsscript.json and this guide as START-HERE.md; all bundle modes contain the runtime modules.
2. In a blank Google spreadsheet, use **Extensions → Apps Script** to install the full Code.gs and matching manifest in its bound project. Avoid duplicate program files. Existing scopes and Advanced Drive v2 remain; no web-app deployment is needed.
3. Reload and choose **Start / open setup**. Leave event identity and links blank; do not prepare an event in the distribution master.
4. Test a separate copy, including another intended finance IC's account, authorisation, browser submissions, payment/currency, corrections/recovery, current/past-week PDFs and actual clock-trigger delivery. Keep the distribution template blank.
5. Distribute the blank template only to the intended users after its access and acceptance are agreed. A private template's copy link does not itself grant access.

Google describes [bound scripts](https://developers.google.com/apps-script/guides/bound) and [installable triggers](https://developers.google.com/apps-script/guides/triggers/installable). The menu's simple onOpen creates menu items only; authorised actions perform resource work. Installable triggers run as their creator, including when the workbook is closed.

## Implementation and validation

`SetupWorkbook.gs` supplies menu actions, owned layouts, settings/status adapters, results and copy-binding guards. The preview.2 currency dialog requires separate installation and native acceptance. The [preview.1 validation record](live-validation.md#browser-assisted-operations-acceptance--1-december-2026) covers one-account normal operations, short-PDF signature visibility and timer configuration; it does not establish other accounts, longer layouts, real Sunday delivery or genuinely previous-week exports. See the [Developer Guide](DeveloperGuide.md) and [native checklist](form-pipeline-test.md#new-feature-native-acceptance).
