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
    },
    {
      label: "Open Tasks",
      value: activeTaskCount,
      icon: Clock,
      href: "/workspaces/tasks",
    },
    {
      label: "Completed",
      value: completedTaskCount,
      icon: CheckSquare,
      href: "/workspaces/tasks",
    },
    {
      label: "Channels",
      value: channelCount,
      icon: Hash,
      href: "/workspaces",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overview of your active workspaces, tasks, and channels.
          </p>
        </div>
        <Link
          href="/workspaces/tasks"
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 transition hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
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
              className="group flex items-center justify-between rounded-xl border border-slate-200/90 bg-white/80 p-3.5 backdrop-blur-sm transition hover:border-emerald-400/70 hover:shadow-[0_0_16px_rgba(16,185,129,0.12)] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-emerald-500/60 sm:p-4"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {stat.value}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/70 bg-slate-50 text-slate-600 transition group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-600 dark:border-slate-700/70 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:border-emerald-500/40 dark:group-hover:bg-emerald-500/15 dark:group-hover:text-emerald-400">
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