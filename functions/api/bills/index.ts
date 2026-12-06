import { billView, billViews, createBill, listBills, parseBillStatus } from "../../../server/bills.ts";
import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { tokensOrEmpty } from "../../../server/oneclick.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestGet: PagesFunction<Env> = authed(async (user, { request, env }) => {
  const url = new URL(request.url);
  const status = parseBillStatus(url.searchParams.get("status"));
  const raw = url.searchParams.get("page");
  const deps = transferDeps(env);
  const [rows, tokens] = await Promise.all([
    listBills(env.DB, user.account, status, raw && /^\d{1,2}$/.test(raw) ? Number(raw) : 0),
    tokensOrEmpty(deps.oneclick),
  ]);
  return billViews(rows, tokens, deps.now);
});

export const onRequestPost: PagesFunction<Env> = authed(async (user, { request, env }) => {
  const deps = transferDeps(env);
  return billView(deps, await createBill(deps, user, await readJson(request)));
}, 201);
