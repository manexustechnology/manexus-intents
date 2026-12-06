import type { Env } from "../../../server/env.ts";
import { nearAiFor } from "../../../server/nearai.ts";
import { authed } from "../../../server/session.ts";

/** `GET /api/agent/ai-status` `{ configured }`: whether the AI features are on (the UI hides them otherwise). */
export const onRequestGet: PagesFunction<Env> = authed((_user, { env }) => ({ configured: nearAiFor(env).configured }));
