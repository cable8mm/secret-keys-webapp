# 2026-12-14 Credential copy observation

## Environment

- Host: macOS (darwin), desktop session.
- Product origin: `https://secret-keys-webapp.test` (Herd), credential id `1`.
- Probe: `probes/2026-12-14-credential-copy/probe.mjs` (Playwright, `channel: "chrome"`, headless, clipboard-read/write granted, `ignoreHTTPSErrors` for the local Herd certificate).
- The expected token value is passed to the probe only through the `PROBE_EXPECTED` environment variable and is never printed or committed.

## Probe procedure

1. Decode credential 1's `personal_access_token` value server-side and pass it as `PROBE_EXPECTED`.
2. Run `node probes/2026-12-14-credential-copy/probe.mjs`.
3. The probe opens `/credentials/1`, clicks the `Copy Personal Access Token` button, then reads the clipboard repeatedly until it matches the expected value.

## Observation

```json
{
  "maskedShown": true,
  "clipboardMatches": true,
  "clipboardLength": 40,
  "badRequests": []
}
```

- The view page shows the sensitive value masked (`••••••••`) and does not contain the token text.
- Clicking the copy button puts the exact decrypted token on the clipboard through the real product path (infolist suffix action -> server `copy-prepared` dispatch -> browser `navigator.clipboard.writeText`).
- No request returned an error status during the probe.

## Note

The OpenCode in-app browser reports `clipboard-write: denied`, so the clipboard write cannot be verified there (see the 2026-11-05 clipboard observation). The Livewire action itself returned HTTP 200 in that browser; verification of the actual clipboard write was done in desktop Chrome via this probe.
