"use client";

import { useState, useEffect } from "react";
import { Plus, Users, FolderKanban, ShieldCheck, Loader2 } from "lucide-react";

interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  role: string;
  _count: {
    members: number;
    projects: number;
  };
}

export default function WorkspaceManager() {
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function fetchWorkspaces() {
    try {
      const res = await fetch("/api/workspaces");
      const data = await res.json();
      if (res.ok) {
        setWorkspaces(data.workspaces || []);
      }
    } catch {
      console.error("Failed to fetch workspaces");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not create workspace");
      } else {
        setName("");
        setDescription("");
        setShowForm(false);
        await fetchWorkspaces();
      }
    } catch {
      setError("Network error while creating workspace");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Workspaces
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Create a workspace for your team or switch between active ones.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "New Workspace"}
        </button>
      </div>

      {/* Create Workspace Form */}
      {showForm && (
        <form
          onSubmit={handleCreateWorkspace}
          className="space-y-4 rounded-xl border border-slate-200/90 bg-white/80 p-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/70 sm:p-5"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Create a New Workspace
          </h3>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Workspace Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Engineering Team"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of what this team works on"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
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
              Create Workspace
            </button>
          </div>
        </form>
      )}

      {/* Workspace List */}
      {loading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          Loading your workspaces...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No workspaces yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &ldquo;New Workspace&rdquo; above to set up your first team space.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className="group rounded-xl border border-slate-200/90 bg-white/80 p-4 backdrop-blur-sm transition hover:border-emerald-400/70 hover:shadow-[0_0_16px_rgba(16,185,129,0.12)] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-emerald-500/60 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ws.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {ws.description || "No description provided."}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  {ws.role}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-4 border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  {ws._count.members} {ws._count.members === 1 ? "Member" : "Members"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FolderKanban className="h-3.5 w-3.5" />
                  {ws._count.projects} {ws._count.projects === 1 ? "Project" : "Projects"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}