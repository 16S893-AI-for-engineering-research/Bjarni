# Final talk skeleton: TASOPT+ with AI agents (v2)

**Course:** 16.893 AI Agents for Engineering Research
**Slot:** 15 min (hard stop). **Target:** 10–12 min talk, 3–5 min Q&A.
**Deck size:** 11 main slides, plus 4 backup slides.
**Spine:** the setup flowchart (Slide 4). A small copy comes back on Slides 5–10, with the relevant box highlighted each time.
**Theme:** MIT cardinal red (#A31F34) and greys (#8A8B8C, #C2C0BF), on white or near-black. Footer reads "16.893 · Sheet NN of 11", in the style of the class slides.
**Tone:** honest engineering report with a light MIT wink (the receipt, the field guide). No meme overload.

> Numbers marked **[log]** come from parsing all 716 pi session logs on this laptop (`final-talk/scripts/agg.py`, `agg2.py`). Numbers marked **[devlog]** come from `devlog.html`, and **[you]** marks answers you gave in review. **[TBC]** still needs a check.

---

## Flow at a glance

| # | Slide | Prompt item | Time |
|---|---|---|---|
| 1 | Title + the September pact | — | 0:30 |
| 2 | The problem: one fuel, one airplane shape | 1 Problem | 1:15 |
| 3 | The plan vs. where it landed | 1 Problem / scope | 0:45 |
| 4 | **The flowchart**: a gated loop, and where I came in | 2 Setup | 1:45 |
| 5 | Two tools: `tasopt-codemap` + `code-guidelines` | 2 Setup | 1:00 |
| 6 | How I know it's right (and where I don't yet) | 3 Verification | 1:15 |
| 7 | Failures, all semester long | 4 Failure | 1:30 |
| 8 | How the failures rewired the workflow | 4 Failure → 2 Setup | 0:45 |
| 9 | Gains and costs: the receipt + where my time went | 5 Gains & costs | 1:30 |
| 10 | A field guide to the models | 5 (lessons) | 0:40 |
| 11 | One thing to adopt | 6 Adopt | 0:45 |
| | **Total** | | **~11:40** |

If you're running long, cut Slide 10 first (move it to backup), then trim Slide 7 to four rows.

---

## Slide 1: Title (0:30)

**Title:** *Herding Claudes Through TASOPT*
**Subtitle:** *A semester-long pact made in September: only touch the code to clean up*


**Content:** name, 16.893, date. Faded background: the "today → target" rings from `project.html`.
**Small "pact" box** (a signed-contract look with a fake signature and the date, Sept 2026):
> *I, the undersigned, will not write code. I may clean up.*

**Say:** "In September I made a pact: agents write the code, and I only clean up. Here's how well I kept it." (The scorecard comes back on Slide 9.)

---

## Slide 2: The problem (1:15)

**Headline:** *Aircraft design tools assume one fuel and one airplane shape. Alternative fuels break both assumptions.*

**Content (for a smart scientist outside aerospace):**
- TASOPT is a physics-based sizing tool. You give it a mission (passengers, range) and it designs the airplane: wing, fuselage, engines, weights and fuel burn, all coupled.
- It was built around **Jet-A in a tube-and-wing airframe**.
- One visual: the fuel energy-density scatter from the website (energy per kg vs. energy per litre). Liquid H₂ has about 3× Jet-A's energy per kg but about 4× less per litre, and it has to be stored at about −253 °C. **[TBC: check the numbers against your chart]**
- So the fuel changes the tank, the tank changes the fuselage, the fuselage changes drag and weight, and that changes how much fuel you need. *The coupling is the point.*

**Why we don't know this yet:**
- Fuel studies usually hold the airplane fixed. Configuration studies usually hold the fuel fixed.
- No single physics-based framework sweeps **13 fuels × 4 configurations × 4 size classes** under consistent assumptions.
- This is the aim of Chapter 3 of my PhD thesis: use every engineering model built for TASOPT to quantify the system-level impact of switching fuels.

