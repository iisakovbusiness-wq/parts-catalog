import { protection } from "@/db/schema";
import { categoryLabels, degrees } from "@/lib/format";
import { coldestOptions, type Filter, listHref, sortParam } from "@/lib/search-params";

import { FilterForm } from "./filter-form";
import { SearchIcon } from "./icons";

interface Props {
  filter: Filter;
  manufacturers: string[];
  activeCount: number;
}

export function Filters({ filter, manufacturers, activeCount }: Props) {
  return (
    <FilterForm address={listHref(filter)}>
      <label htmlFor="q" className="font-semibold">
        Suche
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={filter.q}
          maxLength={100}
          aria-describedby="q-hint"
          className="field"
        />
        <button type="submit" className="button button-primary px-3">
          <SearchIcon />
          <span className="sr-only">Suchen</span>
        </button>
      </div>
      <p id="q-hint" className="mt-1.5 text-sm text-muted">
        Teilenummer, Name oder Beschreibung
      </p>
      <input type="hidden" name="sort" value={sortParam(filter.sort)} />

      <details className="filters mt-4 xl:mt-6">
        <summary className="button w-full">
          Filter{activeCount > 0 && ` (${String(activeCount)} aktiv)`}
        </summary>
        <div className="grid gap-6 py-4 sm:max-xl:grid-cols-2 lg:max-xl:grid-cols-4 xl:py-0">
          <Options
            legend="Kategorie"
            name="category"
            type="checkbox"
            options={Object.entries(categoryLabels)}
            selected={filter.category}
          />
          <Options
            legend="Hersteller"
            name="manufacturer"
            type="checkbox"
            options={manufacturers.map((name) => [name, name])}
            selected={filter.manufacturer}
          />
          <Options
            legend="Einsetzbar bis"
            name="minTemp"
            type="radio"
            options={[
              ["", "beliebig"],
              ...coldestOptions.map((value): Option => [String(value), degrees(value)]),
            ]}
            selected={[String(filter.minTemp ?? "")]}
            columns
          />
          <Options
            legend="Schutzart"
            name="protection"
            type="checkbox"
            options={protection.enumValues.map((value) => [value, value])}
            selected={filter.protection}
            columns
          />
          <button type="submit" className="button button-primary">
            Filter anwenden
          </button>
        </div>
      </details>
    </FilterForm>
  );
}

type Option = [value: string, label: string];

interface OptionsProps {
  legend: string;
  name: string;
  type: "checkbox" | "radio";
  options: Option[];
  selected: string[];
  /** For short labels: two next to each other. */
  columns?: boolean;
}

function Options({ legend, name, type, options, selected, columns = false }: OptionsProps) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{legend}</legend>
      <div className={columns ? "grid grid-cols-2" : "grid"}>
        {options.map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 lg:min-h-8"
          >
            <input
              type={type}
              name={name}
              value={value}
              defaultChecked={selected.includes(value)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
