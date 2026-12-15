# odc-engineering

A memory-first engineering workflow for OutSystems Developer Cloud (ODC), built in public alongside the CareerOps AI app.

Claude Code plans and builds ODC changes through OutSystems MCP. Hindsight provides two kinds of memory: a shared knowledge bank of approved engineering standards, and one memory bank per bounded context for project history. This repository is the canonical, versioned source for everything ODC itself does not hold.

| Path | Contents |
| --- | --- |
| `CLAUDE.md` | The workflow Claude Code follows for every ODC change |
| `knowledge/` | Canonical engineering standards, their changelog and the ingestion manifest |
| `templates/` | Implementation plan, release notes and ADR templates |
| `contexts/<context>/` | Plans, approvals, release notes and ADRs for one bounded context |
| `scripts/` | Knowledge-bank ingestion and verification, and plan approval |
| `docs/` | Architecture, governance and validation scenarios |
| `.claude/settings.json` | Permission tiers for OutSystems and Hindsight tools, and the two hooks |
| `.claude/skills/` | `odc-change-workflow` (plan, approve, implement, publish, verify) and `odc-memory` (retrieve, retain, correct, propose standards) |
| `.claude/agents/` | Read-only `odc-model-inspector` and `odc-standards-reviewer`, and `odc-release-scribe` |
| `.claude/hooks/` | `require-frozen-plan` blocks Mentor and other tenant writes without a valid approval; `scan-memory-writes` blocks secrets and personal data in memory writes |

## Governance in one paragraph
Standards change only through a reviewed commit to `knowledge/`, then an ingestion the owner runs. Before any ODC write, Claude retrieves memory and standards, inspects the live model, analyses consumer impact and writes a versioned plan. The developer approves one exact plan version; any change voids the approval. Publishing needs a second approval. Deployment stays with the developer.

## Scripts
```
node scripts/kb-ingest.mjs                 # dry run: what would change
node scripts/kb-ingest.mjs --apply         # ingest changed sections (add --create-bank the first time)
node scripts/kb-verify.mjs                 # bank matches manifest and file
node scripts/approve-plan.mjs <context> PLAN-0001 v1 [--publish]
node scripts/plan-status.mjs               # approval state of every plan (read-only)
```
The scripts read `HINDSIGHT_API_URL` and `HINDSIGHT_API_KEY` from the environment. No secrets or tenant hostnames are committed.
