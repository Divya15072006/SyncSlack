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
  dueDate: z.string().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;