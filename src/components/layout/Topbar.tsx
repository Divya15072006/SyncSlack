"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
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
  Sun,
  Moon,
} from "lucide-react";

interface TopbarProps {
  userName?: string | null;
}

interface SearchResults {
  projects: { id: string; name: string; workspace: { name: string } }[];
  tasks: { id: string; title: string; status: string; project: { name: string } }[];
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

export default function Topbar({ userName }: TopbarProps) {
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  const [isDark, setIsDark] = useState(false);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(true);
  const [openNotifs, setOpenNotifs] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  const displayName = userName || "User";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("syncslack_theme");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const shouldBeDark = savedTheme ? savedTheme === "dark" : prefersDark;

      setIsDark(shouldBeDark);
      document.documentElement.classList.toggle("dark", shouldBeDark);
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleTheme() {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("syncslack_theme", nextDark ? "dark" : "light");
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("syncslack_read_notifs");
      if (saved) setReadIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch("/api/notifications");
        const data = await res.json();
        if (res.ok) {
          setNotifications(data.notifications || []);
        }
      } catch {
        console.error("Failed to fetch notifications");
      } finally {
        setLoadingNotifs(false);
      }
    }

    fetchNotifications();
    const timer = setInterval(fetchNotifications, 15000);
    return () => clearInterval(timer);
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

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const hasAnyResults =
    results &&
    (results.projects.length > 0 ||
      results.tasks.length > 0 ||
      results.messages.length > 0);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-300/80 bg-white/75 px-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/75">
      {/* Live Global Search Bar */}
      <div ref={searchContainerRef} className="relative w-80">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results) setOpenDropdown(true);
          }}
          placeholder="Search tasks, projects, or messages..."
          className="w-full rounded-xl border border-slate-300/90 bg-white/80 py-1.5 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-emerald-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
        />

        {searching ? (
          <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-emerald-600" />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults(null);
                setOpenDropdown(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )
        )}

        {/* Search Results Dropdown */}
        {openDropdown && results && (
          <div className="absolute left-0 right-0 top-10 z-40 max-h-96 overflow-y-auto rounded-2xl border border-slate-300 bg-white/95 p-2 shadow-2xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95">
            {!hasAnyResults ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No matches found for &ldquo;{query.trim()}&rdquo;
              </p>
            ) : (
              <div className="space-y-3">
                {results.projects.length > 0 && (
                  <div>
                    <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Projects
                    </p>
                    {results.projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigateAndClose("/workspaces/projects")}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-emerald-500/15"
                      >
                        <FolderKanban className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {p.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.tasks.length > 0 && (
                  <div>
                    <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Tasks
                    </p>
                    {results.tasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => navigateAndClose("/workspaces/tasks")}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-emerald-500/15"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <CheckSquare className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {t.title}
                          </span>
                        </span>
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {t.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.messages.length > 0 && (
                  <div>
                    <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Channel Messages
                    </p>
                    {results.messages.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          navigateAndClose(`/workspaces/channels/${m.channel.id}`)
                        }
                        className="flex w-full flex-col gap-0.5 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-emerald-500/15"
                      >
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          <Hash className="h-3 w-3 text-emerald-500" />
                          {m.channel.name} · {m.sender.name}
                        </span>
                        <span className="line-clamp-1 text-slate-500 dark:text-slate-400">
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

      {/* Right Glass Theme Toggle, Notifications, User & Sign Out Controls */}
      <div className="flex items-center gap-3">
        {/* Dark Glass / Light Glass Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? "Switch to Light Glass" : "Switch to Dark Glass"}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/90 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-emerald-400 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300 dark:hover:border-emerald-400"
        >
          {isDark ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Light Glass</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              <span className="hidden sm:inline">Dark Glass</span>
            </>
          )}
        </button>

        {/* Working Notifications Bell & Frosted Popover */}
        <div ref={notifContainerRef} className="relative">
          <button
            type="button"
            onClick={() => setOpenNotifs((prev) => !prev)}
            className="relative rounded-xl border border-slate-300/90 bg-white/80 p-2 text-slate-700 transition-all duration-200 hover:border-emerald-400 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-emerald-400"
            title="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
            )}
          </button>

          {openNotifs && (
            <div className="absolute right-0 top-11 z-40 w-80 overflow-hidden rounded-2xl border border-slate-300 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 transition hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 divide-y divide-slate-200/70 overflow-y-auto dark:divide-slate-800">
                {loadingNotifs ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    Loading updates...
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    You&apos;re all caught up!
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !readIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNotificationClick(item)}
                        className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-emerald-500/10 ${
                          isUnread ? "bg-emerald-500/5" : ""
                        }`}
                      >
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.type === "TASK" && (
                            <CheckSquare className="h-3.5 w-3.5 text-amber-500" />
                          )}
                          {item.type === "COMMENT" && (
                            <MessageSquare className="h-3.5 w-3.5 text-sky-500" />
                          )}
                          {item.type === "MESSAGE" && (
                            <Hash className="h-3.5 w-3.5 text-emerald-500" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </p>
                            {isUnread && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-600 dark:text-slate-400">
                            {item.description}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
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

        {/* User Avatar Pill */}
        <div className="flex items-center gap-2 rounded-full border border-slate-300/90 bg-white/80 py-1 pl-1 pr-3 dark:border-slate-700 dark:bg-slate-800/80">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-[11px] font-bold text-white">
            {initials}
          </div>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            {displayName}
          </span>
        </div>

        {/* Glowing Sign Out Button */}
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 hover:shadow-[0_0_16px_rgba(244,63,94,0.3)] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </header>
  );
}