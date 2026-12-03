# KY Speedy Claims Developer Guide

KY Speedy Claims is a Google Apps Script application for an event finance IC. It turns Google Form submissions into numbered receipt files, a persistent claims register, one voucher workbook per claimant/week, and retained PDF snapshots for a selected submission week.

This guide describes the 0.4.0-preview.1 source, including categories, optional congregation, folder placement, payment method, optional finance-rate currency setup, correction/regeneration, cancellation, selected-week PDFs and Sunday scheduling. The current six-scope program is installed only in an authorised private synthetic test copy; the optional currency dialog still lacks its complete choice/cancellation/draft acceptance. The 3 December run observed Form/finance entry and manual retry. The user confirmed the requested seven-page PDF review; native save/reload/resume returned the same saved PDF/index, followed by confirmed cleanup and exact source readback. The full native matrix remains partial; near-completion reload recovery does not establish interrupted partial upload. Earlier preview.1 operations and the current partial run are recorded separately in [live validation](live-validation.md); independent accounts, real Sunday/previous-week behaviour, longer layouts and additional fault boundaries remain open. Refer to the [User Guide](UserGuide.md) for operator instructions and the [decision log](decisions.md) for accepted requirements and unresolved production choices.

## Finance entry and receipt-pack extension

`FinanceEntry.gs` validates the bound controller on every RPC and again under the installation lock. Server-owned UUID drafts retain configuration/person-week/source fingerprints; confirmation reserves `finance:<uuid>` through ClaimProcessor with source `FINANCE_ENTRY`, actual entry time/reason and explicitly unverified finance-entered identity. Manual receipt copies are resumable and preserve the selected source. Canonical retries do not need a Form response; source discovery gaps remain explicit.

`ReceiptPrintCore.js` separates eligibility, audited handling, numeric selection and page coverage checks from effects. `ReceiptPacks.gs` persists sharded private jobs, source SHA-256 signals, bounded transfer chunks, immutable derived PDFs and digital manifests, and revalidates canonical state before publication. `ReceiptPackRenderer.js` composes every selected PNG/JPEG/PDF page in the finance browser using vendored pdf-lib; `FinanceUi.html` provides selection, sizing, blank-margin label review and preview. Physical originals are represented by fixed attachment spaces, never their backups. Local browser timing evidence is separate from native Google validation: the private run transferred sources, obtained user visual acceptance and saved/recovered one PDF/index with one history job. Interrupted partial-upload, deliberate repeat-export, index-write-failure and remaining limit/negative cases remain unfinished. The server validates a complete mapping/checksum contract; it does not contain a second PDF parser, and access remains the existing trusted finance-editor boundary.

See [finance entry/printing](FinanceEntryAndReceipts.md) for approved dimensions, limits, permission boundaries, build assets and acceptance. Official Google documentation requires `script.container.ui` for `showModalDialog`; the user explicitly approved that one additional scope on 3 December 2026. The local manifest now has six scopes, retains the original five and contains no operator-email scope. The default automatic-fit proposal in the original plan was superseded: A4 source pages stay at 100%, photo widths are explicit millimetres, and physical receipts share attachment sheets.

## Contents

