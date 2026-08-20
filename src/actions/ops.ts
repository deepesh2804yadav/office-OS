"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  clearSession,
  createSession,
  loginWithCredentials,
  requireUser,
} from "@/lib/auth";
import { NAMING_CONVENTION, ONBOARDING_TEMPLATE } from "@/lib/constants";
import { startOfWeek } from "@/lib/dates";
import {
  draftMeetingActionLog,
  extractMeetingActions,
  generateWeeklyReport,
  runAllJobs,
  runDailyJobs,
  runMonthlyJobs,
  runWeeklyJobs,
} from "@/lib/jobs";

function str(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}

function optDate(form: FormData, key: string) {
  const v = str(form, key);
  return v ? new Date(v) : null;
}

export async function loginAction(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const next = str(formData, "next") || "/dashboard";
  const user = await loginWithCredentials(email, password);
  if (!user) {
    redirect("/login?error=1");
  }
  await createSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function upsertTracker(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "id");
  const data = {
    title: str(formData, "title"),
    description: str(formData, "description") || null,
    owner: str(formData, "owner") || user.name,
    category: str(formData, "category") || "tracker",
    dueDate: optDate(formData, "dueDate"),
    status: str(formData, "status") || "not_started",
    lastUpdatedAt: new Date(),
    isStale: false,
  };
  if (id) {
    await prisma.trackerItem.update({ where: { id }, data });
  } else {
    await prisma.trackerItem.create({ data });
  }
  revalidatePath("/tracker");
  revalidatePath("/dashboard");
}

export async function deleteTracker(formData: FormData) {
  await requireUser();
  await prisma.trackerItem.delete({ where: { id: str(formData, "id") } });
  revalidatePath("/tracker");
  revalidatePath("/dashboard");
}

export async function saveMeeting(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "id");
  const payload = {
    title: str(formData, "title"),
    date: new Date(str(formData, "date") || Date.now()),
    attendees: str(formData, "attendees"),
    agenda: str(formData, "agenda") || null,
    notes: str(formData, "notes") || null,
    createdBy: user.id,
  };
  const meeting = id
    ? await prisma.meeting.update({ where: { id }, data: payload })
    : await prisma.meeting.create({ data: payload });

  if (payload.notes) {
    await extractMeetingActions(meeting.id);
  }
  await draftMeetingActionLog(meeting.id, user.id);
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  redirect(`/meetings/${meeting.id}`);
}

export async function confirmActionItem(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const confirmed = str(formData, "confirmed") === "true";
  await prisma.actionItem.update({
    where: { id },
    data: { confirmed, status: str(formData, "status") || undefined },
  });
  revalidatePath("/meetings");
}

export async function addActionItem(formData: FormData) {
  const user = await requireUser();
  await prisma.actionItem.create({
    data: {
      meetingId: str(formData, "meetingId") || null,
      description: str(formData, "description"),
      owner: str(formData, "owner") || user.name,
      dueDate: optDate(formData, "dueDate"),
      status: "not_started",
      source: str(formData, "source") || "manual",
      confirmed: true,
    },
  });
  revalidatePath("/meetings");
}

export async function upsertAgency(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const data = {
    name: str(formData, "name"),
    contactName: str(formData, "contactName"),
    contactEmail: str(formData, "contactEmail"),
    category: str(formData, "category"),
    owner: str(formData, "owner") || null,
  };
  const agency = id
    ? await prisma.agency.update({ where: { id }, data })
    : await prisma.agency.create({ data });
  revalidatePath("/agencies");
  redirect(`/agencies/${agency.id}`);
}

export async function toggleAgencyEscalation(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const agency = await prisma.agency.findUnique({ where: { id } });
  if (!agency) return;
  await prisma.agency.update({
    where: { id },
    data: { escalated: !agency.escalated },
  });
  revalidatePath(`/agencies/${id}`);
}

export async function logAgencyUpdate(formData: FormData) {
  await requireUser();
  const agencyId = str(formData, "agencyId");
  const weekOf = optDate(formData, "weekOf") || startOfWeek();
  weekOf.setHours(0, 0, 0, 0);
  await prisma.agencyUpdate.upsert({
    where: { agencyId_weekOf: { agencyId, weekOf } },
    create: {
      agencyId,
      weekOf,
      promised: str(formData, "promised"),
      delivered: str(formData, "delivered"),
      status: str(formData, "status") || "logged",
      notes: str(formData, "notes") || null,
    },
    update: {
      promised: str(formData, "promised"),
      delivered: str(formData, "delivered"),
      status: str(formData, "status") || "logged",
      notes: str(formData, "notes") || null,
    },
  });
  revalidatePath(`/agencies/${agencyId}`);
}

