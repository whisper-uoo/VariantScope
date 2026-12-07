<script setup lang="ts">
import { computed } from "vue";
import type { Statistics } from "../lib/domain";
import { number, groupCount, percentage } from "../lib/domain";
import { fraction } from "../lib/studio";
import CompositionProfile from "./CompositionProfile.vue";

const p = defineProps<{ stats: Statistics }>();
defineEmits<{ category: [string] }>();
const indel = computed(
  () => groupCount(p.stats, "INSERTION") + groupCount(p.stats, "DELETION"),
);
const eligible = computed(() => p.stats.transitions + p.stats.transversions);
</script>

<template>
  <aside class="research-findings" aria-label="变异构成与 Ti/Tv">
    <header>
      <h3>变异构成</h3>
      <small>InDel {{ percentage(indel, stats.total) }}</small>
    </header>
    <CompositionProfile
      :stats="stats"
      interactive
      @select="$emit('category', $event)"
    />
    <div class="titv-relation">
      <span
        >Ti/Tv
        <strong>{{
          stats.titv == null ? "—" : stats.titv.toFixed(3)
        }}</strong></span
      >
      <div
        class="titv-track"
        role="img"
        :aria-label="`转换 ${number(stats.transitions)}，颠换 ${number(stats.transversions)}`"
      >
        <i :style="{ width: fraction(stats.transitions, eligible) + '%' }"></i
        ><i
          :style="{ width: fraction(stats.transversions, eligible) + '%' }"
        ></i>
      </div>
      <small class="tabular"
        >Ti {{ number(stats.transitions) }} / Tv
        {{ number(stats.transversions) }} · 仅标准双等位 SNV</small
      >
    </div>
  </aside>
</template>
