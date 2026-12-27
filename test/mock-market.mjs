import assert from "node:assert/strict";
import nock from "nock";

nock.disableNetConnect();
const fixtures = {
  gateio: ["api.gateio.ws", "/api/v4/spot/tickers?currency_pair=BTC_USDT", [{ last: "100" }]],
  kucoin: [
    "api.kucoin.com",
    "/api/v1/market/orderbook/level1?symbol=BTC-USDT",
    { code: "200000", data: { price: "100" } },
  ],
  coinbase: ["api.exchange.coinbase.com", "/products/BTC-USD/ticker", { price: "100" }],
  hyperliquid: ["api.hyperliquid.xyz", "/info", { BTC: "100" }],
  kraken: [
    "api.kraken.com",
    "/0/public/Ticker?pair=XBTUSD",
    { error: [], result: { XXBTZUSD: { c: ["100"] } } },
  ],
  htx: [
    "api-aws.huobi.pro",
    "/market/detail/merged?symbol=btcusdt",
    { status: "ok", tick: { close: 100 } },
  ],
  binance: ["api.binance.com", "/api/v3/ticker/price?symbol=BTCUSDT", { price: "100" }],
  bybit: [
    "api.bybit.com",
    "/v5/market/tickers?category=spot&symbol=BTCUSDT",
    { retCode: 0, result: { list: [{ lastPrice: "100" }] } },
  ],
  okx: [
    "www.okx.com",
    "/api/v5/market/ticker?instId=BTC-USDT",
    { code: "0", msg: "", data: [{ last: "100" }] },
  ],
  bitget: [
    "api.bitget.com",
    "/api/v3/market/tickers?category=SPOT&symbol=BTCUSDT",
    { code: "00000", data: [{ lastPrice: "100" }] },
  ],
};

const { VENUE, SCENARIO } = process.env;
const [host, path, response] = fixtures[VENUE];
const scope = nock(`https://${host}`);
const request = VENUE === "hyperliquid" ? scope.post(path, { type: "allMids" }) : scope.get(path);
let unsigned = false;
request.reply(function () {
  unsigned = !Object.keys(this.req.headers).some((key) =>
    /authorization|api[-_]?key|sign(ature)?$|access-key|passphrase/i.test(key),
  );
  if (SCENARIO === "reject") return [429, { message: "OMIT_THIS", stack: process.cwd() }];
  if (SCENARIO === "invalid") return [200, { ...response, retCode: 10006, retMsg: "OMIT_THIS" }];
  return [200, response];
});
process.on("exit", () => {
  scope.done();
  assert.ok(unsigned, "unexpected authorization header");
});
