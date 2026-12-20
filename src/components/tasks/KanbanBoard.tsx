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
  CheckCircle2,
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

const COLUMNS: {
  key: TaskStatus;
  label: string;
  containerClass: string;
  badgeClass: string;
  dragTargetClass: string;
}[] = [
  {
    key: "TODO",
    label: "To Do",
    containerClass: "bg-[#EFF6FF] border-[#DBEAFE] border-t-[3px] border-t-[#3B82F6]",
    badgeClass: "bg-[#DBEAFE] text-[#1D4ED8]",
    dragTargetClass: "ring-2 ring-[#3B82F6]/30 border-[#3B82F6]",
  },
  {
    key: "IN_PROGRESS",
    label: "In Progress",
    containerClass: "bg-[#F5F3FF] border-[#EDE9FE] border-t-[3px] border-t-[#8B5CF6]",
    badgeClass: "bg-[#EDE9FE] text-[#6D28D9]",
    dragTargetClass: "ring-2 ring-[#8B5CF6]/30 border-[#8B5CF6]",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    containerClass: "bg-[#ECFDF5] border-[#D1FAE5] border-t-[3px] border-t-[#10B981]",
    badgeClass: "bg-[#D1FAE5] text-[#047857]",
    dragTargetClass: "ring-2 ring-[#10B981]/30 border-[#10B981]",
  },
];

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: "bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]",
  MEDIUM: "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]",
  HIGH: "bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]",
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
      className: "bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]",
    };
  }
  if (diffDays < 0) {
    return {
      label: `Overdue · ${label}`,
      className: "bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]",
    };
  }
  if (diffDays === 0) {
    return {
      label: "Due today",
      className: "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]",
    };
  }
  return {
    label,
    className: "bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]",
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
      {/* Top Header & Primary Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Task Board
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            Drag cards between columns, click the pencil to edit, or filter below.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowJiraModal(true)}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-xs transition-colors hover:bg-[#F8FAFC] hover:border-[#CBD5E1] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#64748B]" />
            Import from Jira
          </button>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#1E293B] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {showForm ? "Cancel" : "New Task"}
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      {projects.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={selectedProjectFilter}
            onChange={(e) => setSelectedProjectFilter(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:outline-none"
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
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:outline-none"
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
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Board-level Error Banner */}
      {boardError && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {boardError}
          </span>
          <button
            type="button"
            onClick={() => setBoardError("")}
            className="rounded p-0.5 hover:bg-[#FECACA]/60"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Create Task Form */}
      {showForm && (
        <form
          onSubmit={handleCreateTask}
          className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5"
        >
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Create a New Task
          </h2>

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Project *
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.workspace.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Assign To (optional)
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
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
              <label className="block text-xs font-medium text-[#334155]">
                Task Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build REST API for user authentication"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Due Date (optional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155]">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria or technical notes..."
              className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Task
            </button>
          </div>
        </form>
      )}

      {/* Kanban Columns */}
      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          Loading task board...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#0F172A]">
            Create a project first
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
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
                className={`flex min-h-[260px] flex-col rounded-xl border p-3 transition-all ${
                  col.containerClass
                } ${isDragTarget ? col.dragTargetClass : ""}`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    {col.key === "COMPLETED" && (
                      <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    )}
                    <h2 className="text-sm font-semibold text-[#0F172A]">
                      {col.label}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${col.badgeClass}`}
                    >
                      {colTasks.length}
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white/60 py-8 text-center text-xs text-[#94A3B8]">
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
                          className={`group cursor-grab rounded-xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all active:cursor-grabbing ${
                            isDragging
                              ? "scale-[0.98] border-[#2563EB] opacity-60"
                              : "border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1] transition-colors group-hover:text-[#64748B]" />
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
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
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] transition-colors hover:text-[#2563EB]"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                {task._count?.comments ?? 0}
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                title="Edit task"
                                className="text-[#94A3B8] transition-colors hover:text-[#0F172A]"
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
                                className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium transition-colors ${
                                  isConfirmingDelete
                                    ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                                    : "text-[#94A3B8] hover:text-[#DC2626]"
                                }`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {isConfirmingDelete && "Confirm"}
                              </button>
                            </div>
                          </div>

                          <h3 className="mt-2.5 text-sm font-medium leading-snug text-[#0F172A]">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 text-[11px] text-[#64748B]">
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 font-medium text-[#475569]">
                              <FolderKanban className="h-3 w-3 text-[#64748B]" />
                              {task.project.name}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {due && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${due.className}`}
                                >
                                  <Calendar className="h-2.5 w-2.5" />
                                  {due.label}
                                </span>
                              )}

                              {task.assignee && (
                                <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
                                  <UserIcon className="h-3 w-3 text-[#94A3B8]" />
                                  {task.assignee.name}
                                </span>
                              )}
                            </div>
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
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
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
                                className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#1E293B]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setEditingTask(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Edit Task
              </h2>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#475569]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                {editError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Title *
              </label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Description
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Add acceptance criteria or technical notes..."
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334155]">
                  Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155]">
                  Priority
                </label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as Priority)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334155]">
                  Assignee
                </label>
                <select
                  value={editAssigneeId}
                  onChange={(e) => setEditAssigneeId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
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
                <label className="block text-xs font-medium text-[#334155]">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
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