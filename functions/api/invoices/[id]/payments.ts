import type { Env } from "../../../../server/env.ts";
import { oneClickFor } from "../../../../server/oneclick.ts";
import { ownerPayments } from "../../../../server/reconcile.ts";
import { authed } from "../../../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed(({ account }, { env, params }) =>
  ownerPayments({ db: env.DB, oneclick: oneClickFor(env), now: new Date() }, account, String(params.id)),
);
