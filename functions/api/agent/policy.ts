import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { getPolicy, savePolicy } from "../../../server/policy.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { env }) => getPolicy(env.DB, user));

/** `PUT /api/agent/policy` `{ policy, nonce, signature, publicKey? }`: the signed policy (see POST /api/agent/policy/challenge). */
export const onRequestPut: PagesFunction<Env> = authed(async (user, { request, env }) =>
  savePolicy(transferDeps(env), user, (await readJson(request)) as never),
);
