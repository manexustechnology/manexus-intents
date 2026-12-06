import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";
import { quoteWithdrawal } from "../../../server/withdraw.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestPost: PagesFunction<Env> = authed(
  async (user, { request, env }) => quoteWithdrawal(transferDeps(env), user, (await readJson(request)) as never),
  201,
);
