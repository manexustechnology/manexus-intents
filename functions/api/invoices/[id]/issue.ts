import type { Env } from "../../../../server/env.ts";
import { issueInvoice } from "../../../../server/invoices.ts";
import { authed } from "../../../../server/session.ts";

export const onRequestPost: PagesFunction<Env> = authed(({ account }, { env, params }) =>
  issueInvoice(env.DB, account, String(params.id), new Date().toISOString()),
);