**Speaker note:** one analogy is enough. "It's a spreadsheet where every cell depends on every other cell, and it's written in Julia."

---

## Slide 3: The plan vs. where it landed (0:45)

**Headline:** *The semester plan was a reach. Priorities were always going to shift.*

**Visual:** the website's configuration × size matrix, recoloured with status. A compact table works too:

| Planned (Sept) | Status (late Nov) |
|---|---|
| New fuels | Ethanol, ethane and ethylene added (thermo values derived from NIST). Fuel-reserve calculator added |
| Carbon-fibre cryo tank | Implemented. Engineering assumptions still under review |
| Cryo-tank speed-up | Done, test-gated |
| Truss-Braced Wing (TBW) | Implemented. **V&V action items still open** |
| Folding wingtips | Done. Review of the assumed engineering parameters (e.g. hinge weight) pending |
| D8 (double-bubble) | Compatible in the code. **Cryo-tank-specific logic is an open action item** |
| Blended Wing Body | Not started, and probably won't be |
| Coupled optimiser | Next up |
| *Unplanned:* side and front aircraft views | Done |

**Say:** "In hindsight, the TBW alone was roughly a master's thesis." **[devlog]**

---

## Slide 4: The setup flowchart (1:45). The talk is built around this slide.

**Headline:** *A gated loop: the agent can't proceed until I answer.*

**Draft flowchart** (human boxes in cardinal red, agent boxes in grey, ◆ for gates):

```
 [ME] thesis goal → one plan item
      │
      ▼
 [ChatGPT web] scope a bounded step, draft a short prompt
      │
      ▼
 [Opus 5.5] implementation plan + assumptions + "what could break"
      │                                   (uses tasopt-codemap)
      ▼
 [ME] review / amend the plan
      │
      ▼
 ┌──► [Sonnet 5.5 parent] reads the step + code-guidelines,
 │         queries the code via tasopt-codemap, finds ambiguities
 │         │
 │         ▼
 │    ◆ GATE: questions for me? (typically 3–5 per step)
 │         │ yes                              │ no / resolved
 │         ▼                                  ▼
 └──── [ME] decide naming, approach,      [Test subagent] writes tests
            physics, scope                    │  ◆ do they FAIL for the right reason?
                                              ▼
                                        [Impl subagent] writes code (codemap first)
                                              │  ◆ timed out (1 h)? ─► re-launch once, smaller piece
                                              │  ◆ tests pass? parent reviews the diff
                                              ▼
                                        [ME] review: diff · plots · walkthrough
                                              │  ◆ on course? physically plausible?
                                              │ no ─► back to the gate / redo the step
                                              ▼ yes
                                        PR → next step
```

Key point: **there are two feedback loops into me.** The question gate comes *before* code exists, and the review gate comes *after*. Both feed back into Sonnet 5.5. Subagents never failed a task outright. The failure mode was **running out of time**, so the only automatic retry is the timeout branch.

**Side panel: "the agent's world"**
- *Could see:* the TASOPT worktree (through `tasopt-codemap` before any grep or file read), the plan document, test output and a persistent Julia session.
- *Could do:* edit, run Julia and tests, spawn subagents, ask me questions (`contact_supervisor`).
- *Could NOT:* reach the internet or anything outside the working directory (the **nono sandbox**), run MATLAB, or merge PRs.
- *Ran on:* pi coding agent → MIT Parley API → AWS Bedrock (Claude) / OpenAI. Each worktree got its own terminal colour.
- *Settings:* Sonnet 5.5 with **minimal thinking** and a 1 h subagent limit (more on why on Slide 8).

**Build note for the deck:** a simplified version of this chart becomes a small "you are here" icon on Slides 5–10.

---

## Slide 5: Two homemade tools (1:00)

**Headline:** *A map to make the agent cheaper, and a rulebook to make it predictable.*

