<script setup lang="ts">
import { computed, ref } from "vue";
import type { Statistics } from "../lib/domain";
import {
  groupCount,
  number,
  percentage,
  orderedTypes,
  typeColors,
  typeNames,
} from "../lib/domain";
import { fraction } from "../lib/studio";
import { downloadSvgElement } from "../lib/svgExport";
import UiIcon from "./UiIcon.vue";
const p = defineProps<{ stats: Statistics; interactive?: boolean }>();
const emit = defineEmits<{ select: [string] }>();
const inspected = ref("");
const groups = computed(() => {
  let offset = 0;
  return orderedTypes(p.stats.types).map((x) => {
    const start = offset;
    offset += fraction(x.value, p.stats.total);
    return { ...x, start, share: fraction(x.value, p.stats.total) };
  });
});
const snv = computed(() => groupCount(p.stats, "SNV"));
const hovered = computed(() =>
  groups.value.find(({ label }) => label === inspected.value),
);
const labelFor = (label: string) => typeNames[label] || label;
const ring = ref<SVGSVGElement>();
function download() {
  if (!ring.value) return;
  const ns = "http://www.w3.org/2000/svg",
    exported = document.createElementNS(ns, "svg");
  exported.setAttribute("xmlns", ns);
  exported.setAttribute("viewBox", "0 0 420 180");
  exported.setAttribute(
    "style",
    "background:#fffefa;font-family:-apple-system,BlinkMacSystemFont,sans-serif;color:#355b4b",
  );
  const ringClone = ring.value.cloneNode(true) as SVGSVGElement;
  ringClone.setAttribute("x", "8");
  ringClone.setAttribute("y", "35");
  ringClone.setAttribute("width", "112");
  ringClone.setAttribute("height", "112");
  exported.append(ringClone);
  function label(text: string, x: number, y: number, size = 12) {
    const el = document.createElementNS(ns, "text");
    el.textContent = text;
    el.setAttribute("x", String(x));
    el.setAttribute("y", String(y));
    el.setAttribute("fill", "#355b4b");
    el.setAttribute("font-size", String(size));
    exported.append(el);
  }
  label("VariantScope · 变异类型 · 当前筛选范围", 14, 22, 13);
  label(percentage(snv.value, p.stats.total), 35, 89, 18);
  label("SNV 占比", 41, 106, 10);
  groups.value.forEach((x, i) => {
    label(typeNames[x.label] || x.label, 145, 49 + i * 23);
    label(
      `${number(x.value)} 条 · ${percentage(x.value, p.stats.total)}`,
      265,
      49 + i * 23,
    );
  });
  downloadSvgElement(exported, "VariantScope-variant-composition.svg");
}
</script>
<template>
  <div class="composition-profile">
    <button
      class="icon-button composition-export"
      aria-label="导出变异构成 SVG"
      :disabled="!stats.total"
      title="导出 SVG"
      @click="download"
    >
      <UiIcon name="download" />
    </button>
    <div class="composition-ring">
      <svg
        ref="ring"
        viewBox="0 0 112 112"
        role="img"
        :aria-label="`SNV 占 ${percentage(snv, stats.total)}，全部分类按真实比例绘制`"
      >
        <circle
          cx="56"
          cy="56"
          r="46"
          fill="none"
          stroke="currentColor"
          stroke-opacity=".12"
          stroke-width="7"
        />
        <circle
          v-for="x in groups"
          :key="x.label"
          cx="56"
          cy="56"
          r="46"
          fill="none"
          :stroke="typeColors[x.label] || '#879ca5'"
          stroke-width="7"
          pathLength="100"
          :stroke-dasharray="`${x.share} ${100 - x.share}`"
          :stroke-dashoffset="-x.start"
          transform="rotate(-90 56 56)"
          :class="{ 'composition-segment': interactive }"
          @pointerenter="inspected = x.label"
          @pointerleave="inspected = ''"
          @click="interactive && emit('select', x.label)"
        >
          <title>
            {{ labelFor(x.label) }} · {{ number(x.value) }} 条 ·
            {{ percentage(x.value, stats.total) }}
          </title>
        </circle>
      </svg>
      <div>
        <strong>{{ percentage(hovered?.value ?? snv, stats.total) }}</strong>
        <span>{{
          hovered
            ? `${labelFor(hovered.label)} · ${number(hovered.value)} 条`
            : "SNV 占比"
        }}</span>
      </div>
    </div>
    <div class="composition-list">
      <component
        :is="interactive ? 'button' : 'div'"
        v-for="x in groups"
        :key="x.label"
        class="composition-row"
        @pointerenter="inspected = x.label"
        @pointerleave="inspected = ''"
        @focus="inspected = x.label"
        @blur="inspected = ''"
        @click="interactive && $emit('select', x.label)"
        ><span
          ><i :style="{ background: typeColors[x.label] }" />{{
            typeNames[x.label] || x.label
          }}</span
        ><b class="tabular">{{ number(x.value) }}</b
        ><small class="tabular">{{
          percentage(x.value, stats.total)
        }}</small></component
      >
      <p v-if="!stats.total">当前范围无记录</p>
    </div>
  </div>
</template>
