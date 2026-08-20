import Link from "next/link";
import { toggleChecklistItem, touchCandidate, upsertCandidate } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, inputClass } from "@/components/ui";
import { CANDIDATE_STAGES } from "@/lib/constants";
import { formatDate, parseJson, toDateInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function HiringPage() {
  const candidates = await prisma.candidate.findMany({
    include: { checklists: true },
    orderBy: { name: "asc" },
  });
  return (
    <div>
      <PageHeader
        eyebrow="Module 8"
        title="Hiring & onboarding"
        description="Kanban by stage. Follow-up reminders if nobody has contacted them in X days. Checklists appear when someone is marked onboarded."
        actions={
          <ModalForm title="Add candidate" trigger="Add candidate">
            <CandidateForm />
          </ModalForm>
        }
      />
      <div className="grid gap-3 md:grid-cols-5">
        {CANDIDATE_STAGES.map((stage) => (
          <div key={stage}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
              {stage.replaceAll("_", " ")}
            </h2>
            <div className="space-y-2">
              {candidates
                .filter((c) => c.stage === stage)
                .map((c) => (
                  <Card key={c.id} alert={c.isStale} className="p-3 text-sm">
                    <Link href={`/hiring/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                    <p className="text-stone-500">{c.role}</p>
                    <p className="mt-1 text-[11px] text-stone-500">
                      Last contact {formatDate(c.lastContactDate)}
                    </p>
                    {c.isStale ? (
                      <p className="mt-1 text-[11px] text-amber-800">Follow-up due</p>
                    ) : null}
                    <form action={touchCandidate} className="mt-2">
                      <input type="hidden" name="id" value={c.id} />
                      <button className="text-xs text-teal-800 underline">Log contact</button>
                    </form>
                    {c.checklists.map((list) => {
                      const items = parseJson<Array<{ key: string; label: string; done: boolean }>>(
                        list.items,
                        [],
                      );
                      return (
                        <ul key={list.id} className="mt-2 space-y-1 text-xs">
                          {items.map((item) => (
                            <li key={item.key}>
                              <form action={toggleChecklistItem}>
                                <input type="hidden" name="id" value={list.id} />
                                <input type="hidden" name="key" value={item.key} />
                                <button>
                                  {item.done ? "☑" : "☐"} {item.label}
                                </button>
                              </form>
                            </li>
                          ))}
                        </ul>
                      );
                    })}
                  </Card>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CandidateForm({
  candidate,
}: {
  candidate?: {
    id: string;
    name: string;
    role: string;
    stage: string;
    cvLink: string | null;
    lastContactDate: Date | null;
  };
}) {
  return (
    <form action={upsertCandidate} className="space-y-3">
      {candidate ? <input type="hidden" name="id" value={candidate.id} /> : null}
      <Field label="Name">
        <input name="name" required defaultValue={candidate?.name} className={inputClass} />
      </Field>
      <Field label="Role">
        <input name="role" required defaultValue={candidate?.role} className={inputClass} />
      </Field>
      <Field label="Stage">
        <select name="stage" defaultValue={candidate?.stage || "applied"} className={inputClass}>
          {CANDIDATE_STAGES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="CV link">
        <input name="cvLink" defaultValue={candidate?.cvLink || ""} className={inputClass} />
      </Field>
      <Field label="Last contact">
        <input
          type="date"
          name="lastContactDate"
          defaultValue={toDateInput(candidate?.lastContactDate)}
          className={inputClass}
        />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
