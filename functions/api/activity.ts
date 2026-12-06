import { listActivity, monthSummary } from "../../server/activity.ts";
import type { Env } from "../../server/env.ts";
import { authed } from "../../server/session.ts";

export const onRequestGet: PagesFunction<Env> = authed((user, { request, env }) => {
  const url = new URL(request.url);
  const deps = { db: env.DB, now: new Date() };
  if (url.searchParams.get("summary") === "month") return monthSummary(deps, user);
  const raw = url.searchParams.get("limit");
  return listActivity(deps, user, raw && /^\d{1,4}$/.test(raw) ? Number(raw) : 50);
});
