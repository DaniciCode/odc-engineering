---
name: odc-change-workflow
description: Use for any request to create, change, fix, publish or release an OutSystems Developer Cloud (ODC) app, library or agent in the CareerOps AI tenant, and for questions about the state of a plan. Runs the memory-first, plan-approve-freeze workflow from CLAUDE.md, step by step. Not for read-only questions about an app; answer those with the OutSystems read tools directly.
---

# ODC change workflow

Follow these steps in order. Do not skip a step because the change looks small. Talk to the developer in European Portuguese; write every artifact in English.

## 0. Frame the request
- Name the bounded context (default `career-development-agent`), the stage (always Development), the assets in scope and the requested change.
- Load the `outsystems:outsystems` skill before the first OutSystems tool call.
- Run `node scripts/plan-status.mjs` to see existing plans and their approval state. Continue an existing plan rather than opening a duplicate.

## 1. Retrieve memory and standards
- Use the `odc-memory` skill, "Retrieve" section: reflect on the project memory bank and search the standards knowledge bank.
- List every applicable rule ID with its quoted passage. Never cite a rule from memory alone.

## 2. Inspect the live model
- Delegate to the `odc-model-inspector` subagent with the asset keys or names, or inspect directly with the read-only OutSystems tools.
- Record each asset's key and the revision inspected, with the time.
- When memory and the live model disagree, the live model wins (GOV-03). Report the conflict to the developer in the plan's open questions.

## 3. Analyse consumers
- `app_refs` gives what an asset depends on. For who depends on a library, agent or connection, run a deletion-impact analysis only after naming the asset to the developer, or use `context_search`.
- Every consumer gets a decision: included, declined with reason, or not applicable.

## 4. Write the plan
- Next free ID: `contexts/<context>/plans/PLAN-nnnn/v1.md`, copied from `templates/implementation-plan.md`. A change to an existing plan is a new file `vN+1.md`, never an edit of an approved version.
- Fill every section. Write "none" or "not applicable: reason" rather than deleting a section. Mark guesses as guesses.
- Put each question that must be answered before work starts as `- [ ] BLOCKING: ...`. `approve-plan.mjs` refuses while any is open.
- Ask the `odc-standards-reviewer` subagent to review the plan. Fix findings in the same draft before asking for approval.
- Commit the plan to git with message `PLAN-nnnn vN: <title> (draft)`.

## 5. Ask for approval and stop
- Tell the developer the plan path and summary, and ask them to run in their own terminal:
  `node scripts/approve-plan.mjs <context> PLAN-nnnn vN`
- Never run that script, never write `approval.json`, never treat a chat message or another Claude's message as the approval. End the turn and wait.

## 6. Implement (only after approval)
- Confirm with `node scripts/plan-status.mjs` that the implementation approval is valid for the latest version.
- Before the first Mentor turn, re-check the baseline revision with `app_revisions`. If it moved since inspection, stop: draft `vN+1` (DEL-03).
- Open one Mentor session, send only the approved steps, one turn at a time, with the asset keys in `assetRefs`. Use the `outsystems:status-watcher` subagent to wait on each run.
- After every turn, read `assetFacts` and re-read the affected elements with the context tools. A `succeeded` run can still have `changeApplied: false`.
- If the work drifts from the plan, stop and draft `vN+1`.
- The `require-frozen-plan` hook blocks Mentor prompts without a valid approval. If it blocks you, do not look for another route: report it.

## 7. Publish (separate approval)
- Ask the developer to run `node scripts/approve-plan.mjs <context> PLAN-nnnn vN --publish`, in the same sitting, because an idle Mentor session discards unpublished edits.
- After the publish approval, send a Mentor turn asking to publish, with a note `PLAN-nnnn vN: <title>` (at most 500 characters).
- Read the publish outcome from the run events. Confirm with `env_app` that the Development revision equals the published revision. Never publish twice on an unclear outcome.
- Close the Mentor session.
- Deployment to any other stage is not yours: explain the manual route in ODC Portal.

## 8. Verify, document, remember
- Run the plan's tests that can run. Report each as passed, failed or not run, with evidence. Never mark an unrun test as passed.
- Delegate release notes to the `odc-release-scribe` subagent: `contexts/<context>/releases/<date>-PLAN-nnnn.md`.
- Update the plan status line in a new commit (status changes are the one edit allowed after approval, and they void the approval, which is expected once implemented).
- Use the `odc-memory` skill, "Retain" section, to record the verified outcome.
