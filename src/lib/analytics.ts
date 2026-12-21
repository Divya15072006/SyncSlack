import { prisma } from "@/lib/prisma";
import { redis, analyticsCacheKey } from "@/lib/redis";

const ANALYTICS_TTL_SECONDS = 300; // 5 minutes

export interface ProjectStat {
  id: string;
  name: string;
  workspaceName: string;
  total: number;
  completed: number;
}

export interface WorkspaceAnalyticsData {
  todoCount: number;
  inProgressCount: number;
  completedCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  memberCount: number;
  projectStats: ProjectStat[];
}

export async function getWorkspaceAnalytics(
  workspaceId: string
): Promise<{ data: WorkspaceAnalyticsData; cacheStatus: "HIT" | "MISS" }> {
  const cacheKey = analyticsCacheKey(workspaceId);

  // 1. Try Redis first (Cache HIT)
  try {
    const cached = await redis.get<WorkspaceAnalyticsData>(cacheKey);
    if (cached !== null) {
      return { data: cached, cacheStatus: "HIT" };
    }
  } catch (err) {
    console.error("Redis read error (falling back to DB):", err);
  }

  // 2. Cache MISS — run Prisma queries for this workspace
  const [tasks, memberCount, projects] = await Promise.all([
    prisma.task.findMany({
      where: { project: { workspaceId } },
      select: { status: true, priority: true },
    }),
    prisma.workspaceMember.count({
      where: { workspaceId },
    }),
    prisma.project.findMany({
      where: { workspaceId },
      include: {
        workspace: { select: { name: true } },
        tasks: { select: { status: true } },
      },
    }),
  ]);

  let todoCount = 0;
  let inProgressCount = 0;
  let completedCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;

  for (const t of tasks) {
    if (t.status === "TODO") todoCount++;
    else if (t.status === "IN_PROGRESS") inProgressCount++;
    else if (t.status === "COMPLETED") completedCount++;

    if (t.priority === "HIGH") highCount++;
    else if (t.priority === "MEDIUM") mediumCount++;
    else if (t.priority === "LOW") lowCount++;
  }

  const data: WorkspaceAnalyticsData = {
    todoCount,
    inProgressCount,
    completedCount,
    highCount,
    mediumCount,
    lowCount,
    memberCount,
    projectStats: projects.map((p) => ({
      id: p.id,
      name: p.name,
      workspaceName: p.workspace.name,
      total: p.tasks.length,
      completed: p.tasks.filter((t) => t.status === "COMPLETED").length,
    })),
  };

  // 3. Save to Redis with TTL
  try {
    await redis.set(cacheKey, data, { ex: ANALYTICS_TTL_SECONDS });
  } catch (err) {
    console.error("Redis write error:", err);
  }

  return { data, cacheStatus: "MISS" };
}

export async function getUserAnalytics(userId: string): Promise<{
  todoCount: number;
  inProgressCount: number;
  completedCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  memberCount: number;
  projectStats: ProjectStat[];
  cacheStatus: "HIT" | "MISS";
}> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    select: { workspaceId: true },
  });

  const workspaceIds = memberships.map((m) => m.workspaceId);

  const combined = {
    todoCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0,
    memberCount: 0,
    projectStats: [] as ProjectStat[],
    cacheStatus: "HIT" as "HIT" | "MISS",
  };

  if (workspaceIds.length === 0) {
    return { ...combined, cacheStatus: "MISS" };
  }

  const results = await Promise.all(
    workspaceIds.map((wsId) => getWorkspaceAnalytics(wsId))
  );

  for (const { data, cacheStatus } of results) {
    if (cacheStatus === "MISS") combined.cacheStatus = "MISS";
    combined.todoCount += data.todoCount;
    combined.inProgressCount += data.inProgressCount;
    combined.completedCount += data.completedCount;
    combined.highCount += data.highCount;
    combined.mediumCount += data.mediumCount;
    combined.lowCount += data.lowCount;
    combined.memberCount += data.memberCount;
    combined.projectStats.push(...data.projectStats);
  }

  return combined;
}