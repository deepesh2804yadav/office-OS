import { STALE_MS } from "./constants";

export function computeIsStale(lastUpdatedAt: Date, status: string): boolean {
  if (status === "done" || status === "published" || status === "onboarded") {
    return false;
  }
  return Date.now() - lastUpdatedAt.getTime() > STALE_MS;
}

export type ExtractedAction = {
  description: string;
  owner: string;
};

const ACTION_LINE =
  /^(?:[-*•]|\d+[.)])\s*(?:\[[ xX]\]\s*)?(?:(?:ACTION|TODO|AI|FOLLOW[- ]?UP)[:\s]+)?(.+)$/i;
const BARE_ACTION = /^(?:ACTION|TODO|AI|FOLLOW[- ]?UP)[:\s]+(.+)$/i;
const OWNER_TAG = /@([A-Za-z][\w.-]*)|owner[:\s]+([A-Za-z][\w .-]+)/i;

export function extractActionItems(
  notes: string,
  fallbackOwner = "Unassigned",
): ExtractedAction[] {
  const seen = new Set<string>();
  const items: ExtractedAction[] = [];

  for (const raw of notes.split(/\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(ACTION_LINE) || line.match(BARE_ACTION);
    if (!match) continue;
    let description = match[1].trim();
    if (!description) continue;

    let owner = fallbackOwner;
    const ownerMatch = description.match(OWNER_TAG);
    if (ownerMatch) {
      owner = (ownerMatch[1] || ownerMatch[2] || owner).trim();
      description = description.replace(ownerMatch[0], "").replace(/\s{2,}/g, " ").trim();
    }

    const key = `${owner}|${description.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ description, owner });
  }

  return items;
}

export type ReportBucket = {
  id: string;
  title: string;
  owner?: string;
  reason: string;
  href?: string;
};

export function summarizeMonthly(reports: Array<{
  weekOf: Date;
  closedItems: string;
  stuckItems: string;
  needsDecision: string;
}>): string {
  const moved: string[] = [];
  const stuck: string[] = [];
  const decisions: string[] = [];

  for (const r of reports) {
    const closed = safeParse(r.closedItems);
    const stuckItems = safeParse(r.stuckItems);
    const needs = safeParse(r.needsDecision);
    for (const item of closed) moved.push(`• ${item.title}`);
    for (const item of stuckItems) stuck.push(`• ${item.title} (${item.reason})`);
    for (const item of needs) decisions.push(`• ${item.title} (${item.reason})`);
  }

  return [
    `Monthly roll-up (${reports.length} weekly reports)`,
    "",
    "What moved",
    moved.length ? unique(moved).join("\n") : "• Nothing closed in this window.",
    "",
    "What didn't",
    stuck.length ? unique(stuck).join("\n") : "• No stuck items recorded.",
    "",
    "Still needing a decision",
    decisions.length ? unique(decisions).join("\n") : "• No open decisions.",
    "",
    "This summary is an internal draft. Review before circulating.",
  ].join("\n");
}

function safeParse(raw: string): ReportBucket[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function unique(items: string[]): string[] {
  return [...new Set(items)];
}
