// src/app/api/integrations/jira/issues/route.ts
import { NextResponse } from "next/server";
import { fetchJiraIssues } from "@/lib/jira";

export async function GET() {
  const baseUrl = process.env.JIRA_BASE_URL;
  const email = process.env.JIRA_EMAIL;
  const apiToken = process.env.JIRA_API_TOKEN;
  const projectKey = process.env.JIRA_PROJECT_KEY;

  if (!baseUrl || !email || !apiToken || !projectKey) {
    return NextResponse.json(
      { error: "Missing Jira environment variables in .env" },
      { status: 400 }
    );
  }

  try {
    const issues = await fetchJiraIssues({
      baseUrl,
      email,
      apiToken,
      projectKey,
    });
    return NextResponse.json({ count: issues.length, issues });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Jira issues";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { baseUrl, email, apiToken, projectKey } = body;

    if (!baseUrl || !email || !apiToken || !projectKey) {
      return NextResponse.json(
        { error: "All four fields (baseUrl, email, apiToken, projectKey) are required." },
        { status: 400 }
      );
    }

    const issues = await fetchJiraIssues({
      baseUrl,
      email,
      apiToken,
      projectKey,
    });
    return NextResponse.json({ count: issues.length, issues });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Jira issues";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}