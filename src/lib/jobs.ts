import { prisma } from "./prisma";
import { computeIsStale, extractActionItems, summarizeMonthly, type ReportBucket } from "./automation";
import { startOfMonth, startOfWeek, addDays } from "./dates";
import { NAMING_CONVENTION } from "./constants";

const followupDays = () =>
  Number(process.env.CANDIDATE_FOLLOWUP_DAYS || "5") || 5;

async function notify(kind: string, title: string, body: string, href?: string) {
  const founder = await prisma.user.findFirst({ where: { role: "founder" } });
  await prisma.notification.create({
    data: {
      userId: founder?.id,
      kind,
      title,
      body,
      href,
    },
  });
}

export async function scanTrackerStale() {
  const items = await prisma.trackerItem.findMany({
    where: { status: { not: "done" } },
  });
  let flagged = 0;
  for (const item of items) {
    const stale = computeIsStale(item.lastUpdatedAt, item.status);
    if (item.isStale !== stale) {
      await prisma.trackerItem.update({
        where: { id: item.id },
        data: { isStale: stale },
      });
    }
    if (stale) flagged += 1;
  }

  if (flagged > 0) {
    await notify(
      "stale_tracker",
      `${flagged} tracker item${flagged === 1 ? "" : "s"} need attention`,
      "No update in 48h+. Review on the dashboard — nothing was sent externally.",
      "/dashboard",
    );
    await maybeSlackDraft(
      `${flagged} stale tracker items`,
      `${flagged} open tracker items have had no update in 48h. Internal flag only.`,
    );
  }

  return { flagged };
}

export async function scanContentAndCandidates() {
  const now = Date.now();
  const followMs = followupDays() * 24 * 60 * 60 * 1000;
  let contentFlagged = 0;
  let candidateFlagged = 0;

  const content = await prisma.contentItem.findMany({
    where: { status: { notIn: ["published"] } },
  });
  for (const item of content) {
    const stalledApproval =
      item.status === "pending_approval" &&
      now - item.lastUpdatedAt.getTime() > 48 * 60 * 60 * 1000;
    const stale = stalledApproval || computeIsStale(item.lastUpdatedAt, item.status);
    if (item.isStale !== stale) {
      await prisma.contentItem.update({
        where: { id: item.id },
        data: { isStale: stale },
      });
    }
    if (stale) contentFlagged += 1;
  }

  const candidates = await prisma.candidate.findMany({
    where: { stage: { notIn: ["onboarded"] } },
  });
  for (const c of candidates) {
    const last = c.lastContactDate ?? c.createdAt;
    const stale = now - last.getTime() > followMs;
    if (c.isStale !== stale) {
      await prisma.candidate.update({
        where: { id: c.id },
        data: { isStale: stale },
      });
    }
    if (stale) candidateFlagged += 1;
  }

  if (contentFlagged || candidateFlagged) {
    await notify(
      "stale_modules",
      "Stalled content / hiring items",
      `${contentFlagged} content item(s) and ${candidateFlagged} candidate(s) are past the follow-up window.`,
      "/dashboard",
    );
  }

  return { contentFlagged, candidateFlagged };
}

export async function scanDocumentNaming() {
  const docs = await prisma.document.findMany();
  let flagged = 0;
  for (const doc of docs) {
    const ok = NAMING_CONVENTION.test(doc.name);
    if (doc.namingOk !== ok) {
      await prisma.document.update({
        where: { id: doc.id },
        data: { namingOk: ok },
      });
    }
    if (!ok) flagged += 1;
  }
  return { flagged };
}

export async function generateWeeklyReport(week = startOfWeek()) {
  const weekEnd = addDays(week, 7);
  const closed: ReportBucket[] = [];
  const stuck: ReportBucket[] = [];
  const needs: ReportBucket[] = [];

  const tracker = await prisma.trackerItem.findMany();
  for (const item of tracker) {
    if (item.status === "done" && item.lastUpdatedAt >= week) {
      closed.push({
        id: item.id,
        title: item.title,
        owner: item.owner,
        reason: "Closed this week",
        href: `/tracker/${item.id}`,
      });
    }
    if (item.status === "blocked" || item.isStale || computeIsStale(item.lastUpdatedAt, item.status)) {
      stuck.push({
        id: item.id,
        title: item.title,
        owner: item.owner,
        reason: item.status === "blocked" ? "Blocked" : "Stale (48h+)",
        href: `/tracker/${item.id}`,
      });
    }
    if (item.status === "blocked") {
      needs.push({
        id: item.id,
        title: item.title,
        owner: item.owner,
        reason: "Blocked — needs a decision",
        href: `/tracker/${item.id}`,
      });
    }
  }

  const agencies = await prisma.agency.findMany({ include: { updates: true } });
  for (const agency of agencies) {
    const thisWeek = agency.updates.find((u) => u.weekOf.getTime() === week.getTime());
    if (agency.escalated) {
      needs.push({
        id: agency.id,
        title: `${agency.name} escalation`,
        reason: "Internal escalation flag (no partner-facing message sent)",
        href: `/agencies/${agency.id}`,
      });
    }
    if (thisWeek && thisWeek.status === "missed") {
      stuck.push({
        id: thisWeek.id,
        title: `${agency.name}: promised vs delivered`,
        reason: "Weekly log marked missed",
        href: `/agencies/${agency.id}`,
      });
    }
  }

  const content = await prisma.contentItem.findMany();
  for (const item of content) {
    if (item.status === "published" && item.lastUpdatedAt >= week) {
      closed.push({
        id: item.id,
        title: item.title,
        owner: item.owner,
        reason: `Published on ${item.platform}`,
        href: `/content/${item.id}`,
      });
    }
    if (item.status === "pending_approval" && (item.isStale || computeIsStale(item.lastUpdatedAt, item.status))) {
      needs.push({
        id: item.id,
        title: item.title,
        owner: item.owner,
        reason: "Pending approval 48h+",
        href: `/content/${item.id}`,
      });
    }
  }

  const report = await prisma.weeklyReport.upsert({
    where: { weekOf: week },
    create: {
      weekOf: week,
      closedItems: JSON.stringify(closed),
      stuckItems: JSON.stringify(stuck),
      needsDecision: JSON.stringify(needs),
      generatedAt: new Date(),
      status: "draft",
    },
    update: {
      closedItems: JSON.stringify(closed),
      stuckItems: JSON.stringify(stuck),
      needsDecision: JSON.stringify(needs),
      generatedAt: new Date(),
    },
  });

  await notify(
    "weekly_report",
    "Weekly one-pager is ready for review",
    `Week of ${week.toISOString().slice(0, 10)} — draft held for founder edit before it can be marked sent.`,
    `/reports/${report.id}`,
  );

  void weekEnd;
  return report;
}

