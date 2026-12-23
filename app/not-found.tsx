import type { Metadata } from "next";

import { Link } from "@/components/link";

export const metadata: Metadata = { title: "Nicht gefunden" };

/** For addresses the app does not know. Missing parts have their own page in (catalog). */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-20">
      <h1>Diese Seite gibt es nicht</h1>
      <p className="mt-3 mb-6 text-muted">Vielleicht ist die Adresse nicht vollständig.</p>
      <Link href="/" className="button button-primary">
        Zur Liste
      </Link>
    </main>
  );
}
