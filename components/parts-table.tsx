import type { Part } from "@/db/schema";
import { amperes, temperatureRange, volts } from "@/lib/format";
import { type Filter, listHref, type SortColumn } from "@/lib/search-params";

import { AscendingIcon, DescendingIcon } from "./icons";
import { Link } from "./link";
import { Status } from "./status";

/** Numeric columns, and the protection class with its number, are aligned to the right. */
const columns: { name: SortColumn; label: string; numeric?: boolean }[] = [
  { name: "number", label: "Teilenummer" },
  { name: "name", label: "Bezeichnung" },
  { name: "manufacturer", label: "Hersteller" },
  { name: "voltage", label: "Spannung", numeric: true },
  { name: "current", label: "Strom", numeric: true },
  { name: "minTemp", label: "Temperatur", numeric: true },
  { name: "protection", label: "Schutzart", numeric: true },
];

interface Props {
  parts: Part[];
  filter: Filter;
}

/**
 * One table for every width. Where it does not fit, each row becomes a card and the head a row of
 * links for sorting. The roles are written out because a table laid out differently loses them.
 */
export function PartsTable({ parts, filter }: Props) {
  return (
    <form action="/compare" className="mt-4">
      <table role="table" className="w-full max-lg:block">
        <caption className="sr-only">Gefundene Bauteile</caption>
        <thead role="rowgroup" className="max-lg:block">
          <tr
            role="row"
            className="border-b border-ink max-lg:flex max-lg:flex-wrap max-lg:gap-x-5 max-lg:before:w-full max-lg:before:text-muted max-lg:before:content-['Sortieren_nach']"
          >
            <th role="columnheader" scope="col" className="w-10 max-lg:hidden">
              <span className="sr-only">Vergleichen</span>
            </th>
            {columns.map((column) => (
              <SortHeader key={column.name} {...column} filter={filter} />
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-lg:block">
          {parts.map((part) => (
            <Row key={part.id} part={part} />
          ))}
        </tbody>
      </table>
      <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-ink bg-paper py-3">
        <p className="text-muted">Zwei bis vier Teile ankreuzen</p>
        <button type="submit" className="button">
          Vergleichen
        </button>
      </div>
    </form>
  );
}

function SortHeader({
  name,
  label,
  numeric,
  filter,
}: (typeof columns)[number] & { filter: Filter }) {
  const active = filter.sort.column === name;
  const { descending } = filter.sort;
  return (
    <th
      role="columnheader"
      scope="col"
      aria-sort={active ? (descending ? "descending" : "ascending") : undefined}
      className={`font-medium lg:pl-4 ${numeric ? "lg:text-right" : "text-left"}`}
    >
      <Link
        href={listHref(filter, { sort: { column: name, descending: active && !descending } })}
        className={`inline-flex min-h-11 items-center gap-1 hover:underline lg:min-h-10 ${active ? "font-semibold" : ""}`}
      >
        {label}
        {active && (descending ? <DescendingIcon /> : <AscendingIcon />)}
      </Link>
    </th>
  );
}

function Row({ part }: { part: Part }) {
  return (
    <tr
      role="row"
      className="border-b border-line hover:bg-mist has-checked:bg-mist max-lg:relative max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:gap-x-4 max-lg:py-2 max-lg:pl-9"
    >
      <td role="cell" className="max-lg:absolute max-lg:top-2 max-lg:left-0">
        <label className="flex size-11 cursor-pointer items-center lg:size-10 lg:justify-center">
          <input
            type="checkbox"
            name="id"
            value={part.id}
            aria-label={`${part.number} vergleichen`}
          />
        </label>
      </td>
      <th
        role="rowheader"
        scope="row"
        className="text-left font-medium whitespace-nowrap max-lg:grow lg:pl-4"
      >
        <Link
          href={`/parts/${String(part.id)}`}
          className="link inline-flex min-h-11 items-center lg:min-h-8"
        >
          {part.number}
        </Link>
      </th>
      <td role="cell" className="max-lg:order-1 max-lg:w-full lg:py-1.5 lg:pl-4">
        {part.name}
        {!part.published && (
          <>
            &ensp;
            <Status published={false} />
          </>
        )}
      </td>
      <td
        role="cell"
        className="text-muted max-lg:order-1 max-lg:w-full lg:pl-4 lg:whitespace-nowrap"
      >
        {part.manufacturer}
      </td>
      <td role="cell" className="whitespace-nowrap max-lg:order-1 lg:pl-4 lg:text-right">
        {volts(part.voltage)}
      </td>
      <td role="cell" className="whitespace-nowrap max-lg:order-1 lg:pl-4 lg:text-right">
        {amperes(part.current)}
      </td>
      <td role="cell" className="whitespace-nowrap max-lg:order-1 lg:pl-4 lg:text-right">
        {temperatureRange(part)}
      </td>
      <td role="cell" className="max-lg:order-1 lg:pl-4 lg:text-right">
        {part.protection}
      </td>
    </tr>
  );
}
