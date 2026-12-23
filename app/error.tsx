"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-20">
      <h1>Das hat nicht geklappt</h1>
      <p className="mt-3 text-muted">
        Die Seite konnte nicht geladen werden. Oft hilft ein zweiter Versuch.
      </p>
      <button type="button" className="button button-primary mt-6" onClick={retry}>
        Noch einmal versuchen
      </button>
    </main>
  );
}
