# Founder Command Execution Architecture

## Current state

The Founder Command Center currently saves command drafts and workspace settings in browser local storage. It does not execute source changes, create releases, or schedule shared themes. Do not describe those local settings as cross-device or live app functionality.

The founder allowlist is based on the two immutable profile UUIDs in `src/lib/founder-access.ts`. That check is suitable for displaying the founder UI, but a browser-side check is not an authorization boundary for a server endpoint.

## Security requirements

1. Never accept arbitrary shell commands, JavaScript, SQL, or executable code from the browser.
2. Keep GitHub App private keys, installation tokens, and deployment credentials in server-side secret storage only.
3. Authenticate every request on the server. Verify the caller against the immutable founder profile IDs or a separately provisioned founder identity provider. Never trust a client-supplied profile ID.
4. Use a narrow allowlist of supported change operations and validate every input with a schema and size limits.
5. Treat AI output and user instructions as untrusted proposals. Generate a patch for review; do not execute generated code.
6. Apply changes only to a new, isolated branch. Never write directly to the production branch from the command endpoint.
7. Require explicit founder approval of the exact diff before opening or updating a pull request.
8. Run formatting, lint, tests, dependency/security checks, and a production build in GitHub Actions.
9. Require successful checks and a separate approval before merging. Deployment remains governed by the repository's protected release workflow.
10. Record an audit trail for request, authenticated actor, proposed diff hash, approval, CI result, PR, and release. Do not store secrets or private key material in the audit log.

## Proposed workflow

`DRAFT → VALIDATE → ANALYSE → PROPOSE DIFF → FOUNDER APPROVAL → BRANCH/PR → CI CHECKS → RELEASE APPROVAL → DEPLOY`

Every transition must be server-validated. Failed validation or CI must stop the workflow and preserve the proposal for correction.

## Service boundaries

- **Founder UI:** collects the instruction and displays proposal, diff, checks, and approval controls.
- **Command API:** authenticates the actor, validates the request, creates an immutable job record, and returns job status.
- **Planner:** translates supported requests into a bounded plan and proposed file changes. It has no shell or production credentials.
- **GitHub App worker:** uses a short-lived installation token with minimum repository permissions to create a branch and pull request. It cannot merge or deploy.
- **CI:** performs deterministic verification on the proposed branch.
- **Release gate:** requires a separate approval and uses the repository's existing protected deployment mechanism.

## Prerequisites before implementation

- Provision a GitHub App installed only on `atgramglobal/ATGRAM`, with minimum Contents (read/write), Pull requests (read/write), and Metadata (read) permissions. Add Actions read permission only if the worker needs to inspect checks.
- Store the GitHub App ID, installation ID, and private key as server-side deployment secrets. Never expose them as `VITE_*` variables.
- Decide on an independent server-side founder authentication mechanism if command processing must operate without Supabase. A frontend profile check alone is insufficient.
- Select durable server-side job/audit storage and a hosting runtime with protected secret bindings. Browser local storage is not suitable for shared jobs, approvals, or audit history.

## Acceptance tests

- A non-founder cannot create, inspect, approve, or publish a command job, even by calling the API directly.
- Both allowlisted founder identities can submit a request; changing a username does not change access.
- A spoofed profile ID, missing identity, expired session, oversized request, and unsupported operation are rejected.
- Submitting a request creates no production changes.
- The proposed diff is immutable after approval; any change requires fresh approval.
- A failed CI run blocks release.
- The worker cannot merge or deploy, and no secret is returned to the browser.
- Audit records show the complete approval and CI chain without recording credentials.
