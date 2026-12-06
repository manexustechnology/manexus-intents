import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { authed } from "../../../server/session.ts";
import { submitTransfer } from "../../../server/transfers.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestPost: PagesFunction<Env> = authed(async (user, { request, env }) =>
  submitTransfer(transferDeps(env), user, (await readJson(request)) as never),
);
