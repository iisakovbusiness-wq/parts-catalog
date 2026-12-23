import type { Metadata } from "next";

import { PartForm } from "@/components/part-form";
import { emptyValues } from "@/lib/part-input";
import { listManufacturers } from "@/lib/parts";
import { requireEditor } from "@/lib/viewer";

import { addPart } from "../actions";

export const metadata: Metadata = { title: "Neues Teil" };

export default async function NewPartPage() {
  const { role } = await requireEditor();
  return (
    <PartForm
      title="Neues Teil"
      action={addPart}
      initial={{ values: emptyValues }}
      manufacturers={await listManufacturers(role)}
    />
  );
}
