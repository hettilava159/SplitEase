import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import GroupDetail from "@/components/GroupDetail";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <GroupDetail groupId={id} currentUserId={user.id} />;
}
