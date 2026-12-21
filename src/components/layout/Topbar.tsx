"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import useSWR from "swr";
import {
  Search,
  Bell,
  LogOut,
  FolderKanban,
  CheckSquare,
  Hash,
  MessageSquare,
  Loader2,
  X,
  CheckCheck,
  Menu,
} from "lucide-react";
import { fetcher } from "@/lib/fetcher";

interface TopbarProps {
  userName?: string | null;
  onMenuClick?: () => void;
}

interface SearchResults {
  projects: { id: string; name: string; workspace: { name: string } }[];
  tasks: {
    id: string;
    title: string;
    status: string;
    project: { name: string };
  }[];
  messages: {
    id: string;
    content: string;
    channel: { id: string; name: string };
    sender: { name: string };
  }[];
}

interface NotificationItem {
  id: string;
  type: "TASK" | "COMMENT" | "MESSAGE";
  title: string;
  description: string;
  href: string;
  createdAt: string;
}

interface NotificationsResponse {
  notifications: NotificationItem[];
}

const STATUS_BADGE_STYLES: Record<string, string> = {
  TODO: "bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]",
  IN_PROGRESS: "bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]",
  COMPLETED: "bg-[#D1FAE5] text-[#047857] border-[#A7F3D0]",
};

export default function Topbar({ userName, onMenuClick }: TopbarProps) {
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(false);

  const [openNotifs, setOpenNotifs] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  const { data: notifData, isLoading: loadingNotifs } =
    useSWR<NotificationsResponse>("/api/notifications", fetcher, {
      refreshInterval: 15000,
      revalidateOnFocus: true,
      dedupingInterval: 5000,
    });

  const notifications = notifData?.notifications ?? [];

  const displayName = userName || "User";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("syncslack_read_notifs");
      if (saved) setReadIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setOpenDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        if (res.ok) {
          setResults(data);
          setOpenDropdown(true);
        }
      } catch {
        console.error("Search failed");
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target)
      ) {
        setOpenDropdown(false);
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(target)
      ) {
        setOpenNotifs(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function navigateAndClose(href: string) {
    setOpenDropdown(false);
    setQuery("");
    router.push(href);
  }

  function handleNotificationClick(item: NotificationItem) {
    if (!readIds.includes(item.id)) {
      const updated = [...readIds, item.id];
      setReadIds(updated);
      try {
        localStorage.setItem("syncslack_read_notifs", JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
    setOpenNotifs(false);
    router.push(item.href);
  }

  function handleMarkAllRead() {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      localStorage.setItem("syncslack_read_notifs", JSON.stringify(allIds));
    } catch {
      // ignore
    }
  }

  const unreadCount = notifications.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  const hasAnyResults =
    results &&
    (results.projects.length > 0 ||
      results.tasks.length > 0 ||
      results.messages.length > 0);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white/95 px-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] backdrop-blur-sm sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {/* Mobile Sidebar Toggle */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Live Global Search Bar */}
        <div
          ref={searchContainerRef}
          className="relative w-full max-w-sm sm:w-96"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (results) setOpenDropdown(true);
            }}
            placeholder="Search tasks, projects, messages..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />

          {searching ? (
            <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#2563EB]" />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults(null);
                  setOpenDropdown(false);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#94A3B8] transition-colors hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          )}

          {/* Search Results Dropdown */}
          {openDropdown && results && (
            <div className="absolute left-0 right-0 top-11 z-40 max-h-80 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
              {!hasAnyResults ? (
                <p className="py-5 text-center text-xs text-[#94A3B8]">
                  No matches found for &ldquo;{query.trim()}&rdquo;
                </p>
              ) : (
                <div className="space-y-3">
                  {results.projects.length > 0 && (
                    <div>
                      <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Projects
                      </p>
                      {results.projects.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => navigateAndClose("/workspaces/projects")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#EFF6FF]"
                        >
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]">
                            <FolderKanban className="h-3.5 w-3.5" />
                          </div>
                          <span className="truncate font-medium text-[#0F172A]">
                            {p.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.tasks.length > 0 && (
                    <div>
                      <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Tasks
                      </p>
                      {results.tasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => navigateAndClose("/workspaces/tasks")}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#F5F3FF]"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#EDE9FE] bg-[#F5F3FF] text-[#7C3AED]">
                              <CheckSquare className="h-3.5 w-3.5" />
                            </div>
                            <span className="truncate font-medium text-[#0F172A]">
                              {t.title}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                              STATUS_BADGE_STYLES[t.status] ||
                              "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                            }`}
                          >
                            {t.status.replace("_", " ")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.messages.length > 0 && (
                    <div>
                      <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Channel Messages
                      </p>
                      {results.messages.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            navigateAndClose(
                              `/workspaces/channels/${m.channel.id}`
                            )
                          }
                          className="flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#ECFDF5]"
                        >
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F172A]">
                            <Hash className="h-3 w-3 text-[#10B981]" />
                            {m.channel.name}
                            <span className="font-normal text-[#94A3B8]">
                              · {m.sender.name}
                            </span>
                          </span>
                          <span className="line-clamp-1 text-[#64748B]">
                            {m.content}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Notifications */}
        <div ref={notifContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setOpenNotifs((prev) => !prev)}
            aria-label="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {openNotifs && (
            <div className="fixed left-3 right-3 top-16 z-40 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.08)] sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-80">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] transition-colors hover:text-[#1D4ED8]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark read
                  </button>
                )}
              </div>

              <div className="max-h-80 divide-y divide-[#F1F5F9] overflow-y-auto">
                {loadingNotifs ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#64748B]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                    Loading updates...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#94A3B8]">
                    You&apos;re all caught up.
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !readIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] ${
                          isUnread ? "bg-[#EFF6FF]/60" : ""
                        }`}
                      >
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#475569] shadow-2xs">
                          {item.type === "TASK" && (
                            <CheckSquare className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          )}
                          {item.type === "COMMENT" && (
                            <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" />
                          )}
                          {item.type === "MESSAGE" && (
                            <Hash className="h-3.5 w-3.5 text-[#10B981]" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-medium text-[#0F172A]">
                              {item.title}
                            </p>
                            {isUnread && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#64748B]">
                            {item.description}
                          </p>
                          <p className="mt-1 text-[10px] text-[#94A3B8]">
                            {new Date(item.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="hidden h-6 w-px bg-[#E2E8F0] sm:block" />

        {/* User Avatar */}
        <div
          title={displayName}
          className="flex h-9 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white p-1 shadow-2xs sm:py-1 sm:pl-1 sm:pr-3"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DBEAFE] bg-[#EFF6FF] text-[11px] font-bold text-[#1D4ED8]">
            {initials}
          </div>
          <span className="hidden max-w-[110px] truncate text-xs font-semibold text-[#0F172A] md:inline">
            {displayName}
          </span>
        </div>

        {/* Sign Out */}
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}