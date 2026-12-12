<p align="center">
  <img src="frontend/public/brand/agentforge-icon.svg" width="88" alt="AgentForge logo">
</p>

<h1 align="center">AgentForge</h1>

<p align="center"><b>Every refused loan leaves with a reason and a way back.</b></p>

<p align="center">
Multi-agent audit of credit decisions with verified counterfactual explanations.<br>
Agentic AI module, topic 42, Master of Excellence in Artificial Intelligence,<br>
Faculté des Sciences Ben M'Sik, Université Hassan II de Casablanca.
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11+-17142A">
  <img alt="LangGraph" src="https://img.shields.io/badge/LangGraph-agents-4F2FE0">
  <img alt="React" src="https://img.shields.io/badge/React-19-17142A">
  <img alt="Tests" src="https://img.shields.io/badge/tests-104%20passing-0E7C56">
  <img alt="Model" src="https://img.shields.io/badge/test%20AUC-0.806-4F2FE0">
</p>

![AgentForge product page: a real audit of applicant GC-0217 replayed, from 57% to 22% risk](docs/screenshots/01-product-page.jpg)

Five agents work on one loan file. They score it with a calibrated model,
explain the score with exact SHAP values, search for the smallest realistic
change that turns a refusal into an approval, audit every proposal for
realism and fairness, and either close the file with a letter or hand it to
a person. On 200 files the model never saw, **78% of refusals leave with a
verified way to approval** and **all 22 decisions that depend on sex or
nationality reach a human reviewer**.

Team AgentForge: Marouane Daouki, Imane Alouani. Supervised by Pr. Yman CHEMLAL.

## Interface

One application, served by the API, in two parts that share the same identity.

**Product page (`/`)**: a real audit replayed step by step (GC-0217 goes from
57% to 22% through two rejected attempts and one verified path), the letter an
applicant gets today next to the one AgentForge writes, the five agents and the
rejection loop, a tour of the console, the evaluation figures, fairness, and a
table linking GDPR article 22, the EU AI Act and Regulation B to the features
that answer them.

**Console (`/app`)**:

- **Dashboard**: audits run, refusals with a verified path, share sent to a person, median audit time, risk map, review inbox.
- **New audit**: six real test files, one per route an audit can take; the model score updates while typing, every changed field shows its effect and can be reset; fields are validated, and the demo quota is shown before running all six.
- **Case page**: verdict first (risk, threshold, closing summary, stamp), live agent activity streamed over SSE, SHAP waterfall, ways to approval with a what-if simulator, the applicant file with the changes of the chosen path, fairness tests, a Gantt view of every agent step, the letter and the PDF report. The open tab and path live in the URL.
- **Audits**: sortable list with a preview panel and keyboard navigation (`J` / `K`, `Enter`, `Space`).
- **Review inbox**: escalated files, oldest first; a decision needs a reviewer name and a reason, is confirmed, then resumes the graph and reissues the documents.
- **Model and fairness**: model card, curves, decision policy and group metrics with confidence intervals.
- Light and dark mode, phone layout, `Ctrl K` search, guided first visit, completion notifications.

| | |
|---|---|
| ![Case page, verdict first](docs/screenshots/03-case-verdict.png) | ![Ways to approval and simulator](docs/screenshots/04-ways-to-approval.png) |
| ![Human review of an escalated file](docs/screenshots/06-human-review.png) | ![Audits list with the preview panel](docs/screenshots/07-audits-preview.png) |

**Identity.** The look borrows from security printing (cheques, banknotes): a
cool paper ground, a violet-black ink, one intaglio violet (`#4F2FE0`) and
guilloche line work. The mark is an A whose crossbar is the dashed refusal
threshold; its right leg drops under the line and comes back up. Green, red and
amber only ever mean approved, refused and human review. Type: Schibsted
Grotesk, with Fragment Mono for file numbers. Logo files are in
[`frontend/public/brand/`](frontend/public/brand/).

**Performance.** Every page is its own chunk loaded on demand (the product page
does not download the console), libraries sit in a separate long-cached chunk,
and the API serves the interface gzip-compressed with one-year caching for
hashed files. The product page transfers about 100 KB of JavaScript and 13 KB
of CSS, compressed.

## Hosting (free)

The `Dockerfile` builds the interface and serves it from the API, so the app is one web service.
On Render: New > Blueprint, choose this repository (`render.yaml`, free plan, no card), then paste
the Groq key as `LLM_API_KEY` in the service settings. `DEMO_AUDITS_PER_HOUR` limits how many audits
one visitor can start, to protect the free model quota (the console shows what is left through
`/api/quota`). Stored audits are lost when the free instance restarts.

