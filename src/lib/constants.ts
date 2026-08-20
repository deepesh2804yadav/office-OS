export const TRACKER_CATEGORIES = [
  "tracker",
  "cadence",
  "agency",
  "founder",
  "content",
  "documents",
  "support",
  "hiring",
  "admin",
  "reporting",
] as const;

export type TrackerCategory = (typeof TRACKER_CATEGORIES)[number];

export const ITEM_STATUSES = [
  "not_started",
  "in_progress",
  "blocked",
  "done",
] as const;

export const CONTENT_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "published",
] as const;

export const CANDIDATE_STAGES = [
  "applied",
  "screening",
  "interview",
  "offer",
  "onboarded",
] as const;

export const SUPPORT_CATEGORIES = ["product", "technical", "commercial"] as const;

export const ADMIN_ASSET_TYPES = [
  "subscription",
  "tool_access",
  "vendor",
] as const;

export const ACTION_SOURCES = ["meeting", "manual", "agency"] as const;

export const ROLES = ["founder", "intern", "operator"] as const;

export const NAMING_CONVENTION =
  /^[A-Z]{2,12}_[A-Za-z0-9-]+_v\d+(?:\.[A-Za-z0-9]+)?$/;

export const STALE_MS = 48 * 60 * 60 * 1000;

export const ONBOARDING_TEMPLATE = [
  { key: "laptop", label: "Hardware / laptop assigned" },
  { key: "accounts", label: "Core tool accounts provisioned" },
  { key: "handbook", label: "Handbook + principles shared" },
  { key: "intro", label: "Intro meetings scheduled" },
  { key: "30day", label: "30-day goals written" },
  { key: "buddy", label: "Onboarding buddy assigned" },
];

export const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tracker", label: "Master tracker" },
  { href: "/meetings", label: "Internal cadence" },
  { href: "/agencies", label: "Agencies" },
  { href: "/founder", label: "Founder support" },
  { href: "/content", label: "Content" },
  { href: "/documents", label: "Documents" },
  { href: "/support", label: "Support" },
  { href: "/hiring", label: "Hiring" },
  { href: "/admin", label: "Admin" },
  { href: "/reports", label: "Reporting" },
] as const;
