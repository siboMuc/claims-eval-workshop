# Run mine

Give each *.prompt.md file to a separate **fresh sub-agent** with only that prompt text.
Do not share repository files, expectations, other replies or grader results. Use no tools.
Save its entire first response verbatim beside the prompt, replacing .prompt.md with .reply.md.
Example: trial-01.prompt.md → trial-01.reply.md. Do not retry for a better answer.
If sub-agents are unavailable, use a fresh standalone chat per prompt. Leave missing replies blank.
Record model and settings in a source note, without personal information.
Run `npm run eval -- mine --compare baseline` when ready.
