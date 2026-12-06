import type { Env } from "../../../../../server/env.ts";
import { handle, json, readJson } from "../../../../../server/http.ts";
import { oneClickFor } from "../../../../../server/oneclick.ts";
import { submitDepositTx } from "../../../../../server/payments.ts";

export const onRequestPost: PagesFunction<Env> = ({ request, env, params }) =>
  handle(async () => {
    const oneclick = oneClickFor(env);
    await submitDepositTx({ db: env.DB, oneclick, now: new Date() }, String(params.publicId), await readJson(request));
    return json({ ok: true });
  });
