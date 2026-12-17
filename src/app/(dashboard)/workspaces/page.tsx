import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WorkspaceManager from "@/components/workspaces/WorkspaceManager";
import { FolderKanban, CheckSquare, Clock, Hash } from "lucide-react";

export default async function WorkspacesPage() {
  const session = await auth();
  const userId = session?.user?.id;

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
      label: "Total Projects",
      value: projectCount,
      icon: FolderKanban,
    },
    {
      label: "Active Tasks",
      value: activeTaskCount,
      icon: Clock,
    },
    {
      label: "Completed Tasks",
      value: completedTaskCount,
      icon: CheckSquare,
    },
    {
      label: "Active Channels",
      value: channelCount,
      icon: Hash,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Live Workspace Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {stat.value}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Existing Workspace Manager */}
      <WorkspaceManager />
    </div>
  );
}