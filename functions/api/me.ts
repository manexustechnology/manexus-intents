import type { Env } from "../../server/env.ts";
import { authed } from "../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed((user) => user);
