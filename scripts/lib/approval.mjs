// Shared approval checks for plans. Read-only: never writes an approval record.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const sha256File = (path) =>
  createHash('sha256').update(readFileSync(path, 'utf8'), 'utf8').digest('hex');

const versionNumber = (name) => Number((/^v(\d+)\.md$/.exec(name) || [])[1] || 0);

// Returns one entry per plan folder with the state of its approvals.
export function planStates(root) {
  const states = [];
  const contextsDir = join(root, 'contexts');
  if (!existsSync(contextsDir)) return states;
  for (const context of readdirSync(contextsDir)) {
    const plansDir = join(contextsDir, context, 'plans');
    if (!existsSync(plansDir)) continue;
    for (const planId of readdirSync(plansDir).filter((d) => /^PLAN-\d{4}$/.test(d))) {
      const dir = join(plansDir, planId);
      const versions = readdirSync(dir).filter((f) => /^v\d+\.md$/.test(f)).sort((a, b) => versionNumber(a) - versionNumber(b));
      const latest = versions.at(-1)?.replace(/\.md$/, '') || null;
      const approvalPath = join(dir, 'approval.json');
      let record = {};
      try { record = existsSync(approvalPath) ? JSON.parse(readFileSync(approvalPath, 'utf8')) : {}; } catch { record = { invalid: true }; }
      const check = (entry) => {
        if (!entry) return { valid: false, reason: 'no approval recorded' };
        const planPath = join(dir, `${entry.version}.md`);
        if (!existsSync(planPath)) return { valid: false, reason: `${entry.version}.md is missing` };
        if (entry.version !== latest) return { valid: false, reason: `approved ${entry.version}, but ${latest} is newer (DEL-03)` };
        if (sha256File(planPath) !== entry.sha256) return { valid: false, reason: `${entry.version}.md changed after approval` };
        return { valid: true, version: entry.version, approver: entry.approver, approved_at: entry.approved_at };
      };
      const implementation = record.invalid ? { valid: false, reason: 'approval.json is not valid JSON' } : check(record.implementation);
      let publish = record.invalid ? { valid: false, reason: 'approval.json is not valid JSON' } : check(record.publish);
      if (publish.valid && (!implementation.valid || implementation.version !== publish.version)) {
        publish = { valid: false, reason: 'publish approval has no matching implementation approval' };
      }
      states.push({ context, planId, latest, implementation, publish });
    }
  }
  return states;
}
