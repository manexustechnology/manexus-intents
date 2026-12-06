// Small helpers shared by the transfer views (withdraw, swap, bill pay, pay).
import { escapeHTML as esc } from "../../shared/text.ts";
import { ICONS } from "../icons.ts";

export const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

/** Transfer statuses that will not change any more. */
export const TERMINAL = new Set(["SUCCESS", "REFUNDED", "FAILED"]);
/** How often a view asks the server about a transfer in flight. */
export const POLL_MS = 5_000;
/** Most tokens a picker lists at once; the search box narrows the rest. */
export const MAX_OPTIONS = 100;

/** What each transfer status is called on a page; `success` words a finished one ("Sent", "Swapped", "Done"). */
export const statusText = (success: string): Record<string, string> => ({
  AWAITING_SIGNATURE: "Not submitted", PENDING_DEPOSIT: "Submitted", KNOWN_DEPOSIT_TX: "Processing", INCOMPLETE_DEPOSIT: "Processing",
  PROCESSING: "Processing", SUCCESS: success, REFUNDED: "Refunded to your NEAR Intents balance", FAILED: "Failed",
});

/** Where the money starts and ends, e.g. USDC on Arbitrum → USDC in NEAR Intents. */
export function routeHtml(steps: { symbol: string; where: string }[]): string {
  const label = steps.map((x) => `${x.symbol} on ${x.where}`).join(", then ");
  return `<ol class="route" aria-label="Route: ${esc(label)}">${steps
    .map((x, i) => `<li>${i ? `<span class="route-arrow">${ICONS.arrowRight}</span>` : ""}<span class="route-step"><strong>${esc(x.symbol)}</strong><small>${esc(x.where)}</small></span></li>`)
    .join("")}</ol>`;
}

/** Empty-balance panel: says how funds arrive and offers the next step. `extra` goes after the call to action. */
export function emptyBalanceHtml(title: string, extra = "", id = ""): string {
  return `<section class="panel empty-state"${id ? ` id="${id}"` : ""}><h2>${title}</h2><p class="muted">Your NEAR Intents balance is empty. Create an invoice and share its payment link: your customer pays from any chain and the funds land here.</p><div class="invoice-actions"><a class="primary" href="#/invoices/new">Create an invoice</a>${extra}</div></section>`;
}

/** m:ss until `deadline` (never negative). */
export function countdown(deadline: string, now = Date.now()): string {
  const s = Math.max(0, Math.floor((new Date(deadline).getTime() - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
