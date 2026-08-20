import Link from "next/link";
import { saveMeeting } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, inputClass } from "@/components/ui";
import { formatDateTime, toDateTimeInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function MeetingsPage() {
  const meetings = await prisma.meeting.findMany({
    orderBy: { date: "desc" },
    include: { actionItems: true },
  });
  return (
    <div>
      <PageHeader
        eyebrow="Module 2"
        title="Internal cadence"
        description="Create the weekly review, take notes, and convert them into draft action items. Saving circulates an email draft — you still approve the send."
        actions={
          <ModalForm title="New meeting" trigger="New meeting">
            <MeetingForm />
          </ModalForm>
        }
      />
      <div className="grid gap-3">
        {meetings.map((m) => (
          <Card key={m.id}>
            <Link href={`/meetings/${m.id}`} className="block p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-sm text-stone-500">
                    {formatDateTime(m.date)} · {m.attendees}
                  </p>
                </div>
                <p className="text-xs text-stone-500">{m.actionItems.length} actions</p>
              </div>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function MeetingForm({
  meeting,
}: {
  meeting?: {
    id: string;
    title: string;
    date: Date;
    attendees: string;
    agenda: string | null;
    notes: string | null;
  };
}) {
  return (
    <form action={saveMeeting} className="space-y-3">
      {meeting ? <input type="hidden" name="id" value={meeting.id} /> : null}
      <Field label="Title">
        <input name="title" required defaultValue={meeting?.title} className={inputClass} />
      </Field>
      <Field label="Date">
        <input
          type="datetime-local"
          name="date"
          required
          defaultValue={toDateTimeInput(meeting?.date || new Date())}
          className={inputClass}
        />
      </Field>
      <Field label="Attendees">
        <input
          name="attendees"
          required
          defaultValue={meeting?.attendees}
          placeholder="Comma-separated names or emails"
          className={inputClass}
        />
      </Field>
      <Field label="Agenda">
        <textarea name="agenda" rows={4} defaultValue={meeting?.agenda || ""} className={inputClass} />
      </Field>
      <Field label="Notes (ACTION: / TODO: / - lines become draft actions)">
        <textarea name="notes" rows={6} defaultValue={meeting?.notes || ""} className={inputClass} />
      </Field>
      <PrimaryButton>Save and draft action log</PrimaryButton>
    </form>
  );
}
