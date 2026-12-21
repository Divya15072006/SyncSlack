import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WorkspaceManager from "@/components/workspaces/WorkspaceManager";
import {
  FolderKanban,
  CheckSquare,
  Clock,
  Hash,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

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

  const totalTasks = activeTaskCount + completedTaskCount;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTaskCount / totalTasks) * 100) : 0;

  const stats = [
    {
      label: "Projects",
      sublabel: "Active initiatives",
      value: projectCount,
      icon: FolderKanban,
      href: "/workspaces/projects",
      cardClass:
        "bg-[#EFF6FF] border-[#DBEAFE] border-t-[3px] border-t-[#3B82F6] hover:border-[#93C5FD]",
      iconWrapClass: "bg-white border-[#BFDBFE] text-[#2563EB]",
      pillClass: "bg-[#DBEAFE] text-[#1D4ED8]",
    },
    {
      label: "Open Tasks",
      sublabel: "To Do & In Progress",
      value: activeTaskCount,
      icon: Clock,
      href: "/workspaces/tasks",
      cardClass:
        "bg-[#FFFBEB] border-[#FEF3C7] border-t-[3px] border-t-[#F59E0B] hover:border-[#FCD34D]",
      iconWrapClass: "bg-white border-[#FDE68A] text-[#D97706]",
      pillClass: "bg-[#FEF3C7] text-[#B45309]",
    },
    {
      label: "Completed",
      sublabel: `${completionRate}% completion rate`,
      value: completedTaskCount,
      icon: CheckSquare,
      href: "/workspaces/tasks",
      cardClass:
        "bg-[#ECFDF5] border-[#D1FAE5] border-t-[3px] border-t-[#10B981] hover:border-[#6EE7B7]",
      iconWrapClass: "bg-white border-[#A7F3D0] text-[#059669]",
      pillClass: "bg-[#D1FAE5] text-[#047857]",
    },
    {
      label: "Channels",
      sublabel: "Team discussions",
      value: channelCount,
      icon: Hash,
      href: "/workspaces",
      cardClass:
        "bg-[#F5F3FF] border-[#EDE9FE] border-t-[3px] border-t-[#8B5CF6] hover:border-[#C4B5FD]",
      iconWrapClass: "bg-white border-[#DDD6FE] text-[#7C3AED]",
      pillClass: "bg-[#EDE9FE] text-[#6D28D9]",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
              Welcome back, {firstName}
            </h1>
            {totalTasks > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                <TrendingUp className="h-3 w-3" />
                {completionRate}% done
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Overview of your active workspaces, tasks, and channels.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/workspaces/analytics"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
          >
            Analytics
          </Link>
          <Link
            href="/workspaces/tasks"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#1E293B]"
          >
            View Task Board
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Live Workspace Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`group flex flex-col justify-between rounded-xl border p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] ${stat.cardClass}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${stat.pillClass}`}
                  >
                    {stat.label}
                  </span>
                  <p className="mt-2.5 text-3xl font-bold tabular-nums tracking-tight text-[#0F172A]">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition-transform group-hover:scale-105 ${stat.iconWrapClass}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#0F172A]/5 pt-2.5 text-[11px] font-medium text-[#475569]">
                <span>{stat.sublabel}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F172A]" />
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