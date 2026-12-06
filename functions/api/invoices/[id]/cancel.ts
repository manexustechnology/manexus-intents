import type { Env } from "../../../../server/env.ts";
import { cancelInvoice } from "../../../../server/invoices.ts";
import { authed } from "../../../../server/session.ts";

export const onRequestPost: PagesFunction<Env> = authed(({ account }, { env, params }) =>
  cancelInvoice(env.DB, account, String(params.id), new Date().toISOString()),
);
