import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WorkspaceManager from "@/components/workspaces/WorkspaceManager";
import { FolderKanban, CheckSquare, Clock, Hash, ArrowRight } from "lucide-react";

export default async function WorkspacesPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const firstName = session?.user?.name?.split(" ")[0] || "there";

  let projectCount = 0;
  let activeTaskCount = 0;
  let completedTaskCount = 0;
  let channelCount = 0;

  if (userId) {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });

    const workspaceIds = memberships.map((m) => m.workspaceId);

    if (workspaceIds.length > 0) {
      const [projects, activeTasks, completedTasks, channels] =
        await Promise.all([
          prisma.project.count({
            where: { workspaceId: { in: workspaceIds } },
          }),
          prisma.task.count({
            where: {
              project: { workspaceId: { in: workspaceIds } },
              status: { in: ["TODO", "IN_PROGRESS"] },
            },
          }),
          prisma.task.count({
            where: {
              project: { workspaceId: { in: workspaceIds } },
              status: "COMPLETED",
            },
          }),
          prisma.channel.count({
            where: { workspaceId: { in: workspaceIds } },
          }),
        ]);

      projectCount = projects;
      activeTaskCount = activeTasks;
      completedTaskCount = completedTasks;
      channelCount = channels;
    }
  }

  const stats = [
    {
      label: "Projects",
      value: projectCount,
      icon: FolderKanban,
      href: "/workspaces/projects",
      iconWrapClass: "bg-[#EFF6FF] border-[#DBEAFE] text-[#2563EB]",
    },
    {
      label: "Open Tasks",
      value: activeTaskCount,
      icon: Clock,
      href: "/workspaces/tasks",
      iconWrapClass: "bg-[#FFF8EB] border-[#FDE68A] text-[#D97706]",
    },
    {
      label: "Completed",
      value: completedTaskCount,
      icon: CheckSquare,
      href: "/workspaces/tasks",
      iconWrapClass: "bg-[#ECFDF5] border-[#D1FAE5] text-[#059669]",
    },
    {
      label: "Channels",
      value: channelCount,
      icon: Hash,
      href: "/workspaces",
      iconWrapClass: "bg-[#F5F3FF] border-[#EDE9FE] text-[#7C3AED]",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#64748B]">
            Overview of your active workspaces, tasks, and channels.
          </p>
        </div>
        <Link
          href="/workspaces/tasks"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] transition-colors hover:text-[#1D4ED8]"
        >
          View all tasks
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Workspace Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#CBD5E1] hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
            >
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0F172A]">
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${stat.iconWrapClass}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Existing Workspace Manager */}
      <WorkspaceManager />
    </div>
  );
}