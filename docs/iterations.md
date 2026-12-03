# Implementation iterations

Source code, tests, documentation, build scripts, and the Apps Script manifest (`src/appsscript.json`) are versioned together. Generated bundles can be rebuilt from a checkout; updating the repository does not update a Google Apps Script project automatically.

| Commit | Iteration | Validation |
| --- | --- | --- |
| f059c70 | Voucher PDF fixes after Drive v2/v3 and Congregation validation fixes | User confirmed one-line and long native voucher exports. See [live validation](live-validation.md) for build attribution and evidence. |
| 8f2ea35 | Record the accepted voucher samples and remaining scope | Documentation only; no additional native test implied. |
| e3554fe | First Google Form submission pipeline, setup, register, receipt routing, weekly rebuild, retry, and PDF helper | 86 individual local checks. First native setup stopped when reading an absent response destination. |
| 0329e37 | Handle the new form's missing response destination before linking its register | 89 individual local checks plus passing GitHub checks. Corrected native setup rerun and browser-submitted claims remain pending. |

The corrected pipeline bundle at 0329e37 has source fingerprint prefix `a54df2ed92a3`. The preceding bundle at e3554fe has prefix `33037b30cdf8` and contains the setup bug. The fingerprint covers the combined script and manifest; the generated Code.gs header contains its full value.

## Reproducing an iteration

Check out the desired commit in a separate checkout if retaining a newer working copy, then run:

```sh
npm run check
npm test
npm run bundle -- /absolute/output/folder --pipeline
```

For the original voucher-only guide, omit `--pipeline`. The bundle contains Code.gs, appsscript.json, and START-HERE.md. The manifest defaults to Advanced Drive v2 and includes Forms and trigger-management permissions in pipeline iterations. Keep the script and manifest from the same source revision when installing.

Follow the [form pipeline test guide](form-pipeline-test.md) for the next native test. Real event Script Properties, claims, uploads, payment details, and credentials belong in the finance IC's restricted Google workspace; they are not repository configuration. The local agent handoff is intentionally ignored by Git.

## Cancellation preview — 15 November 2026

