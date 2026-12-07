import { describe, expect, it } from "vitest";
import { emptyFilters } from "./domain";
import { positionBounds, positionFilters } from "./positions";

describe("genomic position intervals", () => {
  it("uses adjacent, 1-based closed bins", () => {
    expect(positionBounds(0)).toEqual({ start: 1n, end: 1_000_000n });
    expect(positionBounds(1)).toEqual({ start: 1_000_001n, end: 2_000_000n });
  });

  it("preserves the applied extent when drilling into an overlapping bin", () => {
    const bin = { chromosome: "chr2", bin: 1, value: 3 };
    expect(
      positionFilters(bin, {
        ...emptyFilters(),
        start: "1.2e6",
        end: "1500000",
      }),
    ).toEqual({ chrom: "chr2", start: "1200000", end: "1500000" });
  });

  it("keeps the terminal long coordinate exact", () => {
    const bin = { chromosome: "chr2", bin: 9_223_372_036_854, value: 1 };
    expect(positionFilters(bin, emptyFilters()).end).toBe(
      "9223372036854775807",
    );
  });
});
