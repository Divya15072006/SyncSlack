// src/lib/jira.ts

export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
}

export interface MappedJiraTask {
  externalKey: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string | null;
}

function mapStatus(statusName: string): "TODO" | "IN_PROGRESS" | "COMPLETED" {
  const s = statusName.toLowerCase();
  if (s.includes("done") || s.includes("complete") || s.includes("closed")) {
    return "COMPLETED";
  }
  if (s.includes("progress") || s.includes("review")) {
    return "IN_PROGRESS";
  }
  return "TODO";
}

function mapPriority(priorityName?: string): "LOW" | "MEDIUM" | "HIGH" {
  if (!priorityName) return "MEDIUM";
  const p = priorityName.toLowerCase();
  if (p.includes("highest") || p.includes("high") || p.includes("critical")) {
    return "HIGH";
  }
  if (p.includes("lowest") || p.includes("low")) {
    return "LOW";
  }
  return "MEDIUM";
}

// Jira Cloud v3 returns descriptions in Atlassian Document Format (ADF)
function extractPlainText(adf: unknown): string | null {
  if (!adf || typeof adf !== "object") return null;
  const doc = adf as { content?: Array<{ content?: Array<{ text?: string }> }> };
  if (!Array.isArray(doc.content)) return null;

  const lines: string[] = [];
  for (const block of doc.content) {
    if (!Array.isArray(block.content)) continue;
    const text = block.content
      .map((node) => node.text ?? "")
      .join("")
      .trim();
    if (text) lines.push(text);
  }
  return lines.length > 0 ? lines.join("\n") : null;
}

export async function fetchJiraIssues(
  config: JiraConfig
): Promise<MappedJiraTask[]> {
  const cleanBaseUrl = config.baseUrl.replace(/\/+$/, "");
  const authHeader = Buffer.from(
    `${config.email}:${config.apiToken}`
  ).toString("base64");

  const jql = `project = "${config.projectKey}" ORDER BY created DESC`;
  const url = `${cleanBaseUrl}/rest/api/3/search/jql?jql=${encodeURIComponent(
    jql
  )}&fields=summary,description,status,priority,duedate&maxResults=100`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Basic ${authHeader}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Jira API error (${res.status}): ${errorText}`);
  }

  const data = await res.json();
  const issues = Array.isArray(data.issues) ? data.issues : [];

  return issues.map((issue: {
    key: string;
    fields: {
      summary: string;
      description?: unknown;
      status?: { name?: string };
      priority?: { name?: string };
      duedate?: string | null;
    };
  }) => ({
    externalKey: issue.key,
    title: issue.fields.summary,
    description: extractPlainText(issue.fields.description),
    status: mapStatus(issue.fields.status?.name ?? ""),
    priority: mapPriority(issue.fields.priority?.name),
    dueDate: issue.fields.duedate ?? null,
  }));
}