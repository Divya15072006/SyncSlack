import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface IncomingAttachment {
  name: string;
  url: string;
  mimeType: string;
  size: number;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await auth();
    const currentUserId = session?.user?.id;

    if (!currentUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId } = await params;

    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      select: {
        id: true,
        name: true,
        description: true,
        workspaceId: true,
      },
    });

    if (!channel) {
      return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    }

    const messages = await prisma.message.findMany({
      where: { channelId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: { id: true, name: true, email: true },
        },
        reads: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { readAt: "asc" },
        },
        attachments: true,
      },
    });

    return NextResponse.json({ channel, messages, currentUserId });
  } catch (error) {
    console.error("Failed to fetch channel messages:", error);
    return NextResponse.json(
      { error: "Could not load channel messages" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId } = await params;
    const body = await req.json();
    const { content, attachments } = body as {
      content?: string;
      attachments?: IncomingAttachment[];
    };

    const hasText = typeof content === "string" && content.trim().length > 0;
    const validAttachments = Array.isArray(attachments) ? attachments : [];

    if (!hasText && validAttachments.length === 0) {
      return NextResponse.json(
        { error: "Message text or an attachment is required" },
        { status: 400 }
      );
    }

    const message = await prisma.message.create({
      data: {
        content: hasText ? content!.trim() : "",
        channelId,
        senderId: userId,
        attachments: {
          create: validAttachments.map((att) => ({
            name: att.name,
            url: att.url,
            mimeType: att.mimeType,
            size: att.size,
          })),
        },
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true },
        },
        reads: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        attachments: true,
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Failed to send message:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
