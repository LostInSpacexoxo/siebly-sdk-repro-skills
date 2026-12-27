import assert from "node:assert/strict";
import { test } from "node:test";
import { sensitive } from "../scripts/scan.mjs";

test("artifact scan rejects private paths and credential-shaped placeholders", () => {
  for (const sample of [
    ["", "Users", "OMIT_THIS"].join("/"),
    String.raw`C:\Users\OMIT_THIS\app`,
    "file:///example",
    "api_key = OMIT_THIS",
    '{"accessToken":"OMIT_THIS"}',
    "Bearer OMIT_THIS",
    "-----BEGIN PRIVATE KEY-----",
    `npm_${"x".repeat(32)}`,
  ])
    assert.equal(sensitive(sample), true);
  assert.equal(sensitive("https://github.com/sieblyio/gateio-api/issues"), false);
});
