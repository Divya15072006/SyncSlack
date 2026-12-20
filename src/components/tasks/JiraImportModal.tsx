"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  Loader2,
  Download,
  Upload,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Calendar,
} from "lucide-react";

type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";
type Priority = "LOW" | "MEDIUM" | "HIGH";

interface ProjectOption {
  id: string;
  name: string;
  workspace: {
    id: string;
    name: string;
  };
}

interface PreviewTask {
  externalKey: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate: string | null;
  selected: boolean;
}

interface JiraImportModalProps {
  projects: ProjectOption[];
  defaultProjectId?: string;
  creatorId: string;
  onClose: () => void;
  onImported: () => Promise<void> | void;
}

function mapCsvStatus(raw: string): TaskStatus {
  const s = raw.trim().toLowerCase();
  if (s.includes("done") || s.includes("complete") || s.includes("closed")) {
    return "COMPLETED";
  }
  if (s.includes("progress") || s.includes("review") || s.includes("doing")) {
    return "IN_PROGRESS";
  }
  return "TODO";
}

function mapCsvPriority(raw: string): Priority {
  const p = raw.trim().toLowerCase();
  if (p.includes("high") || p.includes("critical") || p.includes("highest")) {
    return "HIGH";
  }
  if (p.includes("low") || p.includes("trivial") || p.includes("lowest")) {
    return "LOW";
  }
  return "MEDIUM";
}

// Simple CSV parser that handles quoted values with commas and newlines
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(cell);
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) {
        rows.push(row);
      }
      row = [];
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== "")) {
    rows.push(row);
  }
  return rows;
}

