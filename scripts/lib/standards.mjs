// Splits the canonical standards file into knowledge-bank documents with stable IDs.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const STANDARDS_FILE = 'knowledge/ODC-Engineering-Standards.md';
export const KB_ID = 'odc-engineering-standards';

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

export function loadStandards(path = STANDARDS_FILE) {
  const raw = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const version = (raw.match(/^Version:\s*([\w.]+)/m) || [])[1] || 'unknown';
  const parts = raw.split(/^(?=## )/m);
  const docs = [];
  docs.push(makeDoc('odc-std-scope', 'scope', parts[0], version));
  for (const part of parts.slice(1)) {
    const heading = part.split('\n', 1)[0].replace(/^##\s*/, '').trim();
    let family = heading.split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    if (/^review and maintenance/i.test(heading)) family = 'maintenance';
    // Prefix every section with the file header so a passage keeps its version and status context.
    const header = `ODC Engineering Standards v${version}\n\n`;
    docs.push(makeDoc(`odc-std-${family}`, family, header + part, version));
  }
  const ids = docs.map((d) => d.document_id);
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error(`Duplicate document ID ${dup}: check the ## headings`);
  return { version, docs };
}

function makeDoc(id, family, text, version) {
  const body = text.trim() + '\n';
  return {
    document_id: id,
    filename: `${id}.md`,
    text: body,
    tags: [`family:${family}`, `std-version:${version}`, 'status:approved', 'source:odc-engineering-repo'],
    sha256: sha256(body),
  };
}

export function apiConfig() {
  const url = (process.env.HINDSIGHT_API_URL || 'https://api.hindsight.ai').replace(/\/$/, '');
  const key = process.env.HINDSIGHT_API_KEY || process.env.HINDSIGHT_API_TOKEN;
  if (!key) throw new Error('Set HINDSIGHT_API_KEY in your user environment first.');
  return { url, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } };
}

export async function api(method, path, body) {
  const { url, headers } = apiConfig();
  const res = await fetch(`${url}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, ok: res.ok, data };
}
