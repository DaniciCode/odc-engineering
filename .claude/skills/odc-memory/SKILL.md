---
name: odc-memory
description: Use to retrieve or record CareerOps AI project memory and engineering standards in Hindsight (memory bank career-development-agent-dev, knowledge bank odc-engineering-standards), to correct a stale memory, or to propose a change to the engineering standards. Called by odc-change-workflow at its retrieve and retain steps.
---

# ODC memory and standards

Two stores with different rules:

| Store | ID | What it holds | Claude may |
| --- | --- | --- | --- |
| Knowledge bank | `odc-engineering-standards` | Approved standards, verbatim, from `knowledge/ODC-Engineering-Standards.md` | Search only |
| Memory bank | `career-development-agent-dev` | Verified project facts: plans, revisions, element paths, ADRs, tests, outcomes, errors and fixes | Reflect, and write through this skill after verification |

Memory is a record of the past, not current state. The live ODC model is current state (GOV-03).

## Retrieve
1. Standards. Search the knowledge bank and quote the passage with its rule ID:
   `hindsight kb search odc-engineering-standards "<topic>"`
   If the result is unclear, read the rule in `knowledge/ODC-Engineering-Standards.md`, which is canonical.
2. Project history. Use `hindsight_reflect` (MCP) or `hindsight memory reflect career-development-agent-dev "<question>"`. Reflect also reaches the linked knowledge bank. Each reflect call costs money, so ask one focused question rather than several broad ones.
3. Never rely on recall alone for standards.
4. Credit memory in replies with a quote block that starts with "From Hindsight memory", and say that it still has to be checked against the live model.

## Retain (only verified facts)
Write only after the fact is checked against the live model or a tool result. Use `hindsight_ingest_document` with:
- Title: `<YYYY-MM-DD> PLAN-nnnn vN <outcome>` (for example `2026-12-20 PLAN-0001 v2 published`).
- Content, in English: date, plan ID and version, asset name and key, revision before and after, full element paths (`App > Flow > Screen > Widget`), tests with their result, publication key, and any error with its fix.
- Record failures as failures.

Never write credentials, tokens, keys, tenant hostnames, production records, user records or personal data. The `scan-memory-writes` hook blocks the obvious cases; it is a backstop, not the rule. Automatic session capture is off on purpose: nothing is retained unless written here.

## Correct a memory
When a memory is wrong or stale, ingest a document titled `Correction: <topic>` stating what memory claimed, what is true now, and the evidence with date. Newer facts supersede older ones. Do not delete memories.

## Propose a standards change
Never write to the knowledge bank, and never promote an observation into a standard yourself.
1. Edit `knowledge/ODC-Engineering-Standards.md` on a branch named `standards/<topic>`, keeping rule IDs stable, and add a line to `knowledge/CHANGELOG.md`.
2. Tell the developer what changed and why, citing the evidence.
3. After the owner merges it, the owner runs `node scripts/kb-ingest.mjs --apply` in their terminal. Claude may run the dry run `node scripts/kb-ingest.mjs` and `node scripts/kb-verify.mjs`.
