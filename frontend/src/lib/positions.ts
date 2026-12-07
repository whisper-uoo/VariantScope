import type { Filters, PositionBin } from "./domain";

const binSize = 1_000_000n;
const maxPosition = 9_223_372_036_854_775_807n;

export function positionBounds(bin: number) {
  const offset = BigInt(bin) * binSize;
  const end = offset + binSize;
  return { start: offset + 1n, end: end < maxPosition ? end : maxPosition };
}

export function positionLabel(bin: number) {
  const { start, end } = positionBounds(bin);
  return `${start.toLocaleString("en-US")}–${end.toLocaleString("en-US")}`;
}

function appliedCoordinate(value: string, fallback: bigint) {
  const parts = /^\+?(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(value.trim());
  if (!parts || !value.trim()) return fallback;
  const fraction = parts[2] ?? "";
  const digits = BigInt(parts[1] + fraction || "0");
  if (digits === 0n) return 0n;
  // Applied coordinates have already passed the server's integer check.
  const scale = Number(parts[3] ?? 0) - fraction.length;
  return scale < 0
    ? digits / 10n ** BigInt(-scale)
    : digits * 10n ** BigInt(scale);
}

export function positionFilters(bin: PositionBin, current: Filters) {
  const { start, end } = positionBounds(bin.bin);
  const previousStart = appliedCoordinate(current.start, 0n);
  const previousEnd = appliedCoordinate(current.end, maxPosition);
  return {
    chrom: bin.chromosome,
    start: String(previousStart > start ? previousStart : start),
    end: String(previousEnd < end ? previousEnd : end),
  };
}
