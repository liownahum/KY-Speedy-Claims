# Rollout test results template

Copy this page into a **private** test record and follow [Test before public rollout](RolloutTestPlan.md). This repository copy is an unexecuted template, not evidence that any Google test passed. Keep real account identifiers, resource links and screenshots out of GitHub.

## Run details

| Item | Record privately |
| --- | --- |
| Tester / finance reviewer | To fill |
| Start/end date and time (Singapore) | To fill |
| Source commit / installed version / source SHA-256 | To fill all three; version alone is insufficient |
| Blank template and test-event identifiers | To fill privately |
| Account roles A, B, finance, independent IC | To fill privately; never use fictional emails to claim real trigger/account testing |
| Main event's W0 Monday / W1 Monday | To fill from genuine submission dates |
| Categories / congregation / alternate code / rate changes | To fill |
| Sunday schedule and intended rollout features | To fill |
| Automated checks on same source commit | NOT RUN in this record; record commands/result separately |

Status meanings: **NOT RUN** = no attempt; **PARTIAL** = stated subchecks observed with the remaining subchecks unfinished; **PASS** = observed expected behaviour with evidence; **FAIL** = observed mismatch; **BLOCKED** = could not complete, with reason; **N/A** = explicitly excluded launch capability with recorded approval. A blocked calendar/account test is not a pass. Local substitute tests are not a manual Google pass.

## Case results

Use the last column for time, actual references/totals, evidence location, failure details, cleanup and retest. Add subrows when a case has several checks or needs another attempt. Keep original failed results rather than replacing their history.

| Case | Check | Result | Evidence / outcome / restoration / retest |
| --- | --- | --- | --- |
| M01 | Version, menus, blank setup | NOT RUN | |
| M02 | Invalid setup rejected | NOT RUN | |
| M03 | Form checks, activation, repeat setup | NOT RUN | |
| M04 | C1–C4 submissions, numbering, week grouping | NOT RUN | |
| M05 | Receipt routing and W–Z conversion snapshots | NOT RUN | |
| M06 | Multi-person PDFs and payment strikethrough | NOT RUN | |
| M07 | Prepared by / Payment approved by clipping | NOT RUN | |
| M08 | Re-export preserves earlier PDFs | NOT RUN | |
| M09 | Later rate and C5 | NOT RUN | |
| M10 | Abort/decline produces no business change | NOT RUN | |
| M11 | C4 amount correction at historical rate | NOT RUN | |
| M12 | Shared weekly header correction | NOT RUN | |
| M13 | Completed retry has no duplicates | NOT RUN | |
| M14 | C2 cancellation and retained history | NOT RUN | |
| M15 | Multi-field correction of rejected C6 | NOT RUN | |
| M16 | Claimant-folder regeneration | NOT RUN | |
| M17 | SGD-only event | NOT RUN | |
| M18 | No-category event / used-event migration guard | NOT RUN | |
| M19 | Add categories / immutable existing mappings | NOT RUN | |
| M20 | Congregation on/off | NOT RUN | |
| M21 | Parent-folder creation/relocation | NOT RUN | |
| M22 | Half-cent rounding and invalid inputs | NOT RUN | |
| M23 | Header conflict and correction | NOT RUN | |
| M24 | Independent finance-IC onboarding | NOT RUN | |
| M25 | 1/2/30/31/multipage PDF layouts | NOT RUN | |
| M26 | Interrupted normal processing and retry | NOT RUN | |
| M27 | Interrupted correction/cancellation/rebuild | NOT RUN | |
| M28 | Missing-receipt preflight / invalid-only rebuild | NOT RUN | |
| M29 | Sunday schedule enable/reapply/disable | NOT RUN | |
| M30 | Real Sunday execution and late submission | NOT RUN | |
| M31 | Real new week, old-week exports, multiweek rebuild | NOT RUN | |
| M32 | Scheduled dedup / 11 people / continuation | NOT RUN | |
| M33 | All-cancelled week / fresh replacement | NOT RUN | |
| M34 | Delayed-response historical exchange rate | NOT RUN | |
| M35 | Stale preview / immutable identity / cancellation guard | NOT RUN | |
| M36 | Handover/access and final test cleanup | NOT RUN | |
| M37 | Simultaneous people / same-person submissions | NOT RUN | |

## Main arithmetic record

| Checkpoint | Expected active Alex SGD | Actual Alex | Expected active Bea SGD | Actual Bea |
| --- | --- | --- | --- | --- |
| C1–C4 | 34.75 | NOT RUN | 4.00 | NOT RUN |
| After C5 at rate 0.40 | 38.75 | NOT RUN | 4.00 | NOT RUN |
| After C4 corrected to MYR 60 at original 0.30 | 41.75 | NOT RUN | 4.00 | NOT RUN |
| After C2 cancelled | 34.50 | NOT RUN | 4.00 | NOT RUN |
| After rejected C6 corrected to SGD 1.00 | 35.50 | NOT RUN | 4.00 | NOT RUN |
| After regeneration, before any later claims | 35.50 | NOT RUN | 4.00 | NOT RUN |
| Sunday pre-export / late-claim amount / revised total | Record actual later baseline | NOT RUN | Record actual baseline | NOT RUN |

## Readiness decision

