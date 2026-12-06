import type { Env } from "../../../server/env.ts";
import { readJson } from "../../../server/http.ts";
import { createPayee, deletePayee, listPayees } from "../../../server/payroll.ts";
import { authed } from "../../../server/session.ts";
import { transferDeps } from "../../../server/withdraw-deps.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { env }) => listPayees(transferDeps(env), user));

export const onRequestPost: PagesFunction<Env> = authed(
  async (user, { request, env }) => createPayee(transferDeps(env), user, await readJson(request)),
  201,
);

/** `DELETE /api/payroll/payees?id=<id>`: only the owner's own payee. */
export const onRequestDelete: PagesFunction<Env> = authed(async (user, { request, env }) => {
  await deletePayee(env.DB, user, new URL(request.url).searchParams.get("id"));
  return { ok: true };
});
