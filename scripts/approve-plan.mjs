#!/usr/bin/env node
// Records the developer's approval of one exact plan version. Run by the developer only;
// Claude Code is denied permission to run this script.
// Usage: node scripts/approve-plan.mjs <context> <PLAN-nnnn> <vN> [--publish]
//   without --publish: approves implementation of the plan version
//   with --publish:    approves publishing that already approved version
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const [context, planId, version] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const publish = process.argv.includes('--publish');
if (!context || !/^PLAN-\d{4}$/.test(planId || '') || !/^v\d+$/.test(version || '')) {
  console.error('Usage: node scripts/approve-plan.mjs <context> <PLAN-nnnn> <vN> [--publish]');
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error('Refusing: approval must be typed in an interactive terminal.');
  process.exit(1);
}

const dir = `contexts/${context}/plans/${planId}`;
const planPath = `${dir}/${version}.md`;
const approvalPath = `${dir}/approval.json`;
if (!existsSync(planPath)) { console.error(`Not found: ${planPath}`); process.exit(1); }

const plan = readFileSync(planPath, 'utf8');
const sha256 = createHash('sha256').update(plan, 'utf8').digest('hex');
const blocking = plan.split('\n').filter((l) => /^- \[ \] BLOCKING/i.test(l.trim()));
if (blocking.length) {
  console.error('Refusing: the plan still has open blocking questions:\n  ' + blocking.join('\n  '));
  process.exit(1);
}

const record = existsSync(approvalPath) ? JSON.parse(readFileSync(approvalPath, 'utf8')) : {};
if (publish && (record.implementation?.version !== version || record.implementation?.sha256 !== sha256)) {
  console.error('Refusing: publish approval needs a valid implementation approval for this exact version.');
  process.exit(1);
}

let approver = 'unknown';
try { approver = execSync('git config user.name', { encoding: 'utf8' }).trim(); } catch {}

const kind = publish ? 'PUBLISH' : 'IMPLEMENT';
console.log(`${kind} approval for ${planId} ${version} (${context})\nSHA-256 ${sha256}`);
const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question(`Type ${kind} ${planId} ${version} to approve: `);
rl.close();
if (answer.trim() !== `${kind} ${planId} ${version}`) { console.error('Not approved.'); process.exit(1); }

const entry = { plan: planId, version, sha256, approver, approved_at: new Date().toISOString() };
if (publish) record.publish = entry;
else { record.implementation = entry; delete record.publish; }
writeFileSync(approvalPath, JSON.stringify(record, null, 2) + '\n');
console.log(`Recorded in ${approvalPath}. Any edit to ${planPath} voids this approval.`);
