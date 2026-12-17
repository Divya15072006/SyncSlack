import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Search projects, tasks, and channel messages across user's workspaces
export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();

    if (q.length < 2) {
      return NextResponse.json({ projects: [], tasks: [], messages: [] });
    }

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: session.user.id },
      select: { workspaceId: true },
    });

    const workspaceIds = memberships.map((m) => m.workspaceId);

    if (workspaceIds.length === 0) {
      return NextResponse.json({ projects: [], tasks: [], messages: [] });
    }

    const [projects, tasks, messages] = await Promise.all([
      prisma.project.findMany({
        where: {
          workspaceId: { in: workspaceIds },
          name: { contains: q, mode: "insensitive" },
        },
        select: {
          id: true,
          name: true,
          workspace: { select: { name: true } },
        },
        take: 5,
      }),
      prisma.task.findMany({
        where: {
          project: { workspaceId: { in: workspaceIds } },
          title: { contains: q, mode: "insensitive" },
        },
        select: {
          id: true,
          title: true,
          status: true,
          project: { select: { name: true } },
        },
        take: 5,
      }),
      prisma.message.findMany({
        where: {
          channel: { workspaceId: { in: workspaceIds } },
          content: { contains: q, mode: "insensitive" },
        },
        select: {
          id: true,
          content: true,
          channel: { select: { id: true, name: true } },
          sender: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return NextResponse.json({ projects, tasks, messages });
  } catch (error) {
    console.error("GET /api/search error:", error);
    return NextResponse.json(
      { error: "Failed to perform search" },
      { status: 500 }
    );
  }
}