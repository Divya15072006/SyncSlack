import { z } from "zod";

export const createProjectSchema = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  name: z
    .string()
    .min(2, "Project name must be at least 2 characters")
    .max(60, "Project name must be under 60 characters"),
  description: z
    .string()
    .max(250, "Description must be under 250 characters")
    .optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;