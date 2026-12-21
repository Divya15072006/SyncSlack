"use client";

import { useState } from "react";
import { Plus, Users, FolderKanban, ShieldCheck, Loader2, X } from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";

const WORKSPACE_ACCENTS = [
  {
    card: "border-t-[3px] border-t-[#3B82F6] hover:border-[#93C5FD]",
    avatar: "bg-[#EFF6FF] border-[#DBEAFE] text-[#1D4ED8]",
  },
  {
    card: "border-t-[3px] border-t-[#8B5CF6] hover:border-[#C4B5FD]",
    avatar: "bg-[#F5F3FF] border-[#EDE9FE] text-[#6D28D9]",
  },
  {
    card: "border-t-[3px] border-t-[#10B981] hover:border-[#6EE7B7]",
    avatar: "bg-[#ECFDF5] border-[#D1FAE5] text-[#047857]",
  },
  {
    card: "border-t-[3px] border-t-[#F59E0B] hover:border-[#FCD34D]",
    avatar: "bg-[#FFFBEB] border-[#FEF3C7] text-[#B45309]",
  },
];

const ROLE_STYLES: Record<string, string> = {
  ADMIN: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
  PROJECT_MANAGER: "border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]",
  MEMBER: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
};

export default function WorkspaceManager() {
  const { workspaces, isLoading: loading, mutateWorkspaces } = useWorkspaces();
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
        await mutateWorkspaces();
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
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-[#0F172A]">
              Your Workspaces
            </h2>
            <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#475569]">
              {workspaces.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Create a workspace for your team or switch between active ones.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium shadow-2xs transition-colors sm:w-auto ${
            showForm
              ? "border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              : "bg-[#0F172A] text-white hover:bg-[#1E293B]"
          }`}
        >
          {showForm ? (
            <>
              <X className="h-3.5 w-3.5" />
              Cancel
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              New Workspace
            </>
          )}
        </button>
      </div>

      {/* Create Workspace Form */}
      {showForm && (
        <form
          onSubmit={handleCreateWorkspace}
          className="space-y-4 rounded-xl border border-[#CBD5E1] border-t-[3px] border-t-[#0F172A] bg-white p-4 shadow-[0_4px_12px_rgba(15,23,42,0.05)] sm:p-5"
        >
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Create a New Workspace
          </h3>

          {error && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Workspace Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Engineering Team"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155]">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of what this team works on"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-1.5 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#1E293B] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Workspace
            </button>
          </div>
        </form>
      )}

      {/* Workspace List */}
      {loading ? (
        <div className="flex items-center gap-2 py-6 text-xs text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          Loading your workspaces...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">
            No workspaces yet
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Click &ldquo;New Workspace&rdquo; above to set up your first team space.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
          {workspaces.map((ws, idx) => {
            const accent = WORKSPACE_ACCENTS[idx % WORKSPACE_ACCENTS.length];
            const roleStyle = ROLE_STYLES[ws.role] || ROLE_STYLES.MEMBER;
            const initial = ws.name.trim().charAt(0).toUpperCase() || "W";

            return (
              <div
                key={ws.id}
                className={`group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] sm:p-5 ${accent.card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-sm font-bold shadow-2xs ${accent.avatar}`}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#0F172A]">
                        {ws.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                        {ws.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${roleStyle}`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {ws.role.replace("_", " ")}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-medium text-[#334155]">
                      <Users className="h-3.5 w-3.5 text-[#64748B]" />
                      {ws._count.members}{" "}
                      {ws._count.members === 1 ? "Member" : "Members"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-medium text-[#334155]">
                      <FolderKanban className="h-3.5 w-3.5 text-[#64748B]" />
                      {ws._count.projects}{" "}
                      {ws._count.projects === 1 ? "Project" : "Projects"}
                    </span>
                  </div>

                  <span className="text-[11px] font-medium text-[#94A3B8]">
                    /{ws.slug}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}