import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NAMING_CONVENTION } from "../src/lib/constants";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("opspilot", 10);
  await prisma.outboundDraft.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.prepPack.deleteMany();
  await prisma.onboardingChecklist.deleteMany();
  await prisma.actionItem.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.agencyUpdate.deleteMany();
  await prisma.agency.deleteMany();
  await prisma.contentItem.deleteMany();
  await prisma.document.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.adminAsset.deleteMany();
  await prisma.weeklyReport.deleteMany();
  await prisma.monthlySummary.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.inboxMessage.deleteMany();
  await prisma.cannedResponse.deleteMany();
  await prisma.trackerItem.deleteMany();
  await prisma.user.deleteMany();

  const founder = await prisma.user.create({
    data: {
      email: "founder@opspilot.local",
      name: "Avery Founder",
      passwordHash,
      role: "founder",
    },
  });
  const intern = await prisma.user.create({
    data: {
      email: "intern@opspilot.local",
      name: "Jordan Intern",
      passwordHash,
      role: "intern",
    },
  });

  const now = new Date();
  const hours = (h: number) => new Date(now.getTime() - h * 3600 * 1000);
  const days = (d: number) => new Date(now.getTime() - d * 86400000);
  const future = (d: number) => new Date(now.getTime() + d * 86400000);

  await prisma.trackerItem.createMany({
    data: [
      {
        title: "Confirm Q3 hiring plan with leads",
        description: "Need a yes/no on two roles before agencies are briefed internally.",
        owner: "Avery Founder",
        category: "hiring",
        dueDate: future(3),
        status: "blocked",
        lastUpdatedAt: hours(60),
        isStale: true,
      },
      {
        title: "Chase design agency weekly log",
        description: "Promised vs delivered still empty for this week.",
        owner: "Jordan Intern",
        category: "agency",
        dueDate: future(1),
        status: "in_progress",
        lastUpdatedAt: hours(6),
        isStale: false,
      },
      {
        title: "Prep pack for Thursday senior review",
        description: "Pull stale flags + open tracker into one doc.",
        owner: "Jordan Intern",
        category: "founder",
        dueDate: future(2),
        status: "in_progress",
        lastUpdatedAt: hours(2),
        isStale: false,
      },
      {
        title: "Archive completed onboarding tickets",
        description: "Tier-1 tickets that were walked through last week.",
        owner: "Jordan Intern",
        category: "support",
        dueDate: days(1),
        status: "done",
        lastUpdatedAt: hours(12),
        isStale: false,
      },
      {
        title: "Content calendar: pending founder approval",
        description: "Two LinkedIn posts waiting 48h+.",
        owner: "Sam Content",
        category: "content",
        dueDate: now,
        status: "blocked",
        lastUpdatedAt: hours(72),
        isStale: true,
      },
    ],
  });

  const meeting = await prisma.meeting.create({
    data: {
      title: "Weekly operating review",
      date: future(0.2),
      attendees: "Avery Founder, Jordan Intern, Sam Content",
      agenda: "1. Stale items\n2. Agency gaps\n3. Hiring pipeline\n4. Decisions needed",
      notes:
        "Discussed agency lag.\nACTION: Send internal escalation note to Avery @Jordan\nTODO: Confirm interview slots for Maya @Avery\n- Follow up: naming convention on board deck",
      createdBy: intern.id,
    },
  });

  await prisma.actionItem.createMany({
    data: [
      {
        meetingId: meeting.id,
        description: "Circulate action log after this review",
        owner: "Jordan Intern",
        dueDate: future(1),
        status: "in_progress",
        source: "meeting",
        confirmed: true,
      },
      {
        meetingId: meeting.id,
        description: "Decide on second AE role",
        owner: "Avery Founder",
        dueDate: future(4),
        status: "blocked",
        source: "meeting",
        confirmed: false,
      },
    ],
  });

  const north = await prisma.agency.create({
    data: {
      name: "Northstar Design",
      contactName: "Priya Shah",
      contactEmail: "priya@northstar.example",
      category: "brand",
      owner: "Jordan Intern",
      escalated: true,
    },
  });
  const beacon = await prisma.agency.create({
    data: {
      name: "Beacon Growth",
      contactName: "Luis Ortega",
      contactEmail: "luis@beacon.example",
      category: "performance",
      owner: "Jordan Intern",
      escalated: false,
    },
  });

  const week = startOfWeek(now);
  await prisma.agencyUpdate.create({
    data: {
      agencyId: beacon.id,
      weekOf: week,
      promised: "Creative variants for paid social",
      delivered: "3 of 6 variants",
      status: "partial",
      notes: "Internal log only — do not chase the partner from this screen.",
    },
  });
  await prisma.agencyUpdate.create({
    data: {
      agencyId: north.id,
      weekOf: new Date(week.getTime() - 7 * 86400000),
      promised: "Homepage hero refresh",
      delivered: "Not delivered",
      status: "missed",
      notes: "Escalate internally if still dark this week.",
    },
  });

  await prisma.contentItem.createMany({
    data: [
      {
        title: "Founder LinkedIn: ops lesson",
        platform: "linkedin",
        scheduledDate: future(1),
        status: "pending_approval",
        owner: "Sam Content",
        isStale: true,
        lastUpdatedAt: hours(70),
      },
      {
        title: "Product launch teaser",
        platform: "instagram",
        scheduledDate: future(5),
        status: "draft",
        owner: "Sam Content",
        isStale: false,
        lastUpdatedAt: hours(8),
      },
      {
        title: "Customer story clip",
        platform: "x",
        scheduledDate: days(2),
        status: "published",
        owner: "Sam Content",
        isStale: false,
        lastUpdatedAt: hours(20),
      },
    ],
  });

  const docs = [
    {
      name: "LEGAL_vendor-msa_v2.pdf",
      category: "legal",
      version: "2",
      folderPath: "https://drive.example/legal",
      lastModifiedBy: intern.name,
      lastModifiedAt: hours(10),
    },
    {
      name: "messy board deck FINAL(2).pptx",
      category: "governance",
      version: "unknown",
      folderPath: "https://drive.example/board",
      lastModifiedBy: founder.name,
      lastModifiedAt: hours(30),
    },
    {
      name: "HIRING_ae-scorecard_v1.md",
      category: "hiring",
      version: "1",
      folderPath: "https://notion.example/hiring",
      lastModifiedBy: intern.name,
      lastModifiedAt: hours(4),
    },
  ];
  for (const doc of docs) {
    await prisma.document.create({
      data: { ...doc, namingOk: NAMING_CONVENTION.test(doc.name) },
    });
  }

  await prisma.supportTicket.createMany({
    data: [
      {
        customerName: "River Clinics",
        contact: "ops@river.example",
        query: "Need a walkthrough of the onboarding checklist for two new seats.",
        category: "product",
        status: "open",
        routedTo: null,
      },
      {
        customerName: "Kite Logistics",
        contact: "it@kite.example",
        query: "SSO login loop on staging.",
        category: "technical",
        status: "routed",
        routedTo: "technical",
      },
      {
        customerName: "Harbor Co",
        contact: "finance@harbor.example",
        query: "Question on commercial terms — intern should route, not commit.",
        category: "commercial",
        status: "routed",
        routedTo: "commercial",
      },
    ],
  });

  const maya = await prisma.candidate.create({
    data: {
      name: "Maya Chen",
      role: "Account Executive",
      stage: "interview",
      cvLink: "https://drive.example/maya-cv",
      lastContactDate: days(8),
      isStale: true,
    },
  });
  await prisma.candidate.createMany({
    data: [
      {
        name: "Noah Patel",
        role: "Founder's Associate",
        stage: "screening",
        cvLink: "https://drive.example/noah-cv",
        lastContactDate: days(1),
        isStale: false,
      },
      {
        name: "Riley Brooks",
        role: "Account Executive",
        stage: "applied",
        lastContactDate: days(2),
        isStale: false,
      },
      {
        name: "Eden Cole",
        role: "Customer Success",
        stage: "offer",
        lastContactDate: days(1),
        isStale: false,
      },
    ],
  });
  await prisma.onboardingChecklist.create({
    data: {
      candidateId: maya.id,
      items: JSON.stringify([
        { key: "laptop", label: "Hardware / laptop assigned", done: false },
        { key: "accounts", label: "Core tool accounts provisioned", done: false },
        { key: "handbook", label: "Handbook + principles shared", done: true },
        { key: "intro", label: "Intro meetings scheduled", done: false },
        { key: "30day", label: "30-day goals written", done: false },
        { key: "buddy", label: "Onboarding buddy assigned", done: true },
      ]),
    },
  });

  await prisma.adminAsset.createMany({
    data: [
      {
        type: "subscription",
        name: "Figma Organization",
        owner: "Jordan Intern",
        renewalDate: future(18),
        status: "active",
        notes: "Reminder only — no payment fields.",
      },
      {
        type: "tool_access",
        name: "Notion workspace guest seats",
        owner: "Jordan Intern",
        renewalDate: future(40),
        status: "active",
      },
      {
        type: "vendor",
        name: "Office plants / facilities",
        owner: "Ops",
        renewalDate: future(9),
        status: "watch",
        notes: "Coordinate schedule; do not approve spend here.",
      },
    ],
  });

  await prisma.calendarEvent.createMany({
    data: [
      {
        title: "Senior review",
        startAt: future(0.15),
        endAt: future(0.2),
        location: "Founder office",
        source: "local",
      },
      {
        title: "Candidate: Maya interview",
        startAt: future(1),
        endAt: future(1.08),
        location: "Meet",
        source: "local",
      },
    ],
  });

  await prisma.inboxMessage.createMany({
    data: [
      {
        fromAddr: "priya@northstar.example",
        subject: "Homepage timing",
        snippet: "Checking internally — do not reply with a date commitment from OpsPilot.",
        labels: JSON.stringify(["agency"]),
        receivedAt: hours(5),
      },
      {
        fromAddr: "maya.chen@example.com",
        subject: "Interview availability",
        snippet: "Free Thursday afternoon if that still works.",
        labels: JSON.stringify(["hiring", "needs-draft"]),
        receivedAt: hours(20),
      },
      {
        fromAddr: "ops@river.example",
        subject: "Onboarding seats",
        snippet: "Can someone walk us through the checklist?",
        labels: JSON.stringify(["support"]),
        receivedAt: hours(3),
      },
    ],
  });

  await prisma.cannedResponse.createMany({
    data: [
      {
        title: "Onboarding walkthrough",
        category: "onboarding",
        body: "Thanks for reaching out. Here's the onboarding walkthrough: (1) invite seats, (2) complete the checklist, (3) book a 20-min desk setup. I'll route anything technical or commercial rather than committing dates or terms.",
      },
      {
        title: "Routed to technical",
        category: "technical",
        body: "I've routed this to the technical queue. Someone from that team will pick it up — this is not a commitment on timing.",
      },
      {
        title: "Routed to commercial",
        category: "commercial",
        body: "I've routed this to the commercial queue. OpsPilot will not commit pricing, discounts, or contract language.",
      },
    ],
  });

  await prisma.notification.create({
    data: {
      userId: founder.id,
      kind: "welcome",
      title: "OpsPilot is tracking — you still decide",
      body: "Nothing auto-sends externally. Review drafts in the dashboard.",
      href: "/dashboard",
    },
  });

  console.log("Seeded OpsPilot. Log in as founder@opspilot.local or intern@opspilot.local / opspilot");
}

function startOfWeek(date: Date) {
  const x = new Date(date);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
