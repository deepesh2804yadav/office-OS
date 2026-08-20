import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { ContentForm } from "../page";

export default async function ContentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await prisma.contentItem.findUnique({ where: { id } });
  if (!item) notFound();
  return (
    <div>
      <PageHeader
        eyebrow={item.platform}
        title={item.title}
        description={`Updated ${formatDateTime(item.lastUpdatedAt)}${item.isStale ? " · pending too long" : ""}`}
      />
      <Card className="p-5">
        <ContentForm item={item} />
      </Card>
    </div>
  );
}
