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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-lg border border-slate-200 bg-white shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2 pr-4">
            <MessageSquare className="h-4 w-4 shrink-0 text-slate-500" />
            <h2 className="line-clamp-1 text-sm font-semibold text-slate-900">
              {taskTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Comments Thread */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading discussion...
            </div>
          ) : comments.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No comments yet. Start the discussion below!
            </p>
          ) : (
            comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-md border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {comment.author.name}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(comment.createdAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {comment.content}
                </p>
              </div>
            ))
          )}
        </div>

        {/* New Comment Form */}
        <form
          onSubmit={handleAddComment}
          className="border-t border-slate-200 p-4 space-y-2"
        >
          {error && (
            <p className="text-xs font-medium text-red-600">{error}</p>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment or update..."
              className="flex-1 rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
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