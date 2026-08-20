import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { DocumentForm } from "../page";

export default async function DocumentDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) notFound();
  return (
    <div>
      <PageHeader
        eyebrow={doc.category}
        title={doc.name}
        description={
          doc.namingOk
            ? "Matches TEAM_slug_vN convention."
            : "Does not match TEAM_slug_vN.ext — rename in the source tool and update this log."
        }
      />
      <Card className="p-5">
        <a href={doc.folderPath} className="mb-4 inline-block text-sm text-teal-800 underline">
          Open in Drive / Notion
        </a>
        <DocumentForm doc={doc} />
      </Card>
    </div>
  );
}
