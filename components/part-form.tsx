"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";

import type { PartFormState } from "@/app/(catalog)/parts/actions";
import { categoryLabels, protectionLabels } from "@/lib/format";
import type { PartValues } from "@/lib/part-input";

import { Link } from "./link";

interface Props {
  title: string;
  action: (state: PartFormState, formData: FormData) => Promise<PartFormState>;
  initial: PartFormState;
  /** Missing for a new part. */
  id?: number;
  manufacturers: string[];
}

export function PartForm({ title, action, initial, id, manufacturers }: Props) {
  const [state, submit, pending] = useActionState(action, initial);
  const form = useRef<HTMLFormElement>(null);

  // After a rejected attempt, go on at the first field to correct, or at the message.
  useEffect(() => {
    const find = (selector: string) => form.current?.querySelector<HTMLElement>(selector);
    (find("[aria-invalid=true]") ?? find("[role=alert]"))?.focus();
  }, [state]);

  return (
    <form ref={form} action={submit} noValidate>
      <h1>{title}</h1>
      <p className="mt-2 text-muted">
        {id === undefined
          ? "Ein neues Teil ist zuerst ein Entwurf. Leser sehen es, sobald es veröffentlicht ist."
          : "Leser sehen die Änderungen sofort, wenn das Teil veröffentlicht ist."}
      </p>

      {state.message && (
        <p
          role="alert"
          tabIndex={-1}
          className="mt-5 rounded border border-gold bg-straw px-4 py-3"
        >
          {state.message}
        </p>
      )}
      {id !== undefined && <input type="hidden" name="id" value={id} />}
      {/* The current version after a conflict, so the value has to follow the state. */}
      {state.version && <input type="hidden" name="version" value={state.version} />}

      <div className="mt-6 grid gap-x-16 gap-y-8 lg:grid-cols-2">
        <FieldGroup legend="Allgemein">
          <Field name="number" label="Teilenummer" state={state}>
            {(control) => <input {...control} required />}
          </Field>
          <Choice
            name="category"
            label="Kategorie"
            state={state}
            options={Object.entries(categoryLabels)}
          />
          <Field name="name" label="Bezeichnung" state={state} wide>
            {(control) => <input {...control} required />}
          </Field>
          <Field name="manufacturer" label="Hersteller" state={state} wide>
            {(control) => <input {...control} required list="manufacturers" />}
          </Field>
          <Field name="description" label="Beschreibung" state={state} wide>
            {(control) => <textarea {...control} required rows={5} />}
          </Field>
        </FieldGroup>

        <FieldGroup legend="Technische Daten">
          <Field name="voltage" label="Nennspannung in V" state={state}>
            {(control) => <input {...control} required inputMode="decimal" />}
          </Field>
          <Field name="current" label="Nennstrom in A" state={state}>
            {(control) => <input {...control} required inputMode="decimal" />}
          </Field>
          <Field name="minTemp" label="Mindesttemperatur in °C" state={state}>
            {(control) => <input {...control} required />}
          </Field>
          <Field name="maxTemp" label="Höchsttemperatur in °C" state={state}>
            {(control) => <input {...control} required />}
          </Field>
          <Choice
            name="protection"
            label="Schutzart"
            state={state}
            wide
            options={Object.entries(protectionLabels)}
          />
          <Field
            name="specs"
            label="Weitere Merkmale (freiwillig)"
            hint="Je Zeile eines, zum Beispiel „Polzahl: 4“"
            state={state}
            wide
          >
            {(control) => <textarea {...control} rows={5} />}
          </Field>
        </FieldGroup>
      </div>
      <datalist id="manufacturers">
        {manufacturers.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
        <button type="submit" className="button button-primary" disabled={pending}>
          {pending ? "Wird gespeichert" : state.stored ? "Trotzdem speichern" : "Speichern"}
        </button>
        <Link href={id === undefined ? "/" : `/parts/${String(id)}`} className="button">
          Abbrechen
        </Link>
      </div>
    </form>
  );
}

function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-4 w-full border-b border-ink pb-2 text-lg font-semibold">
        {legend}
      </legend>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

interface Control {
  id: string;
  name: string;
  defaultValue: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

interface FieldProps {
  name: keyof PartValues;
  label: string;
  hint?: string;
  state: PartFormState;
  wide?: boolean;
  /** How a stored value reads, if that is not the value itself. */
  describe?: (value: string) => string | undefined;
  children: (control: Control) => ReactNode;
}

/** A label, its control and the notes about it, tied together for screen readers. */
function Field({ name, label, hint, state, wide = false, describe, children }: FieldProps) {
  const value = state.values[name];
  const error = state.errors?.[name]?.join(" ");
  const stored = state.stored?.[name] ?? value;
  const notes = [
    { id: `${name}-hint`, text: hint, className: "text-muted" },
    { id: `${name}-error`, text: error, className: "font-medium text-alarm" },
    {
      id: `${name}-stored`,
      text: stored !== value && `Jetzt gespeichert: ${(describe?.(stored) ?? stored) || "nichts"}`,
      className: "border-l-2 border-gold pl-2 whitespace-pre-line",
    },
  ].filter((note) => note.text);

  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={name} className="mb-1.5 block font-medium">
        {label}
      </label>
      {children({
        id: name,
        name,
        defaultValue: value,
        className: "field",
        "aria-invalid": error !== undefined,
        "aria-describedby": notes.map((note) => note.id).join(" ") || undefined,
      })}
      {notes.map((note) => (
        <p key={note.id} id={note.id} className={`mt-1.5 text-sm ${note.className}`}>
          {note.text}
        </p>
      ))}
    </div>
  );
}

type ChoiceProps = Omit<FieldProps, "describe" | "children"> & {
  options: [value: string, label: string][];
};

function Choice({ options, ...field }: ChoiceProps) {
  return (
    <Field {...field} describe={(value) => options.find(([option]) => option === value)?.[1]}>
      {(control) => (
        // React resets a form after its action. A select takes a new default only if it starts anew.
        <select key={control.defaultValue} {...control} required>
          <option value="">Bitte wählen</option>
          {options.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
