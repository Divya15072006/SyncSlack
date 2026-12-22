"use client";

import { useState, useEffect, useRef, Fragment } from "react";
import useSWR from "swr";
import { upload } from "@vercel/blob/client";
import {
  Hash,
  Send,
  Loader2,
  RefreshCw,
  Check,
  CheckCheck,
  Eye,
  Paperclip,
  FileText,
  Download,
  X,
  Pencil,
  Trash2,
  SmilePlus,
} from "lucide-react";
import { fetcher } from "@/lib/fetcher";

interface ChannelDetails {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
}

interface WorkspaceMemberUser {
  id: string;
  name: string;
  email: string;
  lastSeenAt?: string | null;
}

interface ReadReceipt {
  id: string;
  readAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface ReactionItem {
  id: string;
  emoji: string;
  userId: string;
  user: {
    id: string;
    name: string;
  };
}

interface AttachmentItem {
  id?: string;
  name: string;
  url: string;
  mimeType: string;
  size: number;
}

interface MessageItem {
  id: string;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  sender: {
    id: string;
    name: string;
    email: string;
    lastSeenAt?: string | null;
  };
  reads?: ReadReceipt[];
  attachments?: AttachmentItem[];
  reactions?: ReactionItem[];
}

interface ChannelMessagesResponse {
  channel: ChannelDetails;
  messages: MessageItem[];
  members?: WorkspaceMemberUser[];
  currentUserId?: string;
}

interface ChannelChatRoomProps {
  channelId: string;
}

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🎉", "🚀", "👀"];

const CHANNEL_THEMES: Record<
  string,
  {
    topBar: string;
    headerBg: string;
    feedBg: string;
    iconBox: string;
    badge: string;
  }
> = {
  general: {
    topBar: "border-t-[#10B981]",
    headerBg: "bg-[#ECFDF5]/70",
    feedBg: "bg-[#ECFDF5]/25",
    iconBox: "bg-white border-[#A7F3D0] text-[#059669]",
    badge: "bg-[#D1FAE5] text-[#047857]",
  },
  frontend: {
    topBar: "border-t-[#8B5CF6]",
    headerBg: "bg-[#F5F3FF]/80",
    feedBg: "bg-[#F5F3FF]/25",
    iconBox: "bg-white border-[#DDD6FE] text-[#7C3AED]",
    badge: "bg-[#EDE9FE] text-[#6D28D9]",
  },
  backend: {
    topBar: "border-t-[#3B82F6]",
    headerBg: "bg-[#EFF6FF]/80",
    feedBg: "bg-[#EFF6FF]/25",
    iconBox: "bg-white border-[#BFDBFE] text-[#2563EB]",
    badge: "bg-[#DBEAFE] text-[#1D4ED8]",
  },
  design: {
    topBar: "border-t-[#F59E0B]",
    headerBg: "bg-[#FFFBEB]/85",
    feedBg: "bg-[#FFFBEB]/25",
    iconBox: "bg-white border-[#FDE68A] text-[#D97706]",
    badge: "bg-[#FEF3C7] text-[#B45309]",
  },
};

const DEFAULT_CHANNEL_THEME = {
  topBar: "border-t-[#3B82F6]",
  headerBg: "bg-[#EFF6FF]/70",
  feedBg: "bg-[#F8FAFC]",
  iconBox: "bg-white border-[#BFDBFE] text-[#2563EB]",
  badge: "bg-[#DBEAFE] text-[#1D4ED8]",
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getDateLabel(isoDate: string) {
  const date = new Date(isoDate);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (today.getTime() - msgDay.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function isUserOnline(lastSeenAt?: string | null) {
  if (!lastSeenAt) return false;
  return Date.now() - new Date(lastSeenAt).getTime() < 2 * 60 * 1000;
}

function renderMessageWithMentions(text: string) {
  const parts = text.split(/(@[\w.-]+)/g);
  return parts.map((part, idx) =>
    part.startsWith("@") && part.length > 1 ? (
      <span
        key={idx}
        className="rounded bg-[#DBEAFE] px-1 py-0.5 font-medium text-[#1D4ED8]"
      >
        {part}
      </span>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

export default function ChannelChatRoom({ channelId }: ChannelChatRoomProps) {
  const [openReadersId, setOpenReadersId] = useState<string | null>(null);
  const [openReactionPickerId, setOpenReactionPickerId] = useState<
    string | null
  >(null);
  const [content, setContent] = useState("");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<
    AttachmentItem[]
  >([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function markChannelAsRead() {
    try {
      await fetch(`/api/channels/${channelId}/read`, { method: "POST" });
    } catch {
      // ignore silent read-receipt errors
    }
  }

  const {
    data,
    error: fetchError,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<ChannelMessagesResponse>(
    `/api/channels/${channelId}/messages`,
    fetcher,
    {
      refreshInterval: 4000,
      revalidateOnFocus: true,
      dedupingInterval: 2000,
      onSuccess: () => {
        markChannelAsRead();
      },
    }
  );

  const channel = data?.channel ?? null;
  const messages = data?.messages ?? [];
  const members = data?.members ?? [];
  const currentUserId = data?.currentUserId ?? null;
  const error = actionError || (fetchError ? fetchError.message : "");

  const onlineMembersCount = members.filter((m) =>
    isUserOnline(m.lastSeenAt)
  ).length;

  const filteredMentionMembers =
    mentionQuery === null
      ? []
      : members.filter(
          (m) =>
            m.name.toLowerCase().includes(mentionQuery.toLowerCase()) ||
            m.email.toLowerCase().includes(mentionQuery.toLowerCase())
        );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, channelId]);

  function handleContentChange(val: string) {
    setContent(val);
    const match = val.match(/(?:^|\s)@([\w.-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  }

  function insertMention(name: string) {
    const firstName = name.split(" ")[0];
    setContent((prev) => prev.replace(/@[\w.-]*$/, `@${firstName} `));
    setMentionQuery(null);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      setActionError("File size must be under 50 MB");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setActionError("");
    setUploading(true);

    try {
      const blob = await upload(`uploads/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
      });

      setPendingAttachments((prev) => [
        ...prev,
        {
          name: file.name,
          url: blob.url,
          mimeType: file.type,
          size: file.size,
        },
      ]);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to upload file"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && pendingAttachments.length === 0) return;

    setActionError("");
    setSending(true);
    setMentionQuery(null);

    try {
      const res = await fetch(`/api/channels/${channelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          attachments: pendingAttachments,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        setActionError(result.error || "Failed to send message");
      } else {
        setContent("");
        setPendingAttachments([]);
        await mutate(
          (current) =>
            current
              ? {
                  ...current,
                  messages: [
                    ...current.messages,
                    { ...result.message, reads: [], reactions: [] },
                  ],
                }
              : current,
          { revalidate: false }
        );
      }
    } catch {
      setActionError("Network error while sending message");
    } finally {
      setSending(false);
    }
  }

  async function handleSaveEdit(messageId: string) {
    if (!editContent.trim()) return;
    setActionError("");
    setSavingEdit(true);

    try {
      const res = await fetch(
        `/api/channels/${channelId}/messages/${messageId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: editContent }),
        }
      );
      const result = await res.json();
      if (!res.ok) {
        setActionError(result.error || "Failed to edit message");
      } else {
        setEditingId(null);
        setEditContent("");
        await mutate(
          (current) =>
            current
              ? {
                  ...current,
                  messages: current.messages.map((m) =>
                    m.id === messageId
                      ? { ...m, ...result.message }
                      : m
                  ),
                }
              : current,
          { revalidate: false }
        );
      }
    } catch {
      setActionError("Network error while editing message");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (!confirm("Delete this message?")) return;
    setActionError("");

    try {
      const res = await fetch(
        `/api/channels/${channelId}/messages/${messageId}`,
        {
          method: "DELETE",
        }
      );
      const result = await res.json();
      if (!res.ok) {
        setActionError(result.error || "Failed to delete message");
      } else {
        await mutate(
          (current) =>
            current
              ? {
                  ...current,
                  messages: current.messages.filter((m) => m.id !== messageId),
                }
              : current,
          { revalidate: false }
        );
      }
    } catch {
      setActionError("Network error while deleting message");
    }
  }

  async function handleToggleReaction(messageId: string, emoji: string) {
    setOpenReactionPickerId(null);
    setActionError("");

    try {
      const res = await fetch(
        `/api/channels/${channelId}/messages/${messageId}/reactions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emoji }),
        }
      );
      const result = await res.json();
      if (!res.ok) {
        setActionError(result.error || "Failed to update reaction");
      } else {
        await mutate(
          (current) =>
            current
              ? {
                  ...current,
                  messages: current.messages.map((m) =>
                    m.id === messageId
                      ? { ...m, reactions: result.reactions }
                      : m
                  ),
                }
              : current,
          { revalidate: false }
        );
      }
    } catch {
      setActionError("Network error while reacting");
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2 text-sm font-medium text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          Loading channel...
        </div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-6 text-sm text-[#B91C1C]">
        {error || "Channel not found."}
      </div>
    );
  }

  const theme =
    CHANNEL_THEMES[channel.name.toLowerCase()] || DEFAULT_CHANNEL_THEME;

  return (
    <div
      className={`flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-xl border border-[#E2E8F0] border-t-[3px] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] ${theme.topBar}`}
    >
      {/* Channel Header */}
      <div
        className={`flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3 sm:px-5 sm:py-3.5 ${theme.headerBg}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border shadow-2xs ${theme.iconBox}`}
          >
            <Hash className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold tracking-tight text-[#0F172A]">
                {channel.name}
              </h1>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${theme.badge}`}
              >
                {messages.length} {messages.length === 1 ? "msg" : "msgs"}
              </span>
              {members.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  {onlineMembersCount} online
                </span>
              )}
            </div>
            {channel.description && (
              <p className="truncate text-xs text-[#64748B]">
                {channel.description}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => mutate()}
          title="Refresh messages"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isValidating ? "animate-spin text-[#2563EB]" : ""}`}
          />
          <span className="hidden sm:inline">Sync</span>
        </button>
      </div>

      {/* Messages Feed */}
      <div
        className={`flex-1 space-y-3 overflow-y-auto p-4 sm:p-5 ${theme.feedBg}`}
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border shadow-2xs ${theme.iconBox}`}
            >
              <Hash className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-[#0F172A]">
              Welcome to #{channel.name}
            </h2>
            <p className="mt-1 max-w-xs text-xs text-[#64748B]">
              This is the start of the #{channel.name} channel. Send the first
              message or attach a file.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const currentDayLabel = getDateLabel(msg.createdAt);
            const showDateDivider =
              !prevMsg || getDateLabel(prevMsg.createdAt) !== currentDayLabel;

            const isOwnMessage =
              currentUserId !== null && msg.sender.id === currentUserId;

            const senderOnline = isUserOnline(msg.sender.lastSeenAt);

            const initials = msg.sender.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            const otherReaders = (msg.reads || []).filter(
              (r) => r.user.id !== msg.sender.id
            );
            const hasBeenRead = otherReaders.length > 0;
            const isExpanded = openReadersId === msg.id;

            // Group reactions by emoji
            const groupedReactions = (msg.reactions || []).reduce<
              Record<string, { count: number; users: string[]; reacted: boolean }>
            >((acc, r) => {
              if (!acc[r.emoji]) {
                acc[r.emoji] = { count: 0, users: [], reacted: false };
              }
              acc[r.emoji].count += 1;
              acc[r.emoji].users.push(r.user.name);
              if (r.userId === currentUserId) {
                acc[r.emoji].reacted = true;
              }
              return acc;
            }, {});

            return (
              <Fragment key={msg.id}>
                {showDateDivider && (
                  <div className="flex items-center gap-3 py-1">
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                    <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#64748B] shadow-2xs">
                      {currentDayLabel}
                    </span>
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                  </div>
                )}

                <div
                  className={`flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] ${
                    isOwnMessage
                      ? "border-[#BFDBFE] hover:border-[#93C5FD]"
                      : "border-[#E2E8F0] hover:border-[#CBD5E1]"
                  }`}
                >
                  {/* Avatar with Online/Offline Presence Dot */}
                  <div className="relative shrink-0">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold ${
                        isOwnMessage
                          ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
                      }`}
                    >
                      {initials || "U"}
                    </div>
                    <span
                      title={senderOnline ? "Online" : "Offline"}
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                        senderOnline ? "bg-[#10B981]" : "bg-[#CBD5E1]"
                      }`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {msg.sender.name}
                        </span>
                        {isOwnMessage && (
                          <span className="rounded-md border border-[#DBEAFE] bg-[#EFF6FF] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                            You
                          </span>
                        )}
                        <span className="text-[11px] text-[#94A3B8]">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="relative flex items-center gap-1">
                        {/* Emoji Reaction Picker Toggle */}
                        <button
                          type="button"
                          title="Add reaction"
                          onClick={() =>
                            setOpenReactionPickerId(
                              openReactionPickerId === msg.id ? null : msg.id
                            )
                          }
                          className="rounded-md p-1 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#2563EB]"
                        >
                          <SmilePlus className="h-3.5 w-3.5" />
                        </button>

                        {openReactionPickerId === msg.id && (
                          <div className="absolute right-0 top-7 z-20 flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1.5 shadow-md">
                            {QUICK_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() =>
                                  handleToggleReaction(msg.id, emoji)
                                }
                                className="rounded-md px-1.5 py-1 text-sm transition hover:bg-[#F1F5F9]"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {isOwnMessage && editingId !== msg.id && (
                          <>
                            <button
                              type="button"
                              title="Edit message"
                              onClick={() => {
                                setEditingId(msg.id);
                                setEditContent(msg.content);
                              }}
                              className="rounded-md p-1 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#2563EB]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete message"
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="rounded-md p-1 text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}

                        {/* Read Receipt Ticks */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenReadersId(isExpanded ? null : msg.id)
                          }
                          title={
                            hasBeenRead
                              ? `Seen by ${otherReaders
                                  .map((r) => r.user.name)
                                  .join(", ")}`
                              : "Sent"
                          }
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            hasBeenRead
                              ? "border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]/70"
                              : "border-transparent bg-[#F8FAFC] text-[#94A3B8] hover:border-[#E2E8F0] hover:text-[#64748B]"
                          }`}
                        >
                          {hasBeenRead ? (
                            <>
                              <CheckCheck className="h-3 w-3 text-[#2563EB]" />
                              <span>Seen by {otherReaders.length}</span>
                            </>
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {editingId === msg.id ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="text"
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingEdit || !editContent.trim()}
                          onClick={() => handleSaveEdit(msg.id)}
                          className="rounded-md bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1E293B] disabled:opacity-50"
                        >
                          {savingEdit ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditContent("");
                          }}
                          className="rounded-md border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      msg.content && (
                        <p className="mt-1.5 break-words text-sm leading-relaxed text-[#0F172A]">
                          {renderMessageWithMentions(msg.content)}
                          {msg.editedAt && (
                            <span className="ml-1.5 text-[10px] text-[#94A3B8]">
                              (edited)
                            </span>
                          )}
                        </p>
                      )
                    )}

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2.5">
                        {msg.attachments.map((att, idx) => {
                          const isImage = att.mimeType.startsWith("image/");
                          if (isImage) {
                            return (
                              <a
                                key={att.id || `${att.url}-${idx}`}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] shadow-2xs transition hover:border-[#2563EB]"
                              >
                                <img
                                  src={att.url}
                                  alt={att.name}
                                  className="max-h-56 max-w-xs object-cover"
                                />
                                <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] text-[#475569]">
                                  <span className="max-w-[180px] truncate font-medium">
                                    {att.name}
                                  </span>
                                  <span className="text-[#94A3B8]">
                                    {formatFileSize(att.size)}
                                  </span>
                                </div>
                              </a>
                            );
                          }

                          return (
                            <a
                              key={att.id || `${att.url}-${idx}`}
                              href={att.url}
                              download={att.name}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs transition hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#DBEAFE] bg-white text-[#2563EB]">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[200px] truncate font-semibold text-[#0F172A]">
                                  {att.name}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  {formatFileSize(att.size)}
                                </p>
                              </div>
                              <Download className="ml-1 h-4 w-4 shrink-0 text-[#64748B]" />
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {/* Reactions Row */}
                    {Object.keys(groupedReactions).length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {Object.entries(groupedReactions).map(
                          ([emoji, info]) => (
                            <button
                              key={emoji}
                              type="button"
                              title={info.users.join(", ")}
                              onClick={() => handleToggleReaction(msg.id, emoji)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                                info.reacted
                                  ? "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8]"
                                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1]"
                              }`}
                            >
                              <span>{emoji}</span>
                              <span className="text-[11px] tabular-nums">
                                {info.count}
                              </span>
                            </button>
                          )
                        )}
                      </div>
                    )}

                    {/* Expandable "Read by" details */}
                    {isExpanded && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-2 text-[11px] text-[#475569]">
                        <Eye className="h-3 w-3 text-[#64748B]" />
                        {hasBeenRead ? (
                          <>
                            <span className="font-medium text-[#334155]">
                              Read by:
                            </span>
                            {otherReaders.map((r) => (
                              <span
                                key={r.id}
                                className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2 py-0.5 font-medium text-[#1D4ED8]"
                              >
                                {r.user.name}
                              </span>
                            ))}
                          </>
                        ) : (
                          <span className="text-[#94A3B8]">
                            Not read by others yet
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Message Composer */}
      <form
        onSubmit={handleSendMessage}
        className="relative space-y-2 border-t border-[#E2E8F0] bg-white p-3.5 sm:p-4"
      >
        {/* @Mention Autocomplete Dropdown */}
        {mentionQuery !== null && filteredMentionMembers.length > 0 && (
          <div className="absolute bottom-full left-4 z-30 mb-1 w-64 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-lg">
            <div className="border-b border-[#F1F5F9] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
              Mention member
            </div>
            <div className="max-h-44 overflow-y-auto p-1">
              {filteredMentionMembers.map((member) => {
                const memberOnline = isUserOnline(member.lastSeenAt);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => insertMention(member.name)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[#0F172A] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <span className="truncate font-medium">{member.name}</span>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        memberOnline ? "bg-[#10B981]" : "bg-[#CBD5E1]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-1.5 text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        {/* Pending Attachments Preview */}
        {pendingAttachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pendingAttachments.map((att, idx) => (
              <div
                key={`${att.url}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F172A]"
              >
                <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                <span className="max-w-[160px] truncate font-medium">
                  {att.name}
                </span>
                <span className="text-[10px] text-[#64748B]">
                  {formatFileSize(att.size)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPendingAttachments((prev) =>
                      prev.filter((_, i) => i !== idx)
                    )
                  }
                  className="ml-0.5 rounded p-0.5 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            title="Attach file, image, or doc"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
          </button>

          <input
            type="text"
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder={`Message #${channel.name}... (type @ to mention)`}
            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />

          <button
            type="submit"
            disabled={
              sending ||
              uploading ||
              (!content.trim() && pendingAttachments.length === 0)
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#94A3B8]"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Send
          </button>
        </div>
      </form>
    </div>
  );
}