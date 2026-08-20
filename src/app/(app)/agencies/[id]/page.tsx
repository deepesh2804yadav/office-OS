import { notFound } from "next/navigation";
import { logAgencyUpdate, toggleAgencyEscalation } from "@/actions/ops";
import { Card, Field, GhostButton, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { formatDate, startOfWeek, toDateInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { AgencyForm } from "../page";

export default async function AgencyDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const agency = await prisma.agency.findUnique({
    where: { id },
    include: { updates: { orderBy: { weekOf: "desc" } } },
  });
  if (!agency) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agency"
        title={agency.name}
        description="Log promised vs delivered. Escalation is an internal flag, never a message to the partner."
        actions={
          <form action={toggleAgencyEscalation}>
            <input type="hidden" name="id" value={agency.id} />
            <GhostButton>
              {agency.escalated ? "Clear internal escalation" : "Flag internal escalation"}
            </GhostButton>
          </form>
        }
      />
      {agency.escalated ? (
        <Card alert className="p-4 text-sm">
          Escalated internally. Do not send a partner-facing chase from OpsPilot.
        </Card>
      ) : null}

      <Card className="p-5">
        <AgencyForm agency={agency} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-medium">This week&apos;s log</h2>
        <form action={logAgencyUpdate} className="grid gap-3 md:grid-cols-2">
          <input type="hidden" name="agencyId" value={agency.id} />
          <Field label="Week of">
            <input type="date" name="weekOf" defaultValue={toDateInput(startOfWeek())} className={inputClass} />
          </Field>
          <Field label="Status">
            <select name="status" className={inputClass}>
              <option>logged</option>
              <option>on_track</option>
              <option>partial</option>
              <option>missed</option>
            </select>
          </Field>
          <Field label="Promised">
            <textarea name="promised" required className={inputClass} rows={3} />
          </Field>
          <Field label="Delivered">
            <textarea name="delivered" required className={inputClass} rows={3} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Internal notes">
              <textarea name="notes" className={inputClass} rows={2} />
            </Field>
          </div>
          <PrimaryButton>Save week</PrimaryButton>
        </form>
      </Card>

      <Card>
        <div className="border-b border-stone-200 px-4 py-3 font-medium">History</div>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-2">Week</th>
              <th>Promised</th>
              <th>Delivered</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {agency.updates.map((u) => (
              <tr key={u.id} className="border-t border-stone-100">
                <td className="px-4 py-2">{formatDate(u.weekOf)}</td>
                <td className="max-w-xs">{u.promised}</td>
                <td className="max-w-xs">{u.delivered}</td>
                <td>
                  <StatusBadge status={u.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
