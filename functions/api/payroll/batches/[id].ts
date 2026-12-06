import type { Env } from "../../../../server/env.ts";
import { getBatch } from "../../../../server/payroll.ts";
import { authed } from "../../../../server/session.ts";
import { transferDeps } from "../../../../server/withdraw-deps.ts";

/** The batch with every line's latest transfer, refreshed from NEAR Intents, and the derived summary. */
export const onRequestGet: PagesFunction<Env> = authed((user, { env, params }) => getBatch(transferDeps(env), user, String(params.id)));
