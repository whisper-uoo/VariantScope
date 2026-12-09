<script setup lang="ts">
import { computed } from "vue";
import type { Dataset, Statistics } from "../lib/domain";
import { groupCount, number, percentage } from "../lib/domain";
import UiIcon from "./UiIcon.vue";
const props = defineProps<{
  current?: Dataset;
  datasets: Dataset[];
  selected?: number;
  stats: Statistics;
  filtered: boolean;
}>();
defineEmits<{
  select: [number | undefined];
  browse: [];
  analyze: [];
  reset: [];
}>();
const snv = computed(() => groupCount(props.stats, "SNV"));
const indel = computed(
  () =>
    groupCount(props.stats, "INSERTION") + groupCount(props.stats, "DELETION"),
);
</script>
<template>
  <header class="workspace-entry-header">
    <div class="studio-dataset">
      <h1>研究工作空间</h1>
      <div class="studio-file-control">
        <label for="active-dataset">当前数据集</label
        ><select
          id="active-dataset"
          :value="selected ?? ''"
          :title="current?.name"
          @change="
            $emit(
              'select',
              ($event.target as HTMLSelectElement).value
                ? Number(($event.target as HTMLSelectElement).value)
                : undefined,
            )
          "
        >
          <option value="">选择数据集</option>
          <option v-for="d in datasets" :key="d.id" :value="d.id">
            {{ d.name }}
          </option></select
        ><button v-if="filtered" class="text-button" @click="$emit('reset')">
          清除筛选
        </button>
      </div>
      <div class="studio-context">
        <span>{{ current?.reference_name || "参考版本未提供" }}</span>
        <span>{{ current?.samples || "无样本列" }}</span>
        <span>{{ filtered ? "已筛选范围" : "完整导入范围" }}</span>
      </div>
    </div>
    <dl class="workspace-summary">
      <div>
        <dt>变异记录</dt>
        <dd>{{ number(stats.total) }}</dd>
      </div>
      <div>
        <dt>SNV</dt>
        <dd>{{ percentage(snv, stats.total) }}</dd>
      </div>
      <div>
        <dt>InDel</dt>
        <dd>{{ percentage(indel, stats.total) }}</dd>
      </div>
    </dl>
    <div class="workspace-actions">
      <button class="button primary" @click="$emit('browse')">浏览变异</button>
      <button class="button secondary" @click="$emit('analyze')">
        进入统计分析 <UiIcon name="chevron" />
      </button>
    </div>
  </header>
</template>
