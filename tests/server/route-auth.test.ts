// Route-layer characterization: which HTTP methods every functions/api file serves, that every non-public
// handler answers 401 without a session, and the status code and JSON shape of the routes that need only the DB.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createTestDb } from "./d1-shim.ts";
import { signSession } from "../../server/session.ts";
import { SETTLEMENT_TOKENS } from "../../shared/assets.ts";
import type { Env } from "../../server/env.ts";

type Handler = (ctx: unknown) => Response | Promise<Response>;
const API = fileURLToPath(new URL("../../functions/api/", import.meta.url));
const SECRET = "s".repeat(32);
const USDC = SETTLEMENT_TOKENS[0].tokenId;
const envWith = (): Env => ({ DB: createTestDb(), SESSION_SECRET: SECRET, NEAR_RPC_URL: "https://rpc.test/", ONECLICK_BASE_URL: "https://oneclick.test" });

/** Routes anyone may call. Everything else must refuse a request that carries no session cookie. */
const PUBLIC = new Set([
  "_middleware.ts", "health.ts", "tokens.ts", "auth/challenge.ts", "auth/logout.ts", "auth/verify.ts",
  "public/invoices/[publicId].ts", "public/invoices/[publicId]/deposit.ts", "public/invoices/[publicId]/quote.ts", "public/invoices/[publicId]/status.ts",
]);

const EXPECTED: Record<string, string[]> = {
  "_middleware.ts": ["onRequest"],
  "activity.ts": ["onRequestGet"],
  "agent/ai-status.ts": ["onRequestGet"],
  "agent/policy.ts": ["onRequestGet", "onRequestPut"],
  "agent/policy/challenge.ts": ["onRequestPost"],
  "agent/policy/draft.ts": ["onRequestPost"],
  "agent/proposals.ts": ["onRequestGet"],
  "agent/proposals/[id]/approve.ts": ["onRequestPost"],
  "agent/proposals/[id]/dismiss.ts": ["onRequestPost"],
  "agent/summary.ts": ["onRequestGet"],
  "agent/whitelist.ts": ["onRequestDelete", "onRequestGet", "onRequestPost"],
  "auth/challenge.ts": ["onRequestPost"],
  "auth/logout.ts": ["onRequestPost"],
  "auth/verify.ts": ["onRequestPost"],
  "balances.ts": ["onRequestGet"],
  "bills/[id].ts": ["onRequestGet", "onRequestPut"],
  "bills/[id]/cancel.ts": ["onRequestPost"],
  "bills/[id]/quote.ts": ["onRequestPost"],
  "bills/import.ts": ["onRequestPost"],
  "bills/index.ts": ["onRequestGet", "onRequestPost"],
  "health.ts": ["onRequestGet"],
  "invoices/[id].ts": ["onRequestGet", "onRequestPut"],
  "invoices/[id]/cancel.ts": ["onRequestPost"],
  "invoices/[id]/issue.ts": ["onRequestPost"],
  "invoices/[id]/payments.ts": ["onRequestGet"],
  "invoices/index.ts": ["onRequestGet", "onRequestPost"],
  "me.ts": ["onRequestGet"],
  "payroll/batches/[id].ts": ["onRequestGet"],
  "payroll/batches/[id]/lines/[n]/quote.ts": ["onRequestPost"],
  "payroll/batches/index.ts": ["onRequestGet", "onRequestPost"],
  "payroll/payees.ts": ["onRequestDelete", "onRequestGet", "onRequestPost"],
  "public/invoices/[publicId].ts": ["onRequestGet"],
  "public/invoices/[publicId]/deposit.ts": ["onRequestPost"],
  "public/invoices/[publicId]/quote.ts": ["onRequestPost"],
  "public/invoices/[publicId]/status.ts": ["onRequestGet"],
  "swaps/quote.ts": ["onRequestPost"],
  "tokens.ts": ["onRequestGet"],
  "transfers/[depositAddress].ts": ["onRequestGet"],
  "transfers/index.ts": ["onRequestGet"],
  "transfers/key-status.ts": ["onRequestGet"],
  "transfers/submit.ts": ["onRequestPost"],
  "withdrawals/[depositAddress].ts": ["onRequestGet"],
  "withdrawals/index.ts": ["onRequestGet"],
  "withdrawals/key-status.ts": ["onRequestGet"],
  "withdrawals/quote.ts": ["onRequestPost"],
  "withdrawals/submit.ts": ["onRequestPost"],
};

