"use client";

import { useState, useEffect, useRef } from "react";
import { Hash, Send, Loader2, RefreshCw } from "lucide-react";

interface ChannelDetails {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
}

interface MessageItem {
  id: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
}

interface ChannelChatRoomProps {
  channelId: string;
}

export default function ChannelChatRoom({ channelId }: ChannelChatRoomProps) {
  const [channel, setChannel] = useState<ChannelDetails | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);

  async function fetchMessages(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/channels/${channelId}/messages`);
      const data = await res.json();

      if (res.ok) {
        setChannel(data.channel);
        setMessages(data.messages || []);
      } else if (!silent) {
        setError(data.error || "Could not load channel");
      }
    } catch {
      if (!silent) setError("Network error while loading channel");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    fetchMessages();

    const interval = setInterval(() => {
      fetchMessages(true);
    }, 4000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;

    setError("");
    setSending(true);

    try {
      const res = await fetch(`/api/channels/${channelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send message");
      } else {
        setContent("");
        setMessages((prev) => [...prev, data.message]);
      }
    } catch {
      setError("Network error while sending message");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center rounded-xl border-2 border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
          Loading channel...
        </div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="rounded-xl border-2 border-rose-300 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300">
        {error || "Channel not found."}
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-md dark:border-slate-700 dark:bg-slate-800">
      {/* High-Contrast Channel Header */}
      <div className="flex items-center justify-between border-b-2 border-slate-200 bg-slate-100/90 px-5 py-3.5 dark:border-slate-700 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Hash className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              {channel.name}
            </h1>
            {channel.description && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {channel.description}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchMessages(true)}
          title="Refresh messages"
          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sync
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-5 dark:bg-slate-900/40">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Hash className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              Welcome to #{channel.name}
            </h2>
            <p className="mt-1 max-w-xs text-xs text-slate-600 dark:text-slate-400">
              This is the start of the #{channel.name} channel. Send the first
              message to your workspace!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const initials = msg.sender.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={msg.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs dark:border-slate-700/80 dark:bg-slate-800/90"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-bold text-white shadow-2xs">
                  {initials || "U"}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {msg.sender.name}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800 break-words dark:text-slate-200">
                    {msg.content}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* High-Contrast Message Composer */}
      <form
        onSubmit={handleSendMessage}
        className="border-t-2 border-slate-200 bg-slate-100/90 p-4 space-y-2 dark:border-slate-700 dark:bg-slate-900/90"
      >
        {error && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5">
          <input
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`Message #${channel.name}...`}
            className="flex-1 rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={sending || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send
          </button>
        </div>
      </form>
    </div>
  );
}