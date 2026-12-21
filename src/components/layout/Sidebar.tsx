"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Inbox,
  ClipboardList,
  FolderKanban,
  Hash,
  Workflow,
  TrendingUp,
  Settings,
  Plus,
  ChevronsUpDown,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { useWorkspaces } from "@/hooks/useWorkspaces";

const navItems = [
  { name: "Inbox", href: "/workspaces", icon: Inbox },
  { name: "Task Board", href: "/workspaces/tasks", icon: ClipboardList },
  { name: "Projects", href: "/workspaces/projects", icon: FolderKanban },
];

const channelDotColors = [
  "bg-[#10B981]", // emerald
  "bg-[#8B5CF6]", // violet
  "bg-[#3B82F6]", // blue
  "bg-[#F59E0B]", // amber
];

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

  const { workspaces, isLoading: loadingWorkspaces } = useWorkspaces();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("");
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(false);

  const [showNewChannelInput, setShowNewChannelInput] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [creatingChannel, setCreatingChannel] = useState(false);
  const [channelError, setChannelError] = useState("");

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null;

  useEffect(() => {
    if (!activeWorkspace) {
      setChannels([]);
      setLoadingChannels(false);
      return;
    }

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
  }, [activeWorkspace?.id]);

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !newChannelName.trim()) return;

    setChannelError("");
    setCreatingChannel(true);

    try {
      const res = await fetch(
        `/api/workspaces/${activeWorkspace.id}/channels`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newChannelName }),
        }
      );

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

  const workspaceInitial = (activeWorkspace?.name || "W")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-[#0F172A]/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-[#1E293B] bg-[#0B1324] text-[#CBD5E1] shadow-[1px_0_12px_rgba(15,23,42,0.18)] transition-transform duration-200 lg:sticky lg:top-0 lg:z-10 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E293B]/80 px-4">
          <Link href="/workspaces" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#141F38] shadow-inner">
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient
                    id="syncslack-grad-1"
                    x1="4"
                    y1="6"
                    x2="28"
                    y2="26"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#38BDF8" />
                    <stop offset="1" stopColor="#3B82F6" />
                  </linearGradient>
                  <linearGradient
                    id="syncslack-grad-2"
                    x1="28"
                    y1="6"
                    x2="4"
                    y2="26"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#818CF8" />
                    <stop offset="1" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <path
                  d="M11 8.5C11 6.567 12.567 5 14.5 5H20C22.209 5 24 6.791 24 9C24 11.209 22.209 13 20 13H12C9.791 13 8 14.791 8 17V18.5"
                  stroke="url(#syncslack-grad-1)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d="M21 23.5C21 25.433 19.433 27 17.5 27H12C9.791 27 8 25.209 8 23C8 20.791 9.791 19 12 19H20C22.209 19 24 17.209 24 15V13.5"
                  stroke="url(#syncslack-grad-2)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-white">
                SyncSlack
              </span>
              <span className="block text-[10px] font-medium text-[#64748B]">
                Team Workspace
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#1A2847] hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="relative px-3 pt-4 pb-3">
          <button
            type="button"
            onClick={() => setShowWorkspaceMenu((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-[#1E293B] bg-[#111C33] px-2.5 py-2 text-left shadow-xs transition-all hover:border-[#334155] hover:bg-[#162340]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/20 text-xs font-bold text-[#60A5FA] ring-1 ring-[#3B82F6]/30">
                {workspaceInitial}
              </span>
              <div className="min-w-0">
                <span className="block truncate text-xs font-semibold text-white">
                  {activeWorkspace?.name ||
                    (loadingWorkspaces ? "Loading..." : "No Workspace")}
                </span>
                {activeWorkspace?._count?.members !== undefined && (
                  <span className="block text-[10px] text-[#64748B]">
                    {activeWorkspace._count.members}{" "}
                    {activeWorkspace._count.members === 1
                      ? "member"
                      : "members"}
                  </span>
                )}
              </div>
            </div>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
          </button>

          {showWorkspaceMenu && workspaces.length > 0 && (
            <div className="absolute left-3 right-3 top-[62px] z-50 overflow-hidden rounded-xl border border-[#334155] bg-[#111C33] p-1 shadow-xl">
              {workspaces.map((ws) => {
                const isSelected = activeWorkspace?.id === ws.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setActiveWorkspaceId(ws.id);
                      setShowWorkspaceMenu(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-[#2563EB]/20 font-medium text-white"
                        : "text-[#CBD5E1] hover:bg-[#1A2847]"
                    }`}
                  >
                    <span className="truncate">{ws.name}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Scroll Area */}
        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {/* Primary Links */}
          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Workspace
            </p>
            <nav className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={onClose}
                    className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-all ${
                      isActive
                        ? "bg-[#1E293B] font-semibold text-white shadow-xs ring-1 ring-[#334155]"
                        : "text-[#94A3B8] hover:bg-[#141F38] hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        isActive
                          ? "text-[#60A5FA]"
                          : "text-[#64748B] group-hover:text-[#CBD5E1]"
                      }`}
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Channels Section */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2.5 pb-1">
              <div className="flex items-center gap-1.5">
                <Hash className="h-3 w-3 text-[#64748B]" />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Channels
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNewChannelInput((prev) => !prev);
                  setChannelError("");
                }}
                title="Create channel"
                className="rounded-md p-1 text-[#64748B] transition-colors hover:bg-[#1A2847] hover:text-white"
              >
                {showNewChannelInput ? (
                  <X className="h-3.5 w-3.5" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {showNewChannelInput && (
              <form
                onSubmit={handleCreateChannel}
                className="mb-2 space-y-1.5 px-1"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="e.g. design"
                    autoFocus
                    className="w-full rounded-lg border border-[#334155] bg-[#111C33] px-2.5 py-1.5 text-xs text-white placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingChannel || !newChannelName.trim()}
                    className="rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {creatingChannel ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Add"
                    )}
                  </button>
                </div>
                {channelError && (
                  <p className="px-1 text-[11px] text-rose-400">
                    {channelError}
                  </p>
                )}
              </form>
            )}

            <div className="space-y-0.5">
              {loadingWorkspaces || loadingChannels ? (
                <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#64748B]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3B82F6]" />
                  Loading channels...
                </div>
              ) : (
                channels.map((channel, idx) => {
                  const href = `/workspaces/channels/${channel.id}`;
                  const isActive = pathname === href;
                  const dotColor =
                    channelDotColors[idx % channelDotColors.length];
                  return (
                    <Link
                      key={channel.id}
                      href={href}
                      onClick={onClose}
                      className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-all ${
                        isActive
                          ? "bg-[#1E293B] font-semibold text-white ring-1 ring-[#334155]"
                          : "text-[#94A3B8] hover:bg-[#141F38] hover:text-white"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${dotColor} ${
                          isActive ? "ring-2 ring-white/25" : "opacity-80"
                        }`}
                      />
                      <span className="truncate">{channel.name}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* Tools Section */}
          <div className="space-y-1 border-t border-[#1E293B] pt-4">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Tools
            </p>
            <nav className="space-y-0.5">
              <Link
                href="/workspaces/tasks"
                onClick={onClose}
                className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-[#94A3B8] transition-colors hover:bg-[#141F38] hover:text-white"
              >
                <Workflow className="h-4 w-4 text-[#64748B] group-hover:text-[#CBD5E1]" />
                Jira Integration
              </Link>

              <Link
                href="/workspaces/analytics"
                onClick={onClose}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] transition-all ${
                  pathname === "/workspaces/analytics"
                    ? "bg-[#1E293B] font-semibold text-white ring-1 ring-[#334155]"
                    : "text-[#94A3B8] hover:bg-[#141F38] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <TrendingUp
                    className={`h-4 w-4 ${
                      pathname === "/workspaces/analytics"
                        ? "text-[#10B981]"
                        : "text-[#64748B] group-hover:text-[#CBD5E1]"
                    }`}
                  />
                  Analytics
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold leading-none text-[#34D399]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                  Live
                </span>
              </Link>

              <Link
                href="/workspaces/settings"
                onClick={onClose}
                className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-all ${
                  pathname === "/workspaces/settings"
                    ? "bg-[#1E293B] font-semibold text-white ring-1 ring-[#334155]"
                    : "text-[#94A3B8] hover:bg-[#141F38] hover:text-white"
                }`}
              >
                <Settings
                  className={`h-4 w-4 ${
                    pathname === "/workspaces/settings"
                      ? "text-[#60A5FA]"
                      : "text-[#64748B] group-hover:text-[#CBD5E1]"
                  }`}
                />
                Settings
              </Link>
            </nav>
          </div>
        </div>
      </aside>
    </>
  );
}