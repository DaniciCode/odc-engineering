#!/usr/bin/env node
// Ingests the canonical standards into the shared knowledge bank by stable document ID.
// Run by the standards owner only. Dry run by default; pass --apply to write.
// Usage: node scripts/kb-ingest.mjs [--apply] [--create-bank]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { loadStandards, api, KB_ID, STANDARDS_FILE } from './lib/standards.mjs';

const apply = process.argv.includes('--apply');
const createBank = process.argv.includes('--create-bank');
const MANIFEST = 'knowledge/manifest.json';

function gitState() {
  try {
    const dirty = execSync(`git status --porcelain -- ${STANDARDS_FILE}`, { encoding: 'utf8' }).trim();
    const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    return { dirty: dirty.length > 0, commit };
  } catch {
    return { dirty: true, commit: 'none' };
  }
}

const { version, docs } = loadStandards();
const git = gitState();
if (apply && git.dirty) {
  console.error('Refusing to ingest: the standards file has uncommitted changes. Commit it first.');
  process.exit(1);
}

const previous = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { documents: [] };
const prevById = Object.fromEntries(previous.documents.map((d) => [d.document_id, d]));
const changed = docs.filter((d) => prevById[d.document_id]?.sha256 !== d.sha256);
const removed = previous.documents.filter((p) => !docs.some((d) => d.document_id === p.document_id));

console.log(`Standards v${version} at commit ${git.commit}: ${docs.length} documents, ${changed.length} new or changed, ${removed.length} to delete.`);
for (const d of changed) console.log(`  upsert ${d.document_id}`);
for (const d of removed) console.log(`  delete ${d.document_id}`);

if (!apply) {
  console.log('Dry run. Re-run with --apply to write to the knowledge bank.');
  process.exit(0);
}

if (createBank) {
  const r = await api('POST', '/v1/default/knowledge-banks', { bank_id: KB_ID });
  if (!r.ok && r.status !== 409) throw new Error(`Create bank failed (${r.status}): ${JSON.stringify(r.data)}`);
  console.log(r.status === 409 ? `Bank ${KB_ID} already exists.` : `Created bank ${KB_ID}.`);
}

if (changed.length) {
  const items = changed.map(({ document_id, text, tags, filename }) => ({ document_id, text, tags, filename }));
  const r = await api('POST', `/v1/default/knowledge-banks/${KB_ID}/ingest`, { items, async: false });
  if (!r.ok) throw new Error(`Ingest failed (${r.status}): ${JSON.stringify(r.data)}`);
  console.log('Ingest response:', JSON.stringify(r.data));
}

for (const d of removed) {
  const r = await api('DELETE', `/v1/default/knowledge-banks/${KB_ID}/documents/${encodeURIComponent(d.document_id)}`);
  if (!r.ok && r.status !== 404) throw new Error(`Delete ${d.document_id} failed (${r.status})`);
}

const manifest = {
  knowledge_bank: KB_ID,
  standards_version: version,
  source_commit: git.commit,
  ingested_at: new Date().toISOString(),
  documents: docs.map(({ document_id, filename, tags, sha256 }) => ({ document_id, filename, tags, sha256 })),
};
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest written. Commit ${MANIFEST} to record this ingestion.`);
