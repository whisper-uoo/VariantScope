<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from "vue";
import type { PositionBin, Statistics } from "../lib/domain";
import { number, percentage } from "../lib/domain";
import { positionBounds, positionLabel } from "../lib/positions";

import CoordinateReadout from "./CoordinateReadout.vue";
const Chart = defineAsyncComponent(() => import("../Chart.vue"));
const props = defineProps<{
  stats: Statistics;
  reference?: string | null;
  measure: "count" | "share";
}>();
const emit = defineEmits<{
  select: [PositionBin];
  contig: [string];
  extent: [{ chrom: string; start: string; end: string }];
}>();

const selectedContig = ref<string>();
const selectedBin = ref<number>();
const contig = computed(
  () =>
    props.stats.chromosomes.find((x) => x.label === selectedContig.value) ??
    props.stats.chromosomes.find(
      (x) => x.label === props.stats.positions[0]?.chromosome,
    ) ??
    props.stats.chromosomes[0],
);
const bins = computed(() =>
  props.stats.positions.filter((x) => x.chromosome === contig.value?.label),
);
watch([contig, bins], () => {
  selectedBin.value = undefined;
});
const first = computed(() => bins.value[0]?.bin ?? 0);
const last = computed(() => bins.value.at(-1)?.bin ?? first.value);
const span = computed(() => last.value - first.value + 1);
const peak = computed(() =>
  bins.value.reduce((max, x) => Math.max(max, x.value), 1),
);
const chosen = computed(
  () => bins.value.find((x) => x.bin === selectedBin.value) ?? bins.value[0],
);
const distribution = computed(() =>
  props.stats.positions.map((x) => ({
    label: `${x.chromosome}:${positionLabel(x.bin)}`,
    value: x.value,
  })),
);
const axis = computed(() => ({
  start: positionBounds(first.value).start.toLocaleString("en-US"),
  end: positionBounds(last.value).end.toLocaleString("en-US"),
}));
</script>

<template>
  <section class="research-chapter" aria-labelledby="analysis-position">
    <header class="research-heading">
      <span class="research-index" aria-hidden="true">02</span>
      <div>
        <h2 id="analysis-position">基因组位置</h2>
        <p>
          参考基因组 {{ reference || "未提供" }} · 1-based 闭区间 · 1 Mb 位置箱
        </p>
      </div>
    </header>
    <div v-if="contig" class="position-layout">
      <div class="position-scope">
        <label for="position-contig">Contig</label>
        <select
          id="position-contig"
          :value="contig.label"
          @change="selectedContig = ($event.target as HTMLSelectElement).value"
        >
          <option
            v-for="x in stats.chromosomes"
            :key="x.label"
            :value="x.label"
          >
            {{ x.label }} · {{ number(x.value) }} 条
          </option>
        </select>
        <button class="text-button" @click="emit('contig', contig.label)">
          按此 Contig 筛选
        </button>
      </div>
      <div class="position-figure">
        <template v-if="chosen">
          <template v-if="bins.length > 1">
            <svg
              class="position-track"
              viewBox="0 0 1000 48"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line x1="0" y1="46" x2="1000" y2="46" stroke="currentColor" />
              <g v-for="x in bins" :key="x.bin" @click="emit('select', x)">
                <title>
                  {{ positionLabel(x.bin) }} · {{ number(x.value) }} 条
                </title>
                <rect
                  :x="((x.bin - first) * 1000) / span"
                  y="0"
                  :width="1000 / span"
                  height="46"
                  fill="transparent"
                />
                <rect
                  :x="((x.bin - first) * 1000) / span"
                  :y="46 - (x.value / peak) * 42"
                  :width="1000 / span"
                  :height="(x.value / peak) * 42"
                  :class="{ 'selected-bin': x.bin === chosen.bin }"
                />
              </g>
            </svg>
            <div class="position-axis mono">
              <span>{{ axis.start }}</span><span>{{ axis.end }}</span>
            </div>
          </template>
          <div class="position-selection">
            <label v-if="bins.length > 1">
              位置箱
              <select
                :value="chosen.bin"
                @change="
                  selectedBin = Number(
                    ($event.target as HTMLSelectElement).value,
                  )
                "
              >
                <option v-for="x in bins" :key="x.bin" :value="x.bin">
                  {{ positionLabel(x.bin) }} · {{ number(x.value) }} 条
                </option>
              </select>
            </label>
            <span v-else
              >唯一显示的非空箱
              <strong class="mono">{{
                positionLabel(chosen.bin)
              }}</strong></span
            >
            <span class="tabular"
              >{{ number(chosen.value) }} 条 ·
              {{ percentage(chosen.value, contig.value) }}（当前 Contig）</span
            >
            <button class="button secondary" @click="emit('select', chosen)">
              浏览此区间
            </button>
          </div>
          <p v-if="bins.length > 1" class="position-note">
            横轴覆盖当前 Contig 首末非空箱，柱高为记录数。
          </p>
        </template>
        <p v-else>当前 Contig 未出现在返回的位置箱中。</p>
        <p class="position-note">
          位置箱不表示测序覆盖。统计接口最多返回 10,000 个非空箱。
        </p>
      </div>
    </div>
    <p v-else class="position-note">当前范围无匹配记录。</p>
    <CoordinateReadout :stats="stats" @select="emit('extent', $event)" />
    <details v-if="stats.chromosomes.length > 1" class="position-distribution">
      <summary>查看 Contig 分布与图表导出</summary>
      <Chart
        title="染色体分布"
        description="按 VCF 原始 Contig 统计"
        :data="stats.chromosomes"
        :measure="measure"
        interactive
        @select="emit('contig', $event)"
      />
    </details>
    <details v-if="distribution.length > 1" class="position-distribution">
      <summary>查看全部返回的区间与图表导出</summary>
      <Chart
        title="基因组位置"
        description="1-based 闭区间 · 1 Mb 非空箱"
        :data="distribution"
        :measure="measure"
        note="占比以返回区间的记录数之和为分母；最多 10,000 个非空箱"
      />
    </details>
  </section>
</template>
