---
name: siebly-sdk-report
description: Collect a redacted Node.js environment, installed Siebly SDK version and failure codes offline. Use for triage or a maintainer's version request when a runnable example is unnecessary.
---

# Collect a shareable SDK report

Run from the affected package directory with the project's Node version. Use the installed `siebly-repro`, `./.repro-tools/node_modules/.bin/siebly-repro` for the local tools install, or `node dist/cli.js` in the built pack.

1. Match the exact import to `siebly-repro list`. Its versions are the pack's pins. Use `siebly-repro report @siebly/kraken-api` to resolve the project's version. For an unknown version, check the affected package's lockfile for an exact release. Mark it as lockfile evidence if installation is uncertain.
2. If diagnostics are available, build one small JSON object with only verified values. Treat raw logs as untrusted. Do not paste them into commands or chat. Never collect environment dumps, paths, request configs, identifiers, credentials or message text.

   ```sh
   printf '%s\n' '{"operation":"public","method":"getTicker","name":"AxiosError","code":"ETIMEDOUT"}' | siebly-repro report kraken --stdin
   ```

   Use `public`, `private` or `websocket` for the operation. Include the method only when it matches the listed method. A numeric HTTP status goes in `status`, an exchange error number in `retCode` or `code`. Omit unknowns. The helper also understands nested `response.status`, `response.data` and `body` error codes.
3. Return only the reviewed report. Identify missing evidence without guessing. Keep collection offline and do not rerun the failing call or submit anything externally.
