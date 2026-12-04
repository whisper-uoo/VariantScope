<script setup lang="ts">
import { computed } from "vue";
import type { Dataset, Statistics } from "../lib/domain";
import { number, groupCount, percentage } from "../lib/domain";
import { fraction } from "../lib/studio";
import CompositionProfile from "./CompositionProfile.vue";
import UiIcon from "./UiIcon.vue";
const p = defineProps<{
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
  category: [string];
}>();
const indel = computed(
  () => groupCount(p.stats, "INSERTION") + groupCount(p.stats, "DELETION"),
);
const eligible = computed(() => p.stats.transitions + p.stats.transversions);
</script>
<template>
  <section class="dataset-studio" aria-label="数据集研究概览">
    <header class="studio-identity">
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
          <strong class="tabular">{{ number(stats.total) }}</strong
          ><span>条变异记录</span>
        </div>
        <button class="button secondary studio-browse" @click="$emit('browse')">
          浏览记录 <UiIcon name="chevron" />
        </button>
      </div>
    </header>
    <div class="studio-readout">
      <slot />
      <div class="studio-composition">
        <header>
          <span>变异构成</span
          ><small>InDel {{ percentage(indel, stats.total) }}</small>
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
            :aria-label="`转换 ${number(stats.transitions)}，颠换 ${number(stats.transversions)}`"
          >
            <i
              :style="{ width: fraction(stats.transitions, eligible) + '%' }"
            ></i
            ><i
              :style="{ width: fraction(stats.transversions, eligible) + '%' }"
            ></i>
          </div>
          <small class="tabular"
            >Ti {{ number(stats.transitions) }} / Tv
            {{ number(stats.transversions) }}</small
          >
        </div>
      </div>
    </div>
    <slot name="evidence" />
  </section>
</template>
