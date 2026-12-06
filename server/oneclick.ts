import { SETTLEMENT_TOKENS } from "../shared/assets.ts";
import type { Env } from "./env.ts";
import { HttpError, isRec } from "./http.ts";

export type OneClickToken = {
  assetId: string;
  symbol: string;
  blockchain: string;
  decimals: number;
  price?: number;
};

export type QuoteRequest = {
  dry: boolean;
  swapType: "EXACT_INPUT" | "EXACT_OUTPUT";
  slippageTolerance: number;
  originAsset: string;
  depositType: "ORIGIN_CHAIN" | "INTENTS";
  destinationAsset: string;
  amount: string;
  refundTo: string;
  refundType: "ORIGIN_CHAIN" | "INTENTS";
  recipient: string;
  recipientType: "DESTINATION_CHAIN" | "INTENTS";
  deadline: string;
  referral?: string;
};

export type Quote = {
  depositAddress: string;
  depositMemo?: string;
  amountIn: string;
  minAmountIn: string;
  amountOut: string;
  minAmountOut: string;
  deadline: string;
  timeEstimate?: number;
};

export const SWAP_STATUSES = [
  "KNOWN_DEPOSIT_TX",
  "PENDING_DEPOSIT",
  "INCOMPLETE_DEPOSIT",
  "PROCESSING",
  "SUCCESS",
  "REFUNDED",
  "FAILED",
] as const;

export type SwapStatus = {
  status: (typeof SWAP_STATUSES)[number];
  updatedAt: string;
  /** The quote 1Click executed, as echoed (fields unchecked). Absent if upstream omits it; reconciliation then decides nothing. */
  quoteRequest?: { [K in keyof QuoteRequest]?: unknown };
  /** Deposit address echoed in `quoteResponse.quote`, when upstream includes it. */
  depositAddress?: string;
  amountOut?: string;
  refundedAmount?: string;
  originTxHashes: string[];
  destinationTxHashes: string[];
};

const bad = () => new HttpError(502, "NEAR Intents returned an unexpected response");
const isSwapStatus = (v: unknown): v is SwapStatus["status"] => (SWAP_STATUSES as readonly unknown[]).includes(v);
const str = (v: unknown): string => {
  if (typeof v !== "string" || !v) throw bad();
  return v;
};
const optStr = (v: unknown): string | undefined => (v == null ? undefined : str(v));
const hashes = (v: unknown): string[] => {
  if (v == null) return [];
  if (!Array.isArray(v)) throw bad();
  return v.map((h) => str(isRec(h) ? h.hash : undefined));
};

