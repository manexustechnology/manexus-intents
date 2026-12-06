import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";
import { submitWithdrawal } from "../../../server/withdraw.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

// Kept for the Plan 1 URL; same engine and checks as /api/transfers/submit.
export const onRequestPost: PagesFunction<Env> = authed(async (user, { request, env }) =>
  submitWithdrawal(transferDeps(env), user, (await readJson(request)) as never),
);