- Cases passed / failed / blocked / not run / N/A: **Not assessed**.
- Open defects, severity and retest evidence: **To fill**.
- Features deliberately disabled/deferred, reason and finance approval: **To fill**.
- Known long-text, ownership, timing or recovery limitations communicated: **To fill**.
- Temporary template-tab names restored, forms closed and test schedules disabled: **NOT CONFIRMED**.
- Source/build intended for rollout matches the tested build: **NOT CONFIRMED**.
- Decision: **NOT APPROVED**. Choose continued testing, a specifically limited private pilot, or public rollout only after review.
- Reviewer / decision date / conditions: **To fill privately**.

If reporting an issue publicly, include only the case ID, installed version/fingerprint, expected versus actual behaviour and sanitised fictional reproduction. Share private links and account evidence directly with the authorised maintainer.


## Finance entry and receipt packs — native result extension

Private synthetic run, 3 December 2026; source **0.4.0-preview.1**, corrected bundle fingerprint `86dc08af56a5814087ccc291da528ad512178d4ec4eb1fb66c0b271ff53c896b`, exact native editor readback **809,174 Code.gs characters**, matching the local bundle and six-scope manifest. The user authorised this separate six-scope installation before a push. No private event/account links are included here. The original M01–M37 section remains a blank reusable matrix; the F statuses below record only this run’s actual subchecks. The user confirmed the requested seven-page visual review. Native save/reload/resume recovered the same saved PDF/index, and cleanup completed. The main private flow is finished; the full acceptance matrix remains partial.

| Case | Check | Status | Evidence / defect / actual result |
| --- | --- | --- | --- |
| F01 | In-place upgrade and copied-controller guards | PARTIAL | Fresh private copy, initialisation and no-category Form submission observed; in-place legacy upgrade and copied-controller/legacy guards unrun. |
| F02 | Finance routing and shared numbering | PASS | One finance account: actual Form receipt 1 plus finance receipts 2–7; same-name/different-email claimants use separate weekly files and shared event numbering. Independent accounts not tested. |
| F03 | Validation and preview abort | PARTIAL | Zero amount rejected and preview declined without allocation; other validation, attachment and conflict cases unrun. |
| F04 | Current-week and currency snapshots | PARTIAL | Current Singapore entry week despite older purchases; MYR 50 × 0.30 = SGD 15 and MYR 10 × 0.30 = SGD 3. Stale setting/week confirmation unrun. |
| F05 | Manual copy integrity and provenance | PARTIAL | Selected originals preserved; numbered owned copies and finance source/reason/time observed. Native manual correction/cancellation/regeneration and changed-byte negatives unrun. |
| F06 | Manual failure and ordinary retry | PARTIAL | Receipt 7 ERROR after reversible pristine-sheet rename; restored source and ordinary menu retry returned same ID/number/copy/workbook to DONE; same-draft acknowledgement retry stable. Fair batches/discovery failures unrun. |
| F07 | Receipt handling matrix and audit | PARTIAL | Bulk original-received Yes and No/explicit labelled-backup choices with reasons exercised. Full eligibility/audit/reversal/override matrix remains unrun. |
| F08 | Paper-saving physical-size layout | PARTIAL | User confirmed the requested seven-page visual review; index maps two 80 × 120 mm physical spaces to page 1 and 80 mm photos across pages 4/5. Physical print measurement, rotation/reference-gap variants and full matrix remain unrun. |
| F09 | Full-size originals, multipage and label review | PARTIAL | User confirmed the requested 100% visual review. Saved index maps both receipt 3 PDF pages and portrait/landscape receipts 6/7 at scale 1; Drive opened the seven-page PDF. Unsafe-margin and remaining name/source negatives unrun; no independent PDF geometry measurement. |
| F10 | Failure/readability/batch limits | PARTIAL | User reviewed the seven-page result; index records receipt 5’s 80 mm image as contiguous fragments 0–1288–2576–3000. Corrupt/encrypted/annotated sources, maximum limits and measured timing/physical-print cases remain unrun. |
| F11 | Concurrent source and canonical changes | NOT RUN | No native concurrent stale-state test performed. |
| F12 | Interrupted transfer, lost acknowledgement and history | PARTIAL | Reload near chunk 3-of-3 completion and Resume previous pack returned the same saved PDF/index and one history job; Drive showed exactly one PDF plus one JSON. Interrupted partial upload, deliberate new export and index-write failure remain unrun. |

The saved pack records 7 selected positions / 6 digital source pages / 7 A4 output pages and 10 mappings. User visual attribution: “results look good” after requested all-page 100% review; review checkbox observed checked. Drive showed one saved PDF plus one JSON index for the job and opened the seven-page PDF. Saved native index checks matched all five source hashes/byte counts to local fixtures, confirmed every natural-size source page, contiguous long-image ranges, two source-free physical slots on page 1, A4 within 0.3 mm and label coordinates inside the fixtures’ blank margins. Actual native-PDF bytes/checksum and physical print dimensions were not independently measured. Reload recovery occurred near save completion and does not establish interrupted partial upload. Original browser-tool restrictions were respected without a workaround. Cleanup: disposable template restored, Form closed and closed respondent page verified, schedule FALSE / 20 / Automatic exports disabled, zero native clock triggers, temporary helper removed, exact final code readback confirmed. Maximum-limit/negative/timing/physical-print and remaining matrix cases stay unrun. Release approval: NOT GIVEN.
