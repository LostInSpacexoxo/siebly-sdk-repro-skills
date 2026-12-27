import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { type Asset, type Market, repro } from "./catalog.js";

// Resolve from the affected project without importing its code or exposing its path.
function projectVersion(pkg: string): string {
  try {
    const resolve = createRequire(join(process.cwd(), "package.json")).resolve;
    let dir = dirname(resolve(pkg));
    while (dir !== dirname(dir)) {
      const manifest = join(dir, "package.json");
      if (existsSync(manifest)) {
        const { name, version } = JSON.parse(readFileSync(manifest, "utf8"));
        if (
          name === pkg &&
          typeof version === "string" &&
          /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version)
        )
          return version;
      }
      dir = dirname(dir);
    }
  } catch {
    // Missing or malformed project installations are still reportable.
  }
  return "unknown";
}

type Fields = Record<string, unknown>;
function fields(value: unknown): Fields {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Fields) : {};
}

export async function readFailure(): Promise<Fields> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 65536) throw new Error();
    chunks.push(chunk);
  }
  const input: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  const failure = fields(input);
  if (failure !== input) throw new Error();
  return failure;
}

function allowed(value: unknown, choices: string[]) {
  return typeof value === "string" && choices.includes(value) ? value : undefined;
}

function diagnostic(f: Fields): string {
  const response = fields(f.response);
  const body = fields(f.body ?? response.data);
  const name = allowed(f.name, [
    "Error",
    "TypeError",
    "RangeError",
    "SyntaxError",
    "AxiosError",
    "AbortError",
    "TimeoutError",
  ]);
  const status = [response.status, f.status, f.statusCode].find(
    (v) => typeof v === "number" && Number.isInteger(v) && v >= 400 && v <= 599,
  );
  const network = allowed(f.code, [
    "ECONNABORTED",
    "ECONNREFUSED",
    "ECONNRESET",
    "ENOTFOUND",
    "ETIMEDOUT",
    "EAI_AGAIN",
    "ERR_NETWORK",
    "ERR_BAD_REQUEST",
    "ERR_BAD_RESPONSE",
  ]);
  const code = [body.retCode, body.code, f.retCode, f.code].find(
    (v) => (typeof v === "number" || typeof v === "string") && /^-?\d{1,6}$/.test(String(v)),
  );
  return (
    [name, network, status && `HTTP ${status}`, code !== undefined && `SDK code ${code}`]
      .filter(Boolean)
      .join(", ") || "No recognized diagnostics"
  );
}

export function draft(m: Market, failure: Fields | undefined, includeRepro: boolean): string {
  const asset: Asset = failure?.asset === "ETH" ? "ETH" : "BTC";
  const operation =
    allowed(failure?.operation, ["public", "private", "websocket"]) ?? "unspecified";
  const method =
    failure?.method === m.method && operation !== "private" && operation !== "websocket"
      ? m.method
      : "unspecified";
  const report = `- Project SDK: ${m.pkg}@${projectVersion(m.pkg)}
- Runtime: Node ${process.version} (${process.platform}, ${process.arch})
- Original operation: ${operation}, method: ${method}
- Observed: ${failure ? diagnostic(failure) : "No failure supplied"}`;
  if (!includeRepro) return report;
  const repo = m.pkg.replace("@siebly/", "");
  return `# [${m.pkg}] ${method === "unspecified" ? "SDK call" : method} failure

[Open an issue](https://github.com/sieblyio/${repo}/issues/new)

${report}

## Public baseline

Expected: ${m.client}.${m.method} returns a positive ${asset} price.
Result: unverified. Compare with the original call before filing.

In an empty directory, save the following as \`repro.mjs\`.

\`\`\`js
${repro(m, asset)}
\`\`\`

\`\`\`sh
npm init -y
npm install --save-exact ${m.pkg}@${m.version}
node repro.mjs
\`\`\``;
}
