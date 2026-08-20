import Link from "next/link";
import { triggerJobs } from "@/actions/ops";
import { Card, PageHeader, PrimaryButton, StatusBadge } from "@/components/ui";
import { formatDate, parseJson } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import type { ReportBucket } from "@/lib/automation";

export default async function ReportsPage() {
  const reports = await prisma.weeklyReport.findMany({ orderBy: { weekOf: "desc" } });
  const monthly = await prisma.monthlySummary.findMany({ orderBy: { monthOf: "desc" } });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 10"
        title="Reporting"
        description="Friday drafts the one-pager from tracker, agencies, and content. It stays in review until a founder marks it sent."
        actions={
          <div className="flex gap-2">
            <form action={triggerJobs}>
              <input type="hidden" name="kind" value="weekly" />
              <PrimaryButton>Generate this week</PrimaryButton>
            </form>
            <form action={triggerJobs}>
              <input type="hidden" name="kind" value="monthly" />
              <button className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
                Monthly roll-up
              </button>
            </form>
          </div>
        }
      />
      <div className="grid gap-3">
        {reports.map((r) => (
          <Card key={r.id}>
            <Link href={`/reports/${r.id}`} className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">Week of {formatDate(r.weekOf)}</p>
                <p className="text-sm text-stone-500">
                  {parseJson<ReportBucket[]>(r.closedItems, []).length} closed ·{" "}
                  {parseJson<ReportBucket[]>(r.stuckItems, []).length} stuck ·{" "}
                  {parseJson<ReportBucket[]>(r.needsDecision, []).length} decisions
                </p>
              </div>
              <StatusBadge status={r.status} />
            </Link>
          </Card>
        ))}
      </div>
      <div>
        <h2 className="mb-2 font-serif text-xl">Monthly summaries</h2>
        {monthly.map((m) => (
          <Card key={m.id} className="mb-3 p-4">
            <p className="font-medium">{formatDate(m.monthOf)}</p>
            <pre className="mt-2 whitespace-pre-wrap text-xs text-stone-700">{m.body}</pre>
          </Card>
        ))}
      </div>
    </div>
  );
}