function formatPreviewDate(isoDate: string | null) {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function JiraImportModal({
  projects,
  defaultProjectId,
  creatorId,
  onClose,
  onImported,
}: JiraImportModalProps) {
  const [activeTab, setActiveTab] = useState<"api" | "csv">("api");
  const [selectedProjectId, setSelectedProjectId] = useState(
    defaultProjectId || projects[0]?.id || ""
  );

  const [previewTasks, setPreviewTasks] = useState<PreviewTask[]>([]);
  const [loadingFetch, setLoadingFetch] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [resultMsg, setResultMsg] = useState("");

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  async function handleFetchFromJira() {
    setError("");
    setResultMsg("");
    setLoadingFetch(true);

    try {
      const res = await fetch("/api/integrations/jira/issues");
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not fetch issues from Jira API.");
        return;
      }

      const issues: Omit<PreviewTask, "selected">[] = data.issues || [];
      setPreviewTasks(issues.map((item) => ({ ...item, selected: true })));

      if (issues.length === 0) {
        setError("No issues found in your Jira project.");
      }
    } catch {
      setError("Network error while reaching /api/integrations/jira/issues.");
    } finally {
      setLoadingFetch(false);
    }
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    setResultMsg("");
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        const rows = parseCsvRows(text);
        if (rows.length < 2) {
          setError("CSV file appears empty or missing data rows.");
          return;
        }

        const headers = rows[0].map((h) => h.trim().toLowerCase());
        const findCol = (names: string[]) =>
          headers.findIndex((h) => names.some((n) => h.includes(n)));

        const keyIdx = findCol(["issue key", "key"]);
        const titleIdx = findCol(["summary", "title"]);
        const descIdx = findCol(["description"]);
        const statusIdx = findCol(["status"]);
        const priorityIdx = findCol(["priority"]);
        const dueIdx = findCol(["due date", "due"]);

        if (titleIdx === -1) {
          setError(
            'Could not find a "Summary" or "Title" column in this CSV file.'
          );
          return;
        }

        const parsed: PreviewTask[] = rows
          .slice(1)
          .map((cols) => {
            const title = (cols[titleIdx] || "").trim();
            if (!title) return null;

            const rawDue = dueIdx >= 0 ? (cols[dueIdx] || "").trim() : "";
            const parsedDate = rawDue ? new Date(rawDue) : null;

            return {
              externalKey:
                keyIdx >= 0 ? (cols[keyIdx] || "").trim() || null : null,
              title,
              description:
                descIdx >= 0 ? (cols[descIdx] || "").trim() || null : null,
              status:
                statusIdx >= 0 ? mapCsvStatus(cols[statusIdx] || "") : "TODO",
              priority:
                priorityIdx >= 0
                  ? mapCsvPriority(cols[priorityIdx] || "")
                  : "MEDIUM",
              dueDate:
                parsedDate && !Number.isNaN(parsedDate.getTime())
                  ? parsedDate.toISOString()
                  : null,
              selected: true,
            } as PreviewTask;
          })
          .filter((item): item is PreviewTask => item !== null);

        if (parsed.length === 0) {
          setError("No valid tasks found in the CSV.");
          return;
        }

        setPreviewTasks(parsed);
      } catch {
        setError("Could not parse CSV file.");
      }
    };
    reader.readAsText(file);
  }

  function toggleTask(index: number) {
    setPreviewTasks((prev) =>
      prev.map((t, i) => (i === index ? { ...t, selected: !t.selected } : t))
    );
  }

  function toggleSelectAll() {
    const allSelected = previewTasks.every((t) => t.selected);
    setPreviewTasks((prev) =>
      prev.map((t) => ({ ...t, selected: !allSelected }))
    );
  }

  async function handleImport() {
    const selected = previewTasks.filter((t) => t.selected);
    if (selected.length === 0) {
      setError("Select at least one task to import.");
      return;
    }
    if (!selectedProjectId) {
      setError("Please select a target project.");
      return;
    }

    setError("");
    setResultMsg("");
    setImporting(true);

    try {
      const res = await fetch("/api/integrations/jira/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          creatorId,
          tasks: selected.map((t) => ({
            externalKey: t.externalKey,
            title: t.title,
            description: t.description,
            status: t.status,
            priority: t.priority,
            dueDate: t.dueDate,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Import failed.");
        return;
      }

      setPreviewTasks([]);
      setResultMsg(
        `Imported ${data.imported} task${data.imported === 1 ? "" : "s"}${
          data.skipped ? ` (${data.skipped} skipped as duplicates)` : ""
        }. Closing...`
      );
      await onImported();

      closeTimerRef.current = setTimeout(() => {
        onClose();
      }, 1500);
    } catch {
      setError("Network error while importing tasks.");
    } finally {
      setImporting(false);
    }
  }

  const selectedCount = previewTasks.filter((t) => t.selected).length;
  const allSelected =
    previewTasks.length > 0 && selectedCount === previewTasks.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Import from Jira
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pull issues directly via Jira API or upload a CSV export as a fallback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Target Project */}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Target SyncSlack Project
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.workspace.name})
              </option>
            ))}
          </select>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab("api");
              setPreviewTasks([]);
              setError("");
              setResultMsg("");
            }}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition ${
              activeTab === "api"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Direct Jira API
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("csv");
              setPreviewTasks([]);
              setError("");
              setResultMsg("");
            }}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition ${
              activeTab === "csv"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Upload CSV (Fallback)
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "api" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Fetches issues using your configured Jira API credentials.
            </p>
            <button
              type="button"
              onClick={handleFetchFromJira}
              disabled={loadingFetch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              {loadingFetch ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Fetch Issues
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-800/40">
            <Upload className="h-5 w-5 text-slate-400" />
            <span className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              Click to select a Jira CSV export (.csv)
            </span>
            <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Reads Summary, Description, Status, Priority, Due date, and Issue key
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="hidden"
            />
          </label>
        )}

        {/* Error / Success Messages */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
            <span className="inline-flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </span>
            {activeTab === "api" && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("csv");
                  setPreviewTasks([]);
                  setError("");
                }}
                className="font-semibold underline hover:no-underline"
              >
                Switch to CSV Upload
              </button>
            )}
          </div>
        )}

        {resultMsg && (
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {resultMsg}
          </div>
        )}

        {/* Preview List */}
        {previewTasks.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {selectedCount} of {previewTasks.length} selected
              </span>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </button>
            </div>

            <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-800">
              {previewTasks.map((t, idx) => {
                const formattedDue = formatPreviewDate(t.dueDate);
                return (
                  <label
                    key={`${t.externalKey ?? "csv"}-${idx}`}
                    className="flex cursor-pointer items-start gap-2.5 rounded-md p-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <input
                      type="checkbox"
                      checked={t.selected}
                      onChange={() => toggleTask(idx)}
                      className="mt-0.5 accent-emerald-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {t.externalKey && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {t.externalKey}
                          </span>
                        )}
                        <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                          {t.title}
                        </span>
                      </div>

                      {t.description && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {t.description}
                        </p>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>{t.status}</span>
                        <span>•</span>
                        <span>{t.priority}</span>
                        {formattedDue && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-2.5 w-2.5" />
                              {formattedDue}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={importing || selectedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Import {selectedCount > 0 ? `${selectedCount} Task${selectedCount === 1 ? "" : "s"}` : "Tasks"}
          </button>
        </div>
      </div>
    </div>
  );
}