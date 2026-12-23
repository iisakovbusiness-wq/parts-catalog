import type { Metadata } from "next";
import type { ReactNode } from "react";

import { RemoveIcon } from "@/components/icons";
import { Link } from "@/components/link";
import { compareParts, comparisonHref, parseComparison } from "@/lib/compare";
import { findParts } from "@/lib/parts";
import { requireViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Vergleich" };

export default async function ComparePage({ searchParams }: PageProps<"/compare">) {
  const { role } = await requireViewer();
  const { ids, tooMany, onlyDifferences } = parseComparison(await searchParams);
  const parts = await findParts(role, ids);

  if (parts.length < 2) {
    return (
      <>
        <h1>Vergleich</h1>
        <p className="mt-3 mb-6">
          Zum Vergleichen gehören mindestens zwei Teile. In der Liste lassen sie sich ankreuzen.
        </p>
        <Link href="/" className="button button-primary">
          Zur Liste
        </Link>
      </>
    );
  }

  const shownIds = parts.map((part) => part.id);
  const rows = compareParts(parts);
  const differences = rows.filter((row) => row.differs);

  return (
    <>
      <Link href="/" className="link inline-flex min-h-8 items-center">
        Zur Liste
      </Link>
      <h1 className="mt-3">Vergleich</h1>
      <p className="mt-1 text-muted">
        Unterschiedlich: {differences.length} von {rows.length} Angaben.
        {tooMany && " Mehr als vier Teile passen nicht nebeneinander, die übrigen fehlen hier."}
      </p>
      <ul aria-label="Ansicht" className="mt-4 flex gap-2">
        {[
          { label: "Alle Angaben", value: false },
          { label: "Nur Unterschiede", value: true },
        ].map(({ label, value }) => (
          <li key={label}>
            <Link
              href={comparisonHref(shownIds, value)}
              aria-current={value === onlyDifferences ? "true" : undefined}
              className="button aria-[current]:bg-forest aria-[current]:text-white"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>

      {/* On phones the name of a row moves above its values, so that they get the whole width. */}
      <div
        className="relative mt-6 overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Vergleichstabelle"
      >
        <table role="table" className="w-full max-md:block md:table-fixed">
          <thead role="rowgroup" className="max-md:block">
            <Row count={parts.length} className="border-ink align-top">
              <th role="columnheader" scope="col" className="w-72 max-md:hidden">
                <span className="sr-only">Angabe</span>
              </th>
              {parts.map((part) => (
                <th
                  key={part.id}
                  role="columnheader"
                  scope="col"
                  className="pb-3 text-left font-normal md:pl-4"
                >
                  <Link href={`/parts/${String(part.id)}`} className="link font-medium">
                    {part.number}
                  </Link>
                  <span className="mt-1 block text-muted wrap-anywhere hyphens-auto max-md:text-sm">
                    {part.name}
                  </span>
                  {parts.length > 2 && (
                    <Link
                      href={comparisonHref(
                        shownIds.filter((id) => id !== part.id),
                        onlyDifferences,
                      )}
                      className="mt-1 inline-flex min-h-8 items-center gap-1.5 hover:underline max-md:text-sm"
                    >
                      <RemoveIcon />
                      Entfernen<span className="sr-only">: {part.number}</span>
                    </Link>
                  )}
                </th>
              ))}
            </Row>
          </thead>
          <tbody role="rowgroup" className="max-md:block">
            {(onlyDifferences ? differences : rows).map(({ label, values, differs }) => (
              <Row
                key={label}
                count={parts.length}
                className={`border-line ${differs ? "bg-straw" : ""}`}
              >
                <th
                  role="rowheader"
                  scope="row"
                  className="text-left font-normal text-muted max-md:col-span-full max-md:pt-2 max-md:text-sm md:py-2.5 md:pl-3"
                >
                  {label}
                  {differs && <span className="font-medium text-ink">, unterschiedlich</span>}
                </th>
                {values.map((value, index) => (
                  <td
                    key={shownIds[index]}
                    role="cell"
                    className="wrap-anywhere hyphens-auto max-md:pb-2 md:py-2.5 md:pl-4"
                  >
                    {value ?? "keine Angabe"}
                  </td>
                ))}
              </Row>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Row({
  count,
  className,
  children,
}: {
  count: number;
  className: string;
  children: ReactNode;
}) {
  return (
    <tr
      role="row"
      style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(6.25rem, 1fr))` }}
      className={`border-b max-md:grid max-md:min-w-fit max-md:gap-x-2 max-md:px-2 ${className}`}
    >
      {children}
    </tr>
  );
}
