import type { Env } from "../../../server/env.ts";
import { authed } from "../../../server/session.ts";
import { listTransfers, parseKind } from "../../../server/transfers.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { request, env }) => {
  const kind = parseKind(new URL(request.url).searchParams.get("kind"));
  return listTransfers({ db: env.DB, now: new Date() }, user, kind);
});
