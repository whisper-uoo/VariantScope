<script setup lang="ts">
import type { Dataset, Statistics } from "../lib/domain";
import { number } from "../lib/domain";
import UiIcon from "./UiIcon.vue";
defineProps<{
  current?: Dataset;
  datasets: Dataset[];
  selected?: number;
  stats: Statistics;
  filtered: boolean;
}>();
defineEmits<{
  select: [number | undefined];
  browse: [];
  reset: [];
}>();
</script>
<template>
  <header class="studio-identity research-context" aria-label="数据集研究概览">
    <div class="studio-dataset">
      <h1>数据集概览</h1>
      <div class="studio-file-control">
        <label for="active-dataset">分析文件</label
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
    <div class="studio-records">
      <div>
        <strong class="tabular">{{ number(stats.total) }}</strong><span
          >条变异记录</span
        >
      </div>
      <button class="button secondary studio-browse" @click="$emit('browse')">
        浏览记录 <UiIcon name="chevron" />
      </button>
    </div>
  </header>
</template>
