import { expect, test } from "bun:test";

import type { Part } from "@/db/schema";
import { compareParts } from "@/lib/compare";

const part = (change: Partial<Part>): Part => ({
  id: 1,
  number: "A",
  name: "A",
  description: "",
  category: "relay",
  manufacturer: "Probenetz",
  voltage: 24,
  current: 2.5,
  minTemp: -25,
  maxTemp: 60,
  protection: "IP20",
  specs: [],
  published: true,
  version: 1,
  updatedAt: new Date(0),
  searchText: "",
  ...change,
});

test("marks the rows whose values differ", () => {
  const rows = compareParts([part({}), part({ voltage: 48 }), part({})]);
  expect(rows.filter((row) => row.differs)).toEqual([
    {
      label: "Nennspannung",
      values: ["24\u00a0V", "48\u00a0V", "24\u00a0V"],
      differs: true,
    },
  ]);
});

test("a property that one part lacks is a difference, whatever the order of the list", () => {
  const coil = { label: "Spule", value: "24 V DC" };
  const width = { label: "Breite", value: "6 mm" };
  const rows = compareParts([part({ specs: [coil, width] }), part({ specs: [width] })]);
  expect(rows.slice(-2)).toEqual([
    { label: "Spule", values: ["24 V DC", undefined], differs: true },
    { label: "Breite", values: ["6 mm", "6 mm"], differs: false },
  ]);
});