export async function upsertContent(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "id");
  const data = {
    title: str(formData, "title"),
    platform: str(formData, "platform"),
    scheduledDate: new Date(str(formData, "scheduledDate") || Date.now()),
    status: str(formData, "status") || "draft",
    owner: str(formData, "owner") || user.name,
    lastUpdatedAt: new Date(),
    isStale: false,
  };
  if (id) await prisma.contentItem.update({ where: { id }, data });
  else await prisma.contentItem.create({ data });
  revalidatePath("/content");
}

export async function upsertDocument(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "id");
  const name = str(formData, "name");
  const data = {
    name,
    category: str(formData, "category"),
    version: str(formData, "version") || "1",
    folderPath: str(formData, "folderPath"),
    lastModifiedBy: user.name,
    lastModifiedAt: new Date(),
    namingOk: NAMING_CONVENTION.test(name),
  };
  if (id) await prisma.document.update({ where: { id }, data });
  else await prisma.document.create({ data });
  revalidatePath("/documents");
}

export async function upsertTicket(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const data = {
    customerName: str(formData, "customerName"),
    contact: str(formData, "contact"),
    query: str(formData, "query"),
    category: str(formData, "category") || "product",
    status: str(formData, "status") || "open",
    routedTo: str(formData, "routedTo") || null,
  };
  if (id) await prisma.supportTicket.update({ where: { id }, data });
  else await prisma.supportTicket.create({ data });
  revalidatePath("/support");
}

export async function routeTicket(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const routedTo = str(formData, "routedTo");
  await prisma.supportTicket.update({
    where: { id },
    data: { routedTo, status: "routed", category: routedTo || "product" },
  });
  revalidatePath("/support");
}

export async function draftTicketReply(formData: FormData) {
  const user = await requireUser();
  await prisma.outboundDraft.create({
    data: {
      kind: "support_reply",
      subject: `Re: ${str(formData, "customerName")}`,
      body: str(formData, "body"),
      recipients: str(formData, "contact"),
      status: "pending_review",
      createdById: user.id,
      metadata: JSON.stringify({ ticketId: str(formData, "ticketId") }),
    },
  });
  revalidatePath("/support");
  revalidatePath("/dashboard");
}

export async function upsertCandidate(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const stage = str(formData, "stage") || "applied";
  const data = {
    name: str(formData, "name"),
    role: str(formData, "role"),
    stage,
    cvLink: str(formData, "cvLink") || null,
    lastContactDate: optDate(formData, "lastContactDate") || new Date(),
    isStale: false,
  };
  const candidate = id
    ? await prisma.candidate.update({ where: { id }, data })
    : await prisma.candidate.create({ data });

  if (stage === "onboarded") {
    const existing = await prisma.onboardingChecklist.findFirst({
      where: { candidateId: candidate.id },
    });
    if (!existing) {
      await prisma.onboardingChecklist.create({
        data: {
          candidateId: candidate.id,
          items: JSON.stringify(ONBOARDING_TEMPLATE.map((i) => ({ ...i, done: false }))),
        },
      });
    }
  }
  revalidatePath("/hiring");
}

export async function touchCandidate(formData: FormData) {
  await requireUser();
  await prisma.candidate.update({
    where: { id: str(formData, "id") },
    data: { lastContactDate: new Date(), isStale: false },
  });
  revalidatePath("/hiring");
}

export async function toggleChecklistItem(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const key = str(formData, "key");
  const list = await prisma.onboardingChecklist.findUnique({ where: { id } });
  if (!list) return;
  const items = JSON.parse(list.items) as Array<{ key: string; done: boolean }>;
  const next = items.map((i) => (i.key === key ? { ...i, done: !i.done } : i));
  await prisma.onboardingChecklist.update({
    where: { id },
    data: { items: JSON.stringify(next) },
  });
  revalidatePath("/hiring");
}

export async function upsertAsset(formData: FormData) {
  const user = await requireUser();
  const id = str(formData, "id");
  const data = {
    type: str(formData, "type") || "subscription",
    name: str(formData, "name"),
    owner: str(formData, "owner") || user.name,
    renewalDate: optDate(formData, "renewalDate"),
    status: str(formData, "status") || "active",
    notes: str(formData, "notes") || null,
  };
  if (id) await prisma.adminAsset.update({ where: { id }, data });
  else await prisma.adminAsset.create({ data });
  revalidatePath("/admin");
}

