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

export default function Sidebar() {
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
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r-2 border-slate-800 bg-[#0B1120] text-slate-300 shadow-xl">
      {/* Workspace Switcher */}
      <div className="relative flex h-14 items-center justify-between border-b border-slate-800 px-3">
        <button
          type="button"
          onClick={() => setShowWorkspaceMenu((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-left transition-all duration-200 hover:border-emerald-400/60 hover:bg-slate-800 hover:shadow-[0_0_16px_rgba(16,185,129,0.28)]"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 text-xs font-bold text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.45)]">
              {workspaceInitials}
            </div>
            <div>
              <p className="line-clamp-1 text-sm font-semibold leading-none text-white">
                {activeWorkspace?.name || "Loading..."}
              </p>
              <p className="mt-1 text-[11px] text-emerald-400/90">
                {memberCount !== undefined
                  ? `${memberCount} ${memberCount === 1 ? "member" : "members"}`
                  : "Workspace"}
              </p>
            </div>
          </div>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        {/* Workspace Dropdown */}
        {showWorkspaceMenu && workspaces.length > 0 && (
          <div className="absolute left-3 right-3 top-14 z-30 rounded-lg border border-slate-700 bg-slate-900 py-1 shadow-2xl">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => {
                  setActiveWorkspace(ws);
                  setShowWorkspaceMenu(false);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition hover:bg-emerald-500/20 hover:text-emerald-300 ${
                  activeWorkspace?.id === ws.id
                    ? "bg-emerald-500/20 font-semibold text-emerald-300"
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
        <nav className="space-y-1.5">
          <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`group flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.28)]"
                    : "border-transparent text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-white hover:shadow-[0_0_16px_rgba(16,185,129,0.3)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive
                      ? "text-emerald-400"
                      : "text-slate-400 group-hover:text-emerald-400"
                  }`}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Team Channels Section */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-2 pb-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Channels
            </p>
            <button
              type="button"
              onClick={() => {
                setShowNewChannelInput((prev) => !prev);
                setChannelError("");
              }}
              title="Create channel"
              className="rounded-md border border-slate-800 bg-slate-900 p-1 text-slate-300 transition-all duration-200 hover:border-emerald-400/60 hover:bg-emerald-500/20 hover:text-emerald-300 hover:shadow-[0_0_14px_rgba(16,185,129,0.35)]"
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
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={creatingChannel || !newChannelName.trim()}
                  className="rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 transition-all duration-200 hover:bg-emerald-400 hover:shadow-[0_0_12px_rgba(16,185,129,0.5)] disabled:opacity-50"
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
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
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
                  className={`group flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-all duration-200 ${
                    isActive
                      ? "border-emerald-400/60 bg-emerald-500/20 font-semibold text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.28)]"
                      : "border-transparent text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-white hover:shadow-[0_0_16px_rgba(16,185,129,0.3)]"
                  }`}
                >
                  <Hash
                    className={`h-3.5 w-3.5 transition-colors ${
                      isActive
                        ? "text-emerald-400"
                        : "text-slate-500 group-hover:text-emerald-400"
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
      <div className="border-t border-slate-800 p-3">
        <Link
          href="/workspaces/settings"
          className={`group flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200 ${
            pathname === "/workspaces/settings"
              ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.28)]"
              : "border-transparent text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-white hover:shadow-[0_0_16px_rgba(16,185,129,0.3)]"
          }`}
        >
          <Settings
            className={`h-4 w-4 transition-colors ${
              pathname === "/workspaces/settings"
                ? "text-emerald-400"
                : "text-slate-400 group-hover:text-emerald-400"
            }`}
          />
          Workspace Settings
        </Link>
      </div>
    </aside>
  );
}