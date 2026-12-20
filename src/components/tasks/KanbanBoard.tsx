"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Loader2,
  Trash2,
  ArrowRight,
  ArrowLeft,
  User as UserIcon,
  FolderKanban,
  MessageSquare,
  GripVertical,
  Search,
  Pencil,
  X,
  AlertCircle,
  Calendar,
  Download,
} from "lucide-react";
import TaskCommentsModal from "./TaskCommentsModal";
import JiraImportModal from "./JiraImportModal";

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
  dueDate: string | null;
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
    badgeClass:
      "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  {
    key: "IN_PROGRESS",
    label: "In Progress",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
];

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  MEDIUM:
    "bg-blue-500/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  HIGH: "bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
};

function formatDueDate(isoDate: string | null, status: TaskStatus) {
  if (!isoDate) return null;
  const due = new Date(isoDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());

  const diffDays = Math.round(
    (dueDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  const label = due.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });

  if (status === "COMPLETED") {
    return {
      label,
      className:
        "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
    };
  }
  if (diffDays < 0) {
    return {
      label: `Overdue · ${label}`,
      className:
        "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    };
  }
  if (diffDays === 0) {
    return {
      label: "Due today",
      className:
        "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    };
  }
  return {
    label,
    className:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };
}

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [editMembers, setEditMembers] = useState<MemberOption[]>([]);

  // Filters
  const [selectedProjectFilter, setSelectedProjectFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | Priority>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & UI feedback
  const [activeCommentTask, setActiveCommentTask] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<Priority>("MEDIUM");
  const [editStatus, setEditStatus] = useState<TaskStatus>("TODO");
  const [editAssigneeId, setEditAssigneeId] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [boardError, setBoardError] = useState("");

  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showJiraModal, setShowJiraModal] = useState(false);

  // Drag-and-drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  // New Task Form State
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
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

  // Auto-reset 2-click delete confirmation after 3s
  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), 3000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);

  async function openEditModal(task: TaskItem) {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditAssigneeId(task.assignee?.id ?? "");
    setEditDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
    setEditError("");

    try {
      const res = await fetch(
        `/api/workspaces/${task.project.workspaceId}/members`
      );
      const data = await res.json();
      if (res.ok) {
        setEditMembers(data.members || []);
      }
    } catch {
      setEditMembers(members);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTask) return;
    setEditError("");
    setSavingEdit(true);

    try {
      const res = await fetch(`/api/tasks/${editingTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim() || null,
          priority: editPriority,
          status: editStatus,
          assigneeId: editAssigneeId || null,
          dueDate: editDueDate || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setEditError(data.error || "Could not update task");
      } else {
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTask.id ? data.task : t))
        );
        setEditingTask(null);
      }
    } catch {
      setEditError("Network error while updating task");
    } finally {
      setSavingEdit(false);
    }
  }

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
          dueDate: dueDate || null,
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
        setDueDate("");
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
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === newStatus) return;

    setBoardError("");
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
        const data = await res.json().catch(() => ({}));
        setBoardError(data.error || "Could not update task status.");
        await loadBoardData();
      }
    } catch {
      setBoardError("Network error while updating task status.");
      await loadBoardData();
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (confirmDeleteId !== taskId) {
      setConfirmDeleteId(taskId);
      return;
    }

    setConfirmDeleteId(null);
    setBoardError("");
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setBoardError(data.error || "Could not delete task.");
        await loadBoardData();
      }
    } catch {
      setBoardError("Network error while deleting task.");
      await loadBoardData();
    }
  }

  function handleDragStart(e: React.DragEvent<HTMLDivElement>, taskId: string) {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(
    e: React.DragEvent<HTMLDivElement>,
    colKey: TaskStatus
  ) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== colKey) {
      setDragOverColumn(colKey);
    }
  }

  function handleDragLeave() {
    setDragOverColumn(null);
  }

  async function handleDrop(
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: TaskStatus
  ) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    setDraggedTaskId(null);
    setDragOverColumn(null);

    if (taskId) {
      await handleStatusChange(taskId, targetStatus);
    }
  }

  function handleDragEnd() {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  }

  // Unique assignees present on tasks for filter dropdown
  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      if (t.assignee) {
        map.set(t.assignee.id, t.assignee.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (
        selectedProjectFilter !== "ALL" &&
        t.project.id !== selectedProjectFilter
      ) {
        return false;
      }
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter === "UNASSIGNED" && t.assignee !== null) {
        return false;
      }
      if (
        assigneeFilter !== "ALL" &&
        assigneeFilter !== "UNASSIGNED" &&
        t.assignee?.id !== assigneeFilter
      ) {
        return false;
      }
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = (t.description ?? "").toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }
      return true;
    });
  }, [tasks, selectedProjectFilter, priorityFilter, assigneeFilter, searchQuery]);

  const hasActiveFilters =
    selectedProjectFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    assigneeFilter !== "ALL" ||
    searchQuery.trim() !== "";

  function clearFilters() {
    setSelectedProjectFilter("ALL");
    setPriorityFilter("ALL");
    setAssigneeFilter("ALL");
    setSearchQuery("");
  }

  return (
    <div className="space-y-5">
      {/* Top Header & Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Task Board
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Drag cards between columns, click the pencil to edit, or filter below.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJiraModal(true)}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            Import from Jira
          </button>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {showForm ? "Cancel" : "New Task"}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      {projects.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/70 p-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/50">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={selectedProjectFilter}
            onChange={(e) => setSelectedProjectFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "ALL" | Priority)
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned</option>
            {assigneeOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      )}

      {/* Board-level Error Banner */}
      {boardError && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {boardError}
          </span>
          <button
            type="button"
            onClick={() => setBoardError("")}
            className="rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-900/40"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Create Task Form */}
      {showForm && (
        <form
          onSubmit={handleCreateTask}
          className="space-y-4 rounded-xl border border-slate-200/90 bg-white/80 p-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/70 sm:p-5"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Create a New Task
          </h2>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.workspace.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Assign To (optional)
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Task Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build REST API for user authentication"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Due Date (optional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria or technical notes..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Task
            </button>
          </div>
        </form>
      )}

      {/* Kanban Columns */}
      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          Loading task board...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Create a project first
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Go to Projects in the sidebar and create a project before adding tasks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.key);
            const isDragTarget = dragOverColumn === col.key;

            return (
              <div
                key={col.key}
                onDragOver={(e) => handleDragOver(e, col.key)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, col.key)}
                className={`flex min-h-[240px] flex-col rounded-xl border p-3.5 transition-colors ${
                  isDragTarget
                    ? "border-emerald-500 bg-emerald-500/5 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-500/10"
                    : "border-slate-200/90 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/50"
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${col.badgeClass}`}
                  >
                    {col.label}
                  </span>
                  <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {colTasks.length === 0 ? (
                    <div
                      className={`rounded-lg border border-dashed py-8 text-center text-xs transition ${
                        isDragTarget
                          ? "border-emerald-400 text-emerald-600 dark:text-emerald-300"
                          : "border-slate-300/80 bg-white/50 text-slate-400 dark:border-slate-700/80 dark:bg-slate-900/40 dark:text-slate-500"
                      }`}
                    >
                      {isDragTarget
                        ? `Drop to move to ${col.label}`
                        : hasActiveFilters
                        ? "No matching tasks"
                        : `No tasks in ${col.label}`}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const isDragging = draggedTaskId === task.id;
                      const isConfirmingDelete = confirmDeleteId === task.id;
                      const due = formatDueDate(task.dueDate, task.status);

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onDragEnd={handleDragEnd}
                          className={`group cursor-grab rounded-lg border bg-white p-3.5 shadow-2xs transition active:cursor-grabbing dark:bg-slate-900/90 ${
                            isDragging
                              ? "scale-[0.98] border-emerald-500 opacity-50"
                              : "border-slate-200/90 hover:border-emerald-400/70 hover:shadow-[0_0_14px_rgba(16,185,129,0.12)] dark:border-slate-800 dark:hover:border-emerald-500/60"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-emerald-500 dark:text-slate-600" />
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  PRIORITY_STYLES[task.priority]
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>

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
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                {task._count?.comments ?? 0}
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                title="Edit task"
                                className="text-slate-400 transition hover:text-emerald-600 dark:text-slate-500 dark:hover:text-emerald-400"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task.id)}
                                title={
                                  isConfirmingDelete
                                    ? "Click again to confirm delete"
                                    : "Delete task"
                                }
                                className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium transition ${
                                  isConfirmingDelete
                                    ? "bg-rose-600 text-white hover:bg-rose-700"
                                    : "text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400"
                                }`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {isConfirmingDelete && "Confirm"}
                              </button>
                            </div>
                          </div>

                          <h3 className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <FolderKanban className="h-3 w-3" />
                              {task.project.name}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {due && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${due.className}`}
                                >
                                  <Calendar className="h-2.5 w-2.5" />
                                  {due.label}
                                </span>
                              )}

                              {task.assignee && (
                                <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                                  <UserIcon className="h-3 w-3" />
                                  {task.assignee.name}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Stage Move Controls (kept for mobile/touch & quick click) */}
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
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-700"
                              >
                                {task.status === "TODO" ? "Start" : "Complete"}
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingTask(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Edit Task
              </h2>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400">
                {editError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Title *
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Add acceptance criteria or technical notes..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Priority
                </label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as Priority)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Assignee
                </label>
                <select
                  value={editAssigneeId}
                  onChange={(e) => setEditAssigneeId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Unassigned</option>
                  {editMembers.map((m) => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.name} ({m.user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingEdit && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Save Changes
              </button>
            </div>
          </form>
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

      {/* Jira Import Modal */}
      {showJiraModal && (
        <JiraImportModal
          projects={projects}
          defaultProjectId={projectId}
          creatorId={members[0]?.user.id || ""}
          onClose={() => setShowJiraModal(false)}
          onImported={loadBoardData}
        />
      )}
    </div>
  );
}