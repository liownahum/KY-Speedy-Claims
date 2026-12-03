# Quick start for a finance IC

Use this checklist with the [Finance User Guide](UserGuide.md), which is the main reference. The 0.4.0-preview.1 features require the matching reviewed program in your copy; updating a guide or blank template does not update an existing event.

## Finance entry and receipt packs

After installing the matching build, use **KY Claims → Add claim for someone** for a real claimant email and the current Singapore entry week. One digital receipt is required. Use **Prepare receipt print pack** to choose one recorded week, review receipt handling and preview every page. Original A4 pages stay at 100%; photos use an adjustable 80 mm width. Physical originals use shared 80 × 120 mm attachment spaces and their backup images are excluded. Follow the [full instructions and limits](FinanceEntryAndReceipts.md). These new actions still need native Google acceptance.

## Before you copy

Have the prepared **blank setup template**, your operating Google account, a unique event code, the event title and category list ready. Decide whether to collect congregation and whether purchases may use one alternate currency. For foreign amounts, finance supplies the rate as **SGD for 1 alternate unit**; for example, MYR with 0.30 means MYR 50 becomes SGD 15.00.

Make a separate test event with fictional details and sample receipts before collecting real claims. Start the actual event from another fresh blank-template copy. Sample submissions consume receipt numbers even if later cancelled.

## Prepare and activate

1. Make your own copy of the blank template in desktop Google Sheets. Use the account that will operate the event.
2. Choose **KY Claims → Start / open setup**. KY Claims is a top menu beside Help, not a bottom worksheet tab. Complete Google's permission review and rerun the action if requested.
3. In **KY Setup**, fill the blue event cells. Event code/title become fixed after preparation. Choose **KY Claims → Set up currency (optional)**: **No** for SGD only, or **Yes** to enter one alternate code such as **IDR** and your proposed finance rate as **SGD for 1 alternate unit**. Review and confirm the draft in B35/B36. Cancel keeps previous values; skipping this step with a blank alternate code defaults to SGD only.
4. In **KY Categories**, enter names and unique single letters from row 6. Leave the list blank only for an event without categories.
5. Choose **KY Claims → 1. Prepare event / apply settings** to apply the draft currency choice and other settings. Success means the event links appear and the next step asks you to check the form. If interrupted, fix the message and run Prepare again in this same copy; keep existing resources.
6. Open **Form editor**. Add exactly one **Receipt** file-upload question: Required, maximum one file, Image/PDF, suitable size limit. Set email collection to **Verified**, allow repeat responses and check responder access. Check the generated Payment method, Currency and category choices.
7. Tick the two manual-check boxes in KY Setup after checking those settings. Choose **KY Claims → 2. Activate form**. Success means Stage shows **Accepting submissions**.
8. Open **Claimant form** and check the title, questions and access. Share this respondent link with the [Claimant Guide](ClaimantGuide.md); keep finance links restricted.

## Before the first finance submission

For a new release, complete the [rollout test plan](RolloutTestPlan.md) in a separate synthetic event and record results in a private copy of the [results checklist](RolloutTestResults.md).

- Choose **Refresh status**, then check Claims and resolve incomplete submissions.
- Export with **Export current-week PDFs** or **Export another week’s PDFs**. Open every result and inspect every page, including the second-last line, total and signatures.
- In the separate test event, confirm payment-method strikethrough, foreign conversion, correction/recovery and PDF retention before relying on those features. The historical Google tests do not validate this new build.
- If you want Sunday automation, set **Enable Sunday exports?** in B38 and the Singapore hour in B39, then choose **Apply weekly export schedule**. The default hour 20 means approximately 8–9 p.m. Late Sunday claims need a later manual export.

For problems, use the [Recovery Guide](RecoveryGuide.md). Before another person takes over, use the [Handover Guide](HandoverGuide.md). Independent setup by another finance IC is part of the remaining [native acceptance checklist](form-pipeline-test.md#new-feature-native-acceptance).
