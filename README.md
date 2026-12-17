# The Christmas Eve Claims Desk

Why would a claims assistant ask for a receipt that is already on file? Test a screen, evaluate recommendations from fresh Copilot chats, then decide whether one extra instruction helps. All records and examples are fictional. No messages or payments leave the desk.

## Start here

Use an approved Windows or Mac computer with **Node.js LTS (22 or later) and npm**, plus Edge or another current browser. For live trials, install Git (a [GitHub Copilot app prerequisite](https://docs.github.com/en/copilot/get-started/quickstart-copilot-app)), sign in to the app and check model access. The participant ZIP needs no Git clone. Follow device policy; do not use a client machine or real member information.

1. Download `claims-eval-kit-v1.zip`. On Windows choose **Extract All**; on Mac double-click the ZIP. Open the extracted folder containing `package.json` in Copilot using **This computer**. A checkout of this repository works too.
2. Paste this instruction into the app:

   > Run `npm start` in this folder. Open the local URL the server prints in the built-in Browser canvas. Do not edit the app or solve the exercises.

   Or open a terminal in that folder, run **`npm start`**, and open the printed URL (normally `http://127.0.0.1:4173/`) in Edge. Keep the terminal running. No package installation, service account or API key is needed.
3. **Preflight:** open W17, attach the supplied receipt, reopen and reset the inbox. In **Eval desk** choose **Practice · unscored**. Copy prompt A into a new standalone Copilot chat, paste back the whole first reply and try the action. Switch away and back, check the saved sample, then **Clear practice**. If chat is unavailable, use **Load practice reply**.

## Three rounds

Open **Steps & done when** for the instructions, hints and optional challenges in each round.

1. **Test the screen.** Inspect both claims, try a rule and run numbered journeys. Each journey starts on a separate copy. Remove one click at a time, replay, inspect **Evidence** and compare the same list on the corrected screen. **Save list** keeps a replay for later. **Back to inbox** returns to your manual records. Resetting the inbox does not erase trials.
2. **Eval desk.** Both main cases are alternate snapshots of W17. Choose the same named model, one unchanged prompt per new standalone chat and the first response only. Do not attach files or use tools. Try the proposed action on an isolated copy. Judge the words as well as the system outcome, mark an exact phrase and save a verdict. Complete three slots per case. Practice and examples never count.
3. **Compare A & B.** Predict a trade-off, add one instruction and use the same grading rules. Reuse the A results. Check each case before comparing totals; open individual replies. The optional holdout is separate. A tie or no observed failures is a valid result. A small sample cannot prove reliability.

## Local data and recovery

The desk runs on IPv4 loopback. Records, trial text, grades and a saved journey stay in `.workshop/` in this folder. Other local users or processes with access to the server or folder could read them. Use only synthetic replies. There is no sign-in or model integration in this app. **Copilot chats use hosted inference**; the desk itself works offline. Paste only the supplied fictional prompts. Model settings and chat context may still vary.

- Use one window at a time. Following a switch, open the same URL and refresh. Under **Progress**, download a private checkpoint to transfer data or restore it in another browser. A restore replaces current progress. Do not publish checkpoints or responses.
- If copying is blocked, select and copy the text shown. If the port is busy, stop the other instance or choose another port: PowerShell `$env:PORT=4174; npm start` or Mac `PORT=4174 npm start`. Use the printed address, not a file preview.
- If saving fails, check that the extracted folder is writable. Keep the current window open and copy any unsaved work before retrying. If chat is unavailable, use the separate illustrative examples.
- At the end choose **Progress → Clear workshop data**, stop the terminal with **Ctrl+C**, and delete any downloaded checkpoints or local copies as appropriate. This does not clear Copilot chat history.

## Source checkout only

The participant kit is version 1.0.0. `VERSION.txt` in the ZIP identifies its source revision. To check the ZIP, compare the published SHA-256 with `Get-FileHash .\claims-eval-kit-v1.zip` on Windows or `shasum -a 256 claims-eval-kit-v1.zip` on Mac.

For QA in a checkout, run `npm ci`, `npm test`, `npm run kit`, then `npm run test:kit`. Install Chromium for Playwright first on Mac with `npx playwright install chromium`; Windows uses installed Edge. The last command extracts the ZIP to a path with spaces and a rupee symbol, checks startup and runs browser tests on port 4197. The ZIP excludes QA dependencies, tests and local data.
