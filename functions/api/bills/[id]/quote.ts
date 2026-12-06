import { quoteBillPayment } from "../../../../server/bills.ts";
import type { Env } from "../../../../server/env.ts";
import { readJson } from "../../../../server/http.ts";
import { authed } from "../../../../server/session.ts";
import { transferDeps } from "../../../../server/withdraw-deps.ts";

export const onRequestPost: PagesFunction<Env> = authed(
  async (user, { request, env, params }) => quoteBillPayment(transferDeps(env), user, String(params.id), (await readJson(request)) as never),
  201,
);
