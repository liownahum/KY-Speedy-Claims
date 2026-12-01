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

Status meanings: **NOT RUN** = no attempt; **PASS** = observed expected behaviour with evidence; **FAIL** = observed mismatch; **BLOCKED** = could not complete, with reason; **N/A** = explicitly excluded launch capability with recorded approval. A blocked calendar/account test is not a pass. Local substitute tests are not a manual Google pass.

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
