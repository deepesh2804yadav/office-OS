import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { TicketForm } from "../page";

export default async function TicketDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) notFound();
  return (
    <div>
      <PageHeader
        eyebrow={ticket.category}
        title={ticket.customerName}
        description={ticket.routedTo ? `Routed to ${ticket.routedTo} queue` : "Still in tier 1"}
      />
      <Card className="p-5">
        <TicketForm ticket={ticket} />
      </Card>
    </div>
  );
}