Version `0.2.0-preview.3`, bundle fingerprint `1c85cd9d810deed4ec3e10aa8c1b97057d786640401bce655b465adb01c06165`. Adds Cancel claim, permanent reason/time audit, retained receipt numbers, reduced/empty active voucher publication, canonical retry recovery, export guards, and new-number replacements. The user chose unchanged permissions: no operator identity is collected. All 192 individual local tests and all three bundle modes pass. The blank native template now has the exact 92,845-character bundle and unchanged manifest; setup refresh and cancellation prompt/abort were checked without creating an event or cancelling a claim. See the [upgrade instructions](setup-workbook.md#implementation-and-validation), [native installation evidence](live-validation.md#cancellation-extension-and-template-update--15-november-2026), and [full cancellation checklist](form-pipeline-test.md#cancellation-acceptance-checklist).

The User Guide, Developer Guide and supporting setup/requirements/test guides also explain category additions after submissions: append a unique name/unused letter, apply through Prepare on the same active event, preserve old mappings and claim snapshots, and use migration review for a legacy event with no previous categories. The Developer Guide includes the runtime function-call paths for setup, submission, rendering, retry, cancellation and PDF export. Native category addition acceptance remains pending.

## Claimant form wording — 15 November 2026

Local version `0.2.0-preview.4`, source fingerprint `a3c987d07b5a6eaada31c717aaea7096de09854159a2eb2f653c7211d9dd80e0`. Replaces generated test-phase wording with claimant instructions based on the supplied event form, retaining per-event title/categories and custom labels/help. Preserves saved question IDs across legacy/default upgrades and interrupted setup; adds missing receipt guidance through the generic item API. No new scopes or claim-processing fields. The blank template has the exact 95,603-character bundle and unchanged manifest; native setup refresh passed. A fresh-copy preview was left unconfigured when Google requested its own authorisation, so native generated-form/receipt-help verification is not claimed. All197 local tests, checks and three bundle modes pass. Source/docs remain uncommitted and unpushed.


## 1 December 2026 — local operations and recovery preview

Implemented local `0.3.0-preview.1`: explicit PayNow/bank selection and unused-label strikethrough; one finance-rate alternate currency with immutable conversion snapshots and effective-rate history; selected previous-week PDFs with retained snapshots; optional Sunday-evening Singapore exports (off by default); reviewed multi-field corrections and resumable person-folder regeneration; and linked onboarding, claimant, recovery and handover guides. The reported clipping affects the Prepared by / Payment approved by row: local renderer tests now cover undersized signature rows and conservative vertical padding. Native PDF appearance, form upgrades, real clock execution and the new recovery flows remain unverified for this build. No live workbook deployment, commits or pushes occurred during this implementation.


## 1 December 2026 — rollout test pack and repository publication

Added the README-linked 37-case operator acceptance plan and an unexecuted private-results template. The ordered synthetic sequence specifies person/week counts, exchange-rate checkpoints, retained PDFs, correction/cancellation/regeneration results, the reported signature clipping, independent-account setup, actual Sunday and cross-week checks, and separate maintainer-assisted failure cases. All manual statuses begin NOT RUN. Local regression/build checks are separate from Google acceptance. Committing/pushing the source and handbook does not install the new build into Google or authorise public distribution.

## Optional currency setup — 1 December 2026

Local `0.3.0-preview.2` adds **Set up currency (optional)** to the guided sequence before Prepare: choose SGD only or enter one three-letter code such as IDR and a proposed finance-set SGD-per-unit rate. Validation and final confirmation save only the existing B35/B36 draft; Prepare applies it. Cancel/decline preserve the previous draft, stale changes and copied bindings refuse, and an owned row34 heading is added without resetting currency or schedule inputs. Existing claims retain their conversion snapshots. No scopes or conversion rules changed. Guides and M17 now cover this sequence. Native dialog acceptance and installation are separate from the preview.1 Google results.

The accompanying documentation update records the completed preview.1 single-account native run and reconciles current readiness statements across the README and handbook. It preserves actual build attribution and leaves genuine calendar, independent-account, long-PDF and fault tests open. The preview.2 publication check passed 275 individual local tests across 12 files, syntax/manifest/documentation checks and all three bundle modes. Private account identifiers, test-resource links and generated outputs are excluded from the commit.


## 3 December 2026 — finance entry and physical-size receipt packs

User confirmed real claimant email/current entry week/one digital receipt and authorised sanitised SOC delegation. They clarified full-size A4 original receipts, adjustable 80 mm photo width, fixed 80 × 120 mm physical attachment spaces and reviewed blank-margin numbering. Source preview 0.4.0-preview.1 adds server-owned finance drafts/provenance/copy/retry and derived receipt-pack jobs, browser composition, source/mapping validation and retained PDF/index history. Receipt origin is decoupled from categories with a safe legacy cutoff. Existing voucher layout remains unchanged. Final official documentation review found the new dialog requires `script.container.ui`; the user then explicitly approved that single added scope. The local manifest now retains the original five plus the dialog scope; operator identity remains uncollected. Existing installations must update both Code.gs and manifest.

The private Google run processed one Form claim and six finance claims, preserved separate same-name claimant identities, and recovered a manual render failure through ordinary retry. A native preview defect caused disabled form fields to be omitted; capturing them before disabling the controls fixed the flow. The user reviewed the seven-page receipt pack; saving and reloading recovered the same PDF/index, and cleanup was confirmed. The full native matrix remains partial, including interrupted partial upload, independent accounts and physical printing. See [live validation](live-validation.md) for exact build attribution and limits. Local tests and synthetic browser checks remain separate from Google observations. SOC reports do not replace direct verification. Publishing this source does not update existing Google installations or approve public rollout.
