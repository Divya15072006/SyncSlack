"use client";

import { useState, useEffect, useRef } from "react";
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
} from "lucide-react";

interface ChannelDetails {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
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
  sender: {
    id: string;
    name: string;
    email: string;
  };
  reads?: ReadReceipt[];
  attachments?: AttachmentItem[];
}

interface ChannelChatRoomProps {
  channelId: string;
}

const CHANNEL_THEMES: Record<
  string,
  {
    topBar: string;
    headerBg: string;
    iconBox: string;
    badge: string;
  }
> = {
  general: {
    topBar: "border-t-[#10B981]",
    headerBg: "bg-[#ECFDF5]/60",
    iconBox: "bg-[#D1FAE5] border-[#A7F3D0] text-[#059669]",
    badge: "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]",
  },
  frontend: {
    topBar: "border-t-[#8B5CF6]",
    headerBg: "bg-[#F5F3FF]/70",
    iconBox: "bg-[#EDE9FE] border-[#DDD6FE] text-[#7C3AED]",
    badge: "bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9]",
  },
  backend: {
    topBar: "border-t-[#2563EB]",
    headerBg: "bg-[#EFF6FF]/70",
    iconBox: "bg-[#DBEAFE] border-[#BFDBFE] text-[#2563EB]",
    badge: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]",
  },
  design: {
    topBar: "border-t-[#F59E0B]",
    headerBg: "bg-[#FFFBEB]/80",
    iconBox: "bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]",
    badge: "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]",
  },
};

const DEFAULT_CHANNEL_THEME = {
  topBar: "border-t-[#2563EB]",
  headerBg: "bg-[#EFF6FF]/60",
  iconBox: "bg-[#DBEAFE] border-[#BFDBFE] text-[#2563EB]",
  badge: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]",
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ChannelChatRoom({ channelId }: ChannelChatRoomProps) {
  const [channel, setChannel] = useState<ChannelDetails | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [openReadersId, setOpenReadersId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<AttachmentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function markChannelAsRead() {
    try {
      await fetch(`/api/channels/${channelId}/read`, { method: "POST" });
    } catch {
      // ignore silent read-receipt errors
    }
  }

  async function fetchMessages(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/channels/${channelId}/messages`);
      const data = await res.json();

      if (res.ok) {
        setChannel(data.channel);
        setMessages(data.messages || []);
        if (data.currentUserId) {
          setCurrentUserId(data.currentUserId);
        }
        markChannelAsRead();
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

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to upload file");
      } else if (data.attachment) {
        setPendingAttachments((prev) => [...prev, data.attachment]);
      }
    } catch {
      setError("Network error while uploading file");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && pendingAttachments.length === 0) return;

    setError("");
    setSending(true);

    try {
      const res = await fetch(`/api/channels/${channelId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          attachments: pendingAttachments,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send message");
      } else {
        setContent("");
        setPendingAttachments([]);
        setMessages((prev) => [...prev, { ...data.message, reads: [] }]);
      }
    } catch {
      setError("Network error while sending message");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white shadow-sm">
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
      className={`flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-xl border border-[#CBD5E1] border-t-4 bg-white shadow-[0_4px_16px_rgba(15,23,42,0.06)] ${theme.topBar}`}
    >
      {/* Channel Header */}
      <div
        className={`flex items-center justify-between border-b border-[#CBD5E1] px-5 py-3.5 ${theme.headerBg}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg border shadow-2xs ${theme.iconBox}`}
          >
            <Hash className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-[#0F172A]">
                {channel.name}
              </h1>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${theme.badge}`}
              >
                {messages.length} {messages.length === 1 ? "msg" : "msgs"}
              </span>
            </div>
            {channel.description && (
              <p className="text-xs text-[#475569]">{channel.description}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchMessages(true)}
          title="Refresh messages"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] shadow-2xs transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sync
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#F1F5F9]/80 p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${theme.iconBox}`}
            >
              <Hash className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-[#0F172A]">
              Welcome to #{channel.name}
            </h2>
            <p className="mt-1 max-w-xs text-xs text-[#64748B]">
              This is the start of the #{channel.name} channel. Send the first
              message or attach a file!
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

            const otherReaders = (msg.reads || []).filter(
              (r) => r.user.id !== msg.sender.id
            );
            const hasBeenRead = otherReaders.length > 0;
            const isExpanded = openReadersId === msg.id;

            return (
              <div
                key={msg.id}
                className="flex items-start gap-3 rounded-xl border border-[#CBD5E1]/90 border-l-4 border-l-[#0F172A] bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_3px_10px_rgba(15,23,42,0.08)]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] text-xs font-bold text-[#0F172A]">
                  {initials || "U"}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold text-[#0F172A]">
                        {msg.sender.name}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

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
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors hover:bg-[#F1F5F9]"
                    >
                      {hasBeenRead ? (
                        <>
                          <CheckCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                          <span className="text-[#2563EB]">
                            Seen by {otherReaders.length}
                          </span>
                        </>
                      ) : (
                        <Check className="h-3.5 w-3.5 text-[#94A3B8]" />
                      )}
                    </button>
                  </div>

                  {msg.content && (
                    <p className="mt-1 break-words text-sm leading-relaxed text-[#0F172A]">
                      {msg.content}
                    </p>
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
                              className="group overflow-hidden rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] transition hover:border-[#2563EB]"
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
                            className="flex items-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs transition hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]">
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

                  {/* Expandable "Read by" details */}
                  {isExpanded && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#475569]">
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
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Message Composer */}
      <form
        onSubmit={handleSendMessage}
        className="space-y-2 border-t border-[#CBD5E1] bg-white p-4"
      >
        {error && (
          <p className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1.5 text-xs font-medium text-[#B91C1C]">
            {error}
          </p>
        )}

        {/* Pending Attachments Preview */}
        {pendingAttachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pendingAttachments.map((att, idx) => (
              <div
                key={`${att.url}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F172A]"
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
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] disabled:opacity-50"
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
            onChange={(e) => setContent(e.target.value)}
            placeholder={`Message #${channel.name}...`}
            className="flex-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
          />

          <button
            type="submit"
            disabled={
              sending ||
              uploading ||
              (!content.trim() && pendingAttachments.length === 0)
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B]"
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