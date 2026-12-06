import type { Env } from "../../../server/env.ts";
import { nearRpcFor } from "../../../server/near-rpc.ts";
import { authed } from "../../../server/session.ts";
import { keyStatus } from "../../../server/transfers.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { request, env }) => {
  const publicKey = new URL(request.url).searchParams.get("publicKey") ?? "";
  return keyStatus({ rpc: nearRpcFor(env) }, user, publicKey);
});
