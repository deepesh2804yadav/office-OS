import Link from "next/link";
import {
  markNotificationRead,
  reviewOutbound,
  triggerJobs,
} from "@/actions/ops";
import { Card, PageHeader, PrimaryButton, StatusBadge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { formatDateTime, parseJson, startOfWeek } from "@/lib/dates";
import { computeIsStale } from "@/lib/automation";

export default async function DashboardPage() {
  const tracker = await prisma.trackerItem.findMany({ orderBy: { lastUpdatedAt: "asc" } });
  const stale = tracker.filter(
    (i) => i.status !== "done" && (i.isStale || computeIsStale(i.lastUpdatedAt, i.status)),
  );
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const meetings = await prisma.meeting.findMany({
    where: { date: { gte: dayStart, lt: dayEnd } },
    orderBy: { date: "asc" },
  });
  const pendingContent = await prisma.contentItem.findMany({
    where: { status: "pending_approval" },
  });
  const drafts = await prisma.outboundDraft.findMany({
    where: { status: "pending_review" },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  const week = startOfWeek();
  const report = await prisma.weeklyReport.findUnique({ where: { weekOf: week } });
  const notifications = await prisma.notification.findMany({
    where: { read: false },
    orderBy: { createdAt: "desc" },
    take: 6,
  });
  const staleContent = await prisma.contentItem.count({ where: { isStale: true } });
  const staleHire = await prisma.candidate.count({ where: { isStale: true } });

  return (
    <div>
      <PageHeader
        eyebrow="Command center"
        title="Today at the Founder's Office"
        description="Items surface themselves. You decide. Nothing leaves the building until a human approves it."
        actions={
          <form action={triggerJobs}>
            <input type="hidden" name="kind" value="daily" />
            <PrimaryButton>Run daily scan</PrimaryButton>
          </form>
        }
      />

      <section className="mb-8">
        <h2 className="mb-3 font-serif text-xl">Needs attention</h2>
        {stale.length === 0 ? (
          <Card>
            <p className="p-4 text-sm text-stone-600">No stale tracker items. Daily job still recomputes the 48h flag.</p>
          </Card>
        ) : (
          <div className="grid gap-3">
            {stale.map((item) => (
              <Card key={item.id} alert>
                <Link href={`/tracker/${item.id}`} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-stone-600">
                      {item.owner} · {item.category} · last update {formatDateTime(item.lastUpdatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              </Card>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-stone-500">
          Also flagged: {staleContent} stalled content item(s), {staleHire} candidate follow-up(s).
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="border-b border-stone-200 px-4 py-3 font-medium">Today&apos;s meetings</div>
          {meetings.length === 0 ? (
            <p className="p-4 text-sm text-stone-500">Nothing on the cadence for today.</p>
          ) : (
            <ul>
              {meetings.map((m) => (
                <li key={m.id} className="border-t border-stone-100 px-4 py-3 text-sm">
                  <Link href={`/meetings/${m.id}`} className="font-medium hover:underline">
                    {m.title}
                  </Link>
                  <p className="text-stone-500">{formatDateTime(m.date)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="border-b border-stone-200 px-4 py-3 font-medium">Pending approvals</div>
          <ul className="divide-y divide-stone-100 text-sm">
            {pendingContent.map((c) => (
              <li key={c.id} className="px-4 py-3">
                <Link href={`/content/${c.id}`} className="hover:underline">
                  Content · {c.title}
                </Link>
                {c.isStale ? (
                  <span className="ml-2 text-xs text-amber-800">waiting 48h+</span>
                ) : null}
              </li>
            ))}
            {drafts.map((d) => (
              <li key={d.id} className="px-4 py-3">
                <p className="font-medium">{d.subject}</p>
                <p className="text-xs text-stone-500">
                  {d.kind} → {d.recipients}
                </p>
                <form action={reviewOutbound} className="mt-2 flex gap-2">
                  <input type="hidden" name="id" value={d.id} />
                  <button name="decision" value="approve" className="text-xs text-teal-800 underline">
                    Approve / send
                  </button>
                  <button name="decision" value="discard" className="text-xs text-stone-500 underline">
                    Discard
                  </button>
                </form>
              </li>
            ))}
            {pendingContent.length === 0 && drafts.length === 0 ? (
              <li className="px-4 py-3 text-stone-500">No approvals waiting.</li>
            ) : null}
          </ul>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <span className="font-medium">This week&apos;s report</span>
            <StatusBadge status={report?.status || "not_generated"} />
          </div>
          <div className="space-y-2 p-4 text-sm">
            {report ? (
              <>
                <p>
                  Closed {parseJson(report.closedItems, []).length} · stuck{" "}
                  {parseJson(report.stuckItems, []).length} · decisions{" "}
                  {parseJson(report.needsDecision, []).length}
                </p>
                <Link href={`/reports/${report.id}`} className="text-teal-800 underline">
                  Review one-pager
                </Link>
              </>
            ) : (
              <form action={triggerJobs}>
                <input type="hidden" name="kind" value="weekly" />
                <p className="mb-2 text-stone-600">
                  Friday job will draft this automatically. You can generate it now.
                </p>
                <PrimaryButton>Generate weekly draft</PrimaryButton>
              </form>
            )}
          </div>
        </Card>

        <Card>
          <div className="border-b border-stone-200 px-4 py-3 font-medium">In-app prompts</div>
          <ul className="divide-y divide-stone-100 text-sm">
            {notifications.map((n) => (
              <li key={n.id} className="px-4 py-3">
                <p className="font-medium">{n.title}</p>
                <p className="text-stone-500">{n.body}</p>
                <div className="mt-1 flex gap-3 text-xs">
                  {n.href ? (
                    <Link href={n.href} className="text-teal-800 underline">
                      Open
                    </Link>
                  ) : null}
                  <form action={markNotificationRead}>
                    <input type="hidden" name="id" value={n.id} />
                    <button className="underline">Dismiss</button>
                  </form>
                </div>
              </li>
            ))}
            {notifications.length === 0 ? (
              <li className="px-4 py-3 text-stone-500">Inbox is clear.</li>
            ) : null}
          </ul>
        </Card>
      </div>
    </div>
  );
}
