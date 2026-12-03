# Handoff plan: finance entry and A4 receipt printing

Originally prepared **3 December 2026, Asia/Singapore** as a planning handoff. The approved implementation and validation update below supersedes the original planning status. Original proposals remain historical unless subsequently agreed; implementation and private testing do not approve public rollout.

## Approved implementation update — 3 December 2026

The user has now explicitly requested local implementation and approved real claimant emails, current-week finance entry, one digital receipt, missing-original backup review and sanitised SOC delegation. They superseded the automatic-fit layout proposal: A4 original pages print at100%; backup photos use an adjustable80mm physical width side by side; original-held Hardcopy backups remain excluded and fixed80×120mm physical-attachment spaces share A4 sheets. Finance explicitly reviews blank-margin numbering on full-size pages; no safe margin blocks output. See [current workflow](FinanceEntryAndReceipts.md) and D25–D27. Original proposal text below is retained as planning history; it is not authority to shrink full-page originals. A final permission check discovered the chosen HTML-service dialog additionally requires `script.container.ui`; the user explicitly approved that one additional scope alongside the original five, without operator identity collection. The user subsequently authorised installation and native testing in a separate private synthetic Google copy before any push. That run has completed the main Form/finance entry, ordinary retry and receipt-pack save flow. The user confirmed the requested seven-page visual review at 100%; native save/reload/resume returned the same saved PDF/index, with one job in history and exactly one PDF plus one JSON output. Cleanup and final code readback were confirmed. The full acceptance matrix remains partial: that reload does not prove interrupted partial-upload recovery, and additional negative/limit, independent-account and physical-print cases remain unrun. The distribution template and official voucher master are untouched, and source publication does not authorise public rollout or further Google changes. See the [current validation record](live-validation.md#private-finance-entry-and-receipt-pack-run--3-december-2026).

## 1. User goals and priorities

1. Finance can add a claim on behalf of another person without impersonating them through the claimant form or editing the form-output spreadsheet.
2. Finance can select receipts across claimants and generate a numbered, readable, paper-saving A4 print PDF. This replaces visiting each person's folder, downloading receipts and arranging pages manually.

Receipt photos are backups when an original physical receipt exists. **Do not print that backup when finance has the physical original.** Include electronic receipts, fit multiple receipts per A4 where readable, and preserve the existing event receipt references so finance can cross-reference vouchers easily. Readability takes priority over squeezing another receipt onto a page.

Bulk historical import, OCR, payment execution and automatic physical printing are not automatically part of these two features. The earlier discussion about moving an old setup motivates the upgrade/import decision in section 4; do not lose that use case or quietly equate a new manual entry with a historical migration.

## 2. Historical repository baseline and evidence

- Canonical checkout: `/home/nahumliow/Projects/KY-Speedy-Claims`.
- Repository: <https://github.com/liownahum/KY-Speedy-Claims>; branch `main`.
- Baseline at writing: `6eb5032e045284fbe9b1e566479ac5bfccfa77ae`.
- Source version: `0.3.0-preview.2`; source/bundle fingerprint `c02e9d9a972cfc02a727b04004dcd4c34f0fa407fc499697b13c8d50dd5249e3`.
- Baseline verification: **275 individual tests across 12 files**, including 41 setup cases; source/manifest/docs checks and all three bundle modes passed. GitHub Checks run `46619391927` passed.
- At this historical baseline, the preview.2 optional currency dialog had source tests only and was not installed or natively tested. The later private 0.4.0 run does not itself complete the dialog’s individual acceptance cases. Do not mistake a GitHub push for a Google update.
- Preview.1 had a private single-account native run covering normal submissions, currency snapshots, correction, cancellation, one-week regeneration, retained manual PDFs, short-PDF signatures and schedule configuration. It did not establish real Sunday execution, genuine previous-week exports, multiple accounts, long PDFs or all failure boundaries. Neither feature existed at this original planning baseline; the implementation update above records subsequent work.

Start by reading the current local `AGENTS.md`, [README](../README.md), [decisions](decisions.md), [Developer Guide](DeveloperGuide.md), [User Guide](UserGuide.md), [Recovery Guide](RecoveryGuide.md), [Handover Guide](HandoverGuide.md) and [native validation](live-validation.md). Recheck HEAD/status before acting; this baseline can become historical. Preserve unrelated work. Keep the ignored local handoff ignored.

## 3. Existing contracts to preserve

- One independent installation/event per bound Apps Script project. Keep saved IDs, properties, files and event identity during an in-place upgrade.
- Claimant identity currently uses the actual collected email, not the display name. Names alone must not merge people. Finance-entered identity must not be represented as Google-verified respondent identity.
- Claim numbering is event-wide, starting at 1; cancelled numbers remain reserved. Cross-event reference is event code plus number. Replays/retries must not allocate again.
- Form claims use their **submission timestamp**, Monday–Sunday, Singapore time, not purchase date. Any historical/manual exception needs an explicit policy, not an accidental change to all claims.
- Money uses integer cents; one optional alternate currency has a finance-set SGD-per-unit rate and immutable original amount/rate snapshots. Never silently use today's rate for an unknown historical rate.
- Claims State JSON is authoritative. Hidden columns are not security. Raw Form Responses edits are not supported input/correction paths.
- Exactly one image/PDF receipt file is currently required per claim. One PDF can contain multiple pages. Do not silently loosen the attachment requirement for manual entries.
- Preserve the official voucher master, voucher layout, totals, signatures, correction history, cancellations and retained earlier PDFs.
- “Finance only” currently relies on restricted finance workbook/project/Drive access. The user previously deferred a separate role layer. Use this boundary for the proposed menus; do not pretend hiding a menu prevents an untrusted editor from running its backing function.
- The original baseline had five OAuth scopes. The approved implementation adds only `script.container.ui`, making six, for the Sheets finance dialog. The user’s decision not to collect operator email remains unchanged; do not add `userinfo.email`, operator identity collection, a new external receipt processor or further access without a new request/approval.
- Never place actual claims, payment details, collected account emails, private receipt images or Google test-resource links into tracked code/docs, public issues or school-model packets. Use synthetic fixtures.

## 4. Decisions to settle before dependent implementation

Ask a small batch of focused questions in the fresh chat, while progressing independent source analysis and synthetic prototypes. Do not ask the user to reconfirm existing decisions above.

| Decision | Recommended starting point | Why it matters |
| --- | --- | --- |
| Can every manually entered claimant be identified by their real email? | Require a real claimant email for the first release; it need not be a Google-login account for manual entry. | Current People/Weeks keys, header consistency and regeneration lookup depend on email. If some people have no email, design a stable manual-person ID throughout; never invent an email or key by name. |
| Do manual entries need historical weeks now? | New entry defaults to the current submission week. First determine whether the old data already belongs to this project's installation and can be upgraded in place. | A fresh claim creates a new number/current submission; it is not an import. If historical entry/import is required, preserve actual entry time separately, agree the original-date/week and FX policy, and define duplicate/old-number handling before enabling it. |
| May a physical-only manual claim omit a digital attachment? | Keep the existing one-file requirement initially; physical-original receipt status controls printing separately. | Omitting a file changes validation, retry, missing-file preflight and regeneration contracts. If required, explicitly design and test that path rather than using a dummy file. |
| How should a missing physical original be treated? | Flag for finance review. Permit a deliberately selected, labelled backup copy; do not automatically treat a printed photo as an original. | User confirmed skipping backup photos when originals are held; treatment of missing originals is a proposed default. |
| Initial print controls and scale | Automatic fit with readable sizing, explicit includes/excludes, rotate/size overrides and preview. Start with a measured bounded batch size. | Do not promise unlimited claims/pages, fixed receipts-per-page or automatic readability detection. |

UI details and module names below are implementation proposals. Existing permission decisions are not an invitation to add new permissions. A specific renderer/library must be chosen after the feasibility work in section 7.

## 5. Feature A: finance adds a claim for another person

### Workflow

1. Finance opens **KY Claims → Add claim for someone** in the restricted controller. Prefer a clear entry sheet/dialog/sidebar with a reviewed submit action over a long chain of unrelated prompts.
2. Select an existing claimant or enter the actual claimant's email and full name. Prefill known same-week payment details when appropriate; require review and preserve existing conflict checks.
3. Enter purchase date, description, original amount/currency, payment method/details, congregation if used, category if used, receipt type and one receipt attachment/Drive selection.
4. Show the intended claimant, week, original amount/rate/SGD amount, receipt and source **Finance entry** in a preview. Collect an entry reason. No claim number or Drive filing before accepted validation/confirmation.
5. Revalidate under the installation lock, reserve a stable manual submission ID and next event-wide number, then process through the same canonical claim/file/voucher pipeline.
6. Display the result/reference and any recovery instruction. A double-click, lost acknowledgement or retry of the same submission must reuse the original ID/number.

Keep actual entry time and source/reason as audit metadata. Do not collect operator identity by adding a permission. Do not fabricate a Form response or write a pretend response row. Store the claimant identity independently of the signed-in finance operator. Do not send notification emails as an incidental side effect.

### Data and integration

- Add a distinct stable source kind such as `FINANCE_ENTRY` and an operation/submission UUID. Missing source fields on legacy claims must remain readable; do not falsely mark their identity as newly verified.
- Persist an idempotency key/draft token before a retry can become a second logical submission. Confirmation must recheck stale preview data, claimant/week recovery blocks and relevant settings.
- Reuse `ClaimCore` validation, exact money/rate handling and `ClaimProcessor` reservation/effects where feasible. Add a finance adapter; do not duplicate numbering, weekly payload or cancellation logic in UI code.
- For manually selected files, preflight availability/type and ownership/routing. Prefer a saved copy into the installation rather than renaming/moving an unrelated source document; make the copy resumable and protect against attaching an already-linked receipt as a second claim.
- Additive metadata/columns need ownership/header collision guards. A:Z already have defined meanings, including State JSON at O. Do not overwrite them or migrate by clearing/rebuilding the register.
- Audit retry, correction, cancellation, PDF selection, status and whole-person regeneration for manual records. They must remain first-class claims even with no raw Form response.
- **Known gap:** `retryPendingClaimSubmissions()` enumerates Forms responses plus canonical pending cancellations. A normal manual PENDING/ERROR record would otherwise never retry. Add a source-aware canonical retry queue, maintaining fair bounded batches and saved snapshots/IDs.
- Regeneration already starts from canonical claims, but its adapters also unconditionally enumerate the configured Form. Define how a canonical-only manual rebuild behaves if a Form is unavailable; never interpret an inaccessible Form as an empty response set or silently discard possible imports. Report source-discovery gaps.
- Existing manually recorded claims must remain correctable/cancellable/regenerable after any temporary entry sheet/draft is cleared.

If historical entry is agreed, use explicit provenance and separate actual-entry/original-submission fields or a reviewed week-assignment policy. Reject unknown historical FX unless finance explicitly confirms a rate under the agreed policy; do not manufacture an old rate-history entry. Normal form timestamps and event identity/numbering must retain their existing meaning. Bulk import is a separate reviewed flow if needed.

## 6. Feature B: receipt selection and print-pack history

### Separate origin from physical possession

The existing `Hardcopy` / `E-receipt` field describes origin. Add finance-controlled handling metadata such as **Physical original received: Yes / No / Unknown**; keep any inclusion override and reason separately. Do not mutate financial claim values merely to update possession/print handling.

Recommended default selection:

| Claim/receipt state | Default print handling |
| --- | --- |
| Active, ready E-receipt | Include |
| Hardcopy, physical original received | Ineligible: exclude the backup photo; an include override cannot bypass this rule |
| Hardcopy, physical original missing/unknown | Needs review; finance may explicitly include a labelled backup |
| Legacy/unknown receipt type | Needs classification/review |
| Cancelled | Exclude |
| Selected receipt missing, inaccessible, unsupported, corrupt or claim still incomplete | Visible error/review; no silently incomplete successful pack |

File type is not receipt origin: an e-receipt can be an image and a hardcopy can be a scanned PDF. Do not infer physical possession from an upload existing.

Inclusion overrides apply only to reviewed missing/unknown originals or another otherwise eligible receipt. They cannot include a cancelled claim or a Hardcopy receipt whose physical original is recorded as received. If that possession status is wrong, finance must first correct it through the supported, auditable handling action.

**Known gap:** `claimConfigureCategories_()` and `ClaimCore.normalize()` currently create/validate/persist receipt type together with nonempty categories. Decouple receipt type for new claims from optional category collection, with a safe existing-form/record upgrade. Keep question IDs/custom wording where applicable; do not overwrite old records or force legacy blanks into Hardcopy/E-receipt. Finance must be able to review legacy/no-category records.

### Selection/export workflow

1. **KY Claims → Prepare receipt print pack**: select the event's recorded week(s), initially one week per pack, and all or selected claimants.
2. Display existing event references in ascending numeric order, claimant, receipt origin, original-received status, eligibility/reason, page count when known and prior-pack inclusion.
3. Let finance bulk-mark physical originals received and explicitly include/exclude receipts. These are supported finance actions persisted through validated code, not free-form edits to raw response/canonical cells.
4. Show unresolved items before finalisation. If finance narrows the selection, record all exclusions/reasons. A selected source failure must block finalisation or return an explicit incomplete result, never a success that quietly loses pages.
5. Generate a preview; allow practical rotation and size/layout overrides. Review every page, confirm, and save a fresh PDF plus a digital index/manifest.
6. Save each deliberate export separately; retain older packs. Retrying the same operation reuses its job/output rather than creating a second logical export. Label prior inclusion as **Included in pack…**, not **Printed**: downloading/exporting does not prove physical printing.

Store pack history in finance-owned event output resources and an owned metadata/index area. Keep payment account details out of receipt-page labels. A separate printed index page is optional; prefer a workbook/digital index to save paper.

## 7. Feature B: renderer feasibility and A4 layout

### Mandatory feasibility prototype

The current program exports voucher Sheets to PDF. It has **no receipt PDF parser, page merger, rasterizer or arbitrary receipt-page layout renderer**. Do not assume `getBlob()`, `getAs()` or a Sheets export can turn uploaded PDFs into usable receipt images or concatenate them.

Before committing to the production renderer:

1. Create synthetic image and PDF fixtures: small portrait, landscape/rotated, long receipt, high resolution, low resolution, transparent image, image with orientation metadata, single-page PDF and multipage PDF; include corrupt/encrypted/unsupported and oversized cases.
2. Verify current official Google/library documentation for the proposed runtime path. Prototype the **actual Apps Script/browser-supported execution path**, not only a local Python renderer.
3. Prove mixed image/PDF page composition, A4 sizing, full page preservation, labels and readable output. For PDFs, preserve source content quality and page order; do not print only the first page or depend on Drive thumbnails.
4. Measure realistic execution time, memory, payload and output-size limits. Choose bounded processing/resumable jobs if required. Do not hold a script lock across user previews or lengthy page rendering.
5. Select and document tooling, licensing, pinned dependencies and build integration. New libraries must fit the V8/bundle model or a justified UI adapter; do not assume Node/CommonJS/npm APIs exist in Apps Script.
6. Prefer processing within the authorised installation/controlled runtime. An external service receiving receipts or additional OAuth scopes needs explicit approval. Previously approved school-model delegation covers sanitized repository material, not actual claims or receipt bytes.

An image-only proof does not complete the PDF requirement. If the proposed runtime cannot handle required PDFs, explain the concrete limitation and present a reviewable alternative before changing scope or sending receipt content elsewhere.

### Layout contract

- A4 output, preserving receipt aspect ratio. A starting layout can use 10 mm margins, with reserved label/header/footer areas; verify dimensions in the resulting PDF.
- Pack several small receipts where readable. Do not force a fixed four-per-page grid. Wide, long, dense or multipage receipts may need their own page(s); never shrink important text into illegibility for density.
- Keep event-wide numeric receipt order across people, with gaps for excluded/cancelled receipts. Never renumber a print pack from 1 or reuse its page number as the receipt number.
- Label **every included receipt/source page/continued fragment** with full canonical event reference and claimant name, outside the source content. Include source-page/continuation numbers where needed. Retain source-page order within a multipage receipt.
- Avoid cutting a receipt across pages unless all segments are preserved, visibly continued and labelled. Prefer a larger page allocation over clipping. Automatic cropping/OCR is deferred; any later crop must be non-destructive and must not remove receipt content.
- Preserve originals, existing receipt filenames/links, historical packs and the official voucher layout. A print pack is a derived file, separate from the payment voucher.
- Page footer identifies event/week, pack revision/creation time and page X of Y. The digital index maps canonical references and source pages to output pages and lists exclusions/warnings.
- Keep an immutable pack manifest: selection, source file IDs and version/hash signals where available, page counts, rotation/scale decisions, overrides, output ID and timestamps. Revalidate after preview/before publication so a concurrent cancellation, correction, regeneration or receipt replacement does not silently produce an obsolete current pack.

## 8. Implementation map and delegation

| Area | Existing starting points | Expected work |
| --- | --- | --- |
| Finance UI and binding | `src/SetupWorkbook.gs` | Add entry/receipt selection actions and owned UI; preserve setup/copy guards and existing inputs. Consider separate UI files rather than expanding one menu module indefinitely. |
| Validation and shared processing | `src/ClaimCore.js`, `src/ClaimProcessor.js` | Source-aware normalization/provenance, stable IDs, validation/number reservation and retry-safe processing. Preserve form semantics. |
| Canonical storage | `src/ClaimStore.gs` | Additive source/handling/pack metadata, collision guards and legacy defaults. Respect cell/property size limits. |
| File effects | `src/ClaimFiles.gs` | Resumable manual attachment copies, current receipt resolution after regeneration, safe output folders. |
| Retries/recovery | `src/ClaimPipeline.gs`, `src/ClaimRecovery.js`, `src/ClaimRecovery.gs` | Canonical manual retry support, manual-source audit retention, no absent-raw-response loss and careful unavailable-source reporting. |
| Printing | New pure planner and adapter modules, names to be chosen | Eligibility/order/layout planning separated from Drive/PDF effects and UI. Existing `Voucher.gs` is for vouchers, not a receipt compositor. |
| Packaging | `scripts/build-live-test.js`, `scripts/check.js`, `src/appsscript.json`, CI | Include every new runtime module in all three bundles; pin/build any dependency. Change scopes only if separately authorised. |
| Verification/docs | `test/`, linked handbook and rollout matrix | New focused regressions, fixtures/visual QA and native acceptance; document actual results with build attribution. |

Suggested work sequence:

1. Revalidate baseline, settle section 4 decisions, define additive schema/operation contracts and run the renderer feasibility prototype.
2. Implement finance entry and source-aware retries/recovery. Independently implement receipt-handling metadata and eligibility planning after agreeing shared storage ownership.
3. Implement the proved PDF/image renderer, labelled A4 planner and synthetic visual fixtures.
4. Integrate finance selection/preview, pack history, stale-state validation and resumable export.
5. Run integrated regressions, update all affected guides/builds, and perform private synthetic Google acceptance when authorised/available. Report local/native results separately.

The user previously requested SOC/SoCLaaS and ChatGPT sub-agents for implementation work. Read the current `socagents` skill if carrying that workflow forward. Prior approval covered repository source/tests/docs to NUS SoCLaaS with credentials, Git history, private evidence, real claims/receipts, ignored/generated files excluded. Use isolated worker snapshots, non-overlapping file ownership, independent checking and coordinator acceptance; reports alone are not proof. Coordinate shared storage/processing changes before applying patches. Do not transmit this project's local private handoff or Google evidence to external workers.

## 9. Acceptance and regression plan

### Finance entry

- Add a claim for a different real claimant identity without changing the finance operator's identity or fabricating Google verification. Same name/different email remains separate; same email routes consistently across manual/form sources.
- Correct prefill/header conflicts, required fields, malformed email/date/amount, unsupported currency, zero/negative conversion, category/congregation rules and receipt-access/type validation. No allocation/effects on invalid or cancelled preview.
- Form and manual claims share the same event-wide sequence. Double-click/lost acknowledgement/retry does not duplicate a claim, file, number or voucher row. Include simultaneous form/manual submission tests.
- Inject a reversible filing/render failure; ordinary retry must discover the manual claim without a Form response and retain its number/saved rate/file links. Keep fair bounded retry behaviour.
- Correct, cancel and regenerate a manual claim; preserve provenance/reason, financial snapshots, cancellation and receipt number. Rebuild without consulting a nonexistent manual Form response; handle an unavailable configured Form explicitly.
- Verify additive upgrade/copy/reset behaviour, legacy missing fields and foreign-content guards. No fresh event or record re-entry for a supported in-place upgrade.
- If historical mode is agreed, test original-week assignment, actual entry audit time, explicit FX policy, duplicate import handling and original references separately. Do not claim an import passed from a current-week entry test.

### Receipt selection and export

- Exercise every eligibility-table row, finance overrides, audited change/reversal of original-received status, unknown legacy/no-category type and cancelled exclusions. Include overrides must not bypass a received physical original or cancellation. Form origin and file MIME must remain independent.
- Mix form/manual claims across people; verify numeric order such as 2, 10, 11, references with gaps, duplicate names, correct index mappings and no payment-account text in page labels.
- Render 1/2/several small receipts, wide/long/rotated/low-resolution images, multipage PDFs and mixed packs. Check no missing/cropped/duplicated page, covered content, unreadable shrinkage or blank-page waste.
- Render/export actual PDFs locally and inspect **every page** with the current PDF skill/tools, including A4 actual-size/100% readability; also inspect actual Google-generated output from the chosen deployed path. A planner test or local alternative renderer does not establish native rendering.
- Missing/inaccessible/encrypted/corrupt/unsupported/too-large source: clear referenced error, no false complete pack. Restore source and retry the same operation safely.
- Concurrent cancellation/correction/regeneration/source change between preview and export: reject stale state or require a fresh reviewed selection. Never overwrite older packs or originals.
- Deliberate repeat export creates another retained snapshot; retry of the same export operation does not. Pack inclusion history never becomes a false physical-print confirmation.
- Test a realistic measured batch and any interruption/checkpoint limits. Check all source pages and labels against the immutable manifest, not only the PDF's first page.

### Required project checks

```sh
npm run check
npm test
npm run bundle
npm run bundle -- --pipeline
npm run bundle -- --installer
git diff --check
```

Run meaningful new test files directly when recording individual counts; outer Node reports can show file-level counts only. Inspect packaged entry points and read back ZIP/bundle contents. Extend [Rollout Test Plan](RolloutTestPlan.md) and its [results template](RolloutTestResults.md); do not mark unrun cases PASS. Native manual entry for two typed claimant identities under one finance account tests manual routing, not cross-account Google Form delivery or independent-IC permissions.

## 10. Deliverables and completion boundary

- Implemented finance-only entry through restricted finance surfaces, shared validated processing and canonical retry/recovery support.
- Supported receipt origin/physical-original handling, reviewable selection and a labelled readable A4 PDF containing every selected image/PDF page.
- Retained originals/PDFs, safe numbering, additive migration and reviewable export history/index.
- Automated regressions, synthetic visual fixtures/QA and native checklist/results with exact build attribution; disclose any blocked runtime/account/calendar checks.
- Update README, Quick Start, User Guide, Recovery/Handover/Developer Guides, requirements/decisions where actually agreed, roadmap, iterations and build instructions. Keep recommendations distinct from approved policies.
- Provide rebuilt matching bundles and a concise agent/check/limitation report. A changed Git repository does not update installed Google projects.

The original planning request did not authorise implementation or Google deployment. Subsequent explicit instructions authorised implementation, the single dialog permission and private synthetic Google installation/testing, as recorded above. Keep repository changes local until a push is requested. Do not change distribution sharing or approve public rollout from this test. Google work remains limited to the authorised private synthetic copy, with the official master untouched.
