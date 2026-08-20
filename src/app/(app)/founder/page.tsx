import {
  createCalendarEvent,
  draftInboxReply,
  generatePrepPack,
  labelInbox,
} from "@/actions/ops";
import { Card, Field, PageHeader, PrimaryButton, inputClass } from "@/components/ui";
import { formatDateTime, parseJson, toDateTimeInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function FounderPage() {
  const events = await prisma.calendarEvent.findMany({ orderBy: { startAt: "asc" } });
  const inbox = await prisma.inboxMessage.findMany({ orderBy: { receivedAt: "desc" } });
  const packs = await prisma.prepPack.findMany({ orderBy: { createdAt: "desc" }, take: 5 });
  const googleReady = Boolean(process.env.GOOGLE_CLIENT_ID);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 4"
        title="Founder support"
        description="Calendar + inbox triage + prep packs. Gmail drafts never auto-send. Google APIs activate when OAuth env vars are set; otherwise this uses the local mirror."
      />

      <Card className="p-4 text-sm text-stone-600">
        {googleReady
          ? "Google OAuth is configured. Connect via /api/google/connect to sync Calendar and Gmail."
          : "Google Calendar/Gmail not connected. Local events and inbox messages are used so the intern can still triage. Set GOOGLE_CLIENT_ID to enable live APIs."}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="border-b border-stone-200 px-4 py-3 font-medium">Calendar</div>
          <ul className="divide-y divide-stone-100 text-sm">
            {events.map((e) => (
              <li key={e.id} className="px-4 py-3">
                <p className="font-medium">{e.title}</p>
                <p className="text-stone-500">
                  {formatDateTime(e.startAt)} · {e.location || "—"} · {e.source}
                </p>
              </li>
            ))}
          </ul>
          <form action={createCalendarEvent} className="space-y-2 border-t border-stone-200 p-4">
            <Field label="Create event">
              <input name="title" required className={inputClass} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="datetime-local"
                name="startAt"
                required
                defaultValue={toDateTimeInput(new Date())}
                className={inputClass}
              />
              <input type="datetime-local" name="endAt" className={inputClass} />
            </div>
            <input name="location" placeholder="Location" className={inputClass} />
            <PrimaryButton>Add event</PrimaryButton>
          </form>
        </Card>

        <Card>
          <div className="border-b border-stone-200 px-4 py-3 font-medium">Inbox triage</div>
          <ul className="divide-y divide-stone-100">
            {inbox.map((m) => {
              const labels = parseJson<string[]>(m.labels, []);
              return (
                <li key={m.id} className="px-4 py-3 text-sm">
                  <p className="font-medium">{m.subject}</p>
                  <p className="text-stone-500">
                    {m.fromAddr} · {formatDateTime(m.receivedAt)}
                  </p>
                  <p className="mt-1">{m.snippet}</p>
                  <p className="mt-1 text-xs text-stone-500">Labels: {labels.join(", ") || "none"}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {["agency", "hiring", "support", "needs-draft"].map((label) => (
                      <form key={label} action={labelInbox}>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="label" value={label} />
                        <button className="rounded-full border border-stone-300 px-2 py-0.5 text-[11px]">
                          {label}
                        </button>
                      </form>
                    ))}
                  </div>
                  <form action={draftInboxReply} className="mt-3 space-y-2">
                    <input type="hidden" name="messageId" value={m.id} />
                    <input type="hidden" name="recipients" value={m.fromAddr} />
                    <input
                      name="subject"
                      defaultValue={`Re: ${m.subject}`}
                      className={inputClass}
                    />
                    <textarea
                      name="body"
                      rows={3}
                      defaultValue="Thanks — I'll confirm internally and come back. This draft does not commit a date, fee, or scope."
                      className={inputClass}
                    />
                    <PrimaryButton>Queue reply draft</PrimaryButton>
                  </form>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-medium">Prep packs</h2>
          <form action={generatePrepPack}>
            <PrimaryButton>Generate prep pack</PrimaryButton>
          </form>
        </div>
        <p className="mb-4 text-sm text-stone-600">
          Pulls open tracker items, upcoming agendas, and stale flags into one internal doc before senior reviews.
        </p>
        {packs.map((p) => (
          <details key={p.id} className="mb-3 rounded-lg border border-stone-200 bg-white p-3">
            <summary className="cursor-pointer font-medium">{p.title}</summary>
            <pre className="mt-2 whitespace-pre-wrap text-xs text-stone-700">{p.body}</pre>
          </details>
        ))}
      </Card>
    </div>
  );
}
