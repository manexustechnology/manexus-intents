import type { Env } from "../../../../../../../server/env.ts";
import { quoteBatchLine } from "../../../../../../../server/payroll.ts";
import { authed } from "../../../../../../../server/session.ts";
import { transferDeps } from "../../../../../../../server/withdraw-deps.ts";

export const onRequestPost: PagesFunction<Env> = authed((user, { env, params }) => {
  const n = String(params.n);
  return quoteBatchLine(transferDeps(env), user, String(params.id), /^[1-9][0-9]?$/.test(n) ? Number(n) : 0);
}, 201);