export async function reviewOutbound(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const decision = str(formData, "decision");
  const draft = await prisma.outboundDraft.findUnique({ where: { id } });
  if (!draft) return;

  if (decision === "discard") {
    await prisma.outboundDraft.update({
      where: { id },
      data: { status: "discarded", reviewedAt: new Date() },
    });
  } else if (decision === "approve") {
    let status = "approved";
    if (draft.kind === "slack_alert" && process.env.SLACK_WEBHOOK_URL) {
      try {
        await fetch(process.env.SLACK_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: `*${draft.subject}*\n${draft.body}` }),
        });
        status = "sent";
      } catch {
        status = "approved";
      }
    } else {
      status = "approved";
    }
    await prisma.outboundDraft.update({
      where: { id },
      data: { status, reviewedAt: new Date() },
    });
  }
  revalidatePath("/dashboard");
}

export async function saveReportEdits(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const status = str(formData, "status");
  await prisma.weeklyReport.update({
    where: { id },
    data: {
      editedBody: str(formData, "editedBody") || null,
      status,
      markedSentAt: status === "sent" ? new Date() : null,
    },
  });
  revalidatePath("/reports");
}

export async function createCalendarEvent(formData: FormData) {
  await requireUser();
  await prisma.calendarEvent.create({
    data: {
      title: str(formData, "title"),
      startAt: new Date(str(formData, "startAt")),
      endAt: new Date(str(formData, "endAt") || str(formData, "startAt")),
      location: str(formData, "location") || null,
      source: process.env.GOOGLE_CLIENT_ID ? "google-pending" : "local",
    },
  });
  revalidatePath("/founder");
}

export async function labelInbox(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const label = str(formData, "label");
  const msg = await prisma.inboxMessage.findUnique({ where: { id } });
  if (!msg) return;
  const labels = new Set<string>(JSON.parse(msg.labels || "[]"));
  if (labels.has(label)) labels.delete(label);
  else labels.add(label);
  await prisma.inboxMessage.update({
    where: { id },
    data: { labels: JSON.stringify([...labels]) },
  });
  revalidatePath("/founder");
}

export async function draftInboxReply(formData: FormData) {
  const user = await requireUser();
  await prisma.outboundDraft.create({
    data: {
      kind: "gmail_reply",
      subject: str(formData, "subject"),
      body: str(formData, "body"),
      recipients: str(formData, "recipients"),
      status: "pending_review",
      createdById: user.id,
      metadata: JSON.stringify({ messageId: str(formData, "messageId") }),
    },
  });
  revalidatePath("/founder");
  revalidatePath("/dashboard");
}

export async function generatePrepPack() {
  const user = await requireUser();
  const stale = await prisma.trackerItem.findMany({
    where: { OR: [{ isStale: true }, { status: "blocked" }] },
  });
  const open = await prisma.trackerItem.findMany({
    where: { status: { not: "done" } },
  });
  const meetings = await prisma.meeting.findMany({
    where: { date: { gte: new Date() } },
    orderBy: { date: "asc" },
    take: 5,
  });
  const body = [
    `# Prep pack — ${new Date().toISOString().slice(0, 10)}`,
    "",
    "Human reviews and decides. OpsPilot only assembled this.",
    "",
    "## Needs attention (stale / blocked)",
    ...stale.map((i) => `- ${i.title} (${i.owner}, ${i.status})`),
    "",
    "## Open tracker",
    ...open.map((i) => `- [${i.category}] ${i.title} — ${i.owner}`),
    "",
    "## Upcoming agendas",
    ...meetings.map(
      (m) => `### ${m.title}\n${m.agenda || "(no agenda yet)"}`,
    ),
  ].join("\n");

  const pack = await prisma.prepPack.create({
    data: {
      title: `Prep pack ${new Date().toISOString().slice(0, 10)}`,
      body,
      createdById: user.id,
    },
  });
  revalidatePath("/founder");
}

export async function markNotificationRead(formData: FormData) {
  await requireUser();
  await prisma.notification.update({
    where: { id: str(formData, "id") },
    data: { read: true },
  });
  revalidatePath("/dashboard");
}

export async function triggerJobs(formData: FormData) {
  await requireUser();
  const kind = str(formData, "kind");
  if (kind === "daily") await runDailyJobs();
  else if (kind === "weekly") await runWeeklyJobs();
  else if (kind === "monthly") await runMonthlyJobs();
  else if (kind === "report") await generateWeeklyReport();
  else await runAllJobs();
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}
