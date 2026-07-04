import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: groupId } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const isMember = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
  });
  if (!isMember) return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });

  const body = await req.json();
  const { description, amount, paidById, splitType, participantIds, splits } = body as {
    description: string;
    amount: number;
    paidById: string;
    splitType: "EQUAL" | "EXACT";
    participantIds?: string[];
    splits?: { userId: string; shareAmount: number }[];
  };

  if (!description?.trim() || !amount || amount <= 0 || !paidById) {
    return NextResponse.json({ error: "Description, a positive amount, and a payer are required" }, { status: 400 });
  }

  // Make sure every person involved is actually a member of this group.
  const memberIds = new Set(
    (await prisma.groupMember.findMany({ where: { groupId }, select: { userId: true } })).map(
      (m: { userId: string }) => m.userId
    )
  );
  if (!memberIds.has(paidById)) {
    return NextResponse.json({ error: "The payer must be a group member" }, { status: 400 });
  }

  let finalSplits: { userId: string; shareAmount: number }[];

  if (splitType === "EQUAL") {
    if (!participantIds || participantIds.length === 0) {
      return NextResponse.json({ error: "Pick at least one person to split with" }, { status: 400 });
    }
    for (const id of participantIds as string[]) {
      if (!memberIds.has(id)) {
        return NextResponse.json({ error: "All participants must be group members" }, { status: 400 });
      }
    }
    // Divide evenly in cents, then hand any leftover pennies (from rounding)
    // to the first participant so the splits always sum to exactly `amount`.
    const totalCents = Math.round(amount * 100);
    const n = participantIds.length;
    const baseCents = Math.floor(totalCents / n);
    const remainder = totalCents - baseCents * n;

    finalSplits = participantIds.map((userId, idx) => ({
      userId,
      shareAmount: (baseCents + (idx < remainder ? 1 : 0)) / 100,
    }));
  } else if (splitType === "EXACT") {
    if (!splits || splits.length === 0) {
      return NextResponse.json({ error: "Provide exact amounts for each person" }, { status: 400 });
    }
    for (const s of splits) {
      if (!memberIds.has(s.userId)) {
        return NextResponse.json({ error: "All participants must be group members" }, { status: 400 });
      }
    }
    const sum = splits.reduce((acc, s) => acc + s.shareAmount, 0);
    if (Math.abs(sum - amount) > 0.01) {
      return NextResponse.json(
        { error: `Splits must add up to the total amount (got ${sum.toFixed(2)}, expected ${amount.toFixed(2)})` },
        { status: 400 }
      );
    }
    finalSplits = splits;
  } else {
    return NextResponse.json({ error: "splitType must be EQUAL or EXACT" }, { status: 400 });
  }

  const expense = await prisma.expense.create({
    data: {
      groupId,
      paidById,
      amount,
      description: description.trim(),
      splitType,
      splits: { create: finalSplits },
    },
    include: { splits: true },
  });

  return NextResponse.json({ expense });
}
