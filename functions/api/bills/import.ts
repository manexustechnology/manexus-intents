import { importManexusInvoice } from "../../../server/bills.ts";
import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";

/** Prefill a bill from a Manexus invoice link on this same origin (or a bare public id). */
export const onRequestPost: PagesFunction<Env> = authed(async (user, { request, env }) => {
  const body = (await readJson(request)) as { link?: unknown } | null;
  return importManexusInvoice({ db: env.DB, origin: new URL(request.url).origin }, user, body?.link as string);
});
