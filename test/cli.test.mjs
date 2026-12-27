import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

function run(args, input = "") {
  return spawnSync(process.execPath, ["dist/cli.js", ...args], { input, encoding: "utf8" });
}

test("issue retains useful diagnostics without copying untrusted values", () => {
  const marker = "OMIT_THIS";
  const result = run(
    ["issue", "bybit-api", "--stdin"],
    JSON.stringify({
      method: "getTickers",
      asset: "ETH",
      response: { status: 429, data: { retCode: 10006, retMsg: marker } },
      name: "AxiosError",
      message: marker,
      headers: { authorization: marker },
      apiKey: marker,
      stack: [process.cwd(), String.raw`C:\Users\OMIT_THIS\app.ts`],
      url: `https://example.invalid/?sign=${marker}`,
    }),
  );
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  assert.ok(!result.stdout.includes(marker) && !result.stdout.includes(process.cwd()));
  for (const value of [
    "HTTP 429",
    "10006",
    "AxiosError",
    "ETHUSDT",
    "getTickers",
    "https://github.com/sieblyio/bybit-api/issues",
    "npm install --save-exact bybit-api@",
    process.version,
  ])
    assert.ok(result.stdout.includes(value), value);
});

test("non-public failures stay distinct from the generated public check", () => {
  const result = run(
    ["issue", "kraken", "--stdin"],
    JSON.stringify({
      operation: "private",
      method: "OMIT_THIS",
      code: "ETIMEDOUT",
      status: "OMIT_THIS",
      asset: "OMIT_THIS",
    }),
  );
  assert.equal(result.status, 0);
  assert.match(result.stdout, /private/);
  assert.match(result.stdout, /baseline/i);
  assert.match(result.stdout, /ETIMEDOUT/);
  assert.doesNotMatch(result.stdout, /OMIT_THIS/);
});

test("redaction rejects coercion, code injection and unexpected field types", () => {
  const result = run(
    ["report", "binance", "--stdin"],
    JSON.stringify({
      method: ["getSymbolPriceTicker"],
      code: ["401"],
      name: "OMIT_THIS",
      status: [403],
      response: { data: { code: "123\nOMIT_THIS" } },
      body: { code: 123456789012 },
      operation: "OMIT_THIS",
    }),
  );
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stdout, /OMIT_THIS|123456789012|HTTP 403|401/);
});

test("bad input and unsupported SDK arguments never echo their source", () => {
  for (const [args, input] of [
    [["report", "OMIT_THIS"], ""],
    [["issue", "constructor"], ""],
    [["repro", "gateio", "OMIT_THIS"], ""],
    ...["OMIT_THIS", "null", "[]", "{", "x".repeat(65537)].map((s) => [
      ["report", "okx", "--stdin"],
      s,
    ]),
  ]) {
    const result = run(args, input);
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /OMIT_THIS|node:|SyntaxError/);
    assert.ok(!result.stderr.includes(process.cwd()));
  }
});
