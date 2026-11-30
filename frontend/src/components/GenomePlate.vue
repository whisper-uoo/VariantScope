<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Statistics } from "../lib/domain";
import { number } from "../lib/domain";

const props = defineProps<{ positions: Statistics["positions"] }>();
const contigs = computed(() => [
  ...new Set(props.positions.map(({ chromosome }) => chromosome)),
]);
const selected = ref("");
watch(
  contigs,
  (names) => {
    if (!names.includes(selected.value)) selected.value = names[0] ?? "";
  },
  { immediate: true },
);
const plot = computed(() => {
  const bins = props.positions.filter(
    ({ chromosome }) => chromosome === selected.value,
  );
  const first = bins.reduce((min, { bin }) => Math.min(min, bin), Infinity);
  const last = bins.reduce((max, { bin }) => Math.max(max, bin), -Infinity);
  const peak = bins.reduce((max, { value }) => Math.max(max, value), 1);
  const span = last - first + 1;
  return {
    bins: bins.map(({ bin, value }) => ({
      bin,
      value,
      x: 56 + ((bin - first + 0.5) / span) * 448,
      y: 199 - (value / peak) * 125,
    })),
    first,
    last,
    peak,
  };
});
const activeBin = ref<number>();
watch(selected, () => {
  activeBin.value = undefined;
});
const active = computed(() =>
  plot.value.bins.find(({ bin }) => bin === activeBin.value),
);
</script>

<template>
  <figure
    class="genome-plate"
    :class="{ 'single-bin': plot.bins.length === 1 }"
  >
    <header>
      <span>图 01 / 基因组位置</span>
      <label v-if="contigs.length > 1"
        >Contig
        <select v-model="selected">
          <option v-for="name in contigs" :key="name">{{ name }}</option>
        </select></label
      >
      <span v-else-if="selected">Contig {{ selected }}</span>
    </header>
    <template v-if="plot.bins.length">
      <svg
        viewBox="0 0 560 256"
        role="img"
        :aria-label="`Contig ${selected} 的非空 1 Mb 箱，最高 ${number(plot.peak)} 条`"
      >
        <title>按基因组坐标分布的记录</title>
        <g v-if="plot.bins.length === 1" fill="#246c64">
          <text x="304" y="83" font-size="22" font-family="Georgia, serif">
            {{ number(plot.peak) }}
          </text>
          <text x="304" y="103" font-size="11">条记录位于此箱</text>
        </g>
        <g fill="none" stroke="currentColor" opacity=".18">
          <path v-for="y in [74, 115, 157, 199]" :key="y" :d="`M56 ${y}H504`" />
          <path
            v-for="x in [56, 168, 280, 392, 504]"
            :key="x"
            :d="`M${x} 52V199`"
          />
        </g>
        <g v-for="point in plot.bins" :key="point.bin">
          <path
            :d="`M${point.x} 199V${point.y}`"
            stroke="currentColor"
            opacity=".4"
          />
          <circle
            :cx="point.x"
            :cy="point.y"
            :r="plot.bins.length > 80 ? 2 : 6"
            fill="#247e78"
            @pointerenter="activeBin = point.bin"
          >
            <title>
              {{ number(point.bin * 1e6 + 1) }}–{{
                number((point.bin + 1) * 1e6)
              }}
              bp，{{ number(point.value) }} 条
            </title>
          </circle>
        </g>
        <g fill="currentColor" font-size="13">
          <text x="56" y="37">记录数 / 1 Mb</text>
          <text x="49" y="78" text-anchor="end">{{ number(plot.peak) }}</text>
          <text x="49" y="203" text-anchor="end">0</text>
          <text x="56" y="224">{{ number(plot.first * 1e6 + 1) }} bp</text>
          <text x="504" y="224" text-anchor="end">
            {{ number((plot.last + 1) * 1e6) }} bp
          </text>
        </g>
      </svg>
      <figcaption>
        {{
          active
            ? `${number(active.bin * 1e6 + 1)}–${number((active.bin + 1) * 1e6)} bp · ${number(active.value)} 条`
            : `${number(plot.bins.length)} 个非空位置箱 · 标记位于箱中心`
        }}。位置箱计数不表示测序覆盖。
      </figcaption>
    </template>
    <p v-else class="empty-state">当前筛选范围没有非空位置箱。</p>
  </figure>
</template>
