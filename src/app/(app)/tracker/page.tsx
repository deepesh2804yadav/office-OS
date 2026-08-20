import Link from "next/link";
import { upsertTracker } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { ITEM_STATUSES, TRACKER_CATEGORIES } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { computeIsStale } from "@/lib/automation";

export default async function TrackerPage({
  searchParams,
}: {
  searchParams: Promise<{ owner?: string; status?: string; category?: string }>;
}) {
  const filters = await searchParams;
  const items = await prisma.trackerItem.findMany({
    where: {
      owner: filters.owner || undefined,
      status: filters.status || undefined,
      category: filters.category || undefined,
    },
    orderBy: { lastUpdatedAt: "desc" },
  });
  const owners = [...new Set((await prisma.trackerItem.findMany({ select: { owner: true } })).map((i) => i.owner))];

  return (
    <div>
      <PageHeader
        eyebrow="Module 1"
        title="Master tracker"
        description="Everything the intern is chasing. Filter, update, and let 48h silence promote an item to the dashboard."
        actions={
          <ModalForm title="New tracker item" trigger="Add item">
            <TrackerForm />
          </ModalForm>
        }
      />

      <form className="mb-4 flex flex-wrap gap-2 text-sm">
        <select name="owner" defaultValue={filters.owner || ""} className={inputClass + " w-auto"}>
          <option value="">All owners</option>
          {owners.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select name="status" defaultValue={filters.status || ""} className={inputClass + " w-auto"}>
          <option value="">All statuses</option>
          {ITEM_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="category" defaultValue={filters.category || ""} className={inputClass + " w-auto"}>
          <option value="">All modules</option>
          {TRACKER_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <PrimaryButton>Filter</PrimaryButton>
      </form>

      <Card>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th>Owner</th>
              <th>Category</th>
              <th>Due</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const stale =
                item.status !== "done" &&
                (item.isStale || computeIsStale(item.lastUpdatedAt, item.status));
              return (
                <tr key={item.id} className={stale ? "bg-amber-50" : "border-t border-stone-100"}>
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/tracker/${item.id}`} className="hover:underline">
                      {item.title}
                    </Link>
                    {stale ? <span className="ml-2 text-[11px] text-amber-800">stale</span> : null}
                  </td>
                  <td>{item.owner}</td>
                  <td>{item.category}</td>
                  <td>{formatDate(item.dueDate)}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="pr-4 text-right">
                    <Link href={`/tracker/${item.id}`} className="text-teal-800">
                      Edit
                    </Link>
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

export function TrackerForm({
  item,
}: {
  item?: {
    id: string;
    title: string;
    description: string | null;
    owner: string;
    category: string;
    dueDate: Date | null;
    status: string;
  };
}) {
  return (
    <form action={upsertTracker} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <Field label="Title">
        <input name="title" required defaultValue={item?.title} className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={4} defaultValue={item?.description || ""} className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Owner">
          <input name="owner" defaultValue={item?.owner} className={inputClass} />
        </Field>
        <Field label="Category">
          <select name="category" defaultValue={item?.category || "tracker"} className={inputClass}>
            {TRACKER_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Due date">
          <input
            type="date"
            name="dueDate"
            defaultValue={item?.dueDate ? item.dueDate.toISOString().slice(0, 10) : ""}
            className={inputClass}
          />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={item?.status || "not_started"} className={inputClass}>
            {ITEM_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>
      <PrimaryButton>{item ? "Save" : "Create"}</PrimaryButton>
    </form>
  );
}
