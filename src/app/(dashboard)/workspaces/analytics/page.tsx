import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  FolderKanban,
  Users,
} from "lucide-react";

export default async function AnalyticsPage() {
  const session = await auth();
  const userId = session?.user?.id;

  let todoCount = 0;
  let inProgressCount = 0;
  let completedCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;
  let memberCount = 0;
  let projectStats: {
    id: string;
    name: string;
    workspaceName: string;
    total: number;
    completed: number;
  }[] = [];

  if (userId) {
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });

    const workspaceIds = memberships.map((m) => m.workspaceId);

    if (workspaceIds.length > 0) {
      const [tasks, members, projects] = await Promise.all([
        prisma.task.findMany({
          where: { project: { workspaceId: { in: workspaceIds } } },
          select: { status: true, priority: true, projectId: true },
        }),
        prisma.workspaceMember.count({
          where: { workspaceId: { in: workspaceIds } },
        }),
        prisma.project.findMany({
          where: { workspaceId: { in: workspaceIds } },
          include: {
            workspace: { select: { name: true } },
            tasks: { select: { status: true } },
          },
        }),
      ]);

      memberCount = members;

      for (const t of tasks) {
        if (t.status === "TODO") todoCount++;
        else if (t.status === "IN_PROGRESS") inProgressCount++;
        else if (t.status === "COMPLETED") completedCount++;

        if (t.priority === "HIGH") highCount++;
        else if (t.priority === "MEDIUM") mediumCount++;
        else if (t.priority === "LOW") lowCount++;
      }

      projectStats = projects.map((p) => ({
        id: p.id,
        name: p.name,
        workspaceName: p.workspace.name,
        total: p.tasks.length,
        completed: p.tasks.filter((t) => t.status === "COMPLETED").length,
      }));
    }
  }

  const totalTasks = todoCount + inProgressCount + completedCount;
  const completionRate =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const pct = (count: number) =>
    totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0;

  const statusRows = [
    {
      label: "To Do",
      count: todoCount,
      percent: pct(todoCount),
      barClass: "bg-[#3B82F6]",
      badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]",
    },
    {
      label: "In Progress",
      count: inProgressCount,
      percent: pct(inProgressCount),
      barClass: "bg-[#8B5CF6]",
      badgeClass: "bg-[#F5F3FF] text-[#6D28D9] border-[#EDE9FE]",
    },
    {
      label: "Completed",
      count: completedCount,
      percent: pct(completedCount),
      barClass: "bg-[#10B981]",
      badgeClass: "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5]",
    },
  ];

  const priorityRows = [
    {
      label: "High Priority",
      count: highCount,
      percent: pct(highCount),
      barClass: "bg-[#EF4444]",
      badgeClass: "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]",
    },
    {
      label: "Medium Priority",
      count: mediumCount,
      percent: pct(mediumCount),
      barClass: "bg-[#F59E0B]",
      badgeClass: "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]",
    },
    {
      label: "Low Priority",
      count: lowCount,
      percent: pct(lowCount),
      barClass: "bg-[#10B981]",
      badgeClass: "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
              Analytics
            </h1>
            <span className="rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
              Live
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Real-time overview of task velocity, status breakdown, and project progress.
          </p>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Completion Rate
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#0F172A]">
            {completionRate}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Total Tasks
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EDE9FE] bg-[#F5F3FF] text-[#7C3AED]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#0F172A]">
            {totalTasks}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            {todoCount + inProgressCount} active across board
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              High Priority
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]">
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#0F172A]">
            {highCount}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Requires immediate focus
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Active Team
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D1FAE5] bg-[#ECFDF5] text-[#059669]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#0F172A]">
            {memberCount}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Across {projectStats.length} project{projectStats.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Task Status Breakdown */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Tasks by Status
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Current distribution across Kanban stages.
          </p>

          <div className="mt-5 space-y-4">
            {statusRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#334155]">
                    {row.label}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${row.badgeClass}`}
                  >
                    {row.count} ({row.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className={`h-full rounded-full transition-all ${row.barClass}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Tasks by Priority
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Workload split across urgency levels.
          </p>

          <div className="mt-5 space-y-4">
            {priorityRows.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#334155]">
                    {row.label}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${row.badgeClass}`}
                  >
                    {row.count} ({row.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className={`h-full rounded-full transition-all ${row.barClass}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Project Progress Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#E2E8F0] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Project Progress
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Task completion rate broken down by project.
          </p>
        </div>

        {projectStats.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#94A3B8]">
            No projects found yet. Create a project to see progress analytics.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">Workspace</th>
                  <th className="px-5 py-3 font-medium">Completed</th>
                  <th className="px-5 py-3 font-medium">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {projectStats.map((p) => {
                  const rate =
                    p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="px-5 py-3.5 font-medium text-[#0F172A]">
                        <span className="inline-flex items-center gap-2">
                          <FolderKanban className="h-3.5 w-3.5 text-[#2563EB]" />
                          {p.name}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[#64748B]">
                        {p.workspaceName}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-[#334155]">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                          {p.completed} / {p.total}
                        </span>
                      </td>
                      <td className="w-56 px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F5F9]">
                            <div
                              className="h-full rounded-full bg-[#10B981]"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="w-9 text-right font-semibold tabular-nums text-[#0F172A]">
                            {rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}