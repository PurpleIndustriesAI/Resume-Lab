# Deployment runbook | ats.purpleindustries.us

## Decision and prerequisites

Use Cloudflare Workers Static Assets rather than a server or database in phase one. The app performs evaluation in the browser and needs no API credentials. The proposed subdomain keeps the existing apex website untouched. This is a design choice, not a finding about the current DNS provider. Verify ownership of purpleindustries.us, DNS zone status, current ats record, TLS and existing routes in the owner's dashboard. Do not change nameservers or replace an existing DNS record without explicit approval. If the zone is not active on Cloudflare, stop; use the existing hosting provider with equivalent SSO/access controls, or obtain separate owner approval for a migration.

## Stage A: local review

Run `npm test` and `npm start`. Open the loopback address. Load the fictional demo and exercise both valid and failing cases. Review code and headers. Confirm no private data is present in the ZIP or public directory. Approve the deployment diff and subdomain before account actions.

## Stage B: protected staging and production

1. In Cloudflare Zero Trust, configure an identity provider with MFA. Create a self-hosted Access application for the exact proposed host `ats.purpleindustries.us` covering all paths. Allow only individually approved identities; no Everyone, Bypass, public links or domain-wide allow. Use a short session (e.g. 1 hour), subject to owner policy. Confirm MFA via the identity provider or Access configuration. If the application cannot be configured before the hostname exists, deploy only fictional static assets, finish protection immediately and do not enter private data until the unauthenticated tests pass.
2. Review `wrangler.jsonc`. It deliberately disables `workers.dev` and preview URLs and uses a custom domain for the Worker. Verify these settings after deployment, including any version URLs created by the account. Keep previews disabled or protect separately. No API binding or secrets are necessary for this static implementation.
3. On a trusted developer machine, install or run a reviewed, pinned Wrangler release (record the exact version and integrity in release notes). Check `npx wrangler --version` and authenticate with `npx wrangler login`, or use a short-lived least-privilege CI token stored in a secret manager. Do not copy tokens into chat or commit them. Check account with `npx wrangler whoami`. Do not run deployment from an untrusted agent.
4. With owner approval, run `npx wrangler deploy --dry-run` and inspect output; then `npx wrangler deploy`. Only `public/` is served. If the dry run or custom domain setup reports a conflict, stop rather than force a DNS replacement. Cloudflare creates the custom domain record and certificate for an eligible zone.
5. Check DNS, certificate and hostname in the dashboard. Do not mark complete until the acceptance tests below pass. If they fail, disable the custom route or remove the new deployment using owner-approved rollback.

## Stage C: release acceptance

- In a new incognito browser with no authenticated session, test `/`, `/index.html`, `/app.mjs`, `/engine.mjs` and `/style.css`. Every URL must be redirected to approved authentication or denied. None should return application assets before authorization. Test unapproved identity denial; test approved identity and logout. Verify alternate workers.dev and preview URLs are not serving the app.
- Check authenticated responses contain CSP, no-store, noindex, nosniff, frame denial, referrer and permission headers. Confirm the browser console has no errors and network inspector shows no candidate input in URL, headers, payloads, analytics, errors or third-party calls. Use a fictional canary, never real confidential information.
- Verify unauthorized/expired session behavior, no browser storage entries for candidate data, no unexpected outbound traffic, no account-wide changes and no root site disruption.
- Verify generation, report, export lock, input invalidation, deletion, desktop/mobile layout. Validate the browser test in the target environment. Record deployment version, route, reviewer and time. Obtain owner acceptance before real private data entry.

## Rollback and operations

Keep the last known good source and deployment version. On release defects, restore the previous known-good Worker deployment through the dashboard, or disable the new hostname if no good version exists. Do not remove unrelated DNS records. Keep authentication enforced during rollback. Test again before reopening. For security incidents: restrict Access, stop use, preserve minimal metadata, revoke affected sessions/tokens, investigate and notify the owner. Private exports on user devices must be handled separately.

## Cost and expansion

MVP uses only static assets and Access. Check current Cloudflare plan limits, identity licensing and billing before activating; no paid tier or external model is assumed. See official pricing https://www.cloudflare.com/plans/ and https://developers.cloudflare.com/workers/platform/pricing/. No model token expense in MVP. Future private database, document processing or model API use requires a separately approved budget, data retention policy and access model.

## Sources (checked 2026-12-05)

- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/static-assets/headers/
- https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/workers/wrangler/configuration/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/
- https://developers.cloudflare.com/cloudflare-one/access-controls/policies/mfa-requirements/

Exact dashboard labels and account-specific features can change. The configuration has not been applied to a real Cloudflare account.

## Violet Relay second target
Read `VIOLET-RELAY.md`. A separate `wrangler.violetrelay.jsonc` targets `resume.violetrelay.com`. Both are proposals, not actual DNS findings. Freechain is upload-only; all commands above are instructions for a later authorized operator. Do not deploy from an upload task. Test all newly added modules and DOCX export too. Microphone permission is same-origin only; require on-device browser support and explicit user action. Browser verification was blocked in this environment, so staging browser QA is mandatory.
