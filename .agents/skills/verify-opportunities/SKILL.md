---
name: verify-opportunities
description: "Explicit request only. Verify Opportunity Matcher journeys with the repository's isolated Chromium checks."
---

# Verify Opportunity Matcher

Use only on explicit invocation. Read [the journey index](features/README.md) and record the checkout, HEAD and local changes. Use synthetic data only. No live accounts, external writes or publication.

## Doctor
Check Node 24, locked dependencies, Chromium and tests/browser.html. Confirm the driver restricts requests to its own origin.

## Launch
From the repository root, run `npm run verify`. tests/verify.cjs opens a temporary loopback origin and expects HTTP 200 for the browser suite.

## Drive
Follow each mapped action and check its observable result against the named fixture. Report unavailable cases as blocked. Keep the full CI gate intact.

## Evidence
Keep the command, revision, exit status and individual results in a new run directory outside the checkout. Retain relevant screenshots or redacted test output there before another run. Record retries and skipped tests separately.

## Cleanup
The driver closes Chromium and its ephemeral server. Discard only the temporary context. Confirm the proof remains readable.
