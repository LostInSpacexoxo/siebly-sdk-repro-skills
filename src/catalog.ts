import { readFileSync } from "node:fs";

const { dependencies } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

export type Asset = "BTC" | "ETH";
export interface Market {
  venue: string;
  pkg: string;
  version: string;
  client: string;
  method: string;
  args: (asset: Asset) => Record<string, string> | undefined;
  price: (asset: Asset) => string;
}

// Only catalog literals and the two public asset symbols enter executable source.
function market(
  pkg: string,
  client: string,
  method: string,
  args: Market["args"],
  price: string | Market["price"],
): Market {
  const version = dependencies[pkg];
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version))
    throw new Error("Unpinned SDK");
  return {
    venue: pkg.replace("@siebly/", "").replace(/-api$/, ""),
    pkg,
    version,
    client,
    method,
    args,
    price: typeof price === "string" ? () => price : price,
  };
}

export const markets = [
  market(
    "gateio-api",
    "RestClient",
    "getSpotTicker",
    (a) => ({ currency_pair: `${a}_USDT` }),
    "data[0].last",
  ),
  market(
    "kucoin-api",
    "SpotClient",
    "getTicker",
    (a) => ({ symbol: `${a}-USDT` }),
    "data.data.price",
  ),
  market(
    "coinbase-api",
    "CBExchangeClient",
    "getProductTicker",
    (a) => ({ product_id: `${a}-USD` }),
    "data.price",
  ),
  market(
    "@siebly/hyperliquid-api",
    "RestClient",
    "getAllMids",
    () => undefined,
    (a) => `data.${a}`,
  ),
  market(
    "@siebly/kraken-api",
    "SpotClient",
    "getTicker",
    (a) => ({ pair: a === "BTC" ? "XBTUSD" : "ETHUSD" }),
    "Object.values(data.result)[0].c[0]",
  ),
  market(
    "@siebly/htx-api",
    "SpotClient",
    "getTicker",
    (a) => ({ symbol: `${a.toLowerCase()}usdt` }),
    "data.tick.close",
  ),
  market(
    "binance",
    "MainClient",
    "getSymbolPriceTicker",
    (a) => ({ symbol: `${a}USDT` }),
    "data.price",
  ),
  market(
    "bybit-api",
    "RestClientV5",
    "getTickers",
    (a) => ({ category: "spot", symbol: `${a}USDT` }),
    "data.retCode === 0 && data.result.list[0].lastPrice",
  ),
  market("okx-api", "RestClient", "getTicker", (a) => ({ instId: `${a}-USDT` }), "data[0].last"),
  market(
    "bitget-api",
    "RestClientV3",
    "getTickers",
    (a) => ({ category: "SPOT", symbol: `${a}USDT` }),
    "data.data[0].lastPrice",
  ),
];

export function repro(m: Market, asset: Asset = "BTC"): string {
  const args = JSON.stringify(m.args(asset)) ?? "";
  return `for (const key of Object.keys(process.env)) {
  if (key.endsWith("TRACE")) delete process.env[key];
}
try {
  const { ${m.client} } = await import("${m.pkg}");
  const client = new ${m.client}();
  const data = await client.${m.method}(${args});
  const price = Number(${m.price(asset)});
  if (!Number.isFinite(price) || price <= 0) throw new Error();
  console.log("PASS ${m.venue}");
} catch (error) {
  const status = error?.response?.status ?? error?.status ?? error?.statusCode ?? (error?.body && error.code);
  const detail = Number.isInteger(status) && status >= 400 && status <= 599 ? " HTTP " + status : "";
  console.log("FAIL ${m.venue}" + detail);
  process.exitCode = 1;
}`;
}
