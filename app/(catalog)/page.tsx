import type { Metadata } from "next";

import { Filters } from "@/components/filters";
import { RemoveIcon } from "@/components/icons";
import { Link } from "@/components/link";
import { Pagination } from "@/components/pagination";
import { PartsTable } from "@/components/parts-table";
import { listManufacturers, searchParts } from "@/lib/parts";
import { activeFilters, parseFilter } from "@/lib/search-params";
import { requireViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Bauteile" };

export default async function PartsPage({ searchParams }: PageProps<"/">) {
  const { role } = await requireViewer();
  const filter = parseFilter(await searchParams);
  const [{ parts, total, page, pageCount }, manufacturers] = await Promise.all([
    searchParts(role, filter),
    listManufacturers(role),
  ]);
  const active = activeFilters(filter);

  return (
    <div className="xl:grid xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-12">
      <Filters filter={filter} manufacturers={manufacturers} activeCount={active.length} />

      <section aria-labelledby="results" className="mt-6 xl:mt-0">
        <div className="flex items-baseline justify-between gap-4">
          <h1 id="results">Bauteile</h1>
          <p role="status" className="text-muted">
            {total === 1 ? "1 Teil" : `${String(total)} Teile`}
          </p>
        </div>

        {active.length > 0 && (
          <ul aria-label="Aktive Filter" className="mt-3 flex flex-wrap items-center gap-2">
            {active.map(({ label, removeHref }) => (
              <li key={removeHref}>
                <Link
                  href={removeHref}
                  className="flex min-h-10 items-center gap-2 rounded border border-line bg-white px-3 hover:border-forest lg:min-h-8"
                >
                  {label}
                  <RemoveIcon />
                  <span className="sr-only">entfernen</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/" className="link flex min-h-10 items-center px-2 lg:min-h-8">
                Alle entfernen
              </Link>
            </li>
          </ul>
        )}

        {total === 0 ? (
          <p className="mt-6 border-t border-line pt-6">
            Kein Teil passt zu dieser Auswahl. Mit weniger Filtern oder einem kürzeren Suchwort
            werden es mehr.
          </p>
        ) : (
          <PartsTable parts={parts} filter={filter} />
        )}
        <Pagination filter={filter} page={page} pageCount={pageCount} />
      </section>
    </div>
  );
}
