#!/usr/bin/env node
// Compares the knowledge bank with the committed manifest and the current standards file.
// Read-only. Exits 1 on any drift.
import { readFileSync, existsSync } from 'node:fs';
import { loadStandards, api, KB_ID } from './lib/standards.mjs';

const MANIFEST = 'knowledge/manifest.json';
if (!existsSync(MANIFEST)) {
  console.error('No manifest yet: run scripts/kb-ingest.mjs --apply first.');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const { docs } = loadStandards();
const problems = [];

for (const d of docs) {
  const m = manifest.documents.find((x) => x.document_id === d.document_id);
  if (!m) problems.push(`${d.document_id}: in the file but not in the manifest`);
  else if (m.sha256 !== d.sha256) problems.push(`${d.document_id}: file changed since last ingestion`);
}

const r = await api('GET', `/v1/default/knowledge-banks/${KB_ID}/documents?limit=500`);
if (!r.ok) {
  problems.push(`Could not list bank documents (${r.status})`);
} else {
  const list = Array.isArray(r.data) ? r.data : r.data?.items || r.data?.documents || [];
  const inBank = new Set(list.map((x) => x.document_id || x.id));
  for (const m of manifest.documents) if (!inBank.has(m.document_id)) problems.push(`${m.document_id}: missing from the bank`);
  for (const id of inBank) if (!manifest.documents.some((m) => m.document_id === id)) problems.push(`${id}: in the bank but not in the manifest`);
}

if (problems.length) {
  console.error(`Drift found (${problems.length}):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`OK: ${manifest.documents.length} documents match standards v${manifest.standards_version} (commit ${manifest.source_commit}).`);
