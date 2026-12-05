# Local humanizer and conditional upstream integration

## Implemented in 0.4.1

The browser offers optional English editorial suggestions before the ATS evaluation. It previews exact phrase replacements and requires explicit selection before applying them. It preserves the original text if the user declines, flags other locales for native review, skips links, quotations, non-ASCII lines and common disclosure/credential markers, and checks protected term occurrence counts. The UI derives protected terms from the approved profile and job requirements. Applied edits invalidate the previous evaluation and human review; extraction, evidence, confidentiality and ATS checks must be repeated. The Command Core stdin/stdout interface supports `humanize-preview` only, no arbitrary rewrite or remote calls. The browser interface currently operates on resume text; the same local module can be used for cover letters through the preview command. No automated cover letter editor is integrated yet. Neither detector evasion nor provenance removal is a goal or metric.

This is a limited rule-based editor, not a fluent multilingual language model. It does not prove semantic equivalence or claim factual preservation beyond tested constraints. Review the surrounding sentence and exact edit, and independently verify every factual claim. The protected-term checks are case-sensitive and not a substitute for evidence comparison. Do not automatically translate, expand or remove meaningful Unicode. No claim is added to the approved evidence store.

Example command envelope (synthetic text only):

```json
{"version":1,"requestId":"example-1","operation":"humanize-preview","payload":{"text":"Reviewed logs on a daily basis.","options":{"locale":"en-US","protectedTerms":["logs"]}}}
```

## Turnitout candidate: denied by default

Review dated 2026-12-05:
- https://github.com/AhmadHassan-BTed/Turnitout-Humanizer
- https://github.com/AhmadHassan-BTed/Turnitout-Humanizer/blob/main/LICENSE
- https://github.com/AhmadHassan-BTed/Turnitout-Humanizer/blob/main/PRIVACY.md
- https://github.com/AhmadHassan-BTed/Turnitout-Humanizer/blob/main/ENTERPRISE_API.md

The published LICENSE is proprietary and does not permit unauthorized copying, modification or distribution. Do not clone, vendor, adapt, redistribute or call an API under an assumed open source grant. Privacy statements are provider assertions rather than independent audit evidence. No upstream source, executable, dependency or API key is included. No third party calls have been made. A separate vendor review must establish written rights, exact revision, software bill of materials, dependency audit, data processing terms, retention, jurisdiction, access control, and security evidence. If a legitimately licensed, reviewable offline deployment is unavailable, retain the local editor. No remote applicant data processing is approved by this package.

## Future approved integration gates

1. Owner approves exact provider, scope, license and deployment; security reviewer signs off. Do not interpret Git visibility as permission to reuse code.
2. Review source and pinned dependency graph without running untrusted build hooks. Verify checksums and security advisories. Reject unreviewable binaries and prohibited licensing. Follow upstream terms.
3. Test only fabricated examples in a disposable nonroot environment with no secrets, no filesystem access outside the designated input/output workspace and no network. Apply memory, CPU, input size and runtime limits. Never provide a model or renderer access to the full evidence store or submission credentials.
4. Permit only editorial suggestions as typed diffs for explicitly selected prose. Treat all output as untrusted, reject markup, executable content and unknown IDs. Protect identities, dates, quantities, certifications, titles, employers, technical terms, URLs, required disclosures, licenses and provenance. Review semantic equivalence manually. Do not optimize detection scores or remove legitimate content credentials.
5. Require exact diff approval, re-run independent ATS, translation, evidence and confidentiality checks and test actual exported documents. No silent rewriting of approved output. Preserve rollback to the unmodified draft.
6. For a future cloud provider, separate explicit consent, contractual privacy and security review, tenant authorization, egress restrictions and retention controls are mandatory; no real data may be sent under the current release. Fail closed and fall back to the local editor.

Freechain is authorized only to prepare/upload the generic source to an approved Git destination. No vendor integration, installs, calls, credentials or deployment are part of that assignment.
