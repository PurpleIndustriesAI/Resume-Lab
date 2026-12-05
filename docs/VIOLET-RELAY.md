# Violet Relay deployment and service inventory

## Known versus proposed
Prior project planning described Next.js/Vercel, Keycloak OIDC, OpenFGA, PostgreSQL, Bifrost, vLLM and payment systems Stripe/Coinbase. Other plans described Cloudflare Workers, D1, private R2, Queues, Access, Tunnel, DNS/TLS/WAF. These are architecture references, not verified active services, account settings, current DNS or credentials. Do not assume D1 and PostgreSQL are both canonical. Do not enable payments, advertising, analytics or paid model routes as part of this project. Check the actual existing deployment and choose existing approved services over duplicate infrastructure.

## Target hostnames
- `ats.purpleindustries.us`: proposed protected standalone owner workspace.
- `resume.violetrelay.com`: proposed protected staging or product workspace, separate Worker/configuration; keep both apex sites untouched. Alternative later path `/resume` on existing app only after routing/SSO review.
- Never use wildcard DNS or broad domain cookies. Verify both zones and hostname conflicts. Separate environments and service identity per domain; no cross-domain cookie sharing. Use a trusted identity provider and OAuth redirect, not a shared cookie.

`wrangler.jsonc` is the first hostname template; `wrangler.violetrelay.jsonc` is the second. Both disable workers.dev and previews. Do not deploy both by default. The static app has no server-side tenant boundary; use Cloudflare Access before real data, owner-only. A later public product needs server-side authentication/authorization plus audited tenancy, not just a UI toggle.

## Service map, conditional on actual inventory
| Service | Intended use | Required guard |
|---|---|---|
| Cloudflare DNS/TLS/WAF | exact hosts, TLS, rate controls | verify zone, avoid existing records, no origin bypass |
| Access | owner-only beta, staff access | MFA, deny unauthenticated assets/previews, short session |
| Workers Static Assets | initial isolated UI | only public/; no secrets or profiles |
| Next.js/Vercel | existing Violet Relay application if verified | approved deployment adapter; no duplicate hosting; authenticated server routes |
| Keycloak | customer OIDC, later | PKCE, issuer/audience/state/nonce checks, secure HttpOnly host-only cookies |
| OpenFGA | workspace/document permissions | deny by default, server checks every resource, subject from verified token |
| PostgreSQL | approved canonical evidence store | tenant predicates/RLS with independent isolation tests; TLS and backups |
| D1 | optional metadata if existing and approved | avoid duplicate source of truth; enforce explicit tenant checks |
| Private R2 | encrypted source and artifact objects | no public bucket/dev URL; scoped access; expiry/deletion; signed URLs short-lived |
| Queues | bounded parsing/generation jobs | only opaque IDs; tenant-scoped recheck; DLQ sanitized; idempotent |
| Tunnel | reach private model/parse services | service auth/mTLS; no general network access |
| Bifrost/vLLM | approved inference through gateway | explicit model/data permission and budget; fail closed; no cloud fallback |
| Stripe/Coinbase | not required | leave disabled, no billing integration in this release |

## Deployment sequence (owner-approved operator only)
1. Inventory account, routes, repo branch, source version, current identity provider, gateway API/version, retention and data region; create redacted inventory. Confirm policy for microphone and external providers. Review costs and approve budget. No secrets in inventory.
2. Verify Access covers exact hostname, every asset path, preview and alternate endpoints. Choose one config and review dry run with pinned reviewed Wrangler version; do not run unpinned commands. Example after approval: `npx --no-install wrangler deploy --config wrangler.violetrelay.jsonc --dry-run`, then same without dry-run. For Purple Industries choose `wrangler.jsonc`. Install/pin only in a separately authorized dev environment. Keep root unchanged; test logout and denial before entering private data.
3. Run synthetic browser acceptance on both target domains, no private data. Verify CSP, no unexpected analytics or connections, no origin bypass, no shared cookies, root site unaffected. Record deployment version and rollback.
4. Add private APIs only in a separate branch after threat model review. Validate Access JWT signature/issuer/audience/exp against official docs; for customer auth use Keycloak server-side token validation and OpenFGA. Do not trust headers supplied by external clients. Require exact allowed Origin and CSRF protection on cookie-authenticated mutations. Avoid wildcard CORS. Enforce per-tenant rate, size and cost limits. Bind secrets server-side; restrict service token scope and rotate.
5. Test end-to-end tenant isolation, object URLs, revocation, audit integrity, model budget, queues, deletion including backup expiry, disaster recovery and incident response. Document staged rollout and rollback before production. A failed gate means stop.

## Operations
Static MVP has no model costs, database or file retention; Cloudflare plan/Access pricing and limits must be checked by owner. Future inference, parsing, R2, database, egress, speech and logs may cost money; price with actual service plan and load before activation. Keep metadata-only usage receipts and no content logs. Prefer blue/green or versioned rollbacks. No change to live service was performed.
