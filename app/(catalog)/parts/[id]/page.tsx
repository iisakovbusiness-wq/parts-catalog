import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { Link } from "@/components/link";
import { PartActions } from "@/components/part-actions";
import { Status } from "@/components/status";
import { dataSheet, moment } from "@/lib/format";
import { partId } from "@/lib/part-input";
import { findPart } from "@/lib/parts";
import { requireViewer } from "@/lib/viewer";

type Props = PageProps<"/parts/[id]">;

/** Read once per request, for the title and for the page. */
const loadPart = cache(async (id: string) => {
  const { role } = await requireViewer();
  const { data } = partId.safeParse(id);
  const part = data === undefined ? undefined : await findPart(role, data);
  return part ?? notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const part = await loadPart((await params).id);
  return { title: part.number };
}

export default async function PartPage({ params }: Props) {
  const part = await loadPart((await params).id);
  const { role } = await requireViewer();

  return (
    <>
      <Link href="/" className="link inline-flex min-h-8 items-center">
        Zur Liste
      </Link>
      <article className="mt-3 lg:grid lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div>
          <h1>{part.name}</h1>
          <p className="mt-1 text-lg text-muted">{part.number}</p>
          <p className="mt-5 max-w-prose whitespace-pre-line">{part.description}</p>

          {role === "editor" && (
            <section aria-label="Redaktion" className="mt-6 border-t border-line pt-4">
              <p>
                <Status published={part.published} />
                <span className="ml-3 text-muted">
                  Version {part.version} vom {moment(part.updatedAt)}
                </span>
              </p>
              <PartActions id={part.id} version={part.version} published={part.published} />
            </section>
          )}
        </div>

        <section aria-labelledby="data" className="mt-8 lg:mt-1">
          <h2 id="data" className="text-lg font-semibold">
            Technische Daten
          </h2>
          <dl className="mt-2 border-t border-ink">
            {dataSheet(part).map(({ label, value }) => (
              <div
                key={label}
                className="grid grid-cols-[minmax(9rem,2fr)_3fr] gap-4 border-b border-line py-2.5 wrap-anywhere hyphens-auto"
              >
                <dt className="text-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </>
  );
}
