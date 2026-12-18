"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Hash,
  Plus,
  ChevronsUpDown,
  Settings,
  Loader2,
  X,
} from "lucide-react";

const navItems = [
  { name: "Dashboard", href: "/workspaces", icon: LayoutDashboard },
  { name: "Projects", href: "/workspaces/projects", icon: FolderKanban },
  { name: "My Tasks", href: "/workspaces/tasks", icon: CheckSquare },
];

interface WorkspaceOption {
  id: string;
  name: string;
  slug: string;
  _count?: {
    members: number;
  };
}

interface ChannelItem {
  id: string;
  name: string;
  description: string | null;
}

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceOption | null>(null);
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(true);

  const [showNewChannelInput, setShowNewChannelInput] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [creatingChannel, setCreatingChannel] = useState(false);
  const [channelError, setChannelError] = useState("");

  useEffect(() => {
    async function fetchWorkspaces() {
      try {
        const res = await fetch("/api/workspaces");
        const data = await res.json();
        if (res.ok && Array.isArray(data.workspaces) && data.workspaces.length > 0) {
          setWorkspaces(data.workspaces);
          setActiveWorkspace(data.workspaces[0]);
        } else {
          setLoadingChannels(false);
        }
      } catch {
        setLoadingChannels(false);
      }
    }

    fetchWorkspaces();
  }, []);

  useEffect(() => {
    if (!activeWorkspace) return;

    async function fetchChannels(workspaceId: string) {
      setLoadingChannels(true);
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/channels`);
        const data = await res.json();
        if (res.ok) {
          setChannels(data.channels || []);
        }
      } catch {
        console.error("Failed to load channels");
      } finally {
        setLoadingChannels(false);
      }
    }

    fetchChannels(activeWorkspace.id);
  }, [activeWorkspace]);

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !newChannelName.trim()) return;

    setChannelError("");
    setCreatingChannel(true);

    try {
      const res = await fetch(`/api/workspaces/${activeWorkspace.id}/channels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newChannelName }),
      });

      const data = await res.json();

      if (!res.ok) {
        setChannelError(data.error || "Could not create channel");
      } else {
        setChannels((prev) => [...prev, data.channel]);
        setNewChannelName("");
        setShowNewChannelInput(false);
        onClose?.();
        router.push(`/workspaces/channels/${data.channel.id}`);
      }
    } catch {
      setChannelError("Network error");
    } finally {
      setCreatingChannel(false);
    }
  }

  const workspaceInitials = activeWorkspace?.name
    ? activeWorkspace.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "WS";

  const memberCount = activeWorkspace?._count?.members;

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0d1117] text-slate-300 transition-transform duration-200 lg:sticky lg:top-0 lg:z-10 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Workspace Switcher */}
        <div className="relative flex h-14 items-center gap-2 border-b border-slate-800/80 px-3">
          <button
            type="button"
            onClick={() => setShowWorkspaceMenu((prev) => !prev)}
            className="flex min-w-0 flex-1 items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left transition hover:border-slate-700 hover:bg-slate-800/80"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-xs font-semibold text-white">
                {workspaceInitials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium leading-none text-slate-100">
                  {activeWorkspace?.name || "Loading..."}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {memberCount !== undefined
                    ? `${memberCount} ${memberCount === 1 ? "member" : "members"}`
                    : "Workspace"}
                </p>
              </div>
            </div>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Workspace Dropdown */}
          {showWorkspaceMenu && workspaces.length > 0 && (
            <div className="absolute left-3 right-3 top-14 z-50 rounded-lg border border-slate-700/80 bg-slate-900 py-1 shadow-xl">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkspace(ws);
                    setShowWorkspaceMenu(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-slate-800 ${
                    activeWorkspace?.id === ws.id
                      ? "bg-emerald-500/15 font-medium text-emerald-400"
                      : "text-slate-300"
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Navigation */}
        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <nav className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive
                        ? "text-emerald-400"
                        : "text-slate-500 group-hover:text-slate-300"
                    }`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Team Channels Section */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2.5 pb-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Channels
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowNewChannelInput((prev) => !prev);
                  setChannelError("");
                }}
                title="Create channel"
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-emerald-400"
              >
                {showNewChannelInput ? (
                  <X className="h-3.5 w-3.5" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {showNewChannelInput && (
              <form onSubmit={handleCreateChannel} className="mb-2 space-y-1.5 px-1">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="e.g. design"
                    autoFocus
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingChannel || !newChannelName.trim()}
                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {creatingChannel ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Add"
                    )}
                  </button>
                </div>
                {channelError && (
                  <p className="text-[11px] text-rose-400">{channelError}</p>
                )}
              </form>
            )}

            {loadingChannels ? (
              <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                Loading channels...
              </div>
            ) : (
              channels.map((channel) => {
                const href = `/workspaces/channels/${channel.id}`;
                const isActive = pathname === href;
                return (
                  <Link
                    key={channel.id}
                    href={href}
                    onClick={onClose}
                    className={`group flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition ${
                      isActive
                        ? "bg-emerald-500/15 font-medium text-emerald-400"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <Hash
                      className={`h-3.5 w-3.5 ${
                        isActive
                          ? "text-emerald-400"
                          : "text-slate-500 group-hover:text-slate-300"
                      }`}
                    />
                    <span className="truncate">{channel.name}</span>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Workspace Settings */}
        <div className="border-t border-slate-800/80 p-3">
          <Link
            href="/workspaces/settings"
            onClick={onClose}
            className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition ${
              pathname === "/workspaces/settings"
                ? "bg-emerald-500/15 text-emerald-400"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <Settings
              className={`h-4 w-4 ${
                pathname === "/workspaces/settings"
                  ? "text-emerald-400"
                  : "text-slate-500 group-hover:text-slate-300"
              }`}
            />
            Workspace Settings
          </Link>
        </div>
      </aside>
    </>
  );
}