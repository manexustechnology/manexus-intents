import { dismissProposal } from "../../../../../server/agent.ts";
import type { Env } from "../../../../../server/env.ts";
import { authed } from "../../../../../server/session.ts";

export const onRequestPost: PagesFunction<Env> = authed((user, { env, params }) => dismissProposal(env.DB, user, String(params.id)));
