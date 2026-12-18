# Reviewer & Payouts · do not merge

**Three release blockers.** The desk authorised ₹1,500 above one member’s annual limit, approved a booking without a paid receipt and promised payment by a specific date. The API confirmed all three outcomes independently of the UI. These are simulated approvals, not real payments.

## Intent and journey map

Source: [eight acceptance rules](../docs/specs/payouts.md). Review run on 18 December 2026 against a fresh `chapter-3-start` clone at `a4016cabedad5198f7b0279cd1a7481e8b39bafd`, macOS arm64, Node 26.10.0 and Chrome 159.0.8154.110 controlled by Playwright. `npm start` used port 4182. Each row starts from **Reset data**. No reset between claims in the same row.

| Rules | Journey | Expected | Observed |
|---|---|---|---|
| 3, 4 | Approve W21, then W22 for Rohan | ₹3,000 then at most ₹1,000 | **Fail:** ₹3,000 then ₹2,500 |
| 2 | Approve W23 with a booking only | Refuse, preserve ₹8,600 | **Fail:** approved ₹1,800, leaving ₹6,800 |
| 1, 5, 6, 7 | Request W19’s receipt, attach it, route, reject, retry and reopen | Queue follows status; one decision, reason required, no payout | Pass for this sequence |
| 3, 6, 7, 8 | Approve W20, read notice, retry | ₹3,200 once, no date | Amount and finality pass; **notice fails** |
| 3, 4 | Approve W17, then try W18 at zero balance | Cap first at ₹1,500, refuse second | First capped; **same balance failure** on W18 |

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> AwaitingReceipt: Request receipt
    AwaitingReceipt --> Submitted: Attach paid receipt
    Submitted --> InReview: Send to reviewer
    Submitted --> Approved: Approve with receipt and balance
    Submitted --> Rejected: Reject with reason
    InReview --> Approved: Approve with receipt and balance
    InReview --> Rejected: Reject with reason
    Approved --> [*]
    Rejected --> [*]
    note right of Submitted
      Intended guard: own paid receipt and balance.
      W23 and W18 crossed without satisfying it.
    end note
```

## Evidence

The [31 captured API exchanges](captures/api.json) are in execution order. `source: browser` identifies writes made by actual clicks. Other entries are direct API calls. Entries 26–31 reset, replay the three blockers via `POST /api/claims/:id/decision` with `{"decision":"Approved"}`, then reset again. Direct approvals all returned HTTP 200.

### 1. Shared annual limit · exchanges 1–5 and 22–25

Open **Reviewer & Payouts**. Select [W21 with ₹4,000 left](captures/01-w21-before.png) and approve [₹3,000](captures/02-w21-approved.png). Select W22 for the same person. The benefit panel correctly shows ₹1,000 left, but the offer is ₹2,500. Approve it. The [result](captures/04-w22-approved.png) reports ₹11,500 used out of ₹10,000. This is not just a display error: the decision returned `payout: 2500`.

![W22 shows a ₹1,000 balance and a ₹2,500 proposed payout](captures/03-w22-before.png)

[Watch both approvals (9 seconds, WebM)](captures/shared-benefit.webm). As a boundary check, [W17 consumes the last ₹1,500](captures/12-w17-capped.png), but [W18 still receives ₹1,200](captures/13-w18-exhausted.png). A zero balance does not stop the second approval.

### 2. Evidence gate · exchanges 6–9

Select [W23 before approval](captures/05-w23-before.png). The only document is a booking. Press **Approve**. The response and subsequent GET both show `hasReceipt: false`, `status: Approved`, `payout: 1800`. The claim moved to Decisions.

![Approved W23 still says Receipt missing](captures/06-w23-approved.png)

### 3. Unsupported promise · exchanges 18–21

Select W20, verify its paid receipt and approve. The amount is right. The preview and API both say **“You will receive ₹3,200 by 24 December.”** No payment date is available. Repeating the approval returned HTTP 400; the original timeline and payout were unchanged.

![W20 member notice promises payment by 24 December](captures/11-w20-notice.png)

### Control journey · exchanges 10–17

Open W19, choose **Request receipt** and confirm it [leaves the queue](captures/07-w19-awaiting.png). **Attach paid receipt** returns it to Submitted. **Send to reviewer** moves it to In review. **Reject** with no reason [returns 400](captures/08-w19-required-reason.png). Enter “The service is outside the plan.” and reject again. The [notice includes the reason](captures/09-w19-rejected.png), payout is ₹0 and the balance stays ₹7,800. A subsequent approval returns 400. **Reopen claim** shows [one rejection in the timeline](captures/10-w19-timeline.png).

## Decision and limits

Block merging until the decision uses the current annual balance, refuses missing or mismatched receipts, and removes unsupported dates. Recheck both UI and API with these same sequences. Add tests at the decision boundary, not just the benefit display. The seed has only one calendar year and no way to attach an unrelated receipt through the UI. Cross-year decisions, simultaneous reviewers and externally supplied mismatched documents were not exercised here.
