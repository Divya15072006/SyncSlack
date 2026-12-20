"use client";

import { useState, useEffect } from "react";
import { X, Send, Loader2, MessageSquare } from "lucide-react";

interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
}

interface TaskCommentsModalProps {
  taskId: string;
  taskTitle: string;
  onClose: () => void;
  onCommentAdded: () => void;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function TaskCommentsModal({
  taskId,
  taskTitle,
  onClose,
  onCommentAdded,
}: TaskCommentsModalProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function fetchComments() {
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`);
      const data = await res.json();
      if (res.ok) {
        setComments(data.comments || []);
      }
    } catch {
      console.error("Failed to fetch comments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;

    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not post comment");
      } else {
        setContent("");
        await fetchComments();
        onCommentAdded();
      }
    } catch {
      setError("Network error while posting comment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <div className="flex items-center gap-2.5 pr-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF]">
              <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" />
            </div>
            <h2 className="line-clamp-1 text-sm font-semibold text-[#0F172A]">
              {taskTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#475569]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Comments Thread */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-xs text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
              Loading discussion...
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] py-8 text-center text-xs text-[#94A3B8]">
              No comments yet. Start the discussion below!
            </div>
          ) : (
            comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#DBEAFE] bg-[#EFF6FF] text-[10px] font-semibold text-[#1D4ED8]">
                      {getInitials(comment.author.name)}
                    </div>
                    <span className="text-xs font-semibold text-[#0F172A]">
                      {comment.author.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#94A3B8]">
                    {new Date(comment.createdAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-2 pl-8 text-xs leading-relaxed text-[#334155]">
                  {comment.content}
                </p>
              </div>
            ))
          )}
        </div>

        {/* New Comment Form */}
        <form
          onSubmit={handleAddComment}
          className="space-y-2 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 p-4"
        >
          {error && (
            <p className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1.5 text-xs font-medium text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment or update..."
              className="flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#1E293B] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Post
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}