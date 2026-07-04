import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const groups = await prisma.group.findMany({
    where: { members: { some: { userId: user.id } } },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ groups });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const { name } = await req.json();
  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Group name is required" }, { status: 400 });
  }

  // Creating a group also makes the creator its first member -
  // done in a transaction so we never end up with a group that has zero members.
  const group = await prisma.$transaction(async (tx: typeof prisma) => {
    const g = await tx.group.create({
      data: { name: name.trim(), createdById: user.id },
    });
    await tx.groupMember.create({
      data: { groupId: g.id, userId: user.id },
    });
    return g;
  });

  return NextResponse.json({ group });
}
