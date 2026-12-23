/** Only editors see this, for a reader every part is published. */
export function Status({ published }: { published: boolean }) {
  return published ? (
    <span className="text-muted">Veröffentlicht</span>
  ) : (
    <span className="rounded-sm border border-gold bg-straw px-1.5 py-0.5 font-medium">
      Entwurf
    </span>
  );
}
