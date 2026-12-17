import { z } from "zod";

export const createTaskSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  title: z
    .string()
    .min(2, "Task title must be at least 2 characters")
    .max(100, "Task title must be under 100 characters"),
  description: z
    .string()
    .max(300, "Description must be under 300 characters")
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  assigneeId: z.string().optional().nullable(),
});

export const updateTaskSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  assigneeId: z.string().optional().nullable(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;