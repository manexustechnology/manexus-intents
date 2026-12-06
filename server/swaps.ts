// In-account swap: trade one Intents balance for another token that stays in the owner's own
// NEAR Intents account. A thin wrapper over the generic transfer engine (EXACT_INPUT, INTENTS recipient).
import { HttpError, isRec } from "./http.ts";
import type { Session as User } from "./session.ts";
import { quoteTransfer, SLIPPAGE_BPS, type TransferDeps, type TransferQuote } from "./transfers.ts";


/** `body`: `{ originAsset, destinationAsset, amount, slippageBps }`, checked here and by the transfer engine. */
export async function quoteSwap(deps: TransferDeps, user: User, body: unknown): Promise<TransferQuote> {
  const b = isRec(body) ? body : {};
  if (b.originAsset !== undefined && b.originAsset === b.destinationAsset) throw new HttpError(400, "Choose two different tokens");
  if (!(SLIPPAGE_BPS as readonly unknown[]).includes(b.slippageBps)) throw new HttpError(400, "Choose a slippage of 0.5%, 1% or 3%.");
  return quoteTransfer(deps, user, {
    kind: "swap",
    originAsset: b.originAsset,
    destinationAsset: b.destinationAsset,
    amount: b.amount,
    swapType: "EXACT_INPUT",
    recipientType: "INTENTS",
    recipient: user.account,
    slippageBps: b.slippageBps,
  });
}
