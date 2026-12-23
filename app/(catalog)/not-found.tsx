import type { Metadata } from "next";

import { Link } from "@/components/link";

export const metadata: Metadata = { title: "Nicht gefunden" };

/** A draft looks the same to a reader as a part that does not exist. */
export default function PartNotFound() {
  return (
    <>
      <h1>Diese Seite gibt es nicht</h1>
      <p className="mt-3 mb-6 text-muted">
        Das Teil wurde nicht gefunden, oder die Seite ist der Redaktion vorbehalten.
      </p>
      <Link href="/" className="button button-primary">
        Zur Liste
      </Link>
    </>
  );
}
