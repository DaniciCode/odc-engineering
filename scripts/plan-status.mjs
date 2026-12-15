#!/usr/bin/env node
// Prints the approval state of every plan. Read-only; safe for Claude Code to run.
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { planStates } from './lib/approval.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const states = planStates(root);
if (!states.length) { console.log('No plans found.'); process.exit(0); }
for (const s of states) {
  const fmt = (a) => (a.valid ? `approved ${a.version} by ${a.approver} at ${a.approved_at}` : `not approved (${a.reason})`);
  console.log(`${s.context} ${s.planId} latest ${s.latest}\n  implementation: ${fmt(s.implementation)}\n  publish:        ${fmt(s.publish)}`);
}