export async function promptAgencyWeeklyLogs(week = startOfWeek()) {
  const agencies = await prisma.agency.findMany({ include: { updates: true } });
  let prompted = 0;
  for (const agency of agencies) {
    const has = agency.updates.some((u) => u.weekOf.getTime() === week.getTime());
    if (!has) {
      prompted += 1;
      await notify(
        "agency_prompt",
        `Log weekly status: ${agency.name}`,
        `${agency.owner || "Owner"} — no promised-vs-delivered log for this week yet. Internal prompt only.`,
        `/agencies/${agency.id}`,
      );
    }
  }
  return { prompted };
}

export async function generateMonthlySummary(month = startOfMonth()) {
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  const reports = await prisma.weeklyReport.findMany({
    where: { weekOf: { gte: month, lt: next } },
    orderBy: { weekOf: "asc" },
  });
  const lastFour = reports.slice(-4);
  const body = summarizeMonthly(lastFour);
  const summary = await prisma.monthlySummary.upsert({
    where: { monthOf: month },
    create: { monthOf: month, body, generatedAt: new Date(), status: "draft" },
    update: { body, generatedAt: new Date() },
  });
  await notify(
    "monthly_summary",
    "Monthly roll-up drafted",
    "Last weekly reports compiled. Review internally before sharing.",
    "/reports",
  );
  return summary;
}

export async function extractMeetingActions(meetingId: string) {
  const meeting = await prisma.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting?.notes) return [];
  const extracted = extractActionItems(meeting.notes);
  const created = [];
  for (const item of extracted) {
    const existing = await prisma.actionItem.findFirst({
      where: {
        meetingId,
        description: item.description,
        owner: item.owner,
      },
    });
    if (existing) continue;
    created.push(
      await prisma.actionItem.create({
        data: {
          meetingId,
          description: item.description,
          owner: item.owner,
          source: "meeting",
          status: "not_started",
          confirmed: false,
        },
      }),
    );
  }
  return created;
}

export async function draftMeetingActionLog(meetingId: string, createdById?: string) {
  const meeting = await prisma.meeting.findUnique({
    where: { id: meetingId },
    include: { actionItems: true },
  });
  if (!meeting) return null;
  const body = [
    `Action log: ${meeting.title}`,
    `Date: ${meeting.date.toISOString()}`,
    "",
    "Actions",
    ...meeting.actionItems.map(
      (a) => `• [${a.confirmed ? "confirmed" : "draft"}] ${a.description} — ${a.owner} (${a.status})`,
    ),
    "",
    "This is an internal draft. Approve before sending to attendees.",
  ].join("\n");

  return prisma.outboundDraft.create({
    data: {
      kind: "meeting_action_log",
      subject: `Action log — ${meeting.title}`,
      body,
      recipients: meeting.attendees,
      status: "pending_review",
      createdById,
      metadata: JSON.stringify({ meetingId }),
    },
  });
}

async function maybeSlackDraft(subject: string, body: string) {
  await prisma.outboundDraft.create({
    data: {
      kind: "slack_alert",
      subject,
      body: `${body}\n\nWebhook will only fire after you click Approve / send.`,
      recipients: "internal-slack",
      status: "pending_review",
      metadata: JSON.stringify({ channel: "ops-alerts" }),
    },
  });
}

export async function runDailyJobs() {
  const tracker = await scanTrackerStale();
  const stalled = await scanContentAndCandidates();
  const docs = await scanDocumentNaming();
  return { tracker, stalled, docs };
}

export async function runWeeklyJobs() {
  const report = await generateWeeklyReport();
  const agencies = await promptAgencyWeeklyLogs();
  return { reportId: report.id, agencies };
}

export async function runMonthlyJobs() {
  const summary = await generateMonthlySummary();
  return { summaryId: summary.id };
}

export async function runAllJobs() {
  const daily = await runDailyJobs();
  const weekly = await runWeeklyJobs();
  const monthly = await runMonthlyJobs();
  return { daily, weekly, monthly };
}
