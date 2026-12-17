import Link from "next/link";
import { FolderKanban, MessageSquare, CheckCircle2, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
              SS
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              SyncSlack
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
          Unified Project Management & Team Communication
        </span>

        <h1 className="mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Organize projects, track tasks, and discuss work in one calm workspace.
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          SyncSlack brings Kanban task boards and team channels together so student teams and developers never lose updates across scattered tools.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Create Free Account
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/workspaces"
            className="rounded-md border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Open Workspace Preview
          </Link>
        </div>

        {/* Core Pillars */}
        <div className="mt-16 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <FolderKanban className="h-5 w-5 text-slate-700" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Structured Workspaces
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Group projects, assign team roles, and keep every deliverable clearly owned.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <CheckCircle2 className="h-5 w-5 text-slate-700" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Visual Kanban Boards
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Move tasks across To Do, In Progress, and Completed without losing context.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <MessageSquare className="h-5 w-5 text-slate-700" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              Focused Team Channels
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Keep task discussions and channel updates right next to your active work.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}