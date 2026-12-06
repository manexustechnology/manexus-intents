// Withdrawals from the owner's own intents.near balance to any supported chain: an EXACT_INPUT transfer
// to a destination-chain address. The engine (and every safety check) lives in ./transfers.ts.
import {
  keyStatus,
  listTransfers,
  quoteTransfer,
  refreshTransfer,
  submitTransfer,
  type TransferDeps,
  type TransferQuote,
  type TransferView,
} from "./transfers.ts";
import { HttpError, isRec } from "./http.ts";
import type { Session as User } from "./session.ts";

export type WithdrawDeps = TransferDeps;

export { keyStatus };

/** The engine's 404 says "Transfer"; the withdraw routes keep their Plan 1 wording. */
async function asWithdrawal<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) throw new HttpError(404, "Withdrawal not found");
    throw e;
  }
}

export const submitWithdrawal = (deps: WithdrawDeps, user: User, body: unknown) =>
  asWithdrawal(submitTransfer(deps, user, body));
export const refreshWithdrawal = (deps: WithdrawDeps, user: User, depositAddress: string) =>
  asWithdrawal(refreshTransfer(deps, user, depositAddress));

export function quoteWithdrawal(deps: WithdrawDeps, user: User, body: unknown): Promise<TransferQuote> {
  // Only these four fields come from the client; kind, swap type, recipient type and slippage are fixed.
  const b = isRec(body) ? body : {};
  return quoteTransfer(deps, user, {
    kind: "withdraw",
    swapType: "EXACT_INPUT",
    recipientType: "DESTINATION_CHAIN",
    originAsset: b.originAsset,
    amount: b.amount,
    destinationAsset: b.destinationAsset,
    recipient: b.recipient,
  });
}

/** Withdrawal history (other transfer kinds have their own pages). */
export function listWithdrawals(deps: Pick<WithdrawDeps, "db" | "now">, user: User): Promise<TransferView[]> {
  return listTransfers(deps, user, "withdraw");
}
