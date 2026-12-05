#![forbid(unsafe_code)]

//! Minimal zero-dependency stdio protocol worker for `rl_fast`.

use std::io::{self, BufRead, Write};

use rl_fast::{
    batch_phrase_hits, contains_phrase, count_invisible_chars, count_protected_terms,
    normalize_term,
};

fn unescape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        if c == '\\' {
            match chars.next() {
                Some('n') => out.push('\n'),
                Some('r') => out.push('\r'),
                Some('t') => out.push('\t'),
                Some('\\') => out.push('\\'),
                Some(other) => {
                    out.push('\\');
                    out.push(other);
                }
                None => out.push('\\'),
            }
        } else {
            out.push(c);
        }
    }
    out
}

fn escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            other => out.push(other),
        }
    }
    out
}

fn handle_line(line: &str) -> String {
    let parts: Vec<&str> = line.split('\t').collect();
    if parts.is_empty() {
        return "ERR\tempty".to_string();
    }
    match parts[0] {
        "PING" => "OK\trl_fast-0.4.1".to_string(),
        "NORM" if parts.len() >= 2 => {
            format!("OK\t{}", escape(&normalize_term(&unescape(parts[1]))))
        }
        "CONTAINS" if parts.len() >= 3 => {
            let hit = contains_phrase(&unescape(parts[1]), &unescape(parts[2]));
            format!("OK\t{}", if hit { "1" } else { "0" })
        }
        "BATCH_HITS" if parts.len() >= 2 => {
            let text = unescape(parts[1]);
            let phrases: Vec<String> = parts[2..].iter().map(|p| unescape(p)).collect();
            let hits = batch_phrase_hits(&text, &phrases);
            if hits.is_empty() {
                "OK".to_string()
            } else {
                let enc: Vec<String> = hits.iter().map(|h| escape(h)).collect();
                format!("OK\t{}", enc.join("\t"))
            }
        }
        "PROTECTED" if parts.len() >= 2 => {
            let text = unescape(parts[1]);
            let terms: Vec<String> = parts[2..].iter().map(|t| unescape(t)).collect();
            let counts: Vec<String> = count_protected_terms(&text, &terms)
                .into_iter()
                .map(|n| n.to_string())
                .collect();
            if counts.is_empty() {
                "OK".to_string()
            } else {
                format!("OK\t{}", counts.join("\t"))
            }
        }
        "INVISIBLE" if parts.len() >= 2 => {
            format!("OK\t{}", count_invisible_chars(&unescape(parts[1])))
        }
        _ => "ERR\tunknown_op".to_string(),
    }
}

fn main() {
    let stdin = io::stdin();
    let stdout = io::stdout();
    let mut out = io::BufWriter::new(stdout.lock());
    for line_res in stdin.lock().lines() {
        let Ok(line) = line_res else {
            break;
        };
        if line.is_empty() {
            continue;
        }
        let reply = handle_line(&line);
        if writeln!(out, "{reply}").is_err() || out.flush().is_err() {
            break;
        }
    }
}
