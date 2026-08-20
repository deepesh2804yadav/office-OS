import Link from "next/link";
import { upsertDocument } from "@/actions/ops";
import { ModalForm } from "@/components/modal-form";
import { Card, Field, PageHeader, PrimaryButton, inputClass } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export default async function DocumentsPage() {
  const docs = await prisma.document.findMany({ orderBy: { lastModifiedAt: "desc" } });
  return (
    <div>
      <PageHeader
        eyebrow="Module 6"
        title="Document & file discipline"
        description="A log, not a drive. Link out to Google Drive or Notion. Names should match TEAM_slug_vN.ext — mismatches are flagged."
        actions={
          <ModalForm title="Log a file" trigger="Log file">
            <DocumentForm />
          </ModalForm>
        }
      />
      <Card>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th>Version</th>
              <th>Modified</th>
              <th>Convention</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id} className={d.namingOk ? "border-t border-stone-100" : "border-t bg-amber-50"}>
                <td className="px-4 py-3">
                  <Link href={`/documents/${d.id}`} className="font-medium hover:underline">
                    {d.name}
                  </Link>
                  <p className="text-xs text-stone-500">{d.folderPath}</p>
                </td>
                <td>{d.version}</td>
                <td>
                  {d.lastModifiedBy} · {formatDateTime(d.lastModifiedAt)}
                </td>
                <td>{d.namingOk ? "ok" : "flagged"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function DocumentForm({
  doc,
}: {
  doc?: {
    id: string;
    name: string;
    category: string;
    version: string;
    folderPath: string;
  };
}) {
  return (
    <form action={upsertDocument} className="space-y-3">
      {doc ? <input type="hidden" name="id" value={doc.id} /> : null}
      <Field label="File name">
        <input name="name" required defaultValue={doc?.name} placeholder="LEGAL_vendor-msa_v2.pdf" className={inputClass} />
      </Field>
      <Field label="Category">
        <input name="category" defaultValue={doc?.category} className={inputClass} />
      </Field>
      <Field label="Version">
        <input name="version" defaultValue={doc?.version} className={inputClass} />
      </Field>
      <Field label="Drive / Notion link">
        <input name="folderPath" required defaultValue={doc?.folderPath} className={inputClass} />
      </Field>
      <PrimaryButton>Save</PrimaryButton>
    </form>
  );
}
