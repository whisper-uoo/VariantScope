import type { Distribution, Statistics } from "./domain";
export const bases = ["A", "C", "G", "T"] as const;
export const transitions = new Set(["A>G", "G>A", "C>T", "T>C"]);
export function substitutionCells(data: Distribution[]) {
  const counts = new Map<string, number>();
  for (const x of data)
    if (/^[ACGT]>[ACGT]$/.test(x.label) && x.label[0] !== x.label[2])
      counts.set(x.label, (counts.get(x.label) || 0) + x.value);
  return bases.flatMap((ref, row) =>
    bases.map((alt, col) => ({
      key: `${ref}>${alt}`,
      ref,
      alt,
      row,
      col,
      applicable: ref !== alt,
      value: counts.get(`${ref}>${alt}`) || 0,
      transition: transitions.has(`${ref}>${alt}`),
    })),
  );
}
export function qualityAvailability(stats: Statistics) {
  const missing = stats.quality
    .filter((x) => x.label === "Missing")
    .reduce((a, x) => a + x.value, 0);
  return {
    missing,
    provided: stats.quality
      .filter((x) => x.label !== "Missing")
      .reduce((a, x) => a + x.value, 0),
  };
}
export function fraction(value: number, total: number) {
  return total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
}
