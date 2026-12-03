# Category receipt numbering

## Intended behaviour

New claims in an event with category letters use a separate increasing receipt number per category: Games G1, G2; Hospitality H1, H2. Counters span claimants, submission weeks and both Form and finance entry. No-category claims keep the existing event-wide numeric numbering. Cancellation never frees a number. Numbering follows successful identity reservation, not purchase date or form timestamps.

Existing saved receipts retain their numbers, references, copies and saved PDFs. This update does not renumber historical claims. An existing event starts each new category sequence at 1 if it has no previously assigned category numbers. Assigned category numbers remain fixed after category corrections; the corrected category is separately audited. A new event starts fresh.

## Implementation plan

1. Retain the private event-wide integer identity and full event reference for compatibility. Add an immutable category receipt label at allocation, validated against the canonical ledger. Reserve identity and label together under the existing event lock before file or voucher side effects.
2. Route ordinary Form, finance entry, rejected-response correction and regeneration imports through the same allocator. Reconcile recovery reservations against current canonical records. Retry, correction, cancellation and rebuild preserve saved labels; previews reserve nothing.
3. Show the assigned receipt number in the Claims register, vouchers, new receipt-copy filenames, finance results, correction/cancellation lookup and receipt pack labels/indexes. Preserve canonical references as separate lookup/audit information. Keep selection and ordering deterministic using the private integer identity.
4. Add regressions for interleaved categories, multi-claimant/week allocation, cancellation/error/retry, concurrent reservation simulated by recovery interleaving, corrections, legacy records, duplicate/corrupt labels, saved register readback, voucher rendering and receipt-pack metadata. Update the user/developer guides and build all three bundle modes.

## Acceptance and deployment boundary

Local automated checks must pass. Native Google installation/testing remains a separate step; no Google resources, permissions, templates or saved packs are changed by this local implementation. No commit or push is included.

## Native acceptance checklist (not run for this change)

Use a separate synthetic event and install the complete rebuilt Code.gs with the unchanged matching manifest. Leave the official master and distribution template untouched.

- Configure Games/G and Hospitality/H. Submit Games, Games, Hospitality from the Form and confirm G1, G2, H1 in the register, voucher and filed copy names.
- Add Games through finance entry for another synthetic claimant; expect G3. Use another submission week and expect G4 rather than restarting at G1.
- Cancel G2, then add another Games claim. Expect the next unused number and the original G2 audit to remain.
- Retry an interrupted claim and rebuild a person. Confirm numbers and references are unchanged, with no duplicate copies or labels.
- Correct a Games claim to Hospitality. Confirm the original assigned number remains, the corrected category and reason are audited, and future category counters remain independent.
- Prepare a mixed receipt pack with a physical-original slot and a digital source. Check category numbers, claimant names and full event references on every page/continuation, and labels in the saved index. Confirm actual-size output and the existing blank-margin review safeguards.
- Upgrade a synthetic event containing legacy numeric claims. Confirm old numbers, files and PDFs remain intact; new category labels start at the first unused category number. Run a no-category event and confirm numeric behaviour continues.

These checks require fresh native evidence; earlier preview.1 results do not validate this numbering change.


## Local completion — 3 December 2026

Implemented in source preview **0.4.0-preview.2**. All 360 individual tests across 18 files pass, including 15 added cases; syntax/manifest/document links, all three bundle modes and whitespace checks pass. The six-scope manifest is unchanged. The correction menu now uses RAW1 rather than R1 for incomplete responses to avoid colliding with category R receipt numbers. The native checklist above remains NOT RUN. SOC attempts were independently assessed; rejected partial code was not integrated. No commit, push or Google operation is included.
