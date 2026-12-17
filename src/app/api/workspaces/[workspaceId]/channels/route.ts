import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_CHANNELS = [
  { name: "general", description: "Team-wide announcements and general discussion" },
  { name: "frontend", description: "UI, Next.js components, and styling updates" },
  { name: "backend", description: "APIs, Prisma schema, and PostgreSQL discussions" },
];

// GET: List channels for a workspace (auto-creates default channels if none exist)
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId } = await params;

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

    let channels = await prisma.channel.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "asc" },
    });

    // Seed #general, #frontend, #backend on first visit
    if (channels.length === 0) {
      await prisma.channel.createMany({
        data: DEFAULT_CHANNELS.map((ch) => ({
          name: ch.name,
          description: ch.description,
          workspaceId,
        })),
        skipDuplicates: true,
      });

      channels = await prisma.channel.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "asc" },
      });
    }

    return NextResponse.json({ channels });
  } catch (error) {
    console.error("GET /api/workspaces/[workspaceId]/channels error:", error);
    return NextResponse.json(
      { error: "Failed to load channels" },
      { status: 500 }
    );
  }
}

// POST: Create a new channel inside a workspace
export async function POST(
  req: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId } = await params;
    const body = await req.json();

    const rawName = String(body.name || "")
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-");

    const description = String(body.description || "").trim();

    if (rawName.length < 2) {
      return NextResponse.json(
        { error: "Channel name must be at least 2 characters" },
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

    const existing = await prisma.channel.findUnique({
      where: {
        workspaceId_name: {
          workspaceId,
          name: rawName,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Channel #${rawName} already exists` },
        { status: 409 }
      );
    }

    const channel = await prisma.channel.create({
      data: {
        name: rawName,
        description: description || null,
        workspaceId,
      },
    });

    return NextResponse.json({ channel }, { status: 201 });
  } catch (error) {
    console.error("POST /api/workspaces/[workspaceId]/channels error:", error);
    return NextResponse.json(
      { error: "Failed to create channel" },
      { status: 500 }
    );
  }
}