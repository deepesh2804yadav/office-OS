import Link from "next/link";
import { upsertAgency } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { startOfWeek } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AgenciesPage() {
  const week = startOfWeek();
  const agencies = await prisma.agency.findMany({
    include: { updates: { orderBy: { weekOf: "desc" } } },
    orderBy: { name: "asc" },
  });
  return (
    <div>
      <PageHeader
        eyebrow="Module 3"
        title="Agency coordination"
        description="Promised vs delivered, internal escalation only. There is no partner-facing send from this module."
        actions={
          <ModalForm title="Add agency" trigger="Add agency">
            <AgencyForm />
          </ModalForm>
        }
      />
      <div className="grid gap-3">
        {agencies.map((a) => {
          const thisWeek = a.updates.find((u) => u.weekOf.getTime() === week.getTime());
          return (
            <Card key={a.id} alert={!thisWeek}>
              <Link href={`/agencies/${a.id}`} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-sm text-stone-500">
                    {a.category} · {a.contactName} · owner {a.owner || "unassigned"}
                  </p>
                  {!thisWeek ? (
                    <p className="mt-1 text-xs text-amber-800">Weekly log missing — in-app prompt only</p>
                  ) : (
                    <p className="mt-1 text-xs">This week: {thisWeek.status}</p>
                  )}
                </div>
                {a.escalated ? <StatusBadge status="blocked" /> : null}
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function AgencyForm(props?: {
  agency?: {
    id: string;
    name: string;
    contactName: string;
    contactEmail: string;
    category: string;
    owner: string | null;
  };
}) {
  const agency = props?.agency;
  return (
    <form action={upsertAgency} className="space-y-3">
      {agency ? <input type="hidden" name="id" value={agency.id} /> : null}
      <Field label="Name">
        <input name="name" required defaultValue={agency?.name} className={inputClass} />
      </Field>
      <Field label="Contact name">
        <input name="contactName" required defaultValue={agency?.contactName} className={inputClass} />
      </Field>
      <Field label="Contact email (for your records — not mailed from here)">
        <input name="contactEmail" type="email" required defaultValue={agency?.contactEmail} className={inputClass} />
      </Field>
      <Field label="Category">
        <input name="category" defaultValue={agency?.category} className={inputClass} />
      </Field>
      <Field label="Internal owner">
        <input name="owner" defaultValue={agency?.owner || ""} className={inputClass} />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
