"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

type Member = { userId: string; user: { id: string; name: string; email: string } };
type Split = { userId: string; shareAmount: number; user: { id: string; name: string } };
type Expense = {
  id: string;
  description: string;
  amount: number;
  splitType: "EQUAL" | "EXACT";
  paidBy: { id: string; name: string };
  splits: Split[];
  createdAt: string;
};
type Balance = { userId: string; amount: number };
type SimplifiedDebt = { fromUserId: string; toUserId: string; amount: number };
type GroupData = {
  group: { id: string; name: string; members: Member[]; expenses: Expense[] };
  balances: Balance[];
  simplifiedDebts: SimplifiedDebt[];
};

export default function GroupDetail({ groupId, currentUserId }: { groupId: string; currentUserId: string }) {
  const [data, setData] = useState<GroupData | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/groups/${groupId}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Failed to load group");
      return;
    }
    setData(json);
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="max-w-3xl mx-auto px-4 py-10 text-red-600">{error}</div>;
  if (!data) return <div className="max-w-3xl mx-auto px-4 py-10 text-gray-500">Loading...</div>;

  const { group, balances, simplifiedDebts } = data;
  const nameOf = (userId: string) => group.members.find((m) => m.userId === userId)?.user.name ?? "Unknown";

  return (
    <div className="min-h-screen max-w-3xl mx-auto px-4 py-10 space-y-8">
      <div>
        <Link href="/dashboard" className="text-sm text-brand-600">
          &larr; Back to groups
        </Link>
        <h1 className="text-2xl font-bold text-brand-700 mt-1">{group.name}</h1>
      </div>

      <MembersCard members={group.members} groupId={groupId} onChange={load} />

      <BalancesCard
        balances={balances}
        simplifiedDebts={simplifiedDebts}
        nameOf={nameOf}
        groupId={groupId}
        onChange={load}
      />

      <AddExpenseCard members={group.members} groupId={groupId} onChange={load} />

      <ExpenseHistoryCard expenses={group.expenses} />
    </div>
  );
}

// ---------- Members ----------

