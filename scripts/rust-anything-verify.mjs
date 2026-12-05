#!/usr/bin/env node
// Rust-Anything verification gate for `rust/rl_fast`: fmt, clippy, cargo test, release build,
// JS vs Rust 100% parity diff, and throughput benchmark.

import { execSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import {
  jsBatchPhraseHits,
  jsContainsPhrase,
  jsCountInvisibleChars,
  jsCountProtectedTerms,
  jsNormalizeTerm,
  runRustBatch,
  rustStatus,
} from '../integration/rust-bridge.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CRATE_DIR = join(ROOT, 'rust', 'rl_fast');

function cargoEnv() {
  const env = { ...process.env };
  if (process.platform === 'win32') {
    const candidates = [
      'C:\\Program Files (x86)\\Microsoft Visual Studio\\18\\BuildTools\\VC\\Auxiliary\\Build\\vcvars64.bat',
      'C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\BuildTools\\VC\\Auxiliary\\Build\\vcvars64.bat',
      'C:\\Program Files\\Microsoft Visual Studio\\2022\\Community\\VC\\Auxiliary\\Build\\vcvars64.bat',
    ];
    for (const bat of candidates) {
      if (existsSync(bat)) {
        try {
          const out = execSync(`call "${bat}" >nul && set`, { encoding: 'utf8', windowsHide: true });
          for (const line of out.split(/\r?\n/)) {
            const idx = line.indexOf('=');
            if (idx > 0) {
              const k = line.slice(0, idx);
              const v = line.slice(idx + 1);
              for (const existing of Object.keys(env)) {
                if (existing.toLowerCase() === k.toLowerCase()) delete env[existing];
              }
              env[k] = v;
            }
          }
          break;
        } catch {
          // continue fallback
        }
      }
    }
  }
  return env;
}

const env = cargoEnv();
const gates = [
  ['fmt', '--check'],
  ['clippy', '--all-targets', '--', '-D', 'warnings'],
  ['test'],
  ['build', '--release'],
];

for (const args of gates) {
  const res = spawnSync('cargo', args, { cwd: CRATE_DIR, env, encoding: 'utf8', windowsHide: true });
  if (res.status !== 0) {
    console.log(JSON.stringify({ ok: false, failedGate: `cargo ${args.join(' ')}`, stderr: (res.stderr || '').slice(-1200) }, null, 2));
    process.exit(1);
  }
}

const normCases = ['', '  C++ / Node.js & AWS-Cloud!! ', 'Senior AI Engineer (2024-2026)', 'Multiple\t\tTabs\nLines'];
const phraseCases = [['aws cloud engineer', 'aws'], ['claws paws', 'aws'], ['node.js and typescript', 'Node.js'], ['', 'python']];
const invisibleCases = ['clean text', 'a\u200bb\ufeffc\u00ad', ''];
const batchPhrases = ['Python', 'TypeScript', 'AWS', 'Node.js', 'Rust', 'Docker', 'Python'];
const batchTexts = ['Built Python, TypeScript, Node.js, and AWS services.', 'Claws and jaws are not aws.'];
const protTerms = ['Python', 'python', 'AWS', 'logs'];
const protText = 'Reviewed AWS logs using Python and Python workers.';

const reqs = [
  ...normCases.map((t) => ['NORM', t]),
  ...phraseCases.map(([h, p]) => ['CONTAINS', h, p]),
  ...invisibleCases.map((t) => ['INVISIBLE', t]),
  ...batchTexts.map((t) => ['BATCH_HITS', t, ...batchPhrases]),
  ['PROTECTED', protText, ...protTerms],
];

const replies = runRustBatch(reqs);
const mismatches = [];
let idx = 0;

for (const t of normCases) {
  const py = jsNormalizeTerm(t);
  const rs = replies[idx++][0] || '';
  if (py !== rs) mismatches.push({ op: 'normalize', t, py, rs });
}
for (const [h, p] of phraseCases) {
  const py = jsContainsPhrase(h, p);
  const rs = replies[idx++][0] === '1';
  if (py !== rs) mismatches.push({ op: 'contains', h, p, py, rs });
}
for (const t of invisibleCases) {
  const py = jsCountInvisibleChars(t);
  const rs = Number(replies[idx++][0]);
  if (py !== rs) mismatches.push({ op: 'invisible', t, py, rs });
}
for (const t of batchTexts) {
  const py = jsBatchPhraseHits(t, batchPhrases);
  const rs = replies[idx++];
  if (JSON.stringify(py) !== JSON.stringify(rs)) mismatches.push({ op: 'batch', t, py, rs });
}
{
  const py = jsCountProtectedTerms(protText, protTerms);
  const rs = replies[idx++].map(Number);
  if (JSON.stringify(py) !== JSON.stringify(rs)) mismatches.push({ op: 'protected', py, rs });
}

// Benchmark 300x batch phrase matching
const bigText = 'Experienced AI Engineer with Python, TypeScript, Node.js, AWS, Docker, Rust, Greenhouse ATS, and security auditing. '.repeat(25);
const bigSkills = Array.from({ length: 30 }, (_, i) => `Skill_${i}`).concat(['Python', 'TypeScript', 'Node.js', 'AWS', 'Docker', 'Rust']);

const t0 = performance.now();
for (let i = 0; i < 300; i += 1) jsBatchPhraseHits(bigText, bigSkills);
const jsMs = performance.now() - t0;

const benchReqs = Array.from({ length: 300 }, () => ['BATCH_HITS', bigText, ...bigSkills]);
const t1 = performance.now();
runRustBatch(benchReqs);
const rsMs = performance.now() - t1;

const report = {
  ok: mismatches.length === 0,
  rustStatus: rustStatus(),
  gatesPassed: gates.map((g) => `cargo ${g.join(' ')}`),
  recordedParityCases: reqs.length,
  parityMismatches: mismatches,
  benchmark300xBatchPhraseHits: {
    jsMs: Number(jsMs.toFixed(2)),
    rustMs: Number(rsMs.toFixed(2)),
    speedupX: Number((jsMs / Math.max(rsMs, 0.01)).toFixed(2)),
  },
};
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
