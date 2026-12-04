import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SubstitutionMatrix from "./SubstitutionMatrix.vue";
import CompositionProfile from "./CompositionProfile.vue";
import DatasetStudio from "./DatasetStudio.vue";
import type { Statistics } from "../lib/domain";
// Synthetic fixture: this is test data, never used in production pages or final screenshots.
const stats: Statistics = {
  total: 4,
  types: [
    { label: "SNV", value: 3 },
    { label: "INSERTION", value: 1 },
  ],
  substitutions: [
    { label: "A>G", value: 2 },
    { label: "C>A", value: 1 },
  ],
  quality: [{ label: "Missing", value: 4 }],
  filters: [],
  positions: [],
  chromosomes: [{ label: "TEST", value: 4 }],
  transitions: 2,
  transversions: 1,
  titv: 2,
};
describe("genomic studio components", () => {
  it("shows 12 valid substitution cells, supports keyboard inspection and preserves counts in share mode", async () => {
    const w = mount(SubstitutionMatrix, {
      props: { data: stats.substitutions },
    });
    expect(w.findAll("g[role=button]")).toHaveLength(12);
    const cell = w.get('g[aria-label^="A>G，"]');
    await cell.trigger("keydown", { key: "Enter" });
    expect(w.get(".reading-peak").text()).toContain("2 条 · 66.7%");
    await w.setProps({ measure: "share" });
    expect(w.get('g[aria-label^="A>G，"] text').text()).toBe("66.7%");
    expect(w.get(".matrix-reading strong").text()).toBe("3");
    w.unmount();
  });
  it("drills into nonzero REF/ALT pairs by keyboard and leaves zero cells available for inspection", async () => {
    const w = mount(SubstitutionMatrix, {
      props: { data: stats.substitutions, interactive: true },
    });
    const zero = w.get('g[aria-label^="A>C，"]');
    await zero.trigger("click");
    expect(zero.attributes("aria-disabled")).toBe("true");
    expect(w.emitted("select")).toBeUndefined();
    await w.get('g[aria-label^="A>G，"]').trigger("keydown", { key: "Enter" });
    expect(w.emitted("select")).toEqual([["A", "G"]]);
    expect(w.get(".reading-peak").text()).toContain("转换");
    w.unmount();
  });
  it("disables empty export and does not show a fabricated peak", () => {
    const w = mount(SubstitutionMatrix, { props: { data: [] } });
    expect(w.get("button").attributes("disabled")).toBeDefined();
    expect(w.find(".reading-peak").exists()).toBe(false);
    expect(w.text()).toContain("没有可计入");
    w.unmount();
  });
  it("uses real category proportions and emits a usable classification filter", async () => {
    const w = mount(CompositionProfile, {
      props: { stats, interactive: true },
    });
    expect(w.get(".composition-ring strong").text()).toBe("75.0%");
    expect(w.findAll("svg circle")[1].attributes("stroke-dasharray")).toBe(
      "75 25",
    );
    await w.findAll("button.composition-row")[1].trigger("focus");
    expect(w.get(".composition-ring").text()).toContain("插入 · 1 条");
    expect(w.get(".composition-ring strong").text()).toBe("25.0%");
    await w.findAll("button.composition-row")[1].trigger("click");
    expect(w.emitted("select")).toEqual([["INSERTION"]]);
    w.unmount();
  });
  it("retains dataset selection and distinguishes missing reference from a real assembly", async () => {
    const w = mount(DatasetStudio, {
      props: {
        stats,
        datasets: [
          {
            id: 7,
            name: "SYNTHETIC.vcf",
            status: "READY",
            record_count: 4,
            samples: "TEST",
            reference_name: null,
            error: null,
            created: "2026-11-30",
          },
        ],
        selected: 7,
        filtered: true,
      },
    });
    expect(w.text()).toContain("参考版本未提供");
    expect(w.text()).not.toContain("GRCh38");
    await w.get("#active-dataset").setValue("");
    expect(w.emitted("select")).toEqual([[undefined]]);
    await w.get(".text-button").trigger("click");
    expect(w.emitted("reset")).toHaveLength(1);
    w.unmount();
  });
});
