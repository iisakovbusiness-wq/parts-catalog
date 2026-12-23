"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { partInput, partVersion, type PartValues, toValues, typedValues } from "@/lib/part-input";
import { createPart, findPart, updatePart } from "@/lib/parts";
import { requireEditor } from "@/lib/viewer";

// Every action is a public address that can be called without its form. So each one checks who is
// calling and what was sent, whatever the page around the form has checked before.

export interface PartFormState {
  values: PartValues;
  /** The version these values started from. Missing for a new part. */
  version?: number;
  message?: string;
  errors?: Partial<Record<keyof PartValues, string[]>>;
  /** After a conflict: what somebody else has saved in the meantime. */
  stored?: PartValues;
}

const message = "Noch nicht gespeichert. Bitte die markierten Felder prüfen.";
const numberTaken = { message, errors: { number: ["Diese Teilenummer gibt es schon."] } };

export async function addPart(_: PartFormState, formData: FormData): Promise<PartFormState> {
  const { role } = await requireEditor();
  const values = typedValues(formData);
  const input = partInput.safeParse(values);
  if (!input.success) return { values, message, errors: z.flattenError(input.error).fieldErrors };

  const id = await createPart(role, input.data);
  if (id === "duplicate") return { values, ...numberTaken };

  // Pages the browser still holds from before are dropped, the list would miss the new part.
  revalidatePath("/", "layout");
  redirect(`/parts/${String(id)}`);
}

export async function changePart(_: PartFormState, formData: FormData): Promise<PartFormState> {
  const { role } = await requireEditor();
  const target = partVersion.safeParse(Object.fromEntries(formData));
  if (!target.success) notFound();
  const { id, version } = target.data;

  const values = typedValues(formData);
  const input = partInput.safeParse(values);
  if (!input.success) {
    return { values, version, message, errors: z.flattenError(input.error).fieldErrors };
  }

  const result = await updatePart(role, target.data, input.data);
  if (result === "duplicate") return { values, version, ...numberTaken };
  if (result === "outdated") {
    const current = await findPart(role, id);
    if (!current) notFound();
    // The form continues from the current version, so saving again is a decision, not an accident.
    return {
      values: toValues(input.data),
      version: current.version,
      stored: toValues(current),
      message:
        "Dieses Teil wurde inzwischen von jemand anderem geändert. Die Eingaben hier sind noch nicht gespeichert. Wo sie vom neuen Stand abweichen, steht er unter dem Feld.",
    };
  }

  revalidatePath("/", "layout");
  redirect(`/parts/${String(id)}`);
}

export async function setPublished(_: string | undefined, formData: FormData): Promise<string> {
  const { role } = await requireEditor();
  const target = partVersion
    .extend({ published: z.stringbool() })
    .safeParse(Object.fromEntries(formData));
  if (!target.success) notFound();
  const { published } = target.data;

  const result = await updatePart(role, target.data, { published });
  revalidatePath("/", "layout");
  if (result !== "saved") {
    return "Das Teil wurde inzwischen geändert. Bitte die Angaben prüfen und noch einmal bestätigen.";
  }
  return published
    ? "Veröffentlicht. Leser sehen das Teil jetzt."
    : "Zurückgezogen. Leser sehen das Teil nicht mehr.";
}
