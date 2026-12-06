import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { createInvoice, listInvoices } from "../../../server/invoices.ts";
import { authed } from "../../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed(({ account }, { env }) => listInvoices(env.DB, account));

export const onRequestPost: PagesFunction<Env> = authed(
  async ({ account }, { request, env }) => createInvoice(env.DB, account, await readJson(request), new Date().toISOString()),
  201,
);