## What it does

```
Analyste-Dossier -> Modèle-Scoring -> Générateur-Contrefactuels -> Vérificateur-Équité -> Arbitre et Rédacteur
                                                 ^                          |
                                                 +--- rejected, new plan ---+
```

| Agent | Role | Tools |
|---|---|---|
| Analyste-Dossier | Checks the file, compares it with past applicants and cites similar past audits | `validate_application`, `similar_cases`, `past_audits` (case store) |
| Modèle-Scoring | Scores and explains | `score_applicant`, `shap_explain` |
| Générateur-Contrefactuels | Plans a search and proposes ways to approval | `permitted_moves`, `generate_counterfactuals` (exhaustive search and DiCE), `closest_miss` |
| Vérificateur-Équité | Audits the decision and re-verifies every proposal, can reject them | `sensitive_flip_test`, `group_fairness_metrics`, `group_context`, `check_actionability`, `rescore_candidates`, `plausibility_score` |
| Arbitre et Rédacteur | Closes the audit or escalates to a human, writes the applicant letter in French | `past_audits` (case store), `escalation_rules`, `render_report` |

Design rules:

- **Numbers come from tools.** The language model plans and words; it never
  produces a score. Its answers pass guards (structure, allowed attributes,
  no number absent from the tool outputs), are retried once with the
  objection, then replaced by rule-based logic. With `LLM_PROVIDER=none`
  every agent runs on rules, so the whole system works without any key.
- **Every counterfactual is re-scored** by the model and checked against
  recourse rules: protected and fixed attributes are never touched, amounts
  and durations only go down, account standing only improves.
- **The loop is real.** When nothing survives the audit, the generator
  receives the objections and must try a different plan: loan terms first,
  then the financial situation, then wider ranges. After three attempts the
  file goes to a human.
- **The auditor trusts nothing.** Every proposal is checked again against
  the recourse rules, re-scored by a fresh model call, required to clear the
  threshold with a margin, and compared with real past applicants
  (plausibility). Fairness is tested on the file (flip test) and measured on
  the model (Fairlearn group metrics).
- **Runs are durable.** Every step is checkpointed in SQLite. An escalated
  audit stops on a LangGraph interrupt until a reviewer answers; a run cut
  by a restart resumes from its last checkpoint. History, events, cases,
  traces and PDF reports are on disk.
- **Memory is used.** Closed audits go to a case store; a similar file
  retrieves them, the analyst cites them, and a near-identical file with the
  opposite outcome is sent to a person.

## Results on the 200 held-out files

| | |
|---|---|
| Scoring model | LightGBM, monotone constraints, Platt calibration. Test AUC 0.806 (95% interval 0.738 to 0.871), cross-validation AUC 0.788 against 0.767 for logistic regression |
| Refusals that leave with a verified way to approval | 78% (77 of 99), every proposal passing recourse rules, re-scoring with a margin and the plausibility check |
| of which solved at attempt 1 / 2 / 3 | 39 / 34 / 4 |
| Files whose decision changes with a protected attribute | 11.0% for the audited model, 0.0% for the variant trained without protected attributes |
| Approval gap between groups (demographic parity difference) | Sex: 9 points, 1 point without protected attributes. Age band: 18 points, 11 points without them, so part of it passes through correlated attributes |
| Time per audit, agents on rules | about 100 ms |

Before the plausibility check was added, 87% of refusals (86 of 99) had a way
to approval. The 9 files of difference only had proposals that no longer
looked like a real applicant.

What the agents bring, same 200 files, every delivered proposal judged by the
same tools ([`eval/results/RESULTS.md`](eval/results/RESULTS.md)):

| System | Proposals delivered | of which sound | Refusals with a sound way | Refusals handed an unsound proposal | Sensitive dependence caught |
|---|---|---|---|---|---|
| Five agents with the loop | 131 | 100% | 78% | 0% | 22 of 22 |
| Without the rejection loop | 58 | 100% | 39% | 0% | 22 of 22 |
| Without the auditor agent | 90 | 64% | 39% | 22% | 0 of 22 |
| Model + DiCE, no agents | 395 | 12% | 35% | 100% | 0 of 22 |

The 100% of the first two rows holds by construction, since the auditor
applies these checks.

With a language model (Groq free plan, `openai/gpt-oss-20b`, 12 files): 58
agent steps, all written by the model, none fallen back to rules; 8% of its
answers quoted a number no tool had produced and were sent back by the
guard. The same files through a single prompt without tools: the decision
matches the scoring model on 8 files of 12, and none of its 24 proposals
respects the recourse rules. Reading and limits:
[`docs/result-analysis.md`](docs/result-analysis.md).

