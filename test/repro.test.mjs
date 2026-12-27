import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { markets, repro } from "../dist/catalog.js";
import { draft } from "../dist/report.js";

for (const market of markets) {
  test(`${market.venue} example uses the public SDK method and pinned package`, () => {
    const source = repro(market);
    const issue = draft(market, undefined, true);
    assert.ok(issue.includes(source));
    assert.ok(issue.includes(`npm install --save-exact ${market.pkg}@${market.version}`));
    assert.ok(issue.includes(`Project SDK: ${market.pkg}@${market.version}`));
    const result = mockRead(market, "success");
    assert.equal(result.status, 0);
    assert.equal(result.stdout, `PASS ${market.venue}\n`);
  });
}

function mockRead(market, scenario) {
  const result = spawnSync(
    process.execPath,
    ["--import", "./test/mock-market.mjs", "--input-type=module"],
    {
      input: repro(market),
      encoding: "utf8",
      timeout: 10000,
      env: { VENUE: market.venue, SCENARIO: scenario, BYBITTRACE: "1", GATETRACE: "1" },
    },
  );
  assert.equal(result.stderr, "");
  return result;
}

test("HTTP errors never leak SDK messages, paths or traces", () => {
  const result = mockRead(
    markets.find((m) => m.venue === "gateio"),
    "reject",
  );
  assert.equal(result.status, 1);
  assert.match(result.stdout, /^FAIL gateio HTTP 429\n$/);
});

test("a failed application status overrides a valid-looking price", () => {
  const result = mockRead(
    markets.find((m) => m.venue === "bybit"),
    "invalid",
  );
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "FAIL bybit\n");
});

test("live reads require the exact opt-in", () => {
  const result = spawnSync(process.execPath, ["dist/live.js"], {
    env: { RUN_LIVE_TESTS: "true" },
    encoding: "utf8",
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^SKIP/);
});
