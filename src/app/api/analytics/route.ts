import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis, analyticsCacheKey } from "@/lib/redis";

const ANALYTICS_TTL_SECONDS = 300; // 5 minutes

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const workspaceId = req.nextUrl.searchParams.get("workspaceId");
    if (!workspaceId) {
      return NextResponse.json(
        { error: "workspaceId is required" },
        { status: 400 }
      );
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: session.user.id,
          workspaceId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const cacheKey = analyticsCacheKey(workspaceId);

    // 1. Check Redis first (Cache HIT)
    try {
      const cached = await redis.get(cacheKey);
      if (cached !== null) {
        return NextResponse.json(cached, {
          headers: { "X-Cache": "HIT" },
        });
      }
    } catch (err) {
      console.error("Redis read error (falling back to DB):", err);
    }

    // 2. Cache MISS — run Prisma aggregations
    const [statusGroups, totalProjects, totalMembers] = await Promise.all([
      prisma.task.groupBy({
        by: ["status"],
        where: { project: { workspaceId } },
        _count: { _all: true },
      }),
      prisma.project.count({ where: { workspaceId } }),
      prisma.workspaceMember.count({ where: { workspaceId } }),
    ]);

    const counts = { TODO: 0, IN_PROGRESS: 0, COMPLETED: 0 };
    for (const row of statusGroups) {
      if (row.status in counts) {
        counts[row.status as keyof typeof counts] = row._count._all;
      }
    }

    const payload = {
      workspaceId,
      counts,
      totalTasks: counts.TODO + counts.IN_PROGRESS + counts.COMPLETED,
      totalProjects,
      totalMembers,
      updatedAt: new Date().toISOString(),
    };

    // 3. Save to Redis with a TTL
    try {
      await redis.set(cacheKey, payload, { ex: ANALYTICS_TTL_SECONDS });
    } catch (err) {
      console.error("Redis write error:", err);
    }

    return NextResponse.json(payload, {
      headers: { "X-Cache": "MISS" },
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}