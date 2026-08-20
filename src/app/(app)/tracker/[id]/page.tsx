import { notFound } from "next/navigation";
import { deleteTracker } from "@/actions/ops";
import { Card, GhostButton, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { TrackerForm } from "../page";

export default async function TrackerDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await prisma.trackerItem.findUnique({ where: { id } });
  if (!item) notFound();

  return (
    <div>
      <PageHeader
        eyebrow="Tracker"
        title={item.title}
        description={`Last updated ${formatDateTime(item.lastUpdatedAt)}. Updating clears the stale flag.`}
        actions={
          <form action={deleteTracker}>
            <input type="hidden" name="id" value={item.id} />
            <GhostButton>Delete</GhostButton>
          </form>
        }
      />
      <Card className="p-5">
        <TrackerForm item={item} />
      </Card>
    </div>
  );
}
