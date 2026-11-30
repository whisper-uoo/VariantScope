import { describe, it, expect } from "vitest";
import { substitutionCells, qualityAvailability, fraction } from "./studio";
import type { Statistics } from "./domain";
// Explicit synthetic fixtures verify arithmetic; production only consumes backend results.
describe("scientific studio projections", () => {
  it("maps REF to rows and ALT to columns, excluding diagonal and nonstandard bases", () => {
    const cells = substitutionCells([
      { label: "C>T", value: 3 },
      { label: "C>T", value: 2 },
      { label: "A>G", value: 1 },
      { label: "N>A", value: 99 },
      { label: "A>A", value: 50 },
    ]);
    expect(cells).toHaveLength(16);
    expect(cells.filter((x) => x.applicable)).toHaveLength(12);
    expect(cells.find((x) => x.key === "C>T")).toMatchObject({
      row: 1,
      col: 3,
      value: 5,
      transition: true,
    });
    expect(cells.reduce((a, x) => a + x.value, 0)).toBe(6);
    expect(cells.filter((x) => x.transition)).toHaveLength(4);
  });
  it("keeps missing quality separate from a provided zero-score bin", () => {
    const q = qualityAvailability({
      quality: [
        { label: "Missing", value: 5 },
        { label: "[0,20)", value: 2 },
      ],
    } as Statistics);
    expect(q).toEqual({ missing: 5, provided: 2 });
  });
  it("keeps empty proportions finite without inventing observations", () => {
    expect(fraction(0, 0)).toBe(0);
    expect(fraction(3, 4)).toBe(75);
    expect(substitutionCells([]).every((x) => x.value === 0)).toBe(true);
  });
});
