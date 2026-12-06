import type { Env } from "../../../server/env.ts";
import { authed } from "../../../server/session.ts";
import { refreshWithdrawal } from "../../../server/withdraw.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

// Kept for the Plan 1 URL; same engine as /api/transfers/[depositAddress].
export const onRequestGet: PagesFunction<Env> = authed((user, { env, params }) =>
  refreshWithdrawal(transferDeps(env), user, String(params.depositAddress)),
);
