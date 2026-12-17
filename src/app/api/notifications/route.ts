import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface NotificationFeedItem {
  id: string;
  type: "TASK" | "COMMENT" | "MESSAGE";
  title: string;
  description: string;
  href: string;
  createdAt: string;
}

// GET: Aggregate recent workspace notifications (assigned tasks, task comments, channel messages)
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      select: { workspaceId: true },
    });

    const workspaceIds = memberships.map((m) => m.workspaceId);

    if (workspaceIds.length === 0) {
      return NextResponse.json({ notifications: [] });
    }

    const [assignedTasks, recentComments, recentMessages] = await Promise.all([
      prisma.task.findMany({
        where: {
          project: { workspaceId: { in: workspaceIds } },
          status: { in: ["TODO", "IN_PROGRESS"] },
        },
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
          project: { select: { name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      prisma.comment.findMany({
        where: {
          task: { project: { workspaceId: { in: workspaceIds } } },
        },
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: { select: { name: true } },
          task: { select: { title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.message.findMany({
        where: {
          channel: { workspaceId: { in: workspaceIds } },
        },
        select: {
          id: true,
          content: true,
          createdAt: true,
          sender: { select: { name: true } },
          channel: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    const feed: NotificationFeedItem[] = [
      ...assignedTasks.map((t) => ({
        id: `task-${t.id}`,
        type: "TASK" as const,
        title: `Active Task · ${t.project.name}`,
        description: `${t.title} (${t.status.replace("_", " ")})`,
        href: "/workspaces/tasks",
        createdAt: t.updatedAt.toISOString(),
      })),
      ...recentComments.map((c) => ({
        id: `comment-${c.id}`,
        type: "COMMENT" as const,
        title: `${c.author.name} commented on "${c.task.title}"`,
        description: c.content,
        href: "/workspaces/tasks",
        createdAt: c.createdAt.toISOString(),
      })),
      ...recentMessages.map((m) => ({
        id: `msg-${m.id}`,
        type: "MESSAGE" as const,
        title: `#${m.channel.name} · ${m.sender.name}`,
        description: m.content,
        href: `/workspaces/channels/${m.channel.id}`,
        createdAt: m.createdAt.toISOString(),
      })),
    ];

    // Sort newest first and limit to top 10
    feed.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({ notifications: feed.slice(0, 10) });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }
}