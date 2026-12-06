import type { Env } from "../../../server/env.ts";
import { HttpError, readJson } from "../../../server/http.ts";
import { getInvoice, updateInvoice } from "../../../server/invoices.ts";
import { authed } from "../../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed(({ account }, { env, params }) => getInvoice(env.DB, account, String(params.id)));

export const onRequestPut: PagesFunction<Env> = authed(async ({ account }, { request, env, params }) => {
  const body = (await readJson(request)) as { revision?: unknown; data?: unknown } | null;
  if (!body || typeof body.revision !== "number") throw new HttpError(400, "Missing revision");
  return updateInvoice(env.DB, account, String(params.id), body.revision, body.data, new Date().toISOString());
});
