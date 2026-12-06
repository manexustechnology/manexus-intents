import { runAgent } from "../../../server/agent.ts";
import type { Env } from "../../../server/env.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

/** `GET /api/agent/proposals[?force=1]`: runs the (throttled) agent and returns the open proposals. */
export const onRequestGet: PagesFunction<Env> = authed((user, { request, env }) => {
  const force = new URL(request.url).searchParams.get("force") === "1";
  return runAgent(transferDeps(env), user, { force });
});
