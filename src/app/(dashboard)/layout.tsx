import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0d1016]">
      <Suspense
        fallback={
          <aside className="h-screen w-64 border-r border-zinc-800 bg-[#12151C]" />
        }
      >
        <Sidebar />
      </Suspense>
      <div className="flex flex-1 flex-col">
        <Topbar userName={session.user.name} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}