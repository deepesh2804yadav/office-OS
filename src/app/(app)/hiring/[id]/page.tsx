import { notFound } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { CandidateForm } from "../page";

export default async function CandidateDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const candidate = await prisma.candidate.findUnique({ where: { id } });
  if (!candidate) notFound();
  return (
    <div>
      <PageHeader
        eyebrow={candidate.role}
        title={candidate.name}
        description="Moving to onboarded creates a checklist template. Follow-ups are reminders, not candidate emails."
      />
      <Card className="p-5">
        {candidate.cvLink ? (
          <a href={candidate.cvLink} className="mb-4 inline-block text-sm text-teal-800 underline">
            Open CV
          </a>
        ) : null}
        <CandidateForm candidate={candidate} />
      </Card>
    </div>
  );
}
