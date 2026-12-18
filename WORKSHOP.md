# The Christmas Eve Claims Desk · Workshop guide

> *“I paid ₹2,400 for my check-up at the December wellness camp. I sent my paid receipt. Why are you asking me again?”*
> Priya Nair, claim W17

Last time, we learned to **delegate**: hand over the work, give agents context and build the loop.
Today we’ll keep delegating to **GitHub Copilot**, while asking one question throughout:

**The agent says it’s done. How do we know we can tell it to carry on?**

This repository contains **Evergreen Health’s claims desk**, a normal, slightly festive claims app that’s still in development. It has an inbox, claim details, documents, benefits, a reviewer and payout module, and an AI reply assistant. All the data is fictional.

You’ll work through three chapters in the same app. Each chapter adds a different kind of evidence:

| Chapter | You’ll learn | Evidence you’ll bring back |
|---|---|---|
| **1 · Prove the fix** | Testing is cheap now, so use it. Describe a rule, then let a tool try thousands of click sequences. | A failing property test, the fix, a passing test and a screenshot |
| **2 · Measure the AI** | AI output varies, so measure it with evals: cases, trials and graders | Your own grader, an eval report and one sentence about variation |
| **3 · Trust the big change** | You can’t read 20,000 lines, but you can run the app and collect proof | `proof/payouts.md` with screenshots, any mismatches and a merge decision |

**Ground rules:**
- **Copilot drives.** You write the prompt, check the result, push back and decide.
- Every task can be done with one prompt, but **pause at the checkpoints** and review what Copilot shows you.
- Use your approved laptop, never a client machine. Use only the fictional data in this repository. Don’t push anything.

---

## Setup: get the app running with Copilot

1. Open the **GitHub Copilot app**. Next to **Sessions**, click **+**, choose **Add GitHub repository** or **Clone repository**, then enter `siboMuc/claims-eval-workshop`.
2. Start a new session for the repository. Choose **Interactive** and **This computer**.
3. Send this prompt:

   > **Get this app running on my machine and open it in the browser.**

**You’re ready when** the **Claims inbox** is open and claim **W17** is listed. Copilot will read the README, run `npm install` and `npm start`, and open `http://localhost:4173`.

If something goes wrong, paste the error into the same chat and ask Copilot to fix it. You’ll need **Git**, **Node.js 22 or later** and **Edge or Chrome**.

**Copilot models not working?** For example, you might see a licence, quota or policy error. You can still take part using the workshop’s own Azure OpenAI models. Simon will send you the settings and API key **privately in the Teams chat**.
1. In the Copilot app, open **Settings → Model providers → + Add provider → Azure OpenAI**.
2. Enter the values from Simon’s message. If the form asks you to choose an API, choose **Responses**, not Chat Completions.
3. Start a new session and select **gpt-5.6-sol** in the model picker. If you get an HTTP 429 error, switch to **gpt-5.6-luna**.

Keep the key private. Don’t put it in files, prompts, screenshots or commits. It will be switched off after the workshop.

---

## Chapter 1 · Prove the fix

**What you’ll learn:** Writing tests used to be expensive. Agents now write and maintain them in minutes, so use that. Choose a test technique based on what you need to prove. Today’s featured technique is **property-based testing**. Instead of writing one example, you describe a **rule**. **fast-check** generates many random sequences, **Playwright** clicks through them in a real browser, and any failure is **shrunk** to the shortest sequence that still breaks the rule.

**Where it appears in the app:** Open **W17**. The documents include a paid receipt, but the next action still says **Request receipt**. All existing tests pass, so they don’t cover this case.

**Your prompt:**

> **Members say our app asks for a receipt they already uploaded (claim W17). Before fixing anything, write a UI property-based test with fast-check and Playwright: generate random sequences of clicks on a claim and check after every step that when the screen shows ‘Receipt received’, it never offers ‘Request receipt’. Run it and show me the shrunk failing click sequence. Then make the smallest fix, run all tests, and show me a screenshot of W17.**

**Checkpoints:** Stop and review:
1. Did the new test **fail** before the fix? If it passed straight away, it isn’t testing the problem.
2. Does the shrunk sequence make sense? Try the same clicks yourself.
3. After the fix, do `npm test` and `npm run test:ui` both pass? Does the W17 screenshot show **Send to reviewer**?

**You’re done when** you have the red output, the fix, the green output and the screenshot.

