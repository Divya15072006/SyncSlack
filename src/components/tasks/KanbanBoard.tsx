"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Loader2,
  Trash2,
  ArrowRight,
  ArrowLeft,
  User as UserIcon,
  FolderKanban,
  MessageSquare,
} from "lucide-react";
import TaskCommentsModal from "./TaskCommentsModal";

type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";
type Priority = "LOW" | "MEDIUM" | "HIGH";

interface ProjectOption {
  id: string;
  name: string;
  workspace: {
    id: string;
    name: string;
  };
}

interface MemberOption {
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface TaskItem {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  project: {
    id: string;
    name: string;
    workspaceId: string;
  };
  assignee: {
    id: string;
    name: string;
    email: string;
  } | null;
  _count?: {
    comments: number;
  };
}

const COLUMNS: { key: TaskStatus; label: string; badgeClass: string }[] = [
  {
    key: "TODO",
    label: "To Do",
    badgeClass: "bg-slate-100 text-slate-700",
  },
  {
    key: "IN_PROGRESS",
    label: "In Progress",
    badgeClass: "bg-amber-50 text-amber-700",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    badgeClass: "bg-emerald-50 text-emerald-700",
  },
];

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-rose-50 text-rose-700",
};

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);

  const [selectedProjectFilter, setSelectedProjectFilter] = useState("ALL");
  const [activeCommentTask, setActiveCommentTask] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New Task Form State
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadBoardData() {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/projects"),
      ]);

      const tasksData = await tasksRes.json();
      const projectsData = await projectsRes.json();

      if (tasksRes.ok) {
        setTasks(tasksData.tasks || []);
      }

      if (projectsRes.ok) {
        const projList: ProjectOption[] = projectsData.projects || [];
        setProjects(projList);
        if (projList.length > 0 && !projectId) {
          setProjectId(projList[0].id);
        }
      }
    } catch {
      console.error("Failed to load Kanban board");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBoardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const chosenProject = projects.find((p) => p.id === projectId);
    if (!chosenProject) return;

    async function loadWorkspaceMembers(wsId: string) {
      try {
        const res = await fetch(`/api/workspaces/${wsId}/members`);
        const data = await res.json();
        if (res.ok) {
          setMembers(data.members || []);
        }
      } catch {
        console.error("Failed to load workspace members");
      }
    }

    loadWorkspaceMembers(chosenProject.workspace.id);
  }, [projectId, projects]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title,
          description,
          priority,
          assigneeId: assigneeId || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not create task");
      } else {
        setTitle("");
        setDescription("");
        setPriority("MEDIUM");
        setAssigneeId("");
        setShowForm(false);
        await loadBoardData();
      }
    } catch {
      setError("Network error while creating task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(taskId: string, newStatus: TaskStatus) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        await loadBoardData();
      }
    } catch {
      await loadBoardData();
    }
  }

  async function handleDeleteTask(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        await loadBoardData();
      }
    } catch {
      await loadBoardData();
    }
  }

  const filteredTasks =
    selectedProjectFilter === "ALL"
      ? tasks
      : tasks.filter((t) => t.project.id === selectedProjectFilter);

  return (
    <div className="space-y-6">
      {/* Top Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Task Board</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create tasks, assign teammates, and move work across stages.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {projects.length > 0 && (
            <select
              value={selectedProjectFilter}
              onChange={(e) => setSelectedProjectFilter(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="ALL">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            disabled={projects.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {showForm ? "Cancel" : "New Task"}
          </button>
        </div>
      </div>

      {/* Create Task Form */}
      {showForm && (
        <form
          onSubmit={handleCreateTask}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Create a New Task
          </h2>

          {error && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.workspace.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Assign To (optional)
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name} ({m.user.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build REST API for user authentication"
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria or technical notes..."
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Task
            </button>
          </div>
        </form>
      )}

      {/* Kanban Columns */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading task board...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            Create a project first
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Go to Projects in the sidebar and create a project before adding tasks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.key);

            return (
              <div
                key={col.key}
                className="flex flex-col rounded-lg border border-slate-200 bg-slate-100/70 p-3.5"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${col.badgeClass}`}
                  >
                    {col.label}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="rounded-md border border-dashed border-slate-200 bg-white/60 py-6 text-center text-xs text-slate-400">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-md border border-slate-200 bg-white p-3.5 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                              PRIORITY_STYLES[task.priority]
                            }`}
                          >
                            {task.priority}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveCommentTask({
                                  id: task.id,
                                  title: task.title,
                                })
                              }
                              title="Task comments"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 transition hover:text-slate-900"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              {task._count?.comments ?? 0}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task.id)}
                              title="Delete task"
                              className="text-slate-400 transition hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <h3 className="mt-2 text-sm font-medium text-slate-900">
                          {task.title}
                        </h3>

                        {task.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <FolderKanban className="h-3 w-3" />
                            {task.project.name}
                          </span>

                          {task.assignee && (
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <UserIcon className="h-3 w-3" />
                              {task.assignee.name}
                            </span>
                          )}
                        </div>

                        {/* Stage Move Controls */}
                        <div className="mt-2.5 flex items-center justify-between gap-1.5 pt-1">
                          {task.status !== "TODO" ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  task.id,
                                  task.status === "COMPLETED"
                                    ? "IN_PROGRESS"
                                    : "TODO"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <ArrowLeft className="h-3 w-3" />
                              {task.status === "COMPLETED"
                                ? "In Progress"
                                : "To Do"}
                            </button>
                          ) : (
                            <span />
                          )}

                          {task.status !== "COMPLETED" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(
                                  task.id,
                                  task.status === "TODO"
                                    ? "IN_PROGRESS"
                                    : "COMPLETED"
                                )
                              }
                              className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-slate-800"
                            >
                              {task.status === "TODO"
                                ? "Start"
                                : "Complete"}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Comments Modal */}
      {activeCommentTask && (
        <TaskCommentsModal
          taskId={activeCommentTask.id}
          taskTitle={activeCommentTask.title}
          onClose={() => setActiveCommentTask(null)}
          onCommentAdded={loadBoardData}
        />
      )}
    </div>
  );
}