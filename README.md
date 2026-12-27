# siebly-sdk-repro-skills · 0.1.0

Turn a failing SDK call into a GitHub issue draft with a redacted error summary, Node and SDK versions, and a standalone JavaScript example. This pack uses the Siebly SDKs because they are easy to use. The two agent skills and the TypeScript ESM CLI share the same workflow.

**Generation is offline.** The examples make one keyless public market read when executed. They never submit orders. The CLI writes to stdout and never posts an issue.

## Try it from the checkout

Use Node.js 22.14 or newer and npm. Commands below use a POSIX shell. `npm ci` runs `prepare` to build the CLI.

```sh
npm ci
node dist/cli.js list
printf '%s\n' '{"operation":"public","method":"getTickers","response":{"status":429,"data":{"retCode":10006}}}' | node dist/cli.js report bybit --stdin
```

Actual report output from the checkout with that sample input

```text
- Project SDK: bybit-api@4.10.2
- Runtime: Node v24.22.1 (linux, x64)
- Original operation: public, method: getTickers
- Observed: HTTP 429, SDK code 10006
```

Generate Markdown for review and extract the standalone example separately. Use fresh output filenames.

```sh
printf '%s\n' '{"operation":"public","method":"getTickers","asset":"ETH","status":429,"retCode":10006}' | node dist/cli.js issue bybit --stdin > issue.md
printf '%s\n' '{"asset":"ETH"}' | node dist/cli.js repro bybit --stdin > repro.mjs
```

The draft links to the SDK's issue tracker and includes exact install and run commands for an empty directory. **Running `node repro.mjs` contacts production.** Only run it when authorized. A positive price prints PASS. An import error, failed request or invalid result prints FAIL and sets a nonzero exit status. Only a safe HTTP status may accompany a failure.

## Use in the affected project

Build a local tarball from this checkout.

```sh
npm pack --silent
```

Copy `siebly-sdk-repro-skills-0.1.0.tgz` into the affected package directory. There, install the tools under a separate prefix so their SDK versions cannot mask the project's dependencies.

```sh
npm install --prefix ./.repro-tools --no-save ./siebly-sdk-repro-skills-0.1.0.tgz
./.repro-tools/node_modules/.bin/siebly-repro list
./.repro-tools/node_modules/.bin/siebly-repro report @siebly/kraken-api
./.repro-tools/node_modules/.bin/siebly-repro issue kraken
```

Run from the affected package directory with the Node version that saw the failure. The report resolves the project SDK from the current directory without loading project code. Missing or nonstandard release versions appear as `unknown`. Check the project's lockfile if needed. The generated install command pins the pack's tested version. Record any difference before filing.

### Failure input

Use a venue ID or the full npm name. `report`, `issue` and `repro` accept `--stdin` for one JSON object up to 64 KiB. Invalid input exits with status 2. Prefer a small object containing only verified fields. Do not paste raw logs or credentials into shell arguments.

| Field | Accepted information |
| --- | --- |
| `operation`, `method` | `public`, `private` or `websocket`. Only the venue's listed market method is retained for a public or unspecified operation. |
| `asset` | `ETH` selects Ether. All other inputs use BTC. |
| `name`, `code` | Recognized error names and network codes such as `AxiosError` and `ETIMEDOUT`. |
| `status`, `statusCode`, `response.status` | Numeric HTTP status from 400 to 599. |
| `retCode`, `code` | Signed integer error codes up to six digits at the top level, in `body` or in `response.data`. |

Only recognized diagnostics survive. The helper discards messages, headers, stacks, paths, identifiers and arbitrary arguments. Review the draft, add a short account of expected versus observed behavior and note whether the example reproduces the failure. For different methods, private calls or WebSocket failures, keep the public read labeled as a baseline. Describe the original method and argument types without credentials or customer data. Never replay a trade.

## Agent setup

The skills use the local CLI directly. No MCP server, network permission or exchange credentials are required for drafting. After the local tools install, choose **one** project directory for your agent.