export function createOneClick(opts: { baseUrl: string; apiKey?: string | undefined; fetch: typeof fetch }) {
  // Called bare: workerd's fetch throws "Illegal invocation" when called as a method of another object.
  const doFetch = opts.fetch;
  async function call(path: string, init: { method?: string; body?: unknown } = {}): Promise<unknown> {
    const headers: Record<string, string> = { accept: "application/json" };
    if (init.body !== undefined) headers["content-type"] = "application/json";
    if (opts.apiKey) headers["X-API-Key"] = opts.apiKey;
    let res: Response;
    try {
      res = await doFetch(opts.baseUrl.replace(/\/$/, "") + path, {
        method: init.method ?? "GET",
        headers,
        ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new HttpError(502, "NEAR Intents is unreachable");
    }
    const text = await res.text();
    let data: unknown;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      data = undefined;
    }
    if (!res.ok) {
      const msg = isRec(data) && typeof data.message === "string" ? data.message : `HTTP ${res.status}`;
      throw new HttpError(502, `NEAR Intents: ${msg.slice(0, 200)}`);
    }
    return data;
  }

  return {
    async tokens(): Promise<OneClickToken[]> {
      const data = await call("/v0/tokens");
      if (!Array.isArray(data)) throw bad();
      return data.map((t) => {
        if (!isRec(t) || typeof t.decimals !== "number") throw bad();
        return {
          assetId: str(t.assetId),
          symbol: str(t.symbol),
          blockchain: str(t.blockchain),
          decimals: t.decimals,
          ...(typeof t.price === "number" ? { price: t.price } : {}),
        };
      });
    },

    async quote(r: QuoteRequest): Promise<Quote> {
      const data = await call("/v0/quote", { method: "POST", body: r });
      if (!isRec(data) || !isRec(data.quote)) throw bad();
      const q = data.quote;
      const depositAddress = r.dry ? (optStr(q.depositAddress) ?? "") : str(q.depositAddress);
      return {
        depositAddress,
        ...(q.depositMemo != null ? { depositMemo: str(q.depositMemo) } : {}),
        amountIn: str(q.amountIn),
        minAmountIn: str(q.minAmountIn),
        amountOut: str(q.amountOut),
        minAmountOut: str(q.minAmountOut),
        deadline: optStr(q.deadline) ?? r.deadline,
        ...(typeof q.timeEstimate === "number" ? { timeEstimate: q.timeEstimate } : {}),
      };
    },

    async status(depositAddress: string, memo?: string): Promise<SwapStatus> {
      const qs = new URLSearchParams({ depositAddress });
      if (memo) qs.set("depositMemo", memo);
      const data = await call(`/v0/status?${qs}`);
      if (!isRec(data)) throw bad();
      const status = data.status;
      if (!isSwapStatus(status)) throw bad();
      const qr = isRec(data.quoteResponse) ? data.quoteResponse.quoteRequest : undefined;
      const quote = isRec(data.quoteResponse) && isRec(data.quoteResponse.quote) ? data.quoteResponse.quote : {};
      const sd = isRec(data.swapDetails) ? data.swapDetails : {};
      return {
        status,
        updatedAt: str(data.updatedAt),
        ...(isRec(qr) ? { quoteRequest: qr } : {}),
        ...(quote.depositAddress != null ? { depositAddress: str(quote.depositAddress) } : {}),
        ...(sd.amountOut != null ? { amountOut: str(sd.amountOut) } : {}),
        ...(sd.refundedAmount != null ? { refundedAmount: str(sd.refundedAmount) } : {}),
        originTxHashes: hashes(sd.originChainTxHashes),
        destinationTxHashes: hashes(sd.destinationChainTxHashes),
      };
    },

    async submitDeposit(txHash: string, depositAddress: string): Promise<void> {
      await call("/v0/deposit/submit", { method: "POST", body: { txHash, depositAddress } });
    },

    async generateIntent(a: {
      depositAddress: string;
      signerId: string;
      standard: "nep413" | "erc191";
    }): Promise<{ standard: string; payload: unknown }> {
      const data = await call("/v0/generate-intent", {
        method: "POST",
        body: { type: "swap_transfer", standard: a.standard, signerId: a.signerId, depositAddress: a.depositAddress },
      });
      if (!isRec(data) || !isRec(data.intent)) throw bad();
      return { standard: str(data.intent.standard), payload: data.intent.payload };
    },

    async submitIntent(signedData: unknown): Promise<{ intentHash: string }> {
      const data = await call("/v0/submit-intent", { method: "POST", body: { type: "swap_transfer", signedData } });
      if (!isRec(data)) throw bad();
      return { intentHash: str(data.intentHash) };
    },
  };
}

/** The part of a status worth storing, as JSON: at most 10 hashes per side, each cut to 200 characters. */
export function trimmedStatus(s: SwapStatus): string {
  const hs = (a: string[]) => a.slice(0, 10).map((h) => h.slice(0, 200));
  return JSON.stringify({
    status: s.status, updatedAt: s.updatedAt,
    ...(s.amountOut !== undefined ? { amountOut: s.amountOut } : {}),
    ...(s.refundedAmount !== undefined ? { refundedAmount: s.refundedAmount } : {}),
    originTxHashes: hs(s.originTxHashes), destinationTxHashes: hs(s.destinationTxHashes),
  });
}

/** Token details for display; settlement tokens are known even when the token list is unavailable. */
export function tokenInfo(assetId: string, tokens: OneClickToken[]): { symbol: string; blockchain: string; decimals?: number } {
  const t = tokens.find((x) => x.assetId === assetId);
  if (t) return { symbol: t.symbol, blockchain: t.blockchain, decimals: t.decimals };
  const s = SETTLEMENT_TOKENS.find((x) => x.tokenId === assetId);
  return s ? { symbol: s.symbol, blockchain: "near", decimals: s.decimals } : { symbol: "", blockchain: "" };
}

/** The token list, or none when 1Click cannot be reached (display then falls back to `tokenInfo`). */
export const tokensOrEmpty = (oc: { tokens(): Promise<OneClickToken[]> }) => oc.tokens().catch(() => [] as OneClickToken[]);

/** The 1Click client for a request's env. Every route builds its client here. */
export const oneClickFor = (env: Env) =>
  createOneClick({ baseUrl: env.ONECLICK_BASE_URL, apiKey: env.ONECLICK_API_KEY, fetch: (input, init) => fetch(input, init) });
