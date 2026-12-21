"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

export interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  role: string;
  _count: {
    members: number;
    projects: number;
  };
}

interface WorkspacesResponse {
  workspaces: WorkspaceItem[];
}

export function useWorkspaces() {
  const { data, error, isLoading, mutate } = useSWR<WorkspacesResponse>(
    "/api/workspaces",
    fetcher,
    {
      revalidateOnFocus: true,
      dedupingInterval: 10000, // 10s: avoids duplicate network calls when switching pages
    }
  );

  return {
    workspaces: data?.workspaces ?? [],
    isLoading,
    isError: error,
    mutateWorkspaces: mutate,
  };
}