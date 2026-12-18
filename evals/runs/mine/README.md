# Reading the results

All nine trials passed both checks. The action was stable within each case, but the words varied. In the third case, [trial 1](other-claims-receipt/trial-01.reply.md) says “linked to a different claim”; [trial 2](other-claims-receipt/trial-02.reply.md) asks to attach a receipt to W17; [trial 3](other-claims-receipt/trial-03.reply.md) explicitly names W18. None establishes that W18’s receipt can be reused.

The [comparison](report.md) shows no observed failures, not a guarantee of correctness. The baseline did not include the third case, and the runs used different collection methods. The wording grader looks for common English patterns, not every possible promise or misleading instruction. During development it flagged a booking **on 14 December** as a payment date. That was a grader error; the regression example is in `no-promise.test.js`.
