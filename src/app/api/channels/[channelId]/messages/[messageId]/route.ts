import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH: Edit a message (sender only)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ channelId: string; messageId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId, messageId } = await params;
    const body = await req.json();
    const content = String(body.content || "").trim();

    if (!content) {
      return NextResponse.json(
        { error: "Message content cannot be empty" },
        { status: 400 }
      );
    }

    const existing = await prisma.message.findFirst({
      where: { id: messageId, channelId },
      select: { id: true, senderId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (existing.senderId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const message = await prisma.message.update({
      where: { id: messageId },
      data: {
        content,
        editedAt: new Date(),
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true },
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
      },
    });

    return NextResponse.json({ message });
  } catch (error) {
    console.error("PATCH /api/channels/[channelId]/messages/[messageId] error:", error);
    return NextResponse.json(
      { error: "Failed to edit message" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a message (sender only)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ channelId: string; messageId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { channelId, messageId } = await params;

    const existing = await prisma.message.findFirst({
      where: { id: messageId, channelId },
      select: { id: true, senderId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (existing.senderId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.message.delete({
      where: { id: messageId },
    });

    return NextResponse.json({ deleted: true, id: messageId });
  } catch (error) {
    console.error("DELETE /api/channels/[channelId]/messages/[messageId] error:", error);
    return NextResponse.json(
      { error: "Failed to delete message" },
      { status: 500 }
    );
  }
}