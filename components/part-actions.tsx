"use client";

import { useActionState } from "react";

import { setPublished } from "@/app/(catalog)/parts/actions";

import { Link } from "./link";

interface Props {
  id: number;
  version: number;
  published: boolean;
}

/** The likely next step comes first and is filled: publish a draft, edit a published part. */
export function PartActions({ id, version, published }: Props) {
  const [message, submit, pending] = useActionState(setPublished, undefined);
  const edit = (
    <Link
      key="edit"
      href={`/parts/${String(id)}/edit`}
      className={published ? "button button-primary" : "button"}
    >
      Bearbeiten
    </Link>
  );
  const publish = (
    <button
      key="publish"
      type="submit"
      className={published ? "button" : "button button-primary"}
      aria-disabled={pending}
    >
      {published ? "Zurückziehen" : "Veröffentlichen"}
    </button>
  );
  return (
    <form
      action={submit}
      onSubmit={(event) => {
        // Instead of `disabled`, which would take the focus away from the button.
        if (pending) event.preventDefault();
      }}
      className="mt-4 flex flex-wrap gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="published" value={String(!published)} />
      {published ? [edit, publish] : [publish, edit]}
      <p role="status" className="basis-full empty:hidden">
        {message}
      </p>
    </form>
  );
}
