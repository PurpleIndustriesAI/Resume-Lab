#!/usr/bin/env node
// Generic structural Security & PII audit for Violet Relay Resume Lab.
// Checks non-allowlisted emails, local user paths, private keys, secret tokens,
// SSN patterns, sensitive files, and optional private denylist patterns supplied
// via PII_AUDIT_DENYLIST (comma-separated, never committed to source control).

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SKIP_DIRS = new Set(['.git', 'node_modules', 'target', '__pycache__']);
const SKIP_EXTS = new Set(['.png', '.jpg', '.jpeg', '.ico', '.exe', '.zip', '.pdf']);
const ALLOW_EMAIL = ['example.com', 'example.org', 'example.net', 'example.test', 'example.invalid', 'users.noreply.github.com', 'noreply.github.com'];
const ALLOW_USER_PATHS = ['\\candidate', '\\example', '\\user', '\\alice', '\\alex', '\\demo'];

const CHECKS = [
  ['email_address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ['local_user_path', /[A-Za-z]:\\Users\\[A-Za-z0-9._-]+/gi],
  ['private_key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
  ['secret_token', /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{24,}|AKIA[0-9A-Z]{16})\b/g],
  ['ssn_pattern', /\b\d{3}-\d{2}-\d{4}\b/g],
];

const extraTerms = (process.env.PII_AUDIT_DENYLIST || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
if (extraTerms.length) {
  const esc = extraTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  CHECKS.push(['custom_denylist', new RegExp(`\\b(?:${esc.join('|')})\\b`, 'gi')]);
}

const findings = [];
if (existsSync(join(ROOT, '.github', 'workflows'))) {
  findings.push('POLICY: .github/workflows exists');
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full);
      continue;
    }
    const rel = relative(ROOT, full).replace(/\\/g, '/');
    if (rel === 'scripts/security-pii-audit.mjs' || SKIP_EXTS.has(extname(name).toLowerCase())) continue;
    const text = readFileSync(full, 'utf8');
    for (const [label, rx] of CHECKS) {
      rx.lastIndex = 0;
      let m;
      while ((m = rx.exec(text)) !== null) {
        const val = m[0];
        if (label === 'email_address' && ALLOW_EMAIL.some((d) => val.toLowerCase().endsWith(d))) continue;
        if (label === 'local_user_path' && ALLOW_USER_PATHS.some((p) => val.toLowerCase().endsWith(p))) continue;
        findings.push(`${label.toUpperCase()}: ${rel} matched ${JSON.stringify(val)}`);
      }
    }
  }
}

walk(ROOT);
if (findings.length) {
  for (const f of findings) console.log('BLOCK:', f);
  console.log(`Audit FAILED with ${findings.length} finding(s).`);
  process.exit(1);
}
console.log(`Resume Lab Security/PII audit PASSED cleanly on ${ROOT}.`);
