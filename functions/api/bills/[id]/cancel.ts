import { cancelBill } from "../../../../server/bills.ts";
import type { Env } from "../../../../server/env.ts";
import { authed } from "../../../../server/session.ts";

export const onRequestPost: PagesFunction<Env> = authed((user, { env, params }) => cancelBill({ db: env.DB, now: new Date() }, user, String(params.id)));
