<script setup lang="ts">
import type { Statistics, Dataset } from "../lib/domain";
import CoordinateReadout from "../components/CoordinateReadout.vue";
import DatasetStudio from "../components/DatasetStudio.vue";

defineProps<{
  stats: Statistics;
  datasets: Dataset[];
  current?: Dataset;
  selected?: number;
  filtered: boolean;
}>();
defineEmits<{
  navigate: ["variants" | "analysis"];
  reset: [];
  select: [number | undefined];
  extent: [{ chrom: string; start: string; end: string }];
}>();
</script>

<template>
  <div class="workspace-entry">
    <DatasetStudio
      :stats="stats"
      :current="current"
      :datasets="datasets"
      :selected="selected"
      :filtered="filtered"
      @select="$emit('select', $event)"
      @browse="$emit('navigate', 'variants')"
      @analyze="$emit('navigate', 'analysis')"
      @reset="$emit('reset')"
    />
    <CoordinateReadout
      :stats="stats"
      heading="h2"
      @select="$emit('extent', $event)"
    />
  </div>
</template>
