import { type Filter, listHref, shownPages } from "@/lib/search-params";

import { Link } from "./link";

interface Props {
  filter: Filter;
  page: number;
  pageCount: number;
}

export function Pagination({ filter, page, pageCount }: Props) {
  if (pageCount === 1) return null;
  const shown = shownPages(page, pageCount);
  return (
    <nav aria-label="Seiten" className="mt-4">
      <ul className="flex flex-wrap items-center gap-1">
        {page > 1 && <PageLink label="Zurück" href={listHref(filter, { page: page - 1 })} />}
        {shown.map((number, index) => (
          <PageLink
            key={number}
            label={String(number)}
            href={listHref(filter, { page: number })}
            current={number === page}
            afterGap={number - (shown[index - 1] ?? 0) > 1}
          />
        ))}
        {page < pageCount && (
          <PageLink label="Weiter" href={listHref(filter, { page: page + 1 })} />
        )}
      </ul>
    </nav>
  );
}

interface PageLinkProps {
  label: string;
  href: string;
  current?: boolean;
  afterGap?: boolean;
}

function PageLink({ label, href, current = false, afterGap = false }: PageLinkProps) {
  return (
    <li className="flex items-center">
      {afterGap && <span className="px-2 text-muted">bis</span>}
      <Link
        href={href}
        aria-current={current ? "page" : undefined}
        className="flex min-h-11 min-w-11 items-center justify-center rounded px-3 hover:bg-mist aria-[current]:bg-forest aria-[current]:text-white lg:min-h-10 lg:min-w-10"
      >
        {label}
      </Link>
    </li>
  );
}
