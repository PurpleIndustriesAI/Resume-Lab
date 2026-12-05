// Zero-dependency Rust bridge for Violet Relay Resume Lab with transparent pure-JS fallback.

import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);
const BIN_NAME = process.platform === 'win32' ? 'rl_fast.exe' : 'rl_fast';

export function findRustBinary() {
  const override = (process.env.RESUME_LAB_RUST_BIN || '').trim();
  if (override && existsSync(override)) return override;
  const candidates = [
    join(ROOT, 'rust', 'rl_fast', 'target', 'release', BIN_NAME),
    join(ROOT, 'rust', 'rl_fast', 'target', 'debug', BIN_NAME),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return '';
}

function escapeField(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}

function unescapeField(s) {
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '\\' && i + 1 < s.length) {
      const n = s[i + 1];
      out += n === 'n' ? '\n' : n === 'r' ? '\r' : n === 't' ? '\t' : n === '\\' ? '\\' : '\\' + n;
      i += 1;
    } else {
      out += s[i];
    }
  }
  return out;
}

export function jsNormalizeTerm(text) {
  if (!text) return '';
  return String(text).toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function jsContainsPhrase(normalizedHaystack, phrase) {
  const needle = jsNormalizeTerm(phrase);
  if (!needle || !normalizedHaystack) return false;
  if ([...needle].length <= 3) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(normalizedHaystack);
  }
  return normalizedHaystack.includes(needle);
}

export function jsBatchPhraseHits(text, phrases) {
  const norm = jsNormalizeTerm(text);
  const seen = new Set();
  const hits = [];
  for (const p of phrases) {
    if (seen.has(p)) continue;
    seen.add(p);
    if (jsContainsPhrase(norm, p)) hits.push(p);
  }
  return hits;
}

export function jsCountProtectedTerms(text, terms) {
  const src = String(text ?? '');
  return terms.map((t) => {
    if (!t) return 0;
    let count = 0;
    let pos = 0;
    while ((pos = src.indexOf(t, pos)) !== -1) {
      count += 1;
      pos += t.length;
    }
    return count;
  });
}

export function jsCountInvisibleChars(text) {
  const matches = String(text ?? '').match(/[\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g);
  return matches ? matches.length : 0;
}

export function runRustBatch(requests) {
  const bin = findRustBinary();
  if (!bin) throw new Error('Rust rl_fast binary not built');
  const stdin = requests.map((parts) => parts.map(escapeField).join('\t')).join('\n') + '\n';
  const stdout = execFileSync(bin, [], { input: stdin, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, windowsHide: true });
  return stdout
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => {
      const parts = line.split('\t');
      if (parts[0] !== 'OK') throw new Error(`rl_fast error: ${line}`);
      return parts.slice(1).map(unescapeField);
    });
}

export function rustStatus() {
  const bin = findRustBinary();
  const disabled = ['1', 'true', 'yes'].includes((process.env.RESUME_LAB_DISABLE_RUST || '').toLowerCase());
  const info = { available: Boolean(bin) && !disabled, disabledByEnv: disabled, binaryPath: bin, fallback: 'pure_js' };
  if (info.available) {
    try {
      info.version = runRustBatch([['PING']])[0][0];
    } catch (err) {
      info.available = false;
      info.error = String(err.message || err);
    }
  }
  return info;
}