function MembersCard({
  members,
  groupId,
  onChange,
}: {
  members: Member[];
  groupId: string;
  onChange: () => void;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(`/api/groups/${groupId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Failed to add member");
      return;
    }
    setEmail("");
    onChange();
  }

  return (
    <div className="card">
      <h2 className="font-semibold mb-3">Members</h2>
      <div className="flex flex-wrap gap-2 mb-4">
        {members.map((m) => (
          <span key={m.userId} className="bg-brand-50 text-brand-700 rounded-full px-3 py-1 text-sm">
            {m.user.name}
          </span>
        ))}
      </div>
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          className="input max-w-xs"
          type="email"
          placeholder="Add member by email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button className="btn-secondary" disabled={loading}>
          {loading ? "Adding..." : "Add"}
        </button>
      </form>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}

// ---------- Balances ----------

function BalancesCard({
  balances,
  simplifiedDebts,
  nameOf,
  groupId,
  onChange,
}: {
  balances: Balance[];
  simplifiedDebts: SimplifiedDebt[];
  nameOf: (id: string) => string;
  groupId: string;
  onChange: () => void;
}) {
  const [settling, setSettling] = useState<string | null>(null);

  async function handleSettle(debt: SimplifiedDebt) {
    const key = `${debt.fromUserId}-${debt.toUserId}`;
    setSettling(key);
    await fetch(`/api/groups/${groupId}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(debt),
    });
    setSettling(null);
    onChange();
  }

  return (
    <div className="card">
      <h2 className="font-semibold mb-3">Balances</h2>

      {balances.length === 0 ? (
        <p className="text-gray-500 text-sm">Everyone's settled up. Add an expense to get started.</p>
      ) : (
        <div className="space-y-1 mb-4">
          {balances.map((b) => (
            <p key={b.userId} className="text-sm">
              <span className="font-medium">{nameOf(b.userId)}</span>{" "}
              {b.amount > 0 ? (
                <span className="text-brand-700">is owed ₹{b.amount.toFixed(2)}</span>
              ) : (
                <span className="text-red-600">owes ₹{Math.abs(b.amount).toFixed(2)}</span>
              )}
            </p>
          ))}
        </div>
      )}

      {simplifiedDebts.length > 0 && (
        <div className="border-t pt-4">
          <p className="text-sm font-medium mb-2">Simplest way to settle up:</p>
          <div className="space-y-2">
            {simplifiedDebts.map((d) => {
              const key = `${d.fromUserId}-${d.toUserId}`;
              return (
                <div key={key} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                  <span>
                    <strong>{nameOf(d.fromUserId)}</strong> pays <strong>{nameOf(d.toUserId)}</strong> ₹
                    {d.amount.toFixed(2)}
                  </span>
                  <button className="btn-secondary text-xs px-2 py-1" onClick={() => handleSettle(d)} disabled={settling === key}>
                    {settling === key ? "Recording..." : "Mark settled"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Add Expense ----------

function AddExpenseCard({ members, groupId, onChange }: { members: Member[]; groupId: string; onChange: () => void }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState(members[0]?.userId ?? "");
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT">("EQUAL");
  const [participantIds, setParticipantIds] = useState<string[]>(members.map((m) => m.userId));
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggleParticipant(userId: string) {
    setParticipantIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const amt = parseFloat(amount);
    if (!description.trim() || !amt || amt <= 0) {
      setError("Enter a description and a positive amount");
      return;
    }

    let body: any = { description, amount: amt, paidById, splitType };
    if (splitType === "EQUAL") {
      if (participantIds.length === 0) {
        setError("Pick at least one participant");
        return;
      }
      body.participantIds = participantIds;
    } else {
      const splits = members
        .map((m) => ({ userId: m.userId, shareAmount: parseFloat(exactAmounts[m.userId] || "0") }))
        .filter((s) => s.shareAmount > 0);
      body.splits = splits;
    }

    setLoading(true);
    const res = await fetch(`/api/groups/${groupId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Failed to add expense");
      return;
    }
    setDescription("");
    setAmount("");
    setExactAmounts({});
    onChange();
  }

  return (
    <div className="card">
      <h2 className="font-semibold mb-3">Add an expense</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Dinner" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Amount (₹)</label>
            <input
              className="input"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="900"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Paid by</label>
          <select className="input" value={paidById} onChange={(e) => setPaidById(e.target.value)}>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.user.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Split</label>
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              className={splitType === "EQUAL" ? "btn-primary text-sm px-3 py-1" : "btn-secondary text-sm px-3 py-1"}
              onClick={() => setSplitType("EQUAL")}
            >
              Equally
            </button>
            <button
              type="button"
              className={splitType === "EXACT" ? "btn-primary text-sm px-3 py-1" : "btn-secondary text-sm px-3 py-1"}
              onClick={() => setSplitType("EXACT")}
            >
              Exact amounts
            </button>
          </div>

          {splitType === "EQUAL" ? (
            <div className="flex flex-wrap gap-3">
              {members.map((m) => (
                <label key={m.userId} className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={participantIds.includes(m.userId)}
                    onChange={() => toggleParticipant(m.userId)}
                  />
                  {m.user.name}
                </label>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center gap-2">
                  <span className="text-sm w-28">{m.user.name}</span>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={exactAmounts[m.userId] ?? ""}
                    onChange={(e) => setExactAmounts((prev) => ({ ...prev, [m.userId]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary" disabled={loading}>
          {loading ? "Adding..." : "Add expense"}
        </button>
      </form>
    </div>
  );
}

// ---------- History ----------

function ExpenseHistoryCard({ expenses }: { expenses: Expense[] }) {
  return (
    <div className="card">
      <h2 className="font-semibold mb-3">Expense history</h2>
      {expenses.length === 0 ? (
        <p className="text-gray-500 text-sm">No expenses yet.</p>
      ) : (
        <div className="space-y-3">
          {expenses.map((exp) => (
            <div key={exp.id} className="border-b last:border-0 pb-3 last:pb-0">
              <div className="flex justify-between">
                <p className="font-medium">{exp.description}</p>
                <p className="font-medium">₹{exp.amount.toFixed(2)}</p>
              </div>
              <p className="text-sm text-gray-500">
                {exp.paidBy.name} paid · split {exp.splitType === "EQUAL" ? "equally" : "by exact amount"} among{" "}
                {exp.splits.map((s) => s.user.name).join(", ")}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
