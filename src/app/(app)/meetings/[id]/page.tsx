import { notFound } from "next/navigation";
import { addActionItem, confirmActionItem, reviewOutbound } from "@/actions/ops";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { MeetingForm } from "../page";

export default async function MeetingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meeting = await prisma.meeting.findUnique({
    where: { id },
    include: { actionItems: true },
  });
  if (!meeting) notFound();
  const drafts = await prisma.outboundDraft.findMany({
    where: {
      kind: "meeting_action_log",
      metadata: { contains: meeting.id },
    },
    orderBy: { createdAt: "desc" },
    take: 3,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Cadence"
        title={meeting.title}
        description="Notes are converted with a simple heuristic. Confirm each draft action before you treat it as real."
      />
      <Card className="p-5">
        <MeetingForm meeting={meeting} />
      </Card>

      <Card>
        <div className="border-b border-stone-200 px-4 py-3 font-medium">Action items</div>
        <ul className="divide-y divide-stone-100">
          {meeting.actionItems.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p>
                  {a.description}{" "}
                  {!a.confirmed ? (
                    <span className="text-amber-800">(draft — confirm)</span>
                  ) : null}
                </p>
                <p className="text-stone-500">
                  {a.owner} · {a.source}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                <form action={confirmActionItem} className="flex gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="confirmed" value={a.confirmed ? "false" : "true"} />
                  <select name="status" defaultValue={a.status} className={inputClass + " w-auto"}>
                    <option>not_started</option>
                    <option>in_progress</option>
                    <option>blocked</option>
                    <option>done</option>
                  </select>
                  <button className="text-teal-800 underline">
                    {a.confirmed ? "Update" : "Confirm"}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
        <form action={addActionItem} className="grid gap-3 border-t border-stone-200 p-4 md:grid-cols-4">
          <input type="hidden" name="meetingId" value={meeting.id} />
          <input type="hidden" name="source" value="manual" />
          <Field label="Manual action">
            <input name="description" required className={inputClass} />
          </Field>
          <Field label="Owner">
            <input name="owner" className={inputClass} />
          </Field>
          <Field label="Due">
            <input type="date" name="dueDate" className={inputClass} />
          </Field>
          <div className="flex items-end">
            <PrimaryButton>Add</PrimaryButton>
          </div>
        </form>
      </Card>

      <Card>
        <div className="border-b border-stone-200 px-4 py-3 font-medium">
          Action log drafts (review before send)
        </div>
        {drafts.map((d) => (
          <div key={d.id} className="border-t border-stone-100 px-4 py-3 text-sm">
            <p className="font-medium">{d.subject}</p>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-xs text-stone-600">
              {d.body}
            </pre>
            <p className="mt-1 text-xs text-stone-500">To: {d.recipients}</p>
            <form action={reviewOutbound} className="mt-2 flex gap-3">
              <input type="hidden" name="id" value={d.id} />
              <button name="decision" value="approve" className="text-teal-800 underline">
                Approve / send
              </button>
              <button name="decision" value="discard" className="text-stone-500 underline">
                Discard
              </button>
              <StatusBadge status={d.status} />
            </form>
          </div>
        ))}
      </Card>
    </div>
  );
}
