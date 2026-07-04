import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const isMember = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: id } },
  });
  if (!isMember) return NextResponse.json({ error: "Not a member of this group" }, { status: 403 });

  const { email } = await req.json();
  const target = await prisma.user.findUnique({ where: { email } });
  if (!target) {
    return NextResponse.json({ error: "No user found with that email. They need to sign up first." }, { status: 404 });
  }

  const existing = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: target.id, groupId: id } },
  });
  if (existing) {
    return NextResponse.json({ error: "That person is already in this group" }, { status: 409 });
  }

  await prisma.groupMember.create({ data: { userId: target.id, groupId: id } });

  return NextResponse.json({ ok: true });
}