| `tasopt-codemap` (the map) | `code-guidelines` (the rulebook) |
|---|---|
| A code graph built on Julia's LSP. The agent runs one command ("where is this parameter used?") instead of reading dozens of large files | One coherent prompt set: minimal change, test-writer ≠ implementer, tests must fail first, the parent re-runs the tests itself before accepting a step |
| Idea from class discussion. A small TASOPT task cost **$2–3**, mostly to read the codebase **[devlog]** | It encodes the lessons from the failures on Slide 7: one Julia session per agent, descriptive subagent names, the 1 h time limit, parallel waves |
| Cost to build: about $20 plus several hours **[devlog]** | Prompt engineering for *consistent* code style across sessions |

**Evidence:**
- A small backlog step went from **$2–3 to under $1** **[you]**.
- From the logs, average TASOPT session cost was **$1.54 before** the code map (before 21 Oct) and **$0.86 after**. File reads per session dropped from **5.9 to 2.5** **[log]**.
- No TBW agent reported that the map disagreed with the code **[devlog]**.
- Honesty footnote: sessions also got smaller after 21 Oct, so the log numbers are correlation. Your $2–3 → <$1 per step is the headline number.

**Say:** "Was the $20 worth it? It paid for itself within weeks."

---

## Slide 6: Verification and testing (1:15)

**Headline:** *"It looked right" is not a test. Here's the ladder I used.*

The ladder, weakest at the bottom:
1. **Fail-first unit tests.** A separate test agent writes them, and they must fail *for the right reason* before any implementation.
2. **Regression guard.** The Jet-A tube-and-wing baseline must not move when a new module is added.
3. **Make it visible.** Side, front and stick-figure views turn hundreds of numbers into one picture. They caught a real bug: the double-decker cargo hold passed its constraint with a **negative height** **[devlog]**.
4. **Independent re-derivation.** Two agents in parallel re-derived the folding-wingtip integral constant. The original was right, "despite my best efforts to find a mistake" **[devlog]**.
5. **Walkthroughs that make comparisons visible.** One revealed that TASOPT's airfoil dataset stops at **Mach 0.8**, while the TBW was operating outside those bounds **[devlog]**.

**Honest "not yet" box:**
- Benchmarking against published data (SUGAR/X-66A for the TBW, D8 studies) is still to come.
- For thesis-grade models, I derive every equation by hand. My contribution is the engineering model, so **V&V of its outputs matters more than reviewing code line by line** **[devlog, 2 Nov]**.

**Visuals** (from the `plotting-new-perspectives` worktree):
- `stickfig_sv_Double_Decker_wide.png` + `stickfig_fv_Double_Decker_wide.png`. This is the case where the plots exposed the cargo-hold bug. *(These figures show the post-fix state. Present them as "the view that made the bug visible", not as a before/after.)*
- Optionally `stickfig_sv_cryo_input_H2.png` / `stickfig_fv_cryo_input_H2.png`, to show the H₂ tank inside the fuselage, which ties back to Slide 2.

---

## Slide 7: Failures, all semester long (1:30)

**Headline:** *There wasn't one failure. There was a steady drip, and each one taught me something.*

**Visual:** a horizontal Sept → Nov timeline with markers. Each marker shows *what went wrong / how I caught it*. The six chosen markers go on the slide; the rows marked *(notes)* are speaker notes or backup.

