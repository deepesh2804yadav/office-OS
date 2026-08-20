import { notFound } from "next/navigation";
import { saveReportEdits } from "@/actions/ops";
import { Card, Field, PageHeader, PrimaryButton, inputClass } from "@/components/ui";
import type { ReportBucket } from "@/lib/automation";
import { formatDate, parseJson } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function ReportDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await prisma.weeklyReport.findUnique({ where: { id } });
  if (!report) notFound();
  const closed = parseJson<ReportBucket[]>(report.closedItems, []);
  const stuck = parseJson<ReportBucket[]>(report.stuckItems, []);
  const needs = parseJson<ReportBucket[]>(report.needsDecision, []);
  const draftText =
    report.editedBody ||
    [
      `Weekly one-pager — week of ${formatDate(report.weekOf)}`,
      "",
      "Closed",
      ...closed.map((i) => `• ${i.title} (${i.owner || "—"})`),
      "",
      "Stuck",
      ...stuck.map((i) => `• ${i.title} — ${i.reason}`),
      "",
      "Needs a decision",
      ...needs.map((i) => `• ${i.title} — ${i.reason}`),
      "",
      "Internal draft. Edit, then mark sent. OpsPilot will not email this for you.",
    ].join("\n");

  return (
    <div>
      <PageHeader
        eyebrow="Weekly one-pager"
        title={`Week of ${formatDate(report.weekOf)}`}
        description={`Generated ${formatDate(report.generatedAt)}. Held for founder review.`}
      />
      <Card className="p-5">
        <form action={saveReportEdits} className="space-y-3">
          <input type="hidden" name="id" value={report.id} />
          <Field label="Body">
            <textarea name="editedBody" rows={18} defaultValue={draftText} className={inputClass + " font-mono text-xs"} />
          </Field>
          <Field label="Status">
            <select name="status" defaultValue={report.status} className={inputClass}>
              <option value="draft">draft (hold)</option>
              <option value="reviewed">reviewed</option>
              <option value="sent">marked sent</option>
            </select>
          </Field>
          <PrimaryButton>Save review</PrimaryButton>
        </form>
      </Card>
    </div>
  );
}
