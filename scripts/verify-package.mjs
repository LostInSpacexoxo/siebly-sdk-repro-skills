import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import manifest from "../package.json" with { type: "json" };
import { sensitive } from "./scan.mjs";

const temp = mkdtempSync(join(tmpdir(), "repro-pack-"));
const npm = process.env.npm_execpath;
const files = [
  "package.json",
  "README.md",
  "LICENSE",
  "dist/catalog.js",
  "dist/cli.js",
  "dist/report.js",
  "dist/live.js",
  ...["report", "repro"].flatMap((name) =>
    ["SKILL.md", "agents/openai.yaml"].map((file) => `skills/siebly-sdk-${name}/${file}`),
  ),
]
  .map((name) => `package/${name}`)
  .sort();

function run(tool, args, cwd = temp) {
  return execFileSync(tool, args, { cwd, encoding: "utf8", stdio: "pipe", timeout: 120000 }).trim();
}

let step = "pack";
try {
  run(process.execPath, [npm, "pack", "--pack-destination", temp], process.cwd());
  const archive = `${manifest.name}-${manifest.version}.tgz`;
  step = "archive contents";
  const packed = run("tar", ["-tzf", archive]).split("\n").sort();
  if (packed.join("\n") !== files.join("\n")) throw new Error();
  console.log(`PASS pack (${files.length} files)`);

  step = "secret and path scan";
  for (const entry of files) {
    step = `scan ${entry}`;
    const content = run("tar", ["-xOzf", archive, entry]);
    if (!content || sensitive(content)) throw new Error();
  }
  console.log("PASS secret and path scan");

  step = "isolated install";
  writeFileSync(join(temp, "package.json"), '{"private":true}');
  run(process.execPath, [npm, "install", "--no-audit", "--no-fund", "--no-save", `./${archive}`]);
  step = "installed CLI and SDK imports";
  const bin = join(temp, "node_modules", ".bin", "siebly-repro");
  const list = run(bin, ["list"]);
  for (const [pkg, version] of Object.entries(manifest.dependencies)) {
    const draft = run(bin, ["issue", pkg]);
    if (
      !list.includes(`${pkg}@${version}`) ||
      !draft.includes(`Project SDK: ${pkg}@${version}`) ||
      sensitive(draft)
    )
      throw new Error();
  }
  run(process.execPath, [
    "--input-type=module",
    "-e",
    `for (const name of ${JSON.stringify(Object.keys(manifest.dependencies))}) await import(name);`,
  ]);
  console.log("PASS isolated install, CLI and SDK imports");
} catch {
  console.error(`FAIL ${step}`);
  process.exitCode = 1;
} finally {
  rmSync(temp, { force: true, recursive: true });
}
