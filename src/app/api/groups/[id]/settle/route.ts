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

  const { fromUserId, toUserId, amount } = await req.json();
  if (!fromUserId || !toUserId || !amount || amount <= 0) {
    return NextResponse.json({ error: "fromUserId, toUserId, and a positive amount are required" }, { status: 400 });
  }
  if (fromUserId === toUserId) {
    return NextResponse.json({ error: "Can't settle up with yourself" }, { status: 400 });
  }

  const settlement = await prisma.settlement.create({
    data: { groupId, fromUserId, toUserId, amount },
  });

  return NextResponse.json({ settlement });
}
