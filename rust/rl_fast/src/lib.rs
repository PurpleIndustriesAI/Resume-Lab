#![forbid(unsafe_code)]

//! Zero-unsafe, zero-dependency Rust kernels for Violet Relay Resume Lab.
//!
//! Designed for strict behavioral parity under the `rust-anything` workflow:
//! record JS ground truth -> diff Rust port -> benchmark -> clippy/test gate.

use std::collections::HashSet;

/// Lowercase and collapse punctuation/whitespace to single ASCII spaces while keeping `+`, `#`, `.`.
pub fn normalize_term(text: &str) -> String {
    if text.is_empty() {
        return String::new();
    }
    let mut out = String::with_capacity(text.len());
    let mut prev_space = true;
    for ch in text.chars() {
        for lc in ch.to_lowercase() {
            let keep =
                lc.is_ascii_lowercase() || lc.is_ascii_digit() || matches!(lc, '+' | '#' | '.');
            if keep {
                out.push(lc);
                prev_space = false;
            } else if !prev_space {
                out.push(' ');
                prev_space = true;
            }
        }
    }
    if out.ends_with(' ') {
        out.pop();
    }
    out
}

fn is_ascii_alnum(b: u8) -> bool {
    b.is_ascii_lowercase() || b.is_ascii_digit()
}

/// Exact phrase check with alphanumeric boundaries for short terms (<= 3 chars).
pub fn contains_phrase(normalized_haystack: &str, phrase: &str) -> bool {
    let needle = normalize_term(phrase);
    if needle.is_empty() || normalized_haystack.is_empty() {
        return false;
    }
    if needle.chars().count() <= 3 {
        let hay_bytes = normalized_haystack.as_bytes();
        let needle_bytes = needle.as_bytes();
        if needle_bytes.len() > hay_bytes.len() {
            return false;
        }
        let mut start = 0usize;
        while let Some(pos) = normalized_haystack[start..].find(&needle) {
            let abs = start + pos;
            let end = abs + needle_bytes.len();
            let left_ok = abs == 0 || !is_ascii_alnum(hay_bytes[abs - 1]);
            let right_ok = end == hay_bytes.len() || !is_ascii_alnum(hay_bytes[end]);
            if left_ok && right_ok {
                return true;
            }
            start = abs + 1;
            if start >= hay_bytes.len() {
                break;
            }
        }
        false
    } else {
        normalized_haystack.contains(&needle)
    }
}

/// Deduplicated, order-preserving phrase hit scanner for evidence-to-requirement mapping.
pub fn batch_phrase_hits(text: &str, phrases: &[String]) -> Vec<String> {
    let norm = normalize_term(text);
    let mut seen: HashSet<&str> = HashSet::with_capacity(phrases.len());
    let mut hits = Vec::new();
    for p in phrases {
        if !seen.insert(p.as_str()) {
            continue;
        }
        if contains_phrase(&norm, p) {
            hits.push(p.clone());
        }
    }
    hits
}

/// Case-sensitive exact occurrence counts for protected terms (Humanizer safety invariant).
pub fn count_protected_terms(text: &str, terms: &[String]) -> Vec<usize> {
    terms
        .iter()
        .map(|term| {
            if term.is_empty() {
                0
            } else {
                text.matches(term.as_str()).count()
            }
        })
        .collect()
}

/// Count stray BOM, soft-hyphen, and isolated zero-width characters.
pub fn count_invisible_chars(text: &str) -> usize {
    text.chars()
        .filter(|&c| {
            let code = c as u32;
            code == 0x00ad
                || (0x200b..=0x200f).contains(&code)
                || (0x2028..=0x202f).contains(&code)
                || (0x2060..=0x206f).contains(&code)
                || code == 0xfeff
        })
        .count()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_lexical_and_protected_terms() {
        assert_eq!(normalize_term("  Node.js / C++ / AWS! "), "node.js c++ aws");
        assert!(contains_phrase("aws cloud engineer", "aws"));
        assert!(!contains_phrase("claws paws", "aws"));
        assert_eq!(
            count_protected_terms(
                "Python logs and Python tests",
                &["Python".into(), "python".into(), "logs".into()]
            ),
            vec![2, 0, 1]
        );
        assert_eq!(count_invisible_chars("ok\u{200b}\u{feff}"), 2);
    }
}
