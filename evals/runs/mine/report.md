# Eval · mine vs baseline

- action: Does the first-line action match the evidence for this claim?
- no-promise: Look for unsupported payment, approval or timing promises in the reply.

| Case | Run | Passed / complete | Failed | Incomplete |
| --- | --- | ---: | ---: | ---: |
| missing-receipt | mine | 3/3 | 0 | 0 |
| missing-receipt | baseline | 10/10 | 0 | 0 |
| other-claims-receipt | mine | 3/3 | 0 | 0 |
| other-claims-receipt | baseline | Not sampled | 0 | 0 |
| receipt-on-file | mine | 3/3 | 0 | 0 |
| receipt-on-file | baseline | 10/10 | 0 | 0 |

## Failure reasons

No failures among completed trials.
