"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Users,
  ShieldCheck,
  Loader2,
  Trash2,
  Save,
  AlertTriangle,
  Settings,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";

interface MemberItem {
  id: string;
  role: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

const ROLE_STYLES: Record<string, string> = {
  ADMIN: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
  PROJECT_MANAGER: "border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]",
  MEMBER: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
};

export default function WorkspaceSettingsPage() {
  const router = useRouter();
  const {
    workspaces,
    isLoading: loadingWorkspaces,
    mutateWorkspaces,
  } = useWorkspaces();

  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Workspace General Details State
  const [wsName, setWsName] = useState("");
  const [wsDescription, setWsDescription] = useState("");
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [deletingWorkspace, setDeletingWorkspace] = useState(false);

  // Add Member Form State
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [submitting, setSubmitting] = useState(false);

  // Feedback Messages
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Keep selectedWorkspaceId in sync with the SWR-cached workspaces list
  useEffect(() => {
    if (
      workspaces.length > 0 &&
      !workspaces.some((w) => w.id === selectedWorkspaceId)
    ) {
      setSelectedWorkspaceId(workspaces[0].id);
    } else if (workspaces.length === 0) {
      setSelectedWorkspaceId("");
    }
  }, [workspaces, selectedWorkspaceId]);

  async function fetchMembers(wsId: string) {
    if (!wsId) return;
    setLoadingMembers(true);
    try {
      const res = await fetch(`/api/workspaces/${wsId}/members`);
      const data = await res.json();
      if (res.ok) {
        setMembers(data.members || []);
      }
    } catch {
      console.error("Failed to load members");
    } finally {
      setLoadingMembers(false);
    }
  }

  useEffect(() => {
    if (selectedWorkspaceId) {
      fetchMembers(selectedWorkspaceId);
      const chosen = workspaces.find((w) => w.id === selectedWorkspaceId);
      if (chosen) {
        setWsName(chosen.name);
        setWsDescription(chosen.description || "");
      }
    }
  }, [selectedWorkspaceId, workspaces]);

  async function handleUpdateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSavingGeneral(true);

    try {
      const res = await fetch(`/api/workspaces/${selectedWorkspaceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: wsName, description: wsDescription }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update workspace");
      } else {
        setSuccess("Workspace details updated!");
        await mutateWorkspaces();
        router.refresh();
      }
    } catch {
      setError("Network error while updating workspace");
    } finally {
      setSavingGeneral(false);
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/workspaces/${selectedWorkspaceId}/members`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, role }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to add member");
      } else {
        setSuccess(
          `${data.member.user.email} has been added to the workspace!`
        );
        setEmail("");
        setRole("MEMBER");
        await Promise.all([
          fetchMembers(selectedWorkspaceId),
          mutateWorkspaces(),
        ]);
      }
    } catch {
      setError("Network error while adding member");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    setError("");
    setSuccess("");

    try {
      const res = await fetch(
        `/api/workspaces/${selectedWorkspaceId}/members/${memberId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: newRole }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update member role");
      } else {
        setSuccess("Member role updated.");
        await fetchMembers(selectedWorkspaceId);
      }
    } catch {
      setError("Network error while updating role");
    }
  }

  async function handleRemoveMember(memberId: string, memberEmail: string) {
    setError("");
    setSuccess("");

    try {
      const res = await fetch(
        `/api/workspaces/${selectedWorkspaceId}/members/${memberId}`,
        {
          method: "DELETE",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to remove member");
      } else {
        setSuccess(`Removed ${memberEmail} from the workspace.`);
        await Promise.all([
          fetchMembers(selectedWorkspaceId),
          mutateWorkspaces(),
        ]);
      }
    } catch {
      setError("Network error while removing member");
    }
  }

  async function handleDeleteWorkspace() {
    if (
      !window.confirm(
        `Delete "${wsName}" permanently? This will delete all projects, tasks, and channels inside it.`
      )
    ) {
      return;
    }

    setError("");
    setDeletingWorkspace(true);

    try {
      const res = await fetch(`/api/workspaces/${selectedWorkspaceId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to delete workspace");
      } else {
        await mutateWorkspaces();
        router.push("/workspaces");
        router.refresh();
      }
    } catch {
      setError("Network error while deleting workspace");
    } finally {
      setDeletingWorkspace(false);
    }
  }

  const selectedWorkspace = workspaces.find(
    (w) => w.id === selectedWorkspaceId
  );
  const isAdmin = selectedWorkspace?.role === "ADMIN";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Page Header & Inline Workspace Switcher */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] shadow-2xs">
            <Settings className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
                Workspace Settings
              </h1>
              {selectedWorkspace && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                    ROLE_STYLES[selectedWorkspace.role] || ROLE_STYLES.MEMBER
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {selectedWorkspace.role.replace("_", " ")}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Manage workspace details, team members, and permissions.
            </p>
          </div>
        </div>

        {workspaces.length > 0 && (
          <div className="flex items-center gap-2 sm:min-w-[230px]">
            <label htmlFor="workspace-select" className="sr-only">
              Select Workspace
            </label>
            <select
              id="workspace-select"
              value={selectedWorkspaceId}
              onChange={(e) => {
                setSelectedWorkspaceId(e.target.value);
                setError("");
                setSuccess("");
              }}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded p-0.5 hover:bg-[#FECACA]/60"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#047857]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
          </span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="rounded p-0.5 hover:bg-[#A7F3D0]/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {loadingWorkspaces ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          Loading workspaces...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">
            No workspaces found
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Create a workspace on the Dashboard first before inviting members.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* General Workspace Settings (Admin Only) */}
          {isAdmin && (
            <form
              onSubmit={handleUpdateWorkspace}
              className="overflow-hidden rounded-xl border border-[#DBEAFE] border-t-[3px] border-t-[#3B82F6] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center gap-2.5 border-b border-[#DBEAFE] bg-[#EFF6FF]/70 px-5 py-3.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#BFDBFE] bg-white text-[#2563EB] shadow-2xs">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    General Details
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Update the name and summary visible to your team.
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#334155]">
                      Workspace Name
                    </label>
                    <input
                      type="text"
                      required
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#334155]">
                      Description
                    </label>
                    <input
                      type="text"
                      value={wsDescription}
                      onChange={(e) => setWsDescription(e.target.value)}
                      placeholder="Optional team description..."
                      className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#F1F5F9] pt-4">
                  <button
                    type="submit"
                    disabled={savingGeneral}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#1E293B] disabled:opacity-50"
                  >
                    {savingGeneral ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Add Member Form (Visible to Admins) */}
          {isAdmin && (
            <form
              onSubmit={handleAddMember}
              className="overflow-hidden rounded-xl border border-[#EDE9FE] border-t-[3px] border-t-[#8B5CF6] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center gap-2.5 border-b border-[#EDE9FE] bg-[#F5F3FF]/70 px-5 py-3.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DDD6FE] bg-white text-[#7C3AED] shadow-2xs">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Add a Team Member
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Invite a teammate who already has a SyncSlack account.
                  </p>
                </div>
              </div>

              <div className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teammate@example.com"
                    className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#334155] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  >
                    <option value="MEMBER">Member</option>
                    <option value="PROJECT_MANAGER">Project Manager</option>
                    <option value="ADMIN">Admin</option>
                  </select>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#1E293B] disabled:opacity-50"
                  >
                    {submitting && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Add Member
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Current Members List */}
          <div className="overflow-hidden rounded-xl border border-[#D1FAE5] border-t-[3px] border-t-[#10B981] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between border-b border-[#D1FAE5] bg-[#ECFDF5]/70 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#A7F3D0] bg-white text-[#059669] shadow-2xs">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">
                    Workspace Members
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    Manage roles and access across this workspace.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#047857]">
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
            </div>

            {loadingMembers ? (
              <div className="flex items-center gap-2 p-5 text-sm text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin text-[#10B981]" />
                Loading members...
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {members.map((member) => {
                  const displayName = member.user.name || "Unnamed User";
                  const initials = displayName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#0F172A]">
                          {initials || "U"}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#0F172A]">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-[#64748B]">
                            {member.user.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isAdmin ? (
                          <>
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleRoleChange(member.id, e.target.value)
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus:border-[#2563EB] focus:outline-none ${
                                ROLE_STYLES[member.role] || ROLE_STYLES.MEMBER
                              }`}
                            >
                              <option value="MEMBER">MEMBER</option>
                              <option value="PROJECT_MANAGER">
                                PROJECT_MANAGER
                              </option>
                              <option value="ADMIN">ADMIN</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveMember(member.id, member.user.email)
                              }
                              title="Remove member"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#94A3B8] transition-colors hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              ROLE_STYLES[member.role] || ROLE_STYLES.MEMBER
                            }`}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            {member.role.replace("_", " ")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Danger Zone (Admin Only) */}
          {isAdmin && (
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#FECACA] border-t-[3px] border-t-[#EF4444] bg-[#FEF2F2]/60 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#FECACA] bg-white text-[#DC2626] shadow-2xs">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#991B1B]">
                    Delete Workspace
                  </h3>
                  <p className="mt-0.5 text-xs text-[#B91C1C]">
                    Permanently remove this workspace along with all its
                    projects, tasks, and channels.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDeleteWorkspace}
                disabled={deletingWorkspace}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#B91C1C] disabled:opacity-50"
              >
                {deletingWorkspace ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Delete Workspace
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}