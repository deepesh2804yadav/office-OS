import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { AssetForm } from "../page";

export default async function AssetDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const asset = await prisma.adminAsset.findUnique({ where: { id } });
  if (!asset) notFound();
  return (
    <div>
      <PageHeader eyebrow={asset.type} title={asset.name} description="Coordination only. Spend lives somewhere else." />
      <Card className="p-5">
        <AssetForm asset={asset} />
      </Card>
    </div>
  );
}