const files = (readdirSync(API, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts")).map((f) => f.replaceAll("\\", "/")).sort();
const load = async (file: string) => (await import(pathToFileURL(API + file).href)) as Record<string, Handler>;
const METHOD: Record<string, string> = { onRequestGet: "GET", onRequestPost: "POST", onRequestPut: "PUT", onRequestDelete: "DELETE" };

test("every route file serves exactly the expected methods", async () => {
  const actual: Record<string, string[]> = {};
  for (const f of files) actual[f] = Object.keys(await load(f)).sort();
  assert.deepEqual(actual, EXPECTED);
});

test("every non-public handler answers 401 Not signed in without a session cookie", async () => {
  const env = envWith();
  for (const f of files.filter((x) => !PUBLIC.has(x))) {
    const mod = await load(f);
    for (const name of Object.keys(mod)) {
      const res = await mod[name]({ request: new Request("https://app.test/api/x", { method: METHOD[name] }), env, params: { id: "x", n: "1", depositAddress: "x" } });
      assert.equal(res.status, 401, `${f} ${name}`);
      assert.equal(res.headers.get("content-type"), "application/json; charset=utf-8", `${f} ${name}`);
      assert.equal(res.headers.get("cache-control"), "no-store", `${f} ${name}`);
      assert.deepEqual(await res.json(), { error: "Not signed in" }, `${f} ${name}`);
    }
  }
});

test("signed-in routes that need only the database: status codes and bodies", async () => {
  const env = envWith();
  const cookie = `mx_session=${await signSession("alice.near", "near", SECRET)}`;
  const call = async (file: string, name: string, o: { url?: string; body?: unknown; params?: Record<string, string> } = {}) => {
    const init: RequestInit = { method: METHOD[name], headers: { cookie } };
    if (o.body !== undefined) init.body = JSON.stringify(o.body);
    const res = await (await load(file))[name]({ request: new Request(o.url ?? "https://app.test/api/x", init), env, params: o.params ?? {} });
    return { status: res.status, body: (await res.json()) as Record<string, unknown> & unknown[] };
  };
  const draft = { number: "R-1", client: "C", issuer: "I", dueDate: "2030-01-31", tokenId: USDC, notes: "", items: [{ description: "x", quantity: "1", unitPrice: "1" }] };

  assert.deepEqual(await call("me.ts", "onRequestGet"), { status: 200, body: { account: "alice.near", kind: "near" } });

  const created = await call("invoices/index.ts", "onRequestPost", { body: draft });
  assert.equal(created.status, 201);
  assert.equal(created.body.status, "draft");
  const id = created.body.id as string;
  const list = await call("invoices/index.ts", "onRequestGet");
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.map((i) => (i as { id: string }).id), [id]);
  assert.deepEqual(await call("invoices/[id].ts", "onRequestGet", { params: { id } }), { status: 200, body: created.body });
  assert.deepEqual(await call("invoices/[id].ts", "onRequestPut", { params: { id }, body: { data: draft } }), { status: 400, body: { error: "Missing revision" } });
  const put = await call("invoices/[id].ts", "onRequestPut", { params: { id }, body: { revision: 1, data: { ...draft, notes: "n" } } });
  assert.equal(put.status, 200);
  assert.equal(put.body.revision, 2);
  const issued = await call("invoices/[id]/issue.ts", "onRequestPost", { params: { id } });
  assert.equal(issued.status, 200);
  assert.equal(issued.body.status, "issued");
  const cancelled = await call("invoices/[id]/cancel.ts", "onRequestPost", { params: { id } });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.status, "cancelled");
  assert.deepEqual(await call("invoices/[id].ts", "onRequestGet", { params: { id: "missing" } }), { status: 404, body: { error: "Invoice not found" } });

  assert.deepEqual(await call("withdrawals/index.ts", "onRequestGet"), { status: 200, body: [] });
  assert.deepEqual(await call("transfers/index.ts", "onRequestGet"), { status: 200, body: [] });
  assert.deepEqual(await call("transfers/index.ts", "onRequestGet", { url: "https://app.test/api/transfers?kind=nope" }), { status: 400, body: { error: "Unknown transfer type." } });
  assert.deepEqual(await call("transfers/[depositAddress].ts", "onRequestGet", { params: { depositAddress: "nope" } }), { status: 404, body: { error: "Transfer not found" } });
  assert.deepEqual(await call("withdrawals/[depositAddress].ts", "onRequestGet", { params: { depositAddress: "nope" } }), { status: 404, body: { error: "Withdrawal not found" } });
  assert.deepEqual(await call("transfers/submit.ts", "onRequestPost", { body: {} }), { status: 400, body: { error: "Invalid signature" } });
  assert.deepEqual(await call("withdrawals/submit.ts", "onRequestPost", { body: {} }), { status: 400, body: { error: "Invalid signature" } });
  assert.deepEqual(await call("swaps/quote.ts", "onRequestPost", { body: { originAsset: USDC, destinationAsset: USDC } }), { status: 400, body: { error: "Choose two different tokens" } });
  assert.deepEqual(await call("bills/[id]/cancel.ts", "onRequestPost", { params: { id: "missing" } }), { status: 404, body: { error: "Bill not found" } });
  assert.deepEqual(await call("bills/[id]/quote.ts", "onRequestPost", { params: { id: "missing" }, body: {} }), { status: 404, body: { error: "Bill not found" } });
  assert.deepEqual(await call("payroll/batches/[id]/lines/[n]/quote.ts", "onRequestPost", { params: { id: "missing", n: "1" } }), { status: 404, body: { error: "Batch not found" } });
  assert.deepEqual(await call("payroll/batches/index.ts", "onRequestGet"), { status: 200, body: [] });
  assert.deepEqual(await call("agent/ai-status.ts", "onRequestGet"), { status: 200, body: { configured: false } });
  assert.deepEqual(await call("agent/summary.ts", "onRequestGet"), { status: 404, body: { error: "AI features are not configured" } });
  assert.deepEqual(await call("agent/whitelist.ts", "onRequestGet"), { status: 200, body: [] });
  assert.deepEqual(await call("invoices/[id]/payments.ts", "onRequestGet", { params: { id: "missing" } }), { status: 404, body: { error: "Invoice not found" } });
});
