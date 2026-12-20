// src/app/api/integrations/jira/import/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface IncomingTask {
  externalKey?: string | null;
  title: string;
  description?: string | null;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate?: string | null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { projectId, creatorId, tasks } = body as {
      projectId: string;
      creatorId: string;
      tasks: IncomingTask[];
    };

    if (!projectId || !creatorId || !Array.isArray(tasks) || tasks.length === 0) {
      return NextResponse.json(
        { error: "projectId, creatorId, and a non-empty tasks array are required." },
        { status: 400 }
      );
    }

    const existingKeys = new Set(
      (
        await prisma.task.findMany({
          where: {
            projectId,
            externalKey: { not: null },
          },
          select: { externalKey: true },
        })
      ).map((t) => t.externalKey)
    );

    const newTasks = tasks.filter(
      (t) => t.title?.trim() && (!t.externalKey || !existingKeys.has(t.externalKey))
    );

    if (newTasks.length === 0) {
      return NextResponse.json({
        imported: 0,
        skipped: tasks.length,
        message: "All selected tasks were already imported.",
      });
    }

    await prisma.task.createMany({
      data: newTasks.map((t) => ({
        projectId,
        creatorId,
        externalKey: t.externalKey ?? null,
        title: t.title.trim(),
        description: t.description ?? null,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate ? new Date(t.dueDate) : null,
      })),
    });

    return NextResponse.json({
      imported: newTasks.length,
      skipped: tasks.length - newTasks.length,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to import tasks.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}