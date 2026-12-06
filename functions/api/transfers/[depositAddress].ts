import type { Env } from "../../../server/env.ts";
import { authed } from "../../../server/session.ts";
import { refreshTransfer } from "../../../server/transfers.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { env, params }) =>
  refreshTransfer(transferDeps(env), user, String(params.depositAddress)),
);
