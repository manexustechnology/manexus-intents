import { billView, refreshBill, updateBill } from "../../../server/bills.ts";
import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

/** The bill with its latest transfer, refreshed (and, for a Manexus bill, the vendor invoice reconciled). */
export const onRequestGet: PagesFunction<Env> = authed((user, { env, params }) => refreshBill(transferDeps(env), user, String(params.id)));

export const onRequestPut: PagesFunction<Env> = authed(async (user, { request, env, params }) => {
  const deps = transferDeps(env);
  return billView(deps, await updateBill(deps, user, String(params.id), await readJson(request)));
});
