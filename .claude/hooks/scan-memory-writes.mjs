#!/usr/bin/env node
// PreToolUse hook. Blocks writes to Hindsight memory that contain secrets, personal data or
// tenant hostnames. Covers the Hindsight MCP write tools and shell commands that call the
// hindsight CLI to retain or ingest. Fails closed: any error blocks the call.

const PATTERNS = [
  ['Hindsight API key', /\bhsk_[A-Za-z0-9_-]{8,}/],
  ['API key or token', /\b(sk|pk|rk)-[A-Za-z0-9_-]{16,}/],
  ['GitHub token', /\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{16,}/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['JSON Web Token', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ['Bearer credential', /\bbearer\s+[A-Za-z0-9._~+/-]{16,}=*/i],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['password or secret assignment', /\b(password|passwd|pwd|secret|api[_-]?key|client[_-]?secret|token)\s*[:=]\s*["']?[^\s"']{6,}/i],
  ['email address', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
  ['phone number', /(?<![\w.-])(\+\d[\d\s().-]{7,}\d|\d{3}[\s.]?\d{3}[\s.]?\d{3})(?![\w.-])/],
  ['ODC tenant hostname', /\b[a-z0-9-]+\.outsystems\.(dev|app|cloud)\b/i],
  ['IBAN', /\b[A-Z]{2}\d{2}[A-Z0-9 ]{11,30}\b/],
];

const ALLOWED_EMAILS = [/@users\.noreply\.github\.com$/i, /@anthropic\.com$/i];

const deny = (reason) => {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
  process.exit(0);
};

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw || '{}');
    const tool = String(input.tool_name || '');
    let text;
    if (tool === 'Bash' || tool === 'PowerShell') {
      const command = String(input.tool_input?.command || '');
      if (!/\bhindsight(\.exe)?\b[\s\S]*\b(retain|ingest|document|memory\s+add)\b/i.test(command)) process.exit(0);
      text = command;
    } else {
      text = JSON.stringify(input.tool_input ?? {});
    }
    const findings = [];
    for (const [label, re] of PATTERNS) {
      const m = text.match(re);
      if (!m) continue;
      if (label === 'email address' && ALLOWED_EMAILS.some((a) => a.test(m[0]))) continue;
      findings.push(label);
    }
    if (findings.length) {
      deny(`Blocked memory write: it appears to contain ${findings.join(', ')}. Remove or replace with [redacted] and retry. Memory must never hold credentials, personal data or tenant hostnames.`);
    }
    process.exit(0);
  } catch (err) {
    deny(`Blocked: the memory scan failed (${err.message}).`);
  }
});
