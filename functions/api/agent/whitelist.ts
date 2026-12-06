import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { addWhitelist, listWhitelist, removeWhitelist } from "../../../server/policy.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { env }) => listWhitelist(env.DB, user));

/** `POST /api/agent/whitelist` `{ entry, nonce, signature, publicKey? }`: a signed addition. */
export const onRequestPost: PagesFunction<Env> = authed(
  async (user, { request, env }) => addWhitelist(transferDeps(env), user, (await readJson(request)) as never),
  201,
);

/** `DELETE /api/agent/whitelist` `{ id, nonce, signature, publicKey? }`: a signed removal. */
export const onRequestDelete: PagesFunction<Env> = authed(async (user, { request, env }) => {
  await removeWhitelist(transferDeps(env), user, (await readJson(request)) as never);
  return { ok: true };
});