| When | What the agent got wrong | How I caught it |
|---|---|---|
| Sept · website | The Konami code was built with 10 keys, but the agent told me 8. The secret link was **1 pixel and needed three clicks** | It didn't work, so I debugged with the agent over several sessions |
| *(notes)* Sept · TOML I/O | Haiku 4.5 wrote a TOML reader for a problem that didn't exist, since Julia already parses TOML. Sonnet 5.0 then went in circles | "The sheer volume of emoji should have told me." I compared it against the existing packages |
| Sept–Oct · thought loops | The 4.5/4.6/5.0 agents got stuck in thought loops and made no progress | By **reading the output as it streamed** to check it stayed on course |
| *(notes)* Sept · cryo speed-up | Relaxed tolerances looked faster but made TASOPT unstable | Test-gated incremental changes |
| Oct · thermo tables | Values were the right order of magnitude but contained **random noise** | Re-derived them from NIST by hand: 30 min of agent time, **2–3 days of mine** |
| Oct–Nov · TBW reinvented the wing | The agent wrote its own TBW-specific methods instead of reusing TASOPT's existing main-wing solutions. Example 1: the strut was a solid metal bar rather than TASOPT's cap-and-web wing structure. Example 2: strut drag skipped TASOPT's airfoil database | **The tests passed.** The results looked off, so I asked "why this option, and why not the existing method?" |
| Oct–Nov · TBW scale | ~70 steps. Asking for too much at once produced **1,000+ line diffs** I couldn't trace back to requests | Lost the thread in review, which was the trigger to atomize |
| Sept–Nov · oversized edits | Agents tried to write huge edits or whole files in a single tool call. The request was capped at **5 min**, but the agent needed about **15 min** to generate the output, so the call timed out and **all the unwritten work was lost** | The harness errors and the wasted re-runs. The logs show **98 "request timed out after 300 s" errors across 40 sessions**, with no month free of them (Sept 34, Oct 32, Nov 32) **[log]** |
| Nov · runtime | "This will take a few hours." The real time was about 5 min | Each run started a fresh Julia session, recompiling TASOPT every time (40–60 s) |
| *(notes)* Nov · tests | Test agents broke one-line calculations into single-use helper functions | Code review. I cleaned these up by hand |

**Punchline:** *Tests check what you thought to ask. Plausibility checks and plots catch what you didn't.*

---

## Slide 8: How the failures rewired the workflow (0:45)

**Headline:** *Every rule in my workflow is a scar.*

Each failure maps to the practice it produced, shown as arrows back into the Slide 4 flowchart:

| Failure | Practice it led to |
|---|---|
| Thought loops (4.x / 5.0) | **Minimal thinking** on Sonnet 5.5, and moving to the 5.5 generation |
| 1,000+ line TBW diffs | **Atomize**: one bounded step per session |
| TBW reinventing existing wing methods; unplanned assumptions | **The question gate**: the agent lists ambiguities before coding |
| Haiku hard-coding and new files | Tight scoping. Haiku only for cheap, contained work |
| Oversized single-file edits timing out | **Small, focused edits**: split large changes, write each piece to disk as soon as it's done, and warn children that "a timeout loses all unwritten work" (now in `code-guidelines`) |
| Fresh Julia per run | One persistent Julia session per agent (`jlsession.sh`) |
| Subagents running out of time (1 h limit hit 7×, 30 min 3× **[log]**) | Bounded pieces per child, the time limit stated in the prompt, and a timeout re-launched once as a smaller piece |
| $2–3 just to read the codebase | **`tasopt-codemap`** |

**Say:** this is the "failures motivated how I used agents" message, so make it explicit.

---

## Slide 9: Gains and costs (1:30)

**Headline:** *What it bought me, and what it cost me.*

