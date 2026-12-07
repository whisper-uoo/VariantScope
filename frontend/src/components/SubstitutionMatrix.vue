<script setup lang="ts">
import { computed, ref } from "vue";
import type { Distribution } from "../lib/domain";
import { number, percentage } from "../lib/domain";
import { bases, substitutionCells } from "../lib/studio";
import UiIcon from "./UiIcon.vue";
import { downloadSvgElement } from "../lib/svgExport";
const p = withDefaults(
  defineProps<{
    data: Distribution[];
    measure?: "count" | "share";
    interactive?: boolean;
  }>(),
  { measure: "count" },
);
const emit = defineEmits<{ select: [string, string] }>();
function activate(cell: ReturnType<typeof substitutionCells>[number]) {
  if (!cell.applicable) return;
  active.value = cell.key;
  if (p.interactive && cell.value > 0) {
    const [ref, alt] = cell.key.split(">");
    emit("select", ref, alt);
  }
}
const cells = computed(() => substitutionCells(p.data));
const total = computed(() => cells.value.reduce((a, x) => a + x.value, 0));
const max = computed(() => Math.max(1, ...cells.value.map((x) => x.value)));
const active = ref("");
const chosen = computed(() =>
  cells.value.find((x) => x.key === active.value && x.applicable),
);
const peak = computed(
  () =>
    cells.value
      .filter((x) => x.applicable)
      .slice()
      .sort((a, b) => b.value - a.value)[0],
);
const svg = ref<SVGSVGElement>();
function fill(x: ReturnType<typeof substitutionCells>[number]) {
  if (!x.applicable) return "#edf1ef";
  const start = x.transition ? [222, 239, 232] : [235, 231, 244];
  const end = x.transition ? [36, 126, 120] : [129, 117, 182];
  const f = x.value / max.value;
  return `rgb(${start.map((v, i) => Math.round(v + (end[i] - v) * f)).join(",")})`;
}
function download() {
  if (!svg.value) return;
  const exported = svg.value.cloneNode(true) as SVGSVGElement;
  exported.style.background = "#fffefa";
  downloadSvgElement(exported, "VariantScope-substitution-matrix.svg");
}
</script>
<template>
  <section class="matrix-panel">
    <header class="studio-panel-heading">
      <div>
        <h2>碱基替换图谱</h2>
      </div>
      <button
        class="icon-button"
        aria-label="导出替换矩阵 SVG"
        title="导出 SVG"
        :disabled="!total"
        @click="download"
      >
        <UiIcon name="download" />
      </button>
    </header>
    <div class="matrix-body">
      <svg
        ref="svg"
        class="substitution-matrix"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 450 294"
        role="group"
        :aria-label="`标准碱基 SNV 替换矩阵，共 ${number(total)} 条。REF 为行，ALT 为列`"
        style="
          font-family:
            -apple-system, BlinkMacSystemFont, &quot;PingFang SC&quot;,
            sans-serif;
        "
      >
        <title>VariantScope · 标准碱基双等位 SNV 替换矩阵</title>
        <desc>
          REF 为行，ALT
          为列；对角线不适用。计数来自当前已应用筛选。颜色强度按数量线性变化，不折叠互补替换。
        </desc>
        <text x="13" y="23" fill="#465864" font-size="12">REF ↓ / ALT →</text>
        <text
          v-for="(base, i) in bases"
          :key="base + 'col'"
          :x="105 + i * 94"
          y="24"
          text-anchor="middle"
          fill="#526773"
          font-size="13"
        >
          {{ base }}
        </text>
        <text
          v-for="(base, i) in bases"
          :key="base + 'row'"
          x="35"
          :y="72 + i * 54"
          text-anchor="middle"
          fill="#526773"
          font-size="13"
        >
          {{ base }}
        </text>
        <g
          v-for="x in cells"
          :key="x.key"
          :transform="`translate(${60 + x.col * 94},${39 + x.row * 54})`"
          :tabindex="x.applicable ? 0 : undefined"
          :role="x.applicable ? 'button' : undefined"
          :aria-label="
            x.applicable
              ? `${x.key}，${number(x.value)} 条，${percentage(x.value, total)}，${x.transition ? '转换' : '颠换'}`
              : '相同碱基，不适用'
          "
          :aria-disabled="
            interactive && x.applicable && x.value === 0 ? true : undefined
          "
          @mouseenter="active = x.applicable ? x.key : ''"
          @focus="active = x.key"
          @click="activate(x)"
          @keydown.enter.prevent="activate(x)"
          @keydown.space.prevent="activate(x)"
        >
          <title>
            {{
              x.applicable
                ? `${x.key} · ${number(x.value)} 条 · ${percentage(x.value, total)} · ${x.transition ? "转换" : "颠换"}`
                : "不适用"
            }}
          </title>
          <rect
            width="88"
            height="48"
            rx="5"
            :fill="fill(x)"
            :stroke="active === x.key && x.applicable ? '#173b4a' : 'none'"
            stroke-width="1.5"
          />
          <text
            x="44"
            y="29"
            text-anchor="middle"
            :fill="
              x.value / max > 0.65
                ? '#fff'
                : x.applicable
                  ? '#274551'
                  : '#a9b8b8'
            "
            font-size="14"
            style="font-variant-numeric: tabular-nums"
          >
            {{
              x.applicable
                ? measure === "share"
                  ? percentage(x.value, total)
                  : number(x.value)
                : "—"
            }}
          </text>
          <circle
            v-if="x.transition"
            cx="77"
            cy="10"
            r="2"
            :fill="x.value / max > 0.65 ? '#d7f0e6' : '#247e78'"
          />
        </g>
        <text x="60" y="281" fill="#465864" font-size="12">
          {{
            measure === "share"
              ? "占比以本图标准 SNV 为分母"
              : "单元格：变异记录数"
          }}
          · 对角线不适用
        </text>
      </svg>
      <div class="matrix-reading">
        <div>
          <span>有效替换</span
          ><strong class="tabular">{{ number(total) }}</strong
          ><small>条标准 SNV</small>
        </div>
        <div class="reading-peak" v-if="total && peak">
          <span>{{ chosen ? "当前单元格" : "最多的替换" }}</span
          ><b class="mono">{{ (chosen || peak).key.replace(">", " → ") }}</b>
          <p>
            {{ number((chosen || peak).value) }} 条 ·
            {{ percentage((chosen || peak).value, total) }} ·
            {{ (chosen || peak).transition ? "转换" : "颠换" }}
          </p>
        </div>
        <p v-else>当前范围没有可计入的标准 SNV。</p>
        <div class="matrix-legend">
          <span><i class="ti-dot"></i>转换 Ti</span
          ><span><i class="tv-dot"></i>颠换 Tv</span>
        </div>
      </div>
    </div>
    <footer class="matrix-note">
      <span>强度按数量线性变化 · 不折叠互补替换</span
      ><span>{{
        interactive
          ? "悬停或聚焦查看 · 选择非零单元格浏览记录"
          : "悬停或聚焦查看单元格"
      }}</span>
    </footer>
  </section>
</template>
