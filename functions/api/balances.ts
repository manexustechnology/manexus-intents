import { getBalances } from "../../server/balances.ts";
import type { Env } from "../../server/env.ts";
import { nearRpcFor } from "../../server/near-rpc.ts";
import { oneClickFor } from "../../server/oneclick.ts";
import { authed } from "../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed(({ account }, { env }) =>
  getBalances({ rpc: nearRpcFor(env), oneclick: oneClickFor(env), db: env.DB }, account),
);