Real runs with `openai/gpt-oss-120b` on Groq (13 audits, 82 agent steps): 78
steps written by the model, 14 answers rejected by the guards (12 by an
agent's own check, 2 for a number no tool had produced) and 4 fallbacks to
rules, all on the explanation of the same file. The audit of GC-0217 took 8.3
seconds, three generator attempts, two auditor rejections and 8 of 9 steps
written by the model.

Details and figures: [`ml/reports/MODEL_CARD.md`](ml/reports/MODEL_CARD.md).

## Run it

Backend (Python 3.11 or later):

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows; on macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload
```

Interface (Node 20 or later), in a second terminal:

```
cd frontend
npm install
npm run dev
```

The interface opens on http://localhost:5173 and calls the API on port 8000.
The trained model and the prepared data are in the repository, so nothing
has to be downloaded or trained first.

The backend keeps its state in `backend/data/` (created on first run, never
committed): `audit.sqlite` (runs, events, case store), `checkpoints.sqlite`
(LangGraph checkpoints), `traces/` (one JSONL file per run) and `reports/`
(PDF). Delete the folder to start from an empty history; `DATA_DIR` moves it.

### Evaluation and sample reports

```
python eval/run_eval.py        # result tables: full system, ablations, baselines (about one minute)
python eval/llm_preflight.py   # with a provider: checks that the model answers, sets the answer budget
python eval/run_eval.py --llm  # adds the language model runs and the single-prompt baseline
python eval/figures.py         # figures of the result tables
python eval/demo_reports.py    # PDF audit report of the six demo files, in docs/sample-reports/
```

### Language model (optional)

Copy `.env.example` to `backend/.env` and set a provider. Gemini, Groq and a
local Ollama are supported through their OpenAI-compatible endpoints. The
top bar of the interface shows whether the agents run on a model or on rules,
and each step of the audit trail says which one produced it. Free-tier
limits and the matching `LLM_MIN_INTERVAL_SECONDS` are in
[`docs/llm-limits.md`](docs/llm-limits.md).

### Rebuild data, model and reports

```
pip install -r backend/requirements-ml.txt
python ml/prepare_data.py      # decode the raw file, split train / test
python ml/train.py             # train both variants, calibrate, choose thresholds
python ml/select_samples.py    # pick the six demo files from the test set
python ml/report.py            # figures, model card, audit statistics
```

## Repository layout

| Path | Content | Owner |
|---|---|---|
| `backend/app/domain/` | Attribute definitions, encoder, model runtime | Marouane |
| `backend/app/tools/scoring.py`, `counterfactuals.py`, `analysis.py` | Model, SHAP, counterfactual search, file analysis | Marouane |
| `backend/app/agents/` (first three), `agents/base.py`, `llm/` | Agents, guards, LLM client | Marouane |
| `ml/` | Data, training, reports, notebook | Marouane |
| `frontend/` | React, TypeScript and Tailwind interface, product page, brand | Marouane |
| `backend/app/tools/fairness.py`, `report.py` | Fairlearn metrics, plausibility, PDF report | Imane |
| `backend/app/agents/` (last two), `domain/fr.py` | Vérificateur-Équité, Arbitre et Rédacteur, French wording of the letter | Imane |
| `backend/app/graph/` | Graph, step records, JSONL trace, durable runner | Imane |
| `backend/app/memory/` | SQLite checkpointer, case store, run store | Imane |
| `backend/app/main.py` | API: persistence, review, report download | Imane |
| `eval/` | Evaluation runner, baselines, ablations, demo reports, LLM limits | Imane |
| `backend/app/schemas.py` | Shared data contracts | Both |

## Documents

- `docs/work-split.pdf`: who does what, in detail
- `docs/architecture.md`: agents, state, durability, memory, API and event format
- `docs/demo-scenario.md`: order of the six demo files and the point each one makes
- `docs/llm-limits.md`: provider limits and the interval between LLM calls
- `docs/sample-reports/`: PDF audit report of each demo file
- `eval/results/RESULTS.md`: evaluation tables
- `docs/result-analysis.md`: reading of the tables, figures and limits
- `ml/reports/MODEL_CARD.md`: model, policy and audit results
- `ml/notebooks/01_eda.ipynb`: exploratory analysis
- `docs/screenshots/`: interface screens (product page, console, dark and phone layouts)
- `frontend/public/brand/`: logo mark and app icon (SVG and PNG)
- `CONTRIBUTING.md`: branch, commit and review rules
