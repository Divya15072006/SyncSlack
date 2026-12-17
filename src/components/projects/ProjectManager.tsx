"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FolderKanban,
  Plus,
  CheckSquare,
  Loader2,
  ArrowUpRight,
} from "lucide-react";

interface WorkspaceOption {
  id: string;
  name: string;
}

interface ProjectItem {
  id: string;
  name: string;
  description: string | null;
  workspace: {
    id: string;
    name: string;
  };
  _count: {
    tasks: number;
  };
}

export default function ProjectManager() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [workspaceId, setWorkspaceId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const [projRes, wsRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/workspaces"),
      ]);

      const projData = await projRes.json();
      const wsData = await wsRes.json();

      if (projRes.ok) {
        setProjects(projData.projects || []);
      }

      if (wsRes.ok) {
        const wsList: WorkspaceOption[] = wsData.workspaces || [];
        setWorkspaces(wsList);
        if (wsList.length > 0 && !workspaceId) {
          setWorkspaceId(wsList[0].id);
        }
      }
    } catch {
      console.error("Failed to load projects or workspaces");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, name, description }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not create project");
      } else {
        setName("");
        setDescription("");
        setShowForm(false);
        await loadData();
      }
    } catch {
      setError("Network error while creating project");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Projects</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create and manage projects across your workspaces.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          disabled={workspaces.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Create Project"}
        </button>
      </div>

      {/* Create Project Form */}
      {showForm && (
        <form
          onSubmit={handleCreateProject}
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Create a New Project
          </h2>

          {error && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Workspace *
            </label>
            <select
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              required
              className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Project Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Smart Attendance System"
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
              placeholder="e.g. Face recognition & automated reporting module"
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
              Create Project
            </button>
          </div>
        </form>
      )}

      {/* Project Cards */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading projects...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            Create a workspace first
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Go to Dashboard and create a workspace before adding projects.
          </p>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">No projects yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Click &ldquo;Create Project&rdquo; above to add your first project.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition hover:border-slate-300"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <FolderKanban className="h-4 w-4 text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-900">
                      {project.name}
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {project.workspace.name}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {project.description || "No description provided."}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <CheckSquare className="h-3.5 w-3.5" />
                  {project._count.tasks}{" "}
                  {project._count.tasks === 1 ? "Task" : "Tasks"}
                </span>

                <Link
                  href="/workspaces/tasks"
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900"
                >
                  Open Board
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}