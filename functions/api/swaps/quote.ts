import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";
import { quoteSwap } from "../../../server/swaps.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestPost: PagesFunction<Env> = authed(
  async (user, { request, env }) => quoteSwap(transferDeps(env), user, (await readJson(request)) as never),
  201,
);
