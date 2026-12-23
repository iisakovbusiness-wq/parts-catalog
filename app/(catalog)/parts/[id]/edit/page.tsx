import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PartForm } from "@/components/part-form";
import { partId, toValues } from "@/lib/part-input";
import { findPart, listManufacturers } from "@/lib/parts";
import { requireEditor } from "@/lib/viewer";

import { changePart } from "../../actions";

export const metadata: Metadata = { title: "Teil bearbeiten" };

export default async function EditPartPage({ params }: PageProps<"/parts/[id]/edit">) {
  const { role } = await requireEditor();
  const { data: id } = partId.safeParse((await params).id);
  if (id === undefined) notFound();
  const [part, manufacturers] = await Promise.all([findPart(role, id), listManufacturers(role)]);
  if (!part) notFound();

  return (
    <PartForm
      title={`${part.number} bearbeiten`}
      action={changePart}
      initial={{ values: toValues(part), version: part.version }}
      id={part.id}
      manufacturers={manufacturers}
    />
  );
}
