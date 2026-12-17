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
} from "lucide-react";

interface WorkspaceOption {
  id: string;
  name: string;
  description?: string | null;
  role: string;
}

interface MemberItem {
  id: string;
  role: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

export default function WorkspaceSettingsPage() {
  const router = useRouter();

  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [members, setMembers] = useState<MemberItem[]>([]);

  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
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

  async function loadWorkspaces() {
    try {
      const res = await fetch("/api/workspaces");
      const data = await res.json();
      if (res.ok && data.workspaces?.length > 0) {
        setWorkspaces(data.workspaces);
        const current =
          data.workspaces.find(
            (w: WorkspaceOption) => w.id === selectedWorkspaceId
          ) || data.workspaces[0];

        setSelectedWorkspaceId(current.id);
        setWsName(current.name);
        setWsDescription(current.description || "");
      } else {
        setWorkspaces([]);
        setSelectedWorkspaceId("");
      }
    } catch {
      console.error("Failed to load workspaces");
    } finally {
      setLoadingWorkspaces(false);
    }
  }

  useEffect(() => {
    loadWorkspaces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        await loadWorkspaces();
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
        await fetchMembers(selectedWorkspaceId);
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
        await fetchMembers(selectedWorkspaceId);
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Workspace Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Manage workspace details, team members, and permissions.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {success}
        </div>
      )}

      {loadingWorkspaces ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading workspaces...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            No workspaces found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Create a workspace on the Dashboard first before inviting members.
          </p>
        </div>
      ) : (
        <>
          {/* Workspace Selector */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <label className="block text-xs font-medium text-slate-700">
              Select Workspace
            </label>
            <select
              value={selectedWorkspaceId}
              onChange={(e) => {
                setSelectedWorkspaceId(e.target.value);
                setError("");
                setSuccess("");
              }}
              className="mt-1.5 w-full max-w-sm rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          </div>

          {/* General Workspace Settings (Admin Only) */}
          {isAdmin && (
            <form
              onSubmit={handleUpdateWorkspace}
              className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                General Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Workspace Name
                  </label>
                  <input
                    type="text"
                    required
                    value={wsName}
                    onChange={(e) => setWsName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    value={wsDescription}
                    onChange={(e) => setWsDescription(e.target.value)}
                    placeholder="Optional team description..."
                    className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingGeneral}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingGeneral ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* Add Member Form (Visible to Admins) */}
          {isAdmin && (
            <form
              onSubmit={handleAddMember}
              className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Add a Team Member
                </h2>
              </div>

              <p className="text-xs text-slate-500">
                Enter the email address of a teammate who already has a
                SyncSlack account.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  className="flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                />

                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                >
                  <option value="MEMBER">Member</option>
                  <option value="PROJECT_MANAGER">Project Manager</option>
                  <option value="ADMIN">Admin</option>
                </select>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Add Member
                </button>
              </div>
            </form>
          )}

          {/* Current Members List */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Workspace Members ({members.length})
                </h2>
              </div>
            </div>

            {loadingMembers ? (
              <div className="flex items-center gap-2 p-5 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading members...
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {member.user.name || "Unnamed User"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {member.user.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {isAdmin ? (
                        <>
                          <select
                            value={member.role}
                            onChange={(e) =>
                              handleRoleChange(member.id, e.target.value)
                            }
                            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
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
                            className="rounded p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          <ShieldCheck className="h-3 w-3" />
                          {member.role}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Danger Zone (Admin Only) */}
          {isAdmin && (
            <div className="flex flex-col justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50/40 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <h3 className="text-sm font-semibold text-rose-900">
                    Delete Workspace
                  </h3>
                  <p className="mt-0.5 text-xs text-rose-700">
                    Permanently remove this workspace along with all its
                    projects, tasks, and channels.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDeleteWorkspace}
                disabled={deletingWorkspace}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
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
        </>
      )}
    </div>
  );
}