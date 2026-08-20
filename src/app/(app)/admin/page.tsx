import Link from "next/link";
import { upsertAsset } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { ADMIN_ASSET_TYPES } from "@/lib/constants";
import { addDays, formatDate, toDateInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const assets = await prisma.adminAsset.findMany({ orderBy: { renewalDate: "asc" } });
  const soon = addDays(new Date(), 30);
  return (
    <div>
      <PageHeader
        eyebrow="Module 9"
        title="Admin (non-financial)"
        description="Subscriptions, tool access, vendor notes. Renewal reminders only — no payment or approval fields, by design."
        actions={
          <ModalForm title="Add asset" trigger="Add asset">
            <AssetForm />
          </ModalForm>
        }
      />
      <Card>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th>Type</th>
              <th>Owner</th>
              <th>Renewal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => {
              const dueSoon = a.renewalDate && a.renewalDate <= soon;
              return (
                <tr key={a.id} className={dueSoon ? "bg-amber-50" : "border-t border-stone-100"}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/${a.id}`} className="font-medium hover:underline">
                      {a.name}
                    </Link>
                    {dueSoon ? (
                      <span className="ml-2 text-[11px] text-amber-800">renewal window</span>
                    ) : null}
                  </td>
                  <td>{a.type}</td>
                  <td>{a.owner}</td>
                  <td>{formatDate(a.renewalDate)}</td>
                  <td>
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function AssetForm({
  asset,
}: {
  asset?: {
    id: string;
    type: string;
    name: string;
    owner: string;
    renewalDate: Date | null;
    status: string;
    notes: string | null;
  };
}) {
  return (
    <form action={upsertAsset} className="space-y-3">
      {asset ? <input type="hidden" name="id" value={asset.id} /> : null}
      <Field label="Name">
        <input name="name" required defaultValue={asset?.name} className={inputClass} />
      </Field>
      <Field label="Type">
        <select name="type" defaultValue={asset?.type || "subscription"} className={inputClass}>
          {ADMIN_ASSET_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Owner">
        <input name="owner" defaultValue={asset?.owner} className={inputClass} />
      </Field>
      <Field label="Renewal date">
        <input type="date" name="renewalDate" defaultValue={toDateInput(asset?.renewalDate)} className={inputClass} />
      </Field>
      <Field label="Status">
        <input name="status" defaultValue={asset?.status || "active"} className={inputClass} />
      </Field>
      <Field label="Vendor coordination notes (no spend)">
        <textarea name="notes" rows={3} defaultValue={asset?.notes || ""} className={inputClass} />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