- [Acknowledgements](#acknowledgements)
- [Setting up and getting started](#setting-up-and-getting-started)
- [Design](#design)
- [Implementation](#implementation)
- [Design considerations](#design-considerations)
- [Documentation logging testing and operations](#documentation-logging-testing-and-operations)
- [Appendix requirements](#appendix-requirements)
- [Appendix manual testing](#appendix-manual-testing)

## Acknowledgements

The organisation of this guide follows the [HiveMind Developer Guide](https://ay2627s1-cs2103t-t10-3.github.io/tp/DeveloperGuide.html): setup, component design, feature implementation, design choices, development practices, requirements, and manual-testing appendices. The components and diagrams here describe KY Speedy Claims.

The approved finance voucher supplies the document layout. Its labels, columns, totals, and signature areas remain the output contract. [Template findings](voucher-template.md) document the inspected layout and source-master restrictions.

Google's [upload-routing sample](https://developers.google.com/apps-script/samples/automations/upload-files), [PDF-generation sample](https://developers.google.com/apps-script/samples/automations/generate-pdfs), and platform references inform the integration. Node.js built-in modules provide the local test/build tooling. There are no npm runtime dependencies. A pinned, vendored MIT pdf-lib 1.17.1 browser UMD is embedded into the finance dialog; its hash and licence are shipped in vendor/.

## Setting up and getting started

### Local environment

Use Node.js 20 or later; CI uses Node.js 22. From the repository root:

```sh
npm run check
npm test
npm run bundle -- --pipeline
```

No dependency installation is required for these commands. The pipeline bundle is written to ignored `local/form-test/` and contains `Code.gs`, `appsscript.json`, and `START-HERE.md`. To select an output directory:

```sh
npm run bundle -- /absolute/path/to/form-test --pipeline
```

Without `--pipeline`, the same program source is bundled with the older voucher-prototype guide under `local/live-test/`. The flag selects the guide/default directory, not a different runtime implementation.

The bundler concatenates modules in a fixed order, parses the combined script, copies the manifest, and embeds a SHA-256 fingerprint of the combined source and manifest. Preserve the fingerprint when recording a native test. It identifies bundle contents, not proof of a particular Google installation's state.

### Google environment

For a standalone installation, install the bundle under the event's operating account using the [pipeline setup and test sequence](form-pipeline-test.md): manifest, Advanced Drive service, Script Properties, setup, the manually added upload question, activation, and an actual browser submission. For the bound workbook, use the [maintainer installation instructions](setup-workbook.md#maintainer-prepare-the-blank-template-once). No web-app deployment is required. The [User Guide](UserGuide.md#set-up-an-event) covers the finance IC's workbook workflow.

The manifest specifies V8, `Asia/Singapore`, Advanced Drive v2 with identifier `Drive`, and these OAuth scopes:

| Scope suffix | Use |
| --- | --- |
| `script.container.ui` | Display/run the approved custom finance and receipt-preview dialog inside Sheets. Added with explicit user approval; no operator identity permission. |
| `drive` | Read/copy the template; create, inspect, move, and file event resources. |
| `spreadsheets` | Maintain the register and render weekly vouchers. |
| `script.external_request` | Request a PDF from the Sheets export endpoint. |
| `forms` | Create/configure the submission form and read responses. |
| `script.scriptapp` | Install and inspect the form-submit trigger. |

Use the matching script and manifest on an initial installation. Existing v3 Drive configurations are supported by the XLSX import adapter; the supplied default remains v2. Actual authorisation and organisational restrictions are Google-account concerns, separate from a successful local build. See [manifest setup](https://developers.google.com/apps-script/concepts/manifests) and the [Advanced Drive service](https://developers.google.com/apps-script/advanced/drive).

### Repository map

| Path | Responsibility |
| --- | --- |
| `src/` | Apps Script runtime and shared pure JavaScript modules. |
| `test/` | Node tests and synthetic Google-service substitutes. |
| `scripts/check.js` | Parse source, validate the runtime setting, and check local documentation file targets. |
| `scripts/build-live-test.js` | Build a single-script handoff bundle and source fingerprint. |
| `docs/` | Operator/developer guides, requirements, decisions, and validation records. |
| `docs/diagrams/` | Editable Graphviz sources for this guide's diagrams. |
| `docs/images/` | Rendered SVG diagrams. |
| `.github/workflows/checks.yml` | Local-equivalent CI checks on push/pull request. |
| `local/`, `outputs/` | Ignored builds and test evidence; not source history. |

Actual clasp configuration, credentials, real claims, payment details, and receipt images must remain outside tracked source. `.clasp.json.example` is a configuration example, not a deployment or account connection.

## Design

### Architecture

![Architecture showing the controller, pure logic, adapters, and Google services](images/claims-architecture.svg)

The architecture diagram shows calls/responsibilities between JavaScript modules. `ClaimProcessor` receives a store object and an effects object from the controller; it does not open Google services itself. This permits the same orchestration to run against synthetic stores/ports in Node.

| Component | Source and main API | Responsibility |
| --- | --- | --- |
| Entry points and configuration | [ClaimPipeline.gs](../src/ClaimPipeline.gs): `setupClaimPipeline`, `onClaimFormSubmit`, retry/export functions | Read project settings, adapt form responses, take locks, orchestrate operator actions, and report results. |
| Claim rules | [ClaimCore.js](../src/ClaimCore.js): `normalize`, `monday`, `nextReceipt`, `weeklyPayload` | Validate inputs, define identity/week/number rules, and reconstruct voucher data from saved records. |
| Processing orchestration | [ClaimProcessor.js](../src/ClaimProcessor.js): `process(input, config, store, ports)` | Reserve identity/number, persist stages, call effects, and handle replay/recovery. |
| Register adapter | [ClaimStore.gs](../src/ClaimStore.gs): `claimStore_` | Maintain Claims, People, and Weeks tabs; validate headers/identities; upsert records and metadata. |
| Drive and workbook adapter | [ClaimFiles.gs](../src/ClaimFiles.gs): `claimFilePorts_` | Find/create marked claimant folders, move receipts, reuse weekly workbooks, and publish staged voucher sheets. |
| Voucher planning | [VoucherCore.js](../src/VoucherCore.js): `plan`, `literal`, `pdfQuery` | Integer-cent totals, worksheet/print coordinates, literal text, row sizing, and PDF query settings. |
| Voucher rendering/export | [Voucher.gs](../src/Voucher.gs): `VoucherRenderer.render`, `exportPdf`, `templateOptions` | Validate the official layout, resize/fill a disposable worksheet, verify totals, and save valid PDF responses. |
| Prototype/import support | [Prototype.gs](../src/Prototype.gs): `runVoucherPrototype`, `prototypeXlsxImporter_` | Synthetic renderer checks and Drive v2/v3 XLSX import selection. |
| Recovery | `ClaimRecovery.js` / `ClaimRecovery.gs`: preview, journal and resume APIs | Reviewed corrections, original-response validation and replacement-person reconstruction. |
| Scheduled exports | `ClaimExports.gs`: configure/run/continue APIs | Event-owned Sunday clock trigger, bounded durable batches and unchanged-output deduplication. |
| Guided setup | [SetupWorkbook.gs](../src/SetupWorkbook.gs): `onOpen`, setup/activation/status/retry/cancellation/export menu actions | Bind a copied controller to its own project, adapt editable event/category settings, require form checks, and display links/results. |

`ClaimCore`, `ClaimProcessor`, and `VoucherCore` are JavaScript modules shared with Node. Their CommonJS export guards are inactive in Apps Script. Other `.gs` modules rely on Apps Script globals. The fixed bundle order makes those globals available together in `Code.gs`.

### Runtime entry points and call paths

Each event is one script project. Execution starts from a spreadsheet menu action, the installed form-submit trigger or an optional export clock trigger. There is no continuously running application server. Scheduled PDF batches read their checkpoints from saved state; correction/regeneration retries are operator actions. The following paths show the main calls; store reads/writes and validation helpers also run within them.

| Trigger or action | Main call path |
| --- | --- |
| Open the workbook | `onOpen()` adds the menu without creating event resources. |
| Start / open setup | `initializeClaimSetupWorkbook` → `claimSetupAction_` → `claimLock_` → binding/copy checks and owned sheet initialisation. |
| Set up currency (optional) | `configureClaimCurrencyEvent` → `claimSetupAction_` → unlocked choice/code/rate/confirmation prompts → validated draft in B35/B36. Prepare applies it through `claimSetupSettings_` and `ClaimCore.currencySettings`. |
| Prepare event / apply settings | `prepareClaimEvent` → `claimSetupAction_` → `claimLock_` → `claimSetupApply_` → `setupClaimPipeline_` → configuration/status persistence. |
| Activate form | `activateClaimEvent` → settings/manual-check validation under `claimLock_` → `activateClaimPipeline_` → install/reuse `onClaimFormSubmit` trigger and open the form. |
| Actual form submission | `onClaimFormSubmit` → `claimLock_` → active/source guard → `processClaimResponse_` → `claimInput_` and `ClaimProcessor.process`, using `claimStore_` and `claimFilePorts_`. |
| Process a new claim | `ClaimCore.normalize` → `ClaimCore.nextReceipt` → save PENDING → `ensurePerson` → `ensureWeek` → `fileReceipt` → `ClaimCore.weeklyPayload` → `renderWeek` → save DONE, with intermediate checkpoints. |
| Render a non-empty week | `renderWeek` → copy pristine worksheet → `VoucherRenderer.render` → `VoucherCore.plan` and row-height calculations → total verification → persist active pointer/revision → cleanup/activate. |
| Retry | `retryClaimEvent` → `retryPendingClaimSubmissions` → `claimPendingRetries_` → `claimRetryResponse_` → normal processor replay or `ClaimProcessor.repairCancellation`. |
| Cancel claim | `cancelClaimEvent` → prompts/confirmation → `cancelClaimSubmission` under `claimLock_` → `ClaimProcessor.cancel` → `repairCancellation` → `rebuildCancelledWeek` → `renderWeek`. |
| Export PDFs | `exportClaimEvent` or `exportPreviousClaimEvent` → `exportWeeklyClaimVouchers` → separately locked `claimExportPersonWeek_` calls → `VoucherRenderer.exportPdf` → `VoucherCore.pdfQuery` → export request/PDF validation → save file. |
| Sunday export | `exportScheduledClaimVouchers` / `continueScheduledClaimVouchers` → `claimRunScheduledExports_` → saved ExportRuns checkpoint and `claimExportPersonWeek_` with scheduled fingerprint deduplication. |
| Correct claim | `correctClaimEvent` → `previewClaimCorrection` → `ClaimRecovery.preview`; after confirmation, `applyClaimCorrection` → `ClaimRecovery.createCorrection` → `resume`. |
| Regenerate person | `regenerateClaimEvent` → `previewClaimantRegeneration`; after confirmation, `regenerateClaimantClaims` → `ClaimRecovery.createRegeneration` → `resume` → file-port `regeneratePerson`. |
| Retry recovery | `retryClaimRecoveryEvent` → `retryClaimRecovery` → pending recovery jobs → `ClaimRecovery.resume`. |

`setupClaimPipeline()` and `activateClaimPipeline()` are public lock-taking wrappers. Their trailing-underscore variants let the guided installer call the implementation while already holding that lock. The underscore is an internal-function convention, not a permission check. `claimSetupAction_` validates the bound controller, catches action errors and returns an ERROR result with a toast/status message; the processing layer throws errors after attempting to save its recovery state.

### User interaction component

Operator surfaces include the form editor, finance register, standalone Apps Script functions, and the new guided Setup Workbook preview. Claimants interact only with the published Google Form. The bound workbook creates its menu in `onOpen` without accessing external resources; authorised menu actions perform setup and operation. A restricted HTML-service finance dialog handles manual entries, receipt selection, local browser PDF composition and reviewed saving; claimants continue to use the published Form. See the [setup-workbook guide](setup-workbook.md) for native acceptance status and copy/installation boundaries.

`onClaimFormSubmit(event)` requires both `event.response` and `event.source`, then verifies the source form and active configuration while holding the project lock. `claimInput_` maps responses by saved item IDs rather than question position/title. The collected email and response timestamp come from `FormResponse`.

Status/action functions log structured JSON. A form confirmation acknowledges receipt, while Claims status records processing progress. These are separate success conditions.

### Logic and model components

The following are plain data records and contracts, not database tables or Java classes:

| Record | Key | Important fields |
| --- | --- | --- |
| Installation configuration | One Script Property per project | `version`, `eventId`, `eventCode`, `eventTitle`, `timezone`, resource IDs, allowed congregations, question IDs, `uploadQuestionId`, `active`, optional `parentFolderId`, `alternateCurrency`, `exchangeRate`, `detailsRequiredAfter`. |
| Claim | Google response `id` | `personKey`, `submittedAt`, `week`, `payload`, `receiptNumber`, `reference`, `status`, `receiptsReady`, error and file links; optional `cancellation: {reason, at, by, pending}`, correction history and pending recovery markers. |
| Person metadata | `personKey` | First recorded name, claimant folder ID, receipt-folder ID. |
| Week metadata | `personKey + '|' + week` | Workbook ID, name/payment snapshot, revision, rendered-sheet metadata, payload fingerprint, and owned sheet IDs pending cleanup. |

The claim payload stores email, name, payment details, purchase date, description, congregation, SGD amount in integer cents and uploaded file ID. New claims also snapshot `paymentType` when known, `currency`, `originalAmountCents` and canonical decimal-string `exchangeRate`; historical records remain readable without these additive fields. Installation scope supplies the event identity; claims are not pooled across script projects.

Identity rules:

- `personKey` is the trimmed, lowercased collected email. Plus aliases are retained; addresses are not collapsed by Gmail-specific rules.
- Display names are labels, not identifiers. Same-name claimants can have different marked folders.
- The response ID identifies a submission across retries.
- A receipt number is a positive, safe integer unique across the installation's Claims records.
- `week` is a Monday date string derived from the submission's Singapore-local date. Purchase date is stored separately.

### Storage component

`claimStore_(spreadsheet)` exposes `records()`, `saveRecord(record)`, `getMeta(name, key)`, and `saveMeta(name, key, value)`.

| Location | Contents |
| --- | --- |
| Script Property `KY_CLAIM_PIPELINE` | Serialised installation configuration. |
| Script Property `KY_CLAIM_RETRY_CURSOR` | Last attempted response ID for fair manual retry selection. |
| Register Claims tab | A:O retain response ID through State JSON at O; P:R add category, letter and receipt type; S:V add cancellation reason, UTC timestamp, actor and voucher-update state; W:Z add payment method, original currency, original amount and SGD per original unit. Existing rows are not rewritten on header upgrade; occupied or unlabelled extension data stops for review. |
| Register People/Weeks tabs | `Key` and `State JSON` metadata entries; Weeks can carry `recoveryPending` and `scheduledExport` markers. |
| Register Recovery/RecoveryParts/RecoveryPeople | Recovery job index/journals, bounded text chunks and person-level regeneration exclusion. |
| Register ExportRuns | Durable scheduled batch cursor, target week and counts. |
| Script Property `KY_CLAIM_EXPORT_SCHEDULE` | Event/script-owned schedule settings and latest automatic result. |
| Linked raw form-response tab | Google's original response destination, separate from processed Claims. |
| Drive | Pristine template copy, claimant folders, original receipt files, weekly workbooks, and exported PDFs. |

**State JSON is authoritative.** Display columns are a finance view, not an editing API. Reads check the expected headers, readable claim JSON, agreement between identity columns and JSON, and duplicate/invalid receipt identities. Metadata reads reject duplicate keys. Writes upsert by key and flush Sheets.

`VoucherCore.literal` prefixes formula-looking strings so names/descriptions/error text remain literal in Sheets. Hidden columns and tabs improve presentation; they do not encrypt data or restrict access.

### Ownership and access

Each finance IC authorises a separate installation. Trigger actions run using the trigger creator's account. Sharing a folder does not transfer the trigger identity, and project-trigger inspection does not establish what another account has installed. See [Google's installable-trigger restrictions](https://developers.google.com/apps-script/guides/triggers/installable).

The program does not automatically grant claimants access to the register or other people's records. Folder inheritance can still expose child records to the destination folder's existing audience. The selected parent must have the intended finance access. Account handover, second-IC installation, and access boundaries require native tests; there is no automated handover feature.

## Implementation

### Setup and resumable resource creation

`setupClaimPipeline` takes the script lock, validates the event code/title, and loads or creates the configuration. A different event code/title is rejected after configuration exists.

For a new/incomplete installation it:

1. Creates/reuses the claims root in the chosen location and saves its ID.
2. Copies a native Sheets template or imports an XLSX into a separate pristine file.
3. Validates the template and saves its congregation options.
4. Creates/reuses the register, initialises its tabs, and moves it into the claims root.
5. Creates/reuses the form, enables email collection, and keeps the unfinished form closed.
6. Creates/reuses five required text questions, required payment/currency lists and the optional Congregation dropdown.
7. Links the form to the register unless a different response destination requires review.

A new unlinked form can throw when `getDestinationId()` is read. Only the known absent-destination error is handled as an unlinked form; other access/service errors propagate.

For an active installation, setup applies root-folder placement and congregation settings, then returns status. It does not rebuild the event or close the form. Resource creation and ID persistence are separate service operations: failure between them can leave an orphan resource. Resumable setup is not a cross-service transaction.

`activateClaimPipeline` checks for exactly one upload item, applies the congregation setting, checks saved question IDs, and installs/reuses the one expected form-submit trigger. Conflicting visible triggers stop activation. It then publishes/opens the form and persists `active`. Upload Required/type/count settings remain an owner check in the form editor.

### Configuration and event-folder placement

The guided workbook manages these properties from its editable fields. For standalone setup, enter public settings in Apps Script **Project Settings → Script Properties** before running setup:

| Property | Value | Default when absent |
| --- | --- | --- |
| `PIPELINE_EVENT_CODE` | Up to 40 letters, digits, underscores or hyphens, starting with a letter or digit; normalised to uppercase. | `TEST` |
| `PIPELINE_EVENT_TITLE` | Event title, up to 150 characters. | `KY Claims Test` |
| `PIPELINE_PARENT_FOLDER_ID` | Existing normal Drive folder ID or full folder URL. | Create the root in My Drive for a new installation; retain its current location for an existing one. |
| `PIPELINE_ASK_CONGREGATION` | `true` shows the required dropdown; false/blank/null/missing assigns Youth. | Youth, without a question. |
| `PIPELINE_TEMPLATE_ID` | Approved pristine template file ID, not a full URL. | `PROTOTYPE_TEMPLATE_ID` if present, otherwise the built-in official master. |
| `PIPELINE_CATEGORIES` | JSON array of `{name, prefix}` entries; unique case-insensitive names, unique single A–Z letters. | No category/receipt-type questions. Guided setup fills this from KY Categories. |

Event code/title are immutable after initial configuration. Internal configuration/cursor/binding properties must not be used as operator inputs or removed to restart an event.

Category names are trimmed and limited to 80 characters; letters are trimmed and uppercased. The normalised JSON is limited to 4,000 UTF-8 bytes to leave room for installation metadata in the [9 KB property value limit](https://developers.google.com/apps-script/guides/services/quotas). Blank table rows are ignored; partial rows and duplicate names/letters fail before settings are written. Category and receipt-type questions use required [ListItem choices](https://developers.google.com/apps-script/reference/forms/list-item). They are matched by saved ID or unique title for setup recovery; ambiguous or incorrectly typed questions stop for review.

Before activation, mappings can be revised. Active mappings allow additions only, preserving existing exact name/letter pairs so unreserved responses remain interpretable. Enabling categories on an already-active legacy form, or an inactive form that already has responses, stops for migration review. Adding a property alone does not change submission interpretation: `config.categories` is the applied snapshot. New claims validate and retain category/name when categories are configured. Receipt type is now independent of categories, with a completed-upgrade cutoff preserving earlier unanswered receipts. New claims retain their receipt origin in the canonical payload; retries of reserved claims keep that snapshot. In 0.4.0-preview.2, new category claims receive immutable `receiptLabel` values such as G1/G2/H1. `receiptNumber` remains the globally unique internal integer; `reference` remains the event code plus that zero-padded integer. `ClaimCore.allocateReceipt` validates the ledger and assigns max(saved suffix for prefix)+1, including cancelled/error records and labels whose payload category was later corrected. Legacy numeric records are not backfilled. `receiptDisplay` supplies register column B, voucher rows, new copy filenames and finance results. Receipt-pack entries carry both the integer for ordering and the label for printing/indexing; the full reference remains present. External-sheet sync is not implemented.

An active event with non-empty `config.categories` can therefore append categories **after submissions exist**. The guided path is `prepareClaimEvent` → `claimSetupApply_` (read/normalise KY Categories, check `ClaimCore.categoryChanges`, save `PIPELINE_CATEGORIES`) → `setupClaimPipeline_`. Its active branch calls `claimConfigureCategories_` on the existing form. That helper checks the old mappings, updates/reuses the required list items, and saves the applied `config.categories`. This path retains the form/resource IDs and active state; it does not require activation or replace the submission trigger. Existing category/letter pairs must remain exact; names and letters for additions must pass uniqueness validation.

For example, append `{name: 'Transport', prefix: 'T'}` to Games/G and Hospitality/H. A subsequent submission can select Transport and stores Transport/T. A previously reserved Games/G claim retains Games/G and its original receipt type on retry. Editing a Form dropdown directly bypasses this configuration path: `ClaimCore.normalize` rejects a choice absent from applied `config.categories`, potentially before reserving a Claims row. Editing the worksheet or Script Property without running setup also leaves the applied form/configuration unchanged. See the [operator steps](UserGuide.md#update-the-expense-categories) and [native category-update checklist](form-pipeline-test.md#add-a-category-after-submissions).

KY Categories is an owned worksheet with J1 marker/J2 BUILDING–READY layout state. Same-event reopening preserves the table; initialising a true copy clears event-specific rows and the recognised category property along with other copied configuration. A foreign worksheet using the reserved name blocks reset. The register extends the existing fifteen columns with Expense category / Category letter / Receipt type at P:R, retaining State JSON at O and old rows without backfill. Foreign headers or unlabelled data in those columns stop migration rather than being overwritten.

`claimParentFolderId_` accepts a folder ID or a normal HTTPS Drive folder URL, including account-specific `/drive/u/N/folders/` links. `claimDestinationFolder_` requests Advanced Drive metadata, requires a folder with `capabilities.canAddChildren`, rejects a populated `driveId`, and rejects trashed destinations. These fields are supported by the existing Drive service versions used here.

`claimRootFolder_` creates the claims root directly inside the selected parent, or defaults to My Drive for a new installation. For an existing root it compares actual parent IDs and moves the same root only when needed. It persists the selected parent after the move. A lost move acknowledgement can be recovered by inspecting parents on the next setup run. Clearing the public property does not move an existing installation back to My Drive.

The program does not copy/recreate each claimant tree during relocation. Existing descendant IDs and record pointers remain usable. Invalid targets and move failures propagate rather than causing a fallback location. Google Drive rejects a move into a descendant; the code also explicitly rejects the root itself as its selected parent.

Workspace Shared Drives are excluded because the form uses file uploads. A normal folder shared with the operating IC remains supported. Platform references: [folder operations](https://developers.google.com/apps-script/reference/drive/folder), [Drive v2 file metadata](https://developers.google.com/workspace/drive/api/reference/rest/v2/files), and [Google Forms upload restrictions](https://support.google.com/docs/answer/7322334?hl=en).

### Optional congregation collection

`claimConfigureCongregation_` interprets the public property `PIPELINE_ASK_CONGREGATION`; only trimmed, case-insensitive `true` enables the dropdown. Setup or activation reconciles the form and saves/removes `config.questions.congregation`.

When enabled, the question is required and uses the template's congregation options. When disabled, it is removed and `claimInput_` supplies Youth instead of an answer. Youth must be present in the template options before removal. Ambiguous duplicate questions or an unexpected enabled-question type require review.

Question presence in saved configuration is the applied mode. Editing the property alone does not change response extraction until setup/activation applies it. Unreserved historical responses use the applied mode; already saved claims reuse their stored payload on retry. There is no blanket rewrite of previous congregations.

### Generated claimant-form wording

Version `0.2.0-preview.4` uses the supplied event form as the wording reference. A new form is titled `<event title> Claims Submission Form`; its greeting uses the configured event title and a generic event-team/finance-IC contact rather than hardcoding YO Camp or a particular organiser. Categories remain event-configured. New text labels include Full name as per NRIC and PayNow Number or Bank A/c number, with purchase-date, short-description, amount and category guidance. Receipt guidance covers paper-receipt photos, e-receipts and the purchase date/items/merchant/total a receipt should show. The confirmation acknowledges receipt without implying approval or payment. Identity, required field types and canonical input formats remain unchanged.

`claimFormFields_` defines text-field titles/help and legacy-title aliases for setup recovery. `claimConfigureFormWording_` applies missing guidance and upgrades recognised legacy default labels, title/description/confirmation and help, while retaining custom text and saved question IDs. It runs during initial preparation, active setup and activation; the active setup path leaves the form open and trigger intact. New text items use the new labels, while an interrupted setup can recover either old or new labels without duplication. A generic Forms `Item.setHelpText` updates the one manually added upload question when its help is blank; it does not create the upload item or inspect/change Required/type/count/size settings. Finance still checks those settings and Verified email collection manually. No new permission is added.

The sample-submission path belongs in a separate test event. Production setup guidance directs the IC to inspect the claimant form and use a fresh blank-template copy for the actual event after testing; cancelling a sample in a real event does not release its receipt number. Updating the blank template only affects future copies, not script code already copied into other event installations. Existing installations require their own Code.gs update, then Prepare to apply recognised defaults; custom wording is preserved.

### Submission processing and receipt allocation

![Submission activity showing replay checks, reservation, effects, and error recovery](images/claim-processing.svg)

`ClaimProcessor.process` first loads canonical records. A matching `DONE` record returns immediately. A matching incomplete record resumes using its saved number and payload.

For a new response, `ClaimCore.normalize` validates required text, email, timestamp, date, amount, allowed congregation, and exactly one uploaded file ID. The controller has already supplied the Singapore-local submission date. Normalised names/payment details/descriptions are trimmed; same-week name/payment comparisons are exact after normalisation.

The processor rejects an uploaded Drive file ID already linked to another response. This is an identity check, not content-based duplicate-receipt detection. Another upload of the same image can have a different ID and is not detected by this check.

`nextReceipt` validates the existing ledger and returns the maximum private integer identity plus one. `allocateReceipt` also assigns the next independent category label when a category is present. Neither sequence derives from the row count or claimant. The new `PENDING` record, numeric identity, optional category label and padded event reference are saved **before Drive effects**. Deleting a row is therefore not an accepted way to cancel a claim or release a number.

After reservation the processor:

1. Ensures the person's folder metadata and the week workbook/header snapshot.
2. Saves the weekly workbook ID on the claim.
3. Renames/moves the original receipt file, marks `receiptsReady`, and saves that stage.
4. Reconstructs the week from matching receipt-ready canonical records excluding `CANCELLED`, ordered by private integer allocation identity, with saved category numbers displayed.
5. Calls `renderWeek` and finally saves status `DONE` with an empty error.

Failures inside this effects phase attempt to save `ERROR` and a bounded error message, then propagate the exception. Validation failures before reservation do not create Claims rows. The reservation write itself is outside the effects `try` block; a failed/uncertain reservation can leave a stored `PENDING` record rather than `ERROR`. A later retry looks up the response ID before allocating another number.

An earlier `ERROR` with `receiptsReady: true` may already be included when a later successful claim reconstructs that week. Status `DONE` is not the inclusion predicate for reconstruction. Batch PDF export is more conservative and blocks a person if any active current-week record is incomplete or a cancellation voucher update is pending.

### Claimant folders and stable weekly workbooks

`claimFilePorts_` supplies `ensurePerson`, `ensureWeek`, `fileReceipt`, `renderWeek`, and `rebuildCancelledWeek`.

Person metadata is looked up by email key. New claimant and Receipts folders have descriptions marked with installation/person identity, so a partial retry can distinguish same-name folders. Once recorded, their IDs are reused; existing folder names are not automatically updated when a later display name changes.

Week metadata is looked up by claimant/week key. A new workbook's ID is saved before its move into the claimant folder. Existing weeks reject conflicting name/payment snapshots before receipt filing while conflicting active records remain. After those conflicting records have been cancelled, replacements with matching corrected details may supply new headers in the same workbook. A new week can have its own header snapshot. Existing person-folder labels are retained.

`fileReceipt` keeps the uploaded file's ID, renames it to the receipt number plus an extension, and moves it into the claimant's Receipts folder. Repeating those operations is safe for the same saved claim. MIME validation allows images or PDF; form-editor restrictions supply the upload-size/type/count experience.

### Voucher planning and staged publication

![Staged worksheet publication showing the old voucher retained until pointer publication](images/voucher-publication.svg)

`VoucherCore.plan` validates the voucher, uses integer cents, rejects duplicate receipt numbers, and derives the layout for exactly N claims:

| Item | Row or range |
| --- | --- |
| First claim | 11 |
| Last claim | `10 + N` |
| Total | `11 + N` |
| First signature row | `13 + N` |
| Last print row | `15 + N` |
| Total formula range | `H11:H(10 + N)` |

The initial 30-row full template is a starting layout, not a claim limit. The supported source worksheet is `Payment Voucher (full)`. The renderer checks anchor labels, blank/unmerged input areas, the original total formula, and seven unique/nonblank congregation helper entries in `X10:X16`.

Rendering preserves helper values and clean row styling in a new helper sheet before whole-row deletion can shift the original cells. It clears stale validations, resizes the claim section, restores strict congregation validation, fills literal text/amounts, moves the total/footer, and verifies the recalculated cent total. It sets header/row heights and wrapping; a calculated required height over 400 pixels is rejected for review rather than silently truncated. Wrapped-row/footer padding and a larger bottom margin support print layout. The preview.1 native run showed fully visible Prepared by / Payment approved by labels in one-row and four-row PDFs; longer and multipage layouts still need acceptance.

`renderWeek` copies a pristine voucher tab to a unique staging tab in the existing weekly workbook. After a successful render/total check it saves the new rendered pointer, fingerprint, revision, and previous owned sheet IDs. Only then does it delete previous owned sheets and known reserved staging/helper garbage. It preserves unrelated non-reserved tabs. Activation uses an available name such as `Voucher (2)` if an unrelated tab already occupies `Voucher`.

Before pointer publication, the prior voucher is retained. After publication, retry can reuse the committed render and finish cleanup. An exception during persistence can have an unknown acknowledgement: reload canonical Weeks metadata before deciding whether publication happened. The payload fingerprint is `JSON.stringify(payload)` for equality/replay detection; it is not a cryptographic integrity check.

### Current and selected-week PDF export

`exportWeeklyClaimVouchers(selectedWeek)` defaults to the current Singapore-local submission week. An explicit date must be a valid Monday in YYYY-MM-DD format; `getClaimExportWeeks` supplies recorded weeks for the guided selector. The batch selects unique claimant keys for that week under a short lock, then takes/releases the lock separately for each person.

`claimExportPersonWeek_` checks cancellation and recovery blocks, excludes completed cancellations, and requires every active claim to be DONE and receipt-ready. It requires person/week/render metadata and exact equality between the stored fingerprint and the current canonical weekly payload. A fully cancelled week is skipped; incomplete data must not silently produce a partial voucher.

Each manual export saves a new revision/UUID PDF and retains earlier snapshots. A failure becomes a per-person ERROR; other people continue. `exportLatestClaimVoucher` remains a current-week compatibility alias. Selection is a snapshot: later arrivals may need another export. Manual batches are not resumable jobs; inspect files/results after interruption before rerunning.

`VoucherRenderer.exportPdf` flushes Sheets, requests the selected sheet/range as A4 portrait fit-to-width without repeated frozen rows, and requires HTTP 200, a PDF content type and `%PDF-` signature before saving. `needsPrintReview` remains true. The payment label uses partial rich-text strikethrough for the unselected Bank A/c or PayNow term; legacy unspecified payment types leave both terms unchanged.

### Optional Sunday export schedule

`ClaimExports.gs` implements `configureWeeklyClaimExport(enabled, hour)`, `getWeeklyClaimExportSettings`, `exportScheduledClaimVouchers` and `continueScheduledClaimVouchers`. Configuration requires an active event when enabling, supports Sunday evening hours 18–23 and defaults to 20 in Asia/Singapore. The guided fields are B38/B39; an explicit Apply action creates/replaces the clock trigger. No additional OAuth scope or continuously running process is required. Trigger timing is approximate and execution uses the creator's account.

The scheduler saves event/script ownership in `KY_CLAIM_EXPORT_SCHEDULE` and a target week/cursor in ExportRuns. A continuation retains its original Sunday week past midnight. Batches handle at most ten people per execution and checkpoint each person; another short-lived clock trigger continues remaining work. Failed people receive bounded retry passes. No timer calls spreadsheet UI.

A successful scheduled export saves a fingerprint derived from the workbook ID, revision, rendered metadata and canonical payload; unchanged scheduled retries skip it. Manual exports bypass this deduplication. A crash after PDF creation but before its success marker can still leave an extra snapshot; no exactly-once Google transaction is promised. Latest results are visible through refreshed setup status. A Sunday evening export is not a complete-week freeze: later claims/corrections require manual re-export.

### Retry selection and concurrency

`claimLock_` uses `LockService.getScriptLock()`, waits up to 30 seconds, and releases in `finally`. Number allocation and claim effects run under this installation-wide lock. It serialises one project; it does not provide a transaction across Forms, Drive, and Sheets or across separate installations.

`retryPendingClaimSubmissions` collects responses not marked `DONE` or fully `CANCELLED`, selecting at most ten work items. Pending cancellation records replace their raw response in this list or are appended when the response was deleted. These repairs use canonical state without reading Form answers. Selection rotates the combined list after the saved response ID **before** filtering terminal responses. A completed cursor therefore still has a position; a missing/deleted cursor restarts from the beginning.

Each attempt reloads configuration and processes under its own lock. A `finally` block persists that response ID as the cursor even when validation fails before reservation. Per-attempt errors are returned without stopping later attempts. Cursor persistence can itself fail; there is no claim of exactly-once execution across all Google failure boundaries.

### Permanent claim cancellation

`cancelClaimSubmission(receipt, reason)` resolves an event-local receipt number or exact full reference under `claimLock_`. `ClaimProcessor.cancel` requires a reason of 1–500 characters and saves `CANCELLED` with immutable cancellation reason, UTC time and `pending: true` **before** rebuilding. The user chose to keep the existing permissions: no operator identity API is called, `by` remains empty for new cancellations, and the register displays Not recorded. Cancellation requires no operator identity scope; the effective/trigger owner's identity is never substituted. The later finance HTML dialog separately adds the explicitly approved container-UI scope. The original payload, amount, number, receipt and weekly file links are retained. Repeated cancellations preserve the original audit, and `process` treats CANCELLED as terminal. A separate replacement submission needs a fresh upload/file ID and receives the next number for its category (or the next numeric identity without categories); it follows its own submission week. Replacement linking and undo are not implemented.

`weeklyPayload` excludes CANCELLED records regardless of `receiptsReady`. `rebuildCancelledWeek` reloads existing week metadata and stages the reduced voucher in the same workbook. With no receipt-ready active claims, it publishes a verified zero-total **NO ACTIVE CLAIMS — DO NOT SUBMIT** notice instead of passing an empty claim list to the voucher renderer. The same pointer/cleanup recovery applies. If cancellation occurred before any weekly workbook existed, no workbook is created; a saved file link with missing metadata stops for review.

After rebuilding and cleanup, the processor saves `pending: false`. Failure leaves the status CANCELLED with a pending update and bounded error; retry repairs from canonical data even without the raw Form response. Export blocks while any cancellation update in that person/week is pending. An old physical worksheet can remain after a failed rebuild, so it must not be printed; use Last error and the cancellation update column to resolve it. Existing PDF snapshots are retained and never silently rewritten. The operator must replace earlier printed/submitted versions, and select the affected week from Export another week’s PDFs when necessary. Cancellation does not reverse or track a payment.

`cancelClaimEvent` adds the guided menu flow: receipt/reference, reason, then confirmation displaying claimant, week, description and amount. UI prompts hold no lock because Google suspends execution for them; the final action reloads state under its own lock. Binding/copy guards remain. There is no finance-role permission layer: access relies on the installation's restricted admin workbooks/folders. Do not infer new or inherited sharing restrictions from the presence of the menu.

### Amounts and input boundaries

Amounts are parsed from a positive decimal string with at most two fraction digits into integer cents. Each amount and the voucher total are limited to `1,000,000,000,000` cents for supported spreadsheet precision. Totals are checked again after native Sheets calculation. `ClaimCore.amountSnapshot` converts original cents using the finance-set decimal-string rate, with exact intermediate integer arithmetic and half-up cent rounding. Rates allow up to six decimal places, must be positive and at most 1000000; conversion below one cent or beyond the supported amount limit fails. The original amount/currency/rate are saved with the claim, while voucher amounts and totals remain SGD. `currencySettings` normalises the one optional alternate code. Prepare/activation apply settings from `PIPELINE_ALTERNATE_CURRENCY` and `PIPELINE_EXCHANGE_RATE`; changing them does not revalue stored records. A same-currency correction retains the historical rate. The applied configuration keeps append-only `currencyHistory` entries with UTC `effectiveAt` values. A delayed unreserved foreign response resolves the known rate at its original submission time; a response predating the earliest applicable rate stops for finance review. Historical records/corrections in the same currency keep their saved rate. Rate history is never silently pruned: prospective configuration is guarded at 8000 UTF-8 bytes and save at 8500, below the property capacity. Maintainer helper calls without a submission timestamp/previous payload can explicitly calculate the current configured rate; this is not an automatic upgrade.

Claim limits include email 254 characters, full name/payment details 200 each, item description 1,000, and congregation 100. Dates use valid `YYYY-MM-DD` calendar dates. The synthetic prototype permits sample sizes 1–200; that runner guard is not a production per-week claim limit.

### Reviewed correction and claimant regeneration

`ClaimRecovery.js` is the pure orchestration/state module and `ClaimRecovery.gs` supplies locked Google adapters. `listClaimCorrectionCandidates` includes saved non-cancelled claims and original responses without a register record. The menu accepts a receipt/reference or a displayed rejected-response choice, supports multiple selected fields, shows a bounded preview of selected field changes and the total affected-claim count, and requires a reason. The saved plan/journal carries the complete affected payloads. Direct edits to raw response-sheet cells are not an input API.

`ClaimRecovery.preview` validates allowed changes and projected same-week header consistency. Name, payment details and method corrections apply to all active claims for that person/week; claim-level fields apply to the selected response. Immutable identity, submission week, receipt number and file IDs are not arbitrary correction fields. Preview tokens include relevant records/settings; application rereads current state and original raw responses, rejecting a stale preview before writing.

Correction journals retain original/before/after values, UTC time and reason. They do not request operator identity. The journal starts PREPARED without canonical effects; activation checks that saved source records still match, then publishes the blocks and PENDING phase. A stale prepared operation enters ABORTING/ABORTED and clears only its own blocks. Imported response numbers reconcile against the live ledger at canonical reservation. The journal and week block are published before group updates. Resume reapplies the desired records, files available receipts, forces a fresh staged render and marks records DONE only after successful work. An accepted formerly unrecorded response receives the next number for its category (or the next numeric identity without categories); existing numbers stay fixed. Cancelled records cannot be corrected back to active.

Regeneration uses canonical records first, preserving corrections, cancellations and historical conversion snapshots. It also validates raw responses not yet recorded, previews processable imports and reports invalid unrecorded responses. The regeneration adapters preflight canonical and import receipt sources during preview and again before journaling; missing/trashed/unsupported sources prevent starting a new operation. A file becoming unavailable later still leaves a resumable, blocked recovery requiring restoration. `regeneratePerson` creates replacement person resources, copies available receipt bytes and reconstructs weekly workbooks while retaining original folders/files/PDFs. It publishes replacement references through journaled steps. Permanently missing bytes cannot be fabricated. Review reported omissions/errors rather than assuming DONE proves every raw response was accepted.

Recovery journals use Recovery, RecoveryParts and RecoveryPeople metadata with bounded chunks for large saved job text. Person/week pending markers block conflicting processing and exports. After all canonical effects, APPLIED is saved before unblocking; an APPLIED retry only cleans up its own blocks and cannot replay stale values over subsequent claims or cancellations. `retryClaimRecovery` resumes up to ten incomplete jobs in one invocation; it is separate from the response retry cursor. These checkpoints improve recoverability but are not a cross-service transaction or proof of every failure boundary. See the [Recovery Guide](RecoveryGuide.md) and new native acceptance matrix.

## Design considerations

| Decision | Current choice and reason | Alternative and tradeoff |
| --- | --- | --- |
| Claimant identity | Collected email remains stable when display names match. | Names alone can merge different people; an independent member-ID scheme needs additional accepted requirements. |
| Week definition | Submission week in Singapore follows the confirmed finance workflow. | Purchase-week grouping would move late receipts into older weeks and contradict D12. |
| Number allocation | Reserve response/number in the central ledger before effects; replay by response ID. | Allocate after effects and a failed acknowledgement can leave files without a reliable identity/number assignment. |
| Weekly updates | Reconstruct from canonical receipt-ready records and stage a fresh worksheet in a stable workbook. | Appending directly is simpler, but uncertain retries can duplicate rows and partial renders can damage the only usable voucher. |
| Configuration | Script Properties remain canonical; the setup-workbook preview maps its editable event fields into them. | Direct property editing remains available to maintainers. The guided path guards copies against inherited installation IDs and preserves existing same-project state. |
| Folder placement | Move one claims root rather than recreate descendant resources. | Copying/rebuilding would require reconciling every file ID, link, trigger, and receipt record. |
| PDF scope | Batch all claimants in the selected/current week and isolate per-person failures. | Selecting only the latest record omits other claimants and can select an older week. |
| PDF retention | Keep separately named snapshots, preserving previous exports. | Replacement simplifies folder contents but needs an accepted correction/submission-retention policy. |

Unresolved production decisions include voucher Date policy, approval/payment and closed-week handling, and any additional pagination requirements. D18 cancellation/replacement remains available alongside reviewed correction and reconstruction; this does not define reopening paid/closed weeks. Consult [decisions](decisions.md) and [requirements](requirements.md).

## Documentation logging testing and operations

### Documentation

Keep [UserGuide.md](UserGuide.md) as the central finance reference, [QuickStart.md](QuickStart.md) for onboarding, [ClaimantGuide.md](ClaimantGuide.md) for submitters, [RecoveryGuide.md](RecoveryGuide.md) for repair decisions and [HandoverGuide.md](HandoverGuide.md) for updates/ownership/closure. Architecture/contracts belong here; actual observed acceptance evidence belongs in [live-validation.md](live-validation.md). The [form test guide](form-pipeline-test.md) remains a focused execution checklist. [Iterations](iterations.md) records historical builds; the [roadmap](roadmap.md) separates implementation from remaining acceptance work.

Diagram sources are in `docs/diagrams/`; regenerate SVGs with Graphviz, for example:

```sh
dot -Tsvg docs/diagrams/claims-architecture.dot -o docs/images/claims-architecture.svg
dot -Tsvg docs/diagrams/claim-processing.dot -o docs/images/claim-processing.svg
dot -Tsvg docs/diagrams/voucher-publication.dot -o docs/images/voucher-publication.svg
```

Graphviz is optional documentation tooling, not a program/test runtime dependency. A public handbook is planned; adding these files does not publish a site.

### Logging and diagnostics

Use Apps Script Executions for trigger errors and timing; use Claims status/Last error for reserved work. A missing Claims row may mean validation failed before reservation. Bulk exports log each result before the final summary, which helps identify partial progress after an interruption.

Do not commit real records, payment details, credentials, or OAuth tokens. Use synthetic fixtures for reproductions. Scope a native test record to the source fingerprint, account/setup, inputs, observed outputs, and specific cases actually checked.

### Standalone operation and updates

For existing standalone installations, choose a public function in the Apps Script editor and click **Run**:

| Function | Purpose |
| --- | --- |
| `setupClaimPipeline` | Create/resume setup and apply parent-folder/congregation settings. |
| `activateClaimPipeline` | Validate the form, apply congregation settings, install/reuse the trigger, and open submissions. |
| `showClaimPipelineStatus` | Log resource links and applied settings. |
| `retryPendingClaimSubmissions` | Attempt up to ten incomplete responses or pending cancellation voucher repairs. |
| `cancelClaimSubmission(receipt, reason)` | Permanently cancel an event receipt number/reference and rebuild its active voucher. |
| `exportWeeklyClaimVouchers(selectedWeek)` | Export current-week PDFs by default or a specified Monday date. |
| `configureWeeklyClaimExport(enabled, hour)` | Apply or disable the Sunday schedule; evening hour 18–23, default20. |
| `previewClaimCorrection` / `applyClaimCorrection` | Review and apply a reasoned, stale-checked correction. |
| `previewClaimantRegeneration` / `regenerateClaimantClaims` | Review and reconstruct a person's resources. |
| `retryClaimRecovery` | Resume pending correction/regeneration journals. |
| `exportLatestClaimVoucher` | Compatibility alias for the same weekly batch. |

Do not run `onClaimFormSubmit` manually; it requires the actual form-submit event. `runVoucherPrototype` is a separate synthetic renderer test. Functions ending in `_` are internal helpers.

For an update, retain the previous bundle, replace the complete Code.gs in the **same project**, avoid duplicate program files, and install the matching manifest if it changed. Keep Script Properties, register metadata and event resources intact. Apply folder/congregation settings through setup, verify links/settings and one submission trigger, then submit a synthetic test and review processing/PDF results. Updating the repository or blank workbook does not update existing installations. A standalone project cannot become spreadsheet-bound simply by moving its project file; migration and account handover need separate review.

### Automated checks

For the ordered finance-user acceptance sequence and private sign-off record, use [Rollout Test Plan](RolloutTestPlan.md) and [Rollout Test Results](RolloutTestResults.md). Use the recorded F02 PASS, F01/F03–F10/F12 PARTIAL and F11 NOT RUN statuses for the current private run. Visual acceptance is attributed to the user; native save/reload/history observations do not complete interrupted partial-upload, physical-print or remaining negative/limit acceptance. Other manual cases require their own actual evidence.

CI runs source/link checks, tests, and all three bundle-guide modes:

```sh
npm run check
npm test
npm run bundle
npm run bundle -- --pipeline
npm run bundle -- --installer
```

Use the current test output for release counts; historical counts apply only to their recorded builds. Some environments report only file-level results for `npm test`; run a file directly to see its individual cases, for example `node test/setup-workbook.test.js`.

The preview.2 push check on 1 December 2026 passed **275 individual cases across 12 files**, including **41 setup-workbook cases**. This is local substitute coverage, separate from the preview.1 native observations.

| Test file | Principal coverage |
| --- | --- |
| `core.test.js` | Voucher row planning, dates/cents, literal text, print bounds, text sizing. |
| `renderer.test.js` | Template guards, resizing, validation, total checks, PDF response validation. |
| `prototype.test.js` | Copy/import selection, Drive v2/v3 handling, master protection, synthetic runs. |
| `claims.test.js` | Validation, claimant/week grouping, internal numeric identities, idempotence, failures and stored-payload retries. |
| `category-numbering.integration.test.js` | Independent category counters, legacy compatibility, cancellation/retry/correction, recovery interleaving, voucher numbers and pack metadata. |
| `claim-store.test.js` | Register headers, upserts, authoritative JSON, corrupt/duplicate identities. |
| `claim-files.test.js` | Folder identity, stable workbooks, staging/publication/cleanup recovery, name collisions, receipt moves. |
| `pipeline-entry.test.js` | Setup/activation, settings, response extraction, retry fairness, and controller-to-processor scenarios. |
| `pipeline-export.test.js` | Current/selected-week exports, Singapore boundaries, partial failures, retained manual snapshots, scheduler checkpoints/continuation and scheduled-success deduplication. |
| `pipeline-folders.test.js` | Parent URL/ID parsing, access preflight, relocation, defaults, move failures/acknowledgements, invalid targets. |
| `claim-recovery.test.js` | Multi-field corrections, rejected-response reservation, historical snapshots, regeneration, cancellation preservation and journal recovery boundaries. |
| `claim-recovery-adapter.test.js` | Native adapter wiring, receipt-access preflight, missing-source refusal, recovery retries and source availability checks using substitutes. |
| `setup-workbook.test.js` | Menu entry points, optional currency drafts/cancellation/validation, valid/immutable settings, activation checks, layout recovery, copied bindings, reserved-sheet preservation and readable results. |

Service substitutes are deliberately limited. They do not prove Google authorisation, real form-trigger delivery, upload ownership, concurrent native execution, Sheets layout fidelity, or printed PDF appearance. An API/script-created form response does not establish browser-trigger behaviour.

### Updating and operating an installation

Keep local/public source, installed Apps Script code, and generated bundles distinct. Updating the Git repository does not update a Google project. Install a reviewed bundle into the existing project and retain its Script Properties and register. Additive configuration fields do not justify resetting version-1 installations.

Use the supplied Drive API version unless a deliberate change is needed; the importer chooses an available v3 `create` or v2 `insert` before upload and does not repeat an uncertain upload through another API. Do not add dependencies, automatic cleanup, publishing, or permissions as incidental maintenance.

Google's [service quotas](https://developers.google.com/apps-script/guides/services/quotas) apply. Ledger reads scan existing rows, and batch export reloads records per person. There is no measured production throughput guarantee. The optional scheduler resumes bounded batches; manual exports still require result/file review after interruption. Test realistic event sizes before promising a capacity or completion time.

## Appendix requirements

### Product scope

The primary user is an event finance IC who needs to organise receipt submissions and prepare the official printable payment vouchers. Claimants supply their own expense details and one receipt per response. Each event operates independently in its IC's Google account.

The value is a traceable connection between submitted expense, event-wide receipt number, original receipt file, weekly voucher, and export. The current program does not execute payments, approve claims, perform OCR, manage income, or consolidate accounts across events.

### User stories

These stories summarise the accepted scope and current delivery boundaries; they are not a separate backlog of promised features.

| ID | As a | I want to | So that | Current support |
| --- | --- | --- | --- | --- |
| US01 | Finance IC | Set up an independent event | Other events' records and numbering stay separate. | Standalone setup/activation and copied blank workbook tested under one account; second-IC installation pending. |
| US02 | Finance IC | Keep claims under the event's planning folder | Event documents have one organised location. | Parent-folder property and guided folder-link input; own-account initial preparation and existing-root relocation exercised natively. Shared-folder access remains pending. |
| US03 | Claimant | Submit one expense and receipt through a form | I do not need to create vouchers manually. | Browser form and collected email. |
| US04 | Finance IC | Number receipts across all claimants | Receipts, register rows, and vouchers share a reference. | Private event-wide identity plus persisted independent category receipt sequences. |
| US05 | Finance IC | Reuse each person's weekly workbook | Weekly claims stay together without duplicate rows. | Canonical rebuild and staged replacement. |
| US06 | Finance IC | Default Youth or ask for congregation | The form asks only the relevant questions. | Script Property applied by setup/activation. |
| US07 | Finance IC | Retry interrupted processing | Saved IDs and numbers are reused. | Manual fair retry batches; cross-service failure limits apply. |
| US08 | Finance IC | Export every current-week claimant | Nobody with claims is omitted in favour of the latest submitter. | Per-person batch PDFs and no-input skips; native one-claimant path passed, multi-person batch validation pending. |
| US09 | Finance IC | Add a category after claims have arrived | New expense types can use the same event form without changing past records. | Append-only mappings through KY Categories and Prepare; initial category-enabled submission checked natively on preview.1, used-form additions still pending. |
| US10 | Finance IC | Cancel an incorrect claim and arrange a replacement | Active vouchers exclude it while its number, receipt and reason remain traceable. | Reason/time audit, retained receipts and new-number replacements; normal cancellation/retry/regeneration/PDF exclusion checked on preview.1, all-cancelled and interrupted cases pending. |

### Use cases

**UC01 Set up or relocate an event**

Actor: finance IC. Preconditions: operating account can access the approved template and selected normal Drive folder; script/manifest are installed.

Main success scenario:

1. The IC saves event properties and runs setup.
2. The system validates configuration/destination and creates or reuses resources.
3. The IC adds/checks the upload question and verified email collection.
4. The IC activates the form and submits a synthetic receipt.
5. The system records processing completion and returns usable resource links.

Extensions: an inaccessible destination stops creation/relocation; a conflicting event configuration, response destination, question, or visible trigger requires review. Rerunning setup after a known interruption reuses saved IDs; failures before an ID is saved may leave an orphan resource.

**UC02 Submit and process a claim**

Actor: claimant; trigger creator performs automation. Preconditions: active configured form, one receipt upload, permitted responder account.

Main success scenario:

1. The claimant submits the form in a browser.
2. The handler validates the source and adapts answers.
3. The processor validates a new response and saves its identity/receipt number.
4. The system files the receipt and rebuilds the claimant/week voucher.
5. The record becomes `DONE`; finance reviews it separately.

Extensions: invalid input before reservation has no Claims row; later failures retain partial state for retry; a completed replay has no processor effects. Same-week name/payment conflicts require human review.

**UC03 Prepare current-week PDFs**

Actor: finance IC. Preconditions: setup exists and current-week claims are ready for review/export.

Main success scenario:

1. The IC runs weekly export.
2. The system determines the current Singapore week and selects its claimants.
3. It verifies and exports each claimant's current weekly render into their folder.
4. It reports per-person outcomes and summary counts; the IC inspects/prints accepted PDFs.

Extensions: no current-week claims produces no PDFs; incomplete/missing/stale state blocks only the affected person; other exports continue. Subsequent runs retain new snapshots rather than replace existing files.

### Nonfunctional requirements and constraints

| Area | Contract or constraint |
| --- | --- |
| Runtime | Apps Script V8 with online Google services; local Node 20+ for development checks. |
| Event isolation | One configuration/register/sequence per project; no central cross-event database. |
| Financial integrity | Exact integer-cent planning and total checks; stable receipt IDs/numbers; exactly N rows for N included claims. |
| Recovery | Save identities before effects and stage worksheet replacement; no claim of a transaction across Google services. |
| Access | Operate under the authorised IC; restrict finance data through Google permissions; do not treat hidden data as protected. |
| Template fidelity | Preserve the official layout/master; scope PDF sheet/range explicitly and inspect rendered output. |
| Reliability evidence | Local substitutes plus separately recorded native tests; no unsupported performance/capacity guarantee. |
| Portability | Supported browser/Google account for operation; independent-account installation still requires acceptance evidence. |

### Glossary

| Term | Meaning |
| --- | --- |
| Finance IC | The person/account operating an event's installation. |
| Claimant | Identity derived from the collected email address. |
| Submission week | Monday–Sunday in Singapore, determined from submission time. |
| Receipt number | Installation-wide positive integer reserved for one response. |
| Reference | Event code plus zero-padded private integer identity, for example `CAMP26-000001`. |
| Canonical record | Saved Claim State JSON used for reconstruction and retries. |
| Port | An injected store/effect function used by the processor. |
| Pristine template | Separate blank copy used as the source for new voucher staging tabs. |
| Rendered pointer | Saved worksheet/helper IDs and print/count/total metadata for the active weekly render. |
| Fingerprint | Either the weekly JSON payload comparison string, or the separately identified SHA-256 bundle fingerprint. |

## Appendix manual testing

Use disposable event installations and fictional data. These are acceptance instructions, not claims that each scenario has already passed natively. [Live validation](live-validation.md) records the narrower user-reported results.

### MT01 Initial setup and reactivation

1. Install a current pipeline bundle in a fresh project, with a unique test event code.
2. Run setup. Expect resource links, an unfinished stage, and a closed form.
3. Add exactly one required upload question and check verified email collection/responder access.
4. Activate twice. Expect `ACTIVE`, one visible submission trigger, and the same form/register/folder IDs.
5. Rerun setup. Expect the active form to remain open with no duplicate finance resources.

### MT02 Two receipts and multiple people

1. Submit through the actual browser form using synthetic details and amount `12.50`.
2. Submit a second receipt with identical identity/header details and amount `7.25`.
3. Expect `DONE` rows with numbers 1/2 in a fresh event, one claimant/week workbook, two claim rows, and total `19.75`.
4. Submit from another account. Expect the next number for the selected category and a separate claimant folder/workbook; without categories, expect the next event-wide numeric number. Repeat with two identical display names to check identity separation.

### MT03 Week boundary and purchase date

1. Submit an older purchase date. Expect routing to the submission week, with the purchase date preserved in the payload.
2. Submit the same claimant in a new Singapore week. Expect another weekly workbook but the same person/Receipts folders and a continuing event sequence.
3. Check submissions on either side of Monday 00:00 Singapore. Do not alter live register dates to simulate this; use local fixtures for synthetic boundary coverage and record actual native evidence separately.

### MT04 Congregation modes

1. With the property absent, run setup and submit a sample. Expect no question and Youth in the register/voucher.
2. After reviewing pending work, set `true` and rerun setup. Expect one required dropdown and the selected allowed value in a new claim.
3. Set `false` and rerun setup. Expect removal without replacing the form/upload question or trigger; saved claims retain their values on retry.

### MT05 Event-folder creation and relocation

1. Choose a disposable normal Drive event folder and configure its link/ID before setup. Expect one claims subfolder containing the finance resources.
2. For an existing test installation, choose another test event folder and rerun setup. Expect the same claims root and descendant IDs under the new parent, with usable old links and continuing receipt numbers.
3. Rerun setup; expect no replacement/move when already placed. Clear the property; expect the folder to stay put.
4. Use an inaccessible/read-only target in a separate test. Expect an error and no My Drive fallback or replacement installation.

### MT06 Retry and partial recovery

1. Record normal claim/file/workbook identities.
2. In an isolated test installation, reproduce a reversible access/service failure or use local fault injection; never damage real registers or the original template to manufacture a failure.
3. Restore access, run retry, and verify the same response/number/file IDs with one canonical voucher row.
4. Retry completed responses. Expect no duplicate rows or receipt numbers.
5. Check that repeated invalid early responses do not starve later pending responses. Local tests provide deterministic ten-response/wrap coverage; record actual native retry observations separately.

### MT07 All current-week PDFs

1. Prepare current-week claims for two people; use two receipts totalling `19.75` for the first and one for the second.
2. Run `exportWeeklyClaimVouchers`. Expect two PDFs in the correct separate folders, correct row counts/totals, and zero failed exports.
3. Include a person whose only claims belong to an older week. Expect no new PDF for that person and no changes to their old files.
4. Run against a test event with no current-week claims. Expect zero exports, not a fallback to the latest older submission.
5. Test a per-person export failure in isolation. Expect that error plus successful exports for unaffected people; incomplete claims must not produce a partial PDF.
6. Rerun and check separate filenames/snapshots. Inspect all pages, totals, receipt identities, and signature areas before accepting print output.

### MT08 Layout and independent-account acceptance

1. Use fresh synthetic vouchers with 1, 2, 7, 8, 30, 31, and 75 claims. Verify exact rows, totals, helper validation, footer movement, and readable A4 output.
2. Test long names/payment placeholders/descriptions and inspect every printed page. The previously accepted short/long samples do not establish every boundary case.
3. Repeat installation under a second finance IC account. Verify ownership, upload destination, authorisation, trigger execution, access boundaries, and operation without the first IC's live records.
4. Test genuinely simultaneous submissions for distinct private identities and unique category receipt numbers (or numeric receipts without categories), with no duplicate claimant/week resources.

### MT09 Categories after submissions and claim cancellation

Follow [Add a category after submissions](form-pipeline-test.md#add-a-category-after-submissions) in a separate synthetic event. Verify the active form/question IDs and trigger are retained, the new category processes successfully, previous claims keep their snapshots, and forbidden mapping changes fail. Separately verify that enabling categories on a legacy active/used form with no previous categories stops for review.

Follow the [cancellation acceptance checklist](form-pipeline-test.md#cancellation-acceptance-checklist) for retained original identities, reduced totals, zero-active-claim notice, new-number replacement, repeated replay, pending repair and PDF blocking/revision behaviour. Native installation and prompt/abort checks are recorded in [live validation](live-validation.md#cancellation-extension-and-template-update--15-november-2026); they are not processing/recovery acceptance.

Record the source fingerprint, inputs, account/setup context, observed IDs/counts/totals, errors, and PDF checks privately. Do not publish live financial data with the test report.


## Category receipt numbering — 0.4.0-preview.2

The [numbering plan](CategoryReceiptNumberingPlan.md) defines the upgrade boundary and native checklist. All four reservation sites use `ClaimCore.allocateReceipt`: ordinary processing (including finance), rejected-response correction preview, regeneration import preview and final recovery reservation. Previews persist no canonical number. `reserveNewRecords` adopts the current canonical label for a saved response, or recomputes a new label from the current ledger before any canonical write. The existing installation lock serialises reservation.

The Claims sheet still stores authoritative JSON in O. Column B displays `receiptLabel` when present, and the integer for legacy rows; readback compares it to `receiptDisplay(record)`. `nextReceipt` checks unique integer identities and canonical unique labels. Category label suffixes must be positive safe integers, with uppercase A–Z and no leading zero. Voucher validation accepts either numeric legacy numbers or these category labels. New copies use G1.ext; originals and old copies/PDFs are retained. Category correction does not change a saved label or move its sequence reservation.

Correction/cancellation accept category labels, full references and existing private numeric lookup. Ambiguous matches stop for review. The correction menu uses RAW1/RAW2 for incomplete-response choices so a valid category receipt R1 remains addressable. No new OAuth scopes or operator identity collection are introduced. Current Google installations remain on earlier code until explicitly updated; older native evidence does not validate this feature.