**Left: gains (what I couldn't have done last semester)**
- New TASOPT capability in areas I'd never worked in: CF composite tanks (classical laminate theory, Basquin fatigue), TBW, folding wingtips, new fuels, D8 compatibility, side and front views.
- **415 commits** across TASOPT branches since 1 Sept **[log, git]**. PRs are being migrated to my own fork as the thesis baseline.
- A reusable pipeline: folding wingtips "went smoothly thanks to the pipeline established along the way" **[devlog]**.

**Middle: the receipt** (a till receipt, the MIT-quirky visual)

```
  PARLEY API · 10 Sept – 23 Nov
  ---------------------------------
  Sessions I started            240
  Subagent runs                 476
  My messages                ~1,100
  Model calls                17,941
  Tokens                     1.21 B
    of which cache reads       94 %
  ---------------------------------
  Sonnet 5.5           $371   54 %
  Opus 5.5             $168   24 %
  Opus 5               $ 53
  Sonnet 4.6           $ 44
  Sonnet 5             $ 28
  Haiku 4.5 / 5.5      $ 23
  OpenAI / Gemini      $  1.5
  ---------------------------------
  TASOPT + tooling     $689
  Website build (other laptop,
     Sonnet 5.0)       $ 20 *
  TOTAL               ≈ $710
  avg ≈ $0.57 / M tokens
  ---------------------------------
  Monthly cap: $100 → $150 (Sept)
               → now ~$250–300
  TBW worktree alone   $366
  THANK YOU · IHTFP
```

**Tiny subtext under the receipt:**
> \* Token counts cover this laptop only. The $20 website build ran on another laptop. At Sonnet 5.0's average rate in these logs ($0.51 per M tokens), that is roughly 40 M more tokens, about 3% of the total.

(This is a back-calculation from cost, not a log count. If you'd rather keep it strictly measured, use the shorter version: "\* Website build: $20 on a separate machine, tokens not included.")

**Right: where my time went [you]** (a donut or stacked bar)

| Activity | Share |
|---|---|
| Reviewing code (including reading agent output as it ran, to check it stayed on course) | **55 %** |
| Answering agent questions | **35 %** |
| Developing implementation plans | 5 % |
| Learning the tools | 5 % |

**Say:** "90% of my time was review and answering questions. The agent did the typing, and I did the judging."

**"An agent run is a random variable"** (a mini histogram of subagent wall-clock times **[log]**):

| <3 min | 3–5 | 5–10 | 10–15 | 15–30 | 30–60 | >60 |
|---|---|---|---|---|---|---|
| 177 | 106 | 83 | 26 | 58 | 21 | 5 |

The median is 4 min, but nobody knew in advance whether a run would take 3 minutes or an hour.

**Pact scorecard (callback to Slide 1) [you]:**
- **Website:** ✅ kept. Zero code written by me.
- **TASOPT:** ⚠️ bent, though mostly within the "clean-up" clause. I touched:
  - input values (thermo tables)
  - comments
  - removing unit tests
  - flagging implementation problems, such as single-use one-line functions

---

## Slide 10: A field guide to the models (0:40)

**Headline:** *They have personalities.* (Styled as a bird-watching field-guide card.)

| Model | Habitat | Distinguishing marks |
|---|---|---|
| **Opus 5.5** | Planning, scoping, writing skills | Gives subagents clear names and visual cues in the harness. Struggled with a high-level TBW aerodynamics plan |
| **Sonnet 5.5** | The everyday workhorse (54% of spend) | Strong at bite-sized implementation. Asks good questions, but uses overlapping numbering schemes ("Q1 / Step 1 / 1a") that get confusing. Doesn't label subagents the way Opus does. **Don't let it write skills** |
| **Sonnet 5.0** | Built the website (~5 min, ~$1–1.5 first pass) | Pushed to GitHub when I'd asked for step-by-step guidance ("the repo was empty") |
| **4.5 / 4.6 / 5.0** | Pre-5.5 era | Prone to thought loops with no progress. Pricier per token *and* needs more attempts **[devlog, 12 Oct]** |
| **Haiku 4.5 / 5.5** | Cheap and fast | Creates new files instead of integrating, hard-codes assumptions, 🎉 emoji 🚀 |
| **ChatGPT (web)** | Thinking partner | Scopes steps and drafts prompts outside the terminal |

**Optional data point:** the Parley cost-vs-intelligence Pareto analysis (3 Nov). Haiku 5.5 and Opus 5.5 sat on the frontier, and Haiku only below 100k tokens **[devlog]**.

---

## Slide 11: One thing to adopt (0:45)

**Headline:** *Break the work into steps small enough to review, and make the agent question you before it continues.*

**Content:**
- **Small steps:** if you can't trace a diff back to one request, the step was too big.
- **Agent asks, you decide:** your prompt for each step can stay short. The agent surfaces the ambiguities and you resolve them. *"If your prompt has to be fully descriptive, why didn't you just implement it yourself?"*
- It moves your judgement to the cheapest point in the loop, before code exists.

**Aside: "my personal biggest win"**
- For a large existing codebase, **give the agent a map**. `tasopt-codemap` took a small step from **$2–3 to under $1**.

**Closing line:** *"The agent writes the code. You still own the physics."*
Back to the flowchart one last time, with both of your gates highlighted.

**Footer note (small type, bottom of the slide):**
> *Made with pi · Opus 5.5, medium thinking · skeleton + deck < $5 · [N] M tokens ([X] % cache reads), [M] model calls.*

The skeleton phase so far is **$1.86**: 38 calls, 2.15 M tokens, 95% of them cache reads. Final numbers are filled in after the build using `scripts/session_cost.py <session.jsonl>`.

---

## Backup slides (for Q&A)

- **B1:** The full `code-guidelines` orchestration loop, with an excerpt of the skill.
- **B2:** Token anatomy: 94% of tokens are cache reads. Why caching drives cost, and per-model $/M tokens.
- **B3:** Lessons from the nono sandbox: once the system prompt said "cwd only, no internet", agents rarely strayed **[devlog, 23 Sept]**.
- **B4:** More side and front views (D8, CH₄, H₂, regional/wide) from `plotting-new-perspectives`.

---

## Visual inventory

| Slide | Asset | Source |
|---|---|---|
| 1 | Today → target rings | `project.html` (rebuild or screenshot) |
| 2 | Fuel energy-density scatter | `project.html` / D3 (screenshot) |
| 3 | Config × size matrix, recoloured | `project.html` (rebuild with status colours) |
| 4 | Gated flowchart | Built in the deck (shapes) |
| 6 | Double-decker side and front views, optional H₂ side and front views | `TASOPT.jl-stable/plotting-new-perspectives/stickfig_{sv,fv}_*.png` |
| 7 | Failure timeline | Built in the deck |
| 9 | Receipt, time donut, duration histogram | Built in the deck (data above) |
| B4 | Remaining stick-figure views | `plotting-new-perspectives` |

---

## Data appendix

Source: `~/.pi/agent/sessions/**/*.jsonl` on this laptop, 716 files (240 sessions you started and 476 nested subagent runs). Cost comes from pi's per-message `usage.cost.total`, all through `MIT-parley`.

- **Total cost:** **$689.36**, of which September was $129.6, October $288.6 and November (to the 23rd) $271.2.
- **Tokens:** 1,213,235,508 in total: input 1.6 M, output 21.9 M, cache read 1,144 M, cache write 45.7 M.
- **Calls:** 17,941 assistant calls. Tool calls: bash 14,122, read 2,386, edit 691, subagent 633, write 252.
- **By project:**
  - TBW: $366
  - CF tank: $111 (two worktrees)
  - folding wingtips: $48
  - code graph: $21
  - plotting: $20
  - I/O: $20
  - fuel reserves: $16
  - fuels: $14
  - tank speed-up: $12
- **Session durations:** the median session you started ran 19 min, with a long tail because sessions were left open. Subagent runs had a median of 4.2 min and a p90 of 22 min.
- **Git:** 415 commits across TASOPT branches since 1 Sept. The +236k/−15k line count is likely inflated by data files, so it stays off the slides.
- The Parley cost-guidance page needs a login, so the per-model rates come from the logs.

- **Website tokens:** not logged. The roughly 40 M estimate is $20 ÷ $0.515/M, Sonnet 5.0's average rate here ($28.49 over 55.3 M tokens).

## Decisions log

- Title: keep the main one.
- Budget cap: $100/mo, raised to $150 in September, now about $250–300.
- The $20 website build was on another laptop, so it is added on top (≈ $710 total).
- Slide 7 shows seven failures: Konami code, thought loops, thermo noise, TBW reinventing the wing, 1,000+ line diffs, oversized edits timing out, Julia recompiles. If the slide gets crowded, move the Konami code to the speaker notes.
- **Timeout evidence:** 98 `Request timed out after 300000ms` errors in 40 session files. By model: Sonnet 5.5 51, Sonnet 5.0 20, Opus 5.5 10, Opus 5.0 8, Sonnet 4.6 5, Haiku 5.5 3. 78 of them died before any output was kept, and 12 died mid-`write`. Subagents also hit the 1 h limit 7 times and the 30 min limit 3 times.
