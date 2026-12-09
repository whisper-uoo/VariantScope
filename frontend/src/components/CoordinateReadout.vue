<script setup lang="ts">
import { computed } from "vue";
import { number, type Statistics } from "../lib/domain";
import { positionBounds } from "../lib/positions";

const props = defineProps<{ stats: Statistics; heading?: "h2" | "h3" }>();
const emit = defineEmits<{
  select: [{ chrom: string; start: string; end: string }];
}>();
const million = 1_000_000n;

const extents = computed(() =>
  props.stats.chromosomes
    .flatMap(({ label, value, start, end }) => {
      if (start == null || end == null) return [];
      const first = BigInt(start);
      const last = BigInt(end);
      const axisStart = positionBounds(Number((first - 1n) / million)).start;
      const axisEnd = positionBounds(Number((last - 1n) / million)).end;
      const span = Number(axisEnd - axisStart + 1n);
      return [
        {
          label,
          value,
          start,
          end,
          range: `${first.toLocaleString("en-US")}–${last.toLocaleString("en-US")}`,
          axis: `${axisStart.toLocaleString("en-US")}–${axisEnd.toLocaleString("en-US")}`,
          offset: (Number(first - axisStart) / span) * 100,
          width: (Number(last - first + 1n) / span) * 100,
        },
      ];
    })
    .sort((a, b) => b.value - a.value),
);
</script>

<template>
  <section class="coordinate-readout" aria-labelledby="observed-coordinates">
    <header>
      <component :is="heading ?? 'h3'" id="observed-coordinates"
        >观测坐标</component
      >
      <span v-if="extents.length > 3">记录最多的 3 个 Contig</span>
      <span v-else>{{ extents.length }} 个 Contig</span>
    </header>
    <button
      v-for="x in extents.slice(0, 3)"
      :key="x.label"
      type="button"
      class="coordinate-extent"
      :title="`横轴 ${x.axis} bp；点击浏览 ${x.label} 的匹配记录`"
      @click="emit('select', { chrom: x.label, start: x.start, end: x.end })"
    >
      <span class="coordinate-name">{{ x.label }}</span>
      <span class="coordinate-values">{{ x.range }} bp</span>
      <span class="coordinate-count">{{ number(x.value) }} 条</span>
      <span class="coordinate-rail" aria-hidden="true">
        <i
          :style="{ insetInlineStart: x.offset + '%', width: x.width + '%' }"
        ></i>
      </span>
    </button>
    <p v-if="extents.length">
      各行独立按 1 Mb 边界定标，色线标记首末位点范围。
    </p>
    <p v-else>当前范围没有可展示的观测坐标。</p>
  </section>
</template>
