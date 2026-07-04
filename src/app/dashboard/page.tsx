import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import CreateGroupForm from "@/components/CreateGroupForm";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const groups = await prisma.group.findMany({
    where: { members: { some: { userId: user.id } } },
    include: { members: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-brand-700">SplitEase</h1>
          <p className="text-gray-500">Hey {user.name}, here are your groups</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mb-6">
        <CreateGroupForm />
      </div>

      {groups.length === 0 ? (
        <div className="card text-center text-gray-500">
          You're not in any groups yet. Create one to start splitting expenses.
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g: (typeof groups)[number]) => (
            <Link
              key={g.id}
              href={`/groups/${g.id}`}
              className="card flex items-center justify-between hover:shadow-md transition-shadow block"
            >
              <div>
                <p className="font-semibold">{g.name}</p>
                <p className="text-sm text-gray-500">
                  {g.members.length} member{g.members.length !== 1 ? "s" : ""}
                </p>
              </div>
              <span className="text-brand-600 font-medium">View &rarr;</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
