import { describe, expect, test } from "bun:test";
import { z } from "zod";

import { partId, partInput, partVersion, type PartValues, toValues } from "@/lib/part-input";

const valid: PartValues = {
  number: " BN-1 ",
  name: "Schalter",
  description: "Erste Zeile\r\nZweite Zeile",
  category: "sensor",
  manufacturer: "Beispielwerk Nord",
  voltage: "24",
  current: "0,25",
  minTemp: "−25",
  maxTemp: "70",
  protection: "IP67",
  specs: "Ausgang: PNP\r\n\r\nEingang: 24 V: stabil",
};

const errors = (change: Partial<PartValues>) => {
  const { error } = partInput.safeParse({ ...valid, ...change });
  return error ? z.flattenError(error).fieldErrors : {};
};

test("reads numbers the way they are written in German", () => {
  expect(partInput.parse(valid)).toMatchObject({ number: "BN-1", current: 0.25, minTemp: -25 });
  expect(partInput.parse({ ...valid, current: "0.25" }).current).toBe(0.25);
});

test("a line break counts as one character, whatever the browser sends", () => {
  expect(partInput.parse(valid).description).toBe("Erste Zeile\nZweite Zeile");
});

test("reads one property per line, the value may contain a colon", () => {
  expect(partInput.parse(valid).specs).toEqual([
    { label: "Ausgang", value: "PNP" },
    { label: "Eingang", value: "24 V: stabil" },
  ]);
});

test("what is stored comes back into the form unchanged", () => {
  const stored = partInput.parse(valid);
  expect(partInput.parse(toValues(stored))).toEqual(stored);
});

describe("refuses", () => {
  test.each([
    ["number", " "],
    ["number", "x".repeat(41)],
    ["name", "A\u0000B"],
    ["description", "A\u0000B"],
    ["category", "motor"],
    ["protection", ""],
    ["voltage", "1.000,5"],
    ["voltage", "-5"],
    ["current", "viel"],
    ["minTemp", "-25,5"],
    ["specs", "Ausgang PNP"],
    ["specs", ": PNP"],
    ["specs", "Ausgang: PNP\nAusgang: NPN"],
    ["specs", "Hersteller: ein anderer"],
  ] as const)("%s = %j", (field, value) => {
    expect(Object.keys(errors({ [field]: value }))).toEqual([field]);
  });

  test("a range that is upside down", () => {
    expect(errors({ minTemp: "80" })).toEqual({
      maxTemp: ["Muss mindestens so hoch sein wie die Mindesttemperatur."],
    });
  });

  test("a missing field and a file in place of a text", () => {
    expect(partInput.safeParse({ ...valid, number: undefined }).success).toBe(false);
    expect(partInput.safeParse({ ...valid, name: new File([], "x") }).success).toBe(false);
  });
});

test.each(["0", "-1", "1.5", "1e3", " 7", "abc", "", "2147483648"])("%j is no id", (id) => {
  expect(partId.safeParse(id).success).toBe(false);
});

test("the largest id the column can hold is one", () => {
  expect(partId.parse("2147483647")).toBe(2147483647);
});

test("a version leaves room for the next one", () => {
  expect(partVersion.safeParse({ id: "1", version: "2147483646" }).success).toBe(true);
  expect(partVersion.safeParse({ id: "1", version: "2147483647" }).success).toBe(false);
});
