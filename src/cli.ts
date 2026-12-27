#!/usr/bin/env node
import { markets, repro } from "./catalog.js";
import { draft, readFailure } from "./report.js";

const help = `siebly-repro list
siebly-repro report <venue> [--stdin]
siebly-repro issue <venue> [--stdin]
siebly-repro repro <venue> [--stdin]

Use a venue or npm package name. --stdin reads one JSON object (max 64 KiB).
Generation is offline. Running generated code contacts the public market API.`;

async function main(args: string[]) {
  const [command, id, option] = args;
  if (!args.length || (args.length === 1 && command === "--help")) return help;
  if (args.length === 1 && command === "list")
    return markets
      .map((m) => `${m.venue}  ${m.pkg}@${m.version}  ${m.client}.${m.method}`)
      .join("\n");
  const market = markets.find((m) => m.venue === id || m.pkg === id);
  if (
    !market ||
    args.length > 3 ||
    (option !== undefined && option !== "--stdin") ||
    (command !== "report" && command !== "issue" && command !== "repro")
  )
    throw new Error();
  const failure = option ? await readFailure() : undefined;
  if (command === "repro") return repro(market, failure?.asset === "ETH" ? "ETH" : "BTC");
  return draft(market, failure, command === "issue");
}

try {
  console.log(await main(process.argv.slice(2)));
} catch {
  console.error("Invalid command or failure input. See siebly-repro --help.");
  process.exitCode = 2;
}
