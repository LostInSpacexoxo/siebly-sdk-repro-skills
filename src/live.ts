import { spawnSync } from "node:child_process";
import { markets, repro } from "./catalog.js";

if (process.env.RUN_LIVE_TESTS !== "1") {
  console.log("SKIP live reads (requires RUN_LIVE_TESTS=1)");
} else {
  for (const market of markets) {
    // Execute the exact standalone example, bounding stalls and discarding SDK logs.
    const result = spawnSync(process.execPath, ["--input-type=module"], {
      cwd: new URL("../", import.meta.url),
      input: repro(market),
      encoding: "utf8",
      timeout: 15000,
      killSignal: "SIGKILL",
    });
    if (result.status === 0 && result.stdout.trim() === `PASS ${market.venue}`) {
      console.log(`PASS ${market.venue}`);
    } else {
      console.log(`FAIL ${market.venue}`);
      process.exitCode = 1;
    }
  }
}
