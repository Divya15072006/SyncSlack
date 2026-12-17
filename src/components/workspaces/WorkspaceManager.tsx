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
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Your Workspaces
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create a workspace for your team or switch between active ones.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "New Workspace"}
        </button>
      </div>

      {/* Create Workspace Form */}
      {showForm && (
        <form
          onSubmit={handleCreateWorkspace}
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Create a New Workspace
          </h2>

          {error && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Workspace Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Final Year Project"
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
              placeholder="e.g. B.Tech capstone engineering group"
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
              Create Workspace
            </button>
          </div>
        </form>
      )}

      {/* Workspace List */}
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your workspaces...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            No workspaces yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click &ldquo;New Workspace&rdquo; above to create your first workspace in PostgreSQL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className="rounded-lg border border-slate-200 bg-white p-5 transition hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {ws.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {ws.description || "No description provided."}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  <ShieldCheck className="h-3 w-3" />
                  {ws.role}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {ws._count.members} {ws._count.members === 1 ? "Member" : "Members"}
                </span>
                <span className="inline-flex items-center gap-1">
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