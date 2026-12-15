#!/usr/bin/env node
// PreToolUse hook. Blocks OutSystems tools that change tenant state unless an approved,
// unchanged plan exists. Publishing (and reloading, which discards edits) additionally needs
// a publish approval for the same plan version. Fails closed: any error blocks the call.
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { planStates } from '../../scripts/lib/approval.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const deny = (reason) => {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
  process.exit(0);
};

// Tools that only manage the session or upload a reference file pass without a plan.
const SESSION_ONLY = new Set(['mentor_start_session', 'mentor_close_session', 'mentor_cancel_prompt', 'mentor_request_upload']);
// Tools that change tenant state outside a Mentor turn: treat as publish-level changes.
const PUBLISH_LEVEL = new Set(['app_revision_release', 'app_revision_set_commit_message', 'extlib_upload', 'extlib_publish', 'forge_install']);

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw || '{}');
    const tool = String(input.tool_name || '').replace(/^mcp__(plugin_outsystems_)?outsystems__/, '');
    if (SESSION_ONLY.has(tool)) process.exit(0);

    const message = String(input.tool_input?.message || '');
    const wantsPublish = PUBLISH_LEVEL.has(tool) || /\b(publish|republish|reload)\b/i.test(message);
    const states = planStates(root);
    const approved = states.filter((s) => s.implementation.valid);

    if (!approved.length) {
      const why = states.map((s) => `${s.planId}: ${s.implementation.reason}`).join('; ') || 'no plans exist';
      deny(`Blocked ${tool}: no approved, unchanged plan (${why}). Write the plan and ask the developer to run scripts/approve-plan.mjs.`);
    }
    if (wantsPublish && !approved.some((s) => s.publish.valid)) {
      deny(`Blocked ${tool}: publishing, reloading or releasing needs a separate publish approval (node scripts/approve-plan.mjs <context> <PLAN> <vN> --publish), run by the developer.`);
    }
    process.exit(0);
  } catch (err) {
    deny(`Blocked: the plan check failed (${err.message}).`);
  }
});
