import type { Env } from "../../../server/env.ts";
import { authed } from "../../../server/session.ts";
import { listWithdrawals } from "../../../server/withdraw.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { env }) => listWithdrawals({ db: env.DB, now: new Date() }, user));
