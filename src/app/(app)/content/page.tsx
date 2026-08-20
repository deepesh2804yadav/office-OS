import Link from "next/link";
import { upsertContent } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { CONTENT_STATUSES } from "@/lib/constants";
import { formatDate, toDateInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const items = await prisma.contentItem.findMany({
    where: { status: status || undefined },
    orderBy: { scheduledDate: "asc" },
  });
  return (
    <div>
      <PageHeader
        eyebrow="Module 5"
        title="Content & social"
        description="Calendar of drafts through published. Anything pending approval for 48h+ is auto-flagged — reminder stays in-app until you act."
        actions={
          <ModalForm title="New content item" trigger="Add item">
            <ContentForm />
          </ModalForm>
        }
      />
      <form className="mb-4 flex gap-2">
        <select name="status" defaultValue={status || ""} className={inputClass + " w-auto"}>
          <option value="">All statuses</option>
          {CONTENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <PrimaryButton>Filter</PrimaryButton>
      </form>
      <div className="grid gap-3">
        {items.map((item) => (
          <Card key={item.id} alert={item.isStale}>
            <Link href={`/content/${item.id}`} className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-stone-500">
                  {item.platform} · {formatDate(item.scheduledDate)} · {item.owner}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ContentForm({
  item,
}: {
  item?: {
    id: string;
    title: string;
    platform: string;
    scheduledDate: Date;
    status: string;
    owner: string;
  };
}) {
  return (
    <form action={upsertContent} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <Field label="Title">
        <input name="title" required defaultValue={item?.title} className={inputClass} />
      </Field>
      <Field label="Platform">
        <input name="platform" required defaultValue={item?.platform} className={inputClass} />
      </Field>
      <Field label="Scheduled date">
        <input
          type="date"
          name="scheduledDate"
          required
          defaultValue={toDateInput(item?.scheduledDate || new Date())}
          className={inputClass}
        />
      </Field>
      <Field label="Status">
        <select name="status" defaultValue={item?.status || "draft"} className={inputClass}>
          {CONTENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Owner">
        <input name="owner" defaultValue={item?.owner} className={inputClass} />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
