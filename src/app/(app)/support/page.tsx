import Link from "next/link";
import { draftTicketReply, routeTicket, upsertTicket } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, StatusBadge, inputClass } from "@/components/ui";
import { SUPPORT_CATEGORIES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export default async function SupportPage() {
  const tickets = await prisma.supportTicket.findMany({ orderBy: { createdAt: "desc" } });
  const templates = await prisma.cannedResponse.findMany();
  return (
    <div>
      <PageHeader
        eyebrow="Module 7"
        title="Customer support (tier 1)"
        description="Inbox, canned onboarding walkthroughs, one-click routing. Replies are drafts until approved — OpsPilot will not promise SLAs."
        actions={
          <ModalForm title="New ticket" trigger="New ticket">
            <TicketForm />
          </ModalForm>
        }
      />
      <div className="grid gap-3">
        {tickets.map((t) => (
          <Card key={t.id}>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link href={`/support/${t.id}`} className="font-medium hover:underline">
                    {t.customerName}
                  </Link>
                  <p className="text-sm text-stone-500">{t.contact}</p>
                  <p className="mt-2 text-sm">{t.query}</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["technical", "commercial"].map((q) => (
                  <form key={q} action={routeTicket}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="routedTo" value={q} />
                    <button className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs">
                      Route to {q}
                    </button>
                  </form>
                ))}
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-teal-800">Canned reply draft</summary>
                {templates.map((tpl) => (
                  <form key={tpl.id} action={draftTicketReply} className="mt-2">
                    <input type="hidden" name="ticketId" value={t.id} />
                    <input type="hidden" name="customerName" value={t.customerName} />
                    <input type="hidden" name="contact" value={t.contact} />
                    <textarea name="body" rows={4} defaultValue={tpl.body} className={inputClass} />
                    <PrimaryButton className="mt-2">Queue “{tpl.title}”</PrimaryButton>
                  </form>
                ))}
              </details>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TicketForm({
  ticket,
}: {
  ticket?: {
    id: string;
    customerName: string;
    contact: string;
    query: string;
    category: string;
    status: string;
    routedTo: string | null;
  };
}) {
  return (
    <form action={upsertTicket} className="space-y-3">
      {ticket ? <input type="hidden" name="id" value={ticket.id} /> : null}
      <Field label="Customer">
        <input name="customerName" required defaultValue={ticket?.customerName} className={inputClass} />
      </Field>
      <Field label="Contact">
        <input name="contact" required defaultValue={ticket?.contact} className={inputClass} />
      </Field>
      <Field label="Query">
        <textarea name="query" required defaultValue={ticket?.query} className={inputClass} rows={4} />
      </Field>
      <Field label="Category">
        <select name="category" defaultValue={ticket?.category || "product"} className={inputClass}>
          {SUPPORT_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <input name="status" defaultValue={ticket?.status || "open"} className={inputClass} />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
