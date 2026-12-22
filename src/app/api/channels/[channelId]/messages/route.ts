import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface IncomingAttachment {
  name: string;
  url: string;
  mimeType: string;
  size: number;
}

// GET: Fetch all messages, workspace members (for @mentions & presence), and update lastSeenAt
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId } = await params;

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      select: { id: true, name: true, description: true, workspaceId: true },
    });

    if (!channel) {
      return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: session.user.id,
          workspaceId: channel.workspaceId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update current user's presence timestamp
    await prisma.user.update({
      where: { id: session.user.id },
      data: { lastSeenAt: new Date() },
    });

    const [messages, workspaceMembers] = await Promise.all([
      prisma.message.findMany({
        where: { channelId },
        include: {
          sender: {
            select: { id: true, name: true, email: true, lastSeenAt: true },
          },
          attachments: {
            select: {
              id: true,
              name: true,
              url: true,
              mimeType: true,
              size: true,
            },
          },
          reads: {
            select: {
              id: true,
              readAt: true,
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
          reactions: {
            select: {
              id: true,
              emoji: true,
              userId: true,
              user: {
                select: { id: true, name: true },
              },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.workspaceMember.findMany({
        where: { workspaceId: channel.workspaceId },
        select: {
          user: {
            select: { id: true, name: true, email: true, lastSeenAt: true },
          },
        },
      }),
    ]);

    const members = workspaceMembers.map((wm) => wm.user);

    return NextResponse.json({
      channel,
      messages,
      members,
      currentUserId: session.user.id,
    });
  } catch (error) {
    console.error("GET /api/channels/[channelId]/messages error:", error);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

// POST: Send a new message to a channel
export async function POST(
  req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId } = await params;
    const body = await req.json();
    const content = String(body.content || "").trim();

    const attachments: IncomingAttachment[] = Array.isArray(body.attachments)
      ? body.attachments.filter(
          (att: unknown): att is IncomingAttachment =>
            Boolean(att) &&
            typeof att === "object" &&
            typeof (att as IncomingAttachment).url === "string" &&
            ((att as IncomingAttachment).url.startsWith("https://") ||
              (att as IncomingAttachment).url.startsWith("/uploads/")) &&
            typeof (att as IncomingAttachment).name === "string" &&
            typeof (att as IncomingAttachment).mimeType === "string" &&
            typeof (att as IncomingAttachment).size === "number"
        )
      : [];

    if (!content && attachments.length === 0) {
      return NextResponse.json(
        { error: "Message or attachment is required" },
        { status: 400 }
      );
    }

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      select: { id: true, workspaceId: true },
    });

    if (!channel) {
      return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: session.user.id,
          workspaceId: channel.workspaceId,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update sender's presence timestamp
    await prisma.user.update({
      where: { id: session.user.id },
      data: { lastSeenAt: new Date() },
    });

    const message = await prisma.message.create({
      data: {
        content,
        channelId,
        senderId: session.user.id,
        ...(attachments.length > 0 && {
          attachments: {
            create: attachments.map((att) => ({
              name: att.name,
              url: att.url,
              mimeType: att.mimeType,
              size: att.size,
            })),
          },
        }),
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true, lastSeenAt: true },
        },
        attachments: {
          select: {
            id: true,
            name: true,
            url: true,
            mimeType: true,
            size: true,
          },
        },
        reads: {
          select: {
            id: true,
            readAt: true,
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        reactions: {
          select: {
            id: true,
            emoji: true,
            userId: true,
            user: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("POST /api/channels/[channelId]/messages error:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}