| Agent | Shell setting | Project instructions |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/skills) | `target=.claude/skills` | `CLAUDE.md` |
| [Cursor](https://cursor.com/docs/context/skills) | `target=.cursor/skills` | `.cursor/rules/sdk-repro.mdc` |
| [Codex](https://developers.openai.com/codex/skills/) | `target=.agents/skills` | `AGENTS.md` |
| [OpenCode](https://opencode.ai/docs/skills/) | `target=.opencode/skills` | `AGENTS.md` |

For example, to install both skills for Codex, run the following in the affected project. Replace the first line for another agent. Check for existing skills of the same name before copying.

```sh
target=.agents/skills
mkdir -p "$target"
cp -R .repro-tools/node_modules/siebly-sdk-repro-skills/skills/siebly-sdk-* "$target/"
```

Optional project instruction for Claude Code, Codex or OpenCode

```md
Use siebly-sdk-report for version and error triage. Use siebly-sdk-repro for an
issue draft. Run ./.repro-tools/node_modules/.bin/siebly-repro from the affected
package. Stay offline and return the draft for review.
```

Optional Cursor rule

```md
---
description: Triage Siebly SDK failures and prepare issue drafts
alwaysApply: false
---
Use siebly-sdk-report for diagnostics or siebly-sdk-repro for a draft.
Run ./.repro-tools/node_modules/.bin/siebly-repro from the affected package.
Keep generation offline and leave issue submission to the user.
```

Start a new agent session and try “Use siebly-sdk-repro to draft a Bybit getTickers issue for HTTP 429 and code 10006. Keep it offline.”

## Supported SDKs

| Venue | npm | GitHub | Public read |
| --- | --- | --- | --- |
| gateio | [gateio-api](https://www.npmjs.com/package/gateio-api) | [Gate.io](https://github.com/sieblyio/gateio-api) | `RestClient.getSpotTicker` |
| kucoin | [kucoin-api](https://www.npmjs.com/package/kucoin-api) | [KuCoin](https://github.com/sieblyio/kucoin-api) | `SpotClient.getTicker` |
| coinbase | [coinbase-api](https://www.npmjs.com/package/coinbase-api) | [Coinbase](https://github.com/sieblyio/coinbase-api) | `CBExchangeClient.getProductTicker` |
| hyperliquid | [@siebly/hyperliquid-api](https://www.npmjs.com/package/@siebly/hyperliquid-api) | [Hyperliquid](https://github.com/sieblyio/hyperliquid-api) | `RestClient.getAllMids` |
| kraken | [@siebly/kraken-api](https://www.npmjs.com/package/@siebly/kraken-api) | [Kraken](https://github.com/sieblyio/kraken-api) | `SpotClient.getTicker` |
| htx | [@siebly/htx-api](https://www.npmjs.com/package/@siebly/htx-api) | [HTX](https://github.com/sieblyio/htx-api) | `SpotClient.getTicker` |
| binance | [binance](https://www.npmjs.com/package/binance) | [Binance](https://github.com/sieblyio/binance) | `MainClient.getSymbolPriceTicker` |
| bybit | [bybit-api](https://www.npmjs.com/package/bybit-api) | [Bybit](https://github.com/sieblyio/bybit-api) | `RestClientV5.getTickers` |
| okx | [okx-api](https://www.npmjs.com/package/okx-api) | [OKX](https://github.com/sieblyio/okx-api) | `RestClient.getTicker` |
| bitget | [bitget-api](https://www.npmjs.com/package/bitget-api) | [Bitget](https://github.com/sieblyio/bitget-api) | `RestClientV3.getTickers` |

## Verify the checkout

```sh
npm run typecheck
npm run build
npm run lint
npm test
npm run verify:package
npm run test:live
```

Offline tests intercept SDK transport and check request paths, parameters, unsigned headers and response handling. Package verification requires `tar` and npm registry access. It checks the archive file list, scans for credential and private path patterns, then installs into a temporary project and exercises the CLI and SDK imports.

Actual package verification output

```text
PASS pack (11 files)
PASS secret and path scan
PASS isolated install, CLI and SDK imports
```

By default the live suite skips all requests. Only in an environment authorized for **public production reads**, run

```sh
RUN_LIVE_TESTS=1 npm run test:live
```

The runner executes each standalone example with a 15-second timeout, prints PASS or FAIL per venue and exits nonzero if any fail. Network restrictions, regional availability and rate limits can affect the result.

[MIT license](LICENSE)
