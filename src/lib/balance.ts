// This file is the heart of the app: turning a pile of expenses into
// "who owes whom, and how do we settle up with the fewest payments".

export type ExpenseForBalance = {
  paidById: string;
  amount: number;
  splits: { userId: string; shareAmount: number }[];
};

export type SettlementForBalance = {
  fromUserId: string;
  toUserId: string;
  amount: number;
};

export type Balance = { userId: string; amount: number }; // + means "is owed money", - means "owes money"

export type SimplifiedDebt = { fromUserId: string; toUserId: string; amount: number };

const EPSILON = 0.01; // ignore rounding noise below 1 cent

/**
 * Net balance per user =
 *   (what they paid for others) - (what they owe across all expenses)
 *   adjusted by any settlements already made.
 *
 * Example: Alice pays $30 for a dinner split 3 ways ($10 each).
 * Alice's raw balance from this expense: +30 (paid) - 10 (her own share) = +20
 * Bob and Carol's raw balance: -10 each (they owe, paid nothing)
 */
export function calculateBalances(
  expenses: ExpenseForBalance[],
  settlements: SettlementForBalance[]
): Balance[] {
  const balances = new Map<string, number>();

  const add = (userId: string, delta: number) => {
    balances.set(userId, (balances.get(userId) ?? 0) + delta);
  };

  for (const expense of expenses) {
    add(expense.paidById, expense.amount);
    for (const split of expense.splits) {
      add(split.userId, -split.shareAmount);
    }
  }

  for (const s of settlements) {
    add(s.fromUserId, s.amount); // paying money off reduces what you owe (moves toward 0)
    add(s.toUserId, -s.amount); // receiving money reduces what you're owed
  }

  return Array.from(balances.entries())
    .map(([userId, amount]) => ({ userId, amount: Math.round(amount * 100) / 100 }))
    .filter((b) => Math.abs(b.amount) > EPSILON);
}

/**
 * Greedy debt simplification.
 *
 * Naively, N people could need up to N-1 payments each to settle every pair.
 * Instead: repeatedly take whoever owes the MOST and whoever is owed the MOST,
 * and have the debtor pay the creditor as much as possible. This always
 * produces at most (numberOfPeopleInvolved - 1) transactions - the same
 * result you'd get manually simplifying "who owes who" on a whiteboard.
 */
export function simplifyDebts(balances: Balance[]): SimplifiedDebt[] {
  const creditors = balances
    .filter((b) => b.amount > EPSILON)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = balances
    .filter((b) => b.amount < -EPSILON)
    .map((b) => ({ ...b, amount: -b.amount })) // store as positive "amount owed"
    .sort((a, b) => b.amount - a.amount);

  const result: SimplifiedDebt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const payment = Math.min(debtor.amount, creditor.amount);

    if (payment > EPSILON) {
      result.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amount: Math.round(payment * 100) / 100,
      });
    }

    debtor.amount -= payment;
    creditor.amount -= payment;

    if (debtor.amount <= EPSILON) i++;
    if (creditor.amount <= EPSILON) j++;
  }

  return result;
}