**Go further:**
- Choose another technique from the **Test Zoo**. For example, try mutation testing to show your tests catch a planted bug, or run an accessibility check on the claim page.
- Add a second property: a claim with only a booking must never offer **Send to reviewer**.

**Stuck?** Ask Copilot to `git switch chapter-2-start` so you can continue from the solved version.

---

## Chapter 2 · Measure the AI

**What you’ll learn:** Tests check code that behaves the same way every time. AI output changes from run to run. An **eval** makes that variation measurable:
- **Case:** an input plus a definition of good
- **Trial:** one attempt; run several
- **Grader:** a check that scores each attempt. It can be code, a model or a person, and it can be wrong too.

**Where it appears in the app:** On a claim, choose **Draft reply with AI** to see the prompt behind the reply assistant (`prompts/member-reply.md`). The `evals/` folder contains three cases, one grader that checks the action label, and **20 real replies** recorded with Copilot.

**Your prompt, part A: write a grader and check whether it’s right:**

> **Read evals/README.md. Add a grader in evals/graders/ that fails a reply if it promises a payment, an amount or a date (for example ‘you will receive ₹1,500’ or ‘within 7 days’), but passes replies that only say no date is available. Add tests with two good and two bad example replies. Then run `npm run eval -- baseline` and, for every failure, tell me whether the reply or the grader is wrong.**

**Your prompt, part B: collect your own trials:**

> **Run `npm run eval:prepare -- mine --trials 3`. For each prompt file, start a separate fresh sub-agent that receives only that prompt text and nothing from this repository, and save its answer verbatim as the matching reply file. Then run `npm run eval -- mine --compare baseline` and explain what varied.**

**Checkpoints:**
1. Many good replies say *“please don’t count on receiving it before Christmas.”* Does your grader fail them? If so, **the grader is wrong**, not the reply. If everything passes, read three replies yourself. Does any reply pass every grader but still feel wrong?
2. Did each sub-agent see only the prompt? If a trial could see the grader or the expected answers, it doesn’t count.
3. Compare results case by case. A total score can hide a weak case.

**You’re done when** you have a grader with tests, a baseline report, your `mine` report and one sentence on what varied between trials.

**Go further:** Add your own case, such as a receipt from another claim or a member who asks twice. Or ask another sub-agent to grade replies against a three-point rubric, then compare its verdicts with yours.

**Stuck?** Ask Copilot to `git switch chapter-3-start`.

---

## Chapter 3 · Trust the big change

**What you’ll learn:** Imagine an agent delivered 20,000 lines overnight. You can’t read them all. Its own tests pass, but those tests only check *its* understanding of the feature. The approach in 2025–2026 is to **run the app**: follow the intended user journeys and keep evidence a reviewer can check. That might be screenshots, API output, a state diagram or a short video. **Check the evidence, not every line of code.**

**Where it appears in the app:** The **Reviewer & Payouts** module and its tests arrived “overnight from an agent”. The intended behaviour is in `docs/specs/payouts.md`.

**Your prompt:**

> **An agent delivered the Payouts & Reviewer module overnight. Don’t review the code. Read docs/specs/payouts.md and turn it into a short map of user journeys. Run each journey in the live app — through the browser and the API — and compare what actually happens with the spec. Write proof/payouts.md with a screenshot per journey, a state diagram of a claim, every mismatch you found, and a merge or don’t-merge recommendation.**

**Checkpoints:**
1. Does the journey map cover every rule in the spec, including the **negative** journeys where something must *not* happen?
2. For each mismatch, is there proof such as a screenshot, API output, or a before-and-after amount? Is the reason clear?
3. Is the decision yours? Copilot collects the evidence; **you decide whether to merge.**

**You’re done when** you have `proof/payouts.md` with screenshots, at least two mismatches and your decision.

**Go further:**
- Ask Copilot to record a **short Playwright video** of one journey.
- Turn one mismatch into an automated test so it can’t happen again. This takes you back to Chapter 1.

---

## Wrap-up

| | What you proved | How |
|---|---|---|
| 1 | A single fix works | Property-based tests, red to green, a screenshot |
| 2 | An AI feature is good enough for now | Cases, trials and graders, including checking the graders |
| 3 | A large change does what was intended | Runtime journeys, evidence and a human decision |

**Take this home:** *What evidence would you need before telling an agent in your project, “Carry on”?*

Afterwards, stop the app with **Ctrl+C** and delete your local clone if you no longer need it.
