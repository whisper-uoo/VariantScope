<script setup lang="ts">
import type { Statistics, Dataset } from "../lib/domain";
import { number, dateTime } from "../lib/domain";
import GenomePlate from "../components/GenomePlate.vue";
import DatasetStudio from "../components/DatasetStudio.vue";
import SubstitutionMatrix from "../components/SubstitutionMatrix.vue";
import EvidencePanel from "../components/EvidencePanel.vue";
import StatusBadge from "../components/StatusBadge.vue";
import UiIcon from "../components/UiIcon.vue";
defineProps<{
  stats: Statistics;
  datasets: Dataset[];
  current?: Dataset;
  selected?: number;
  filtered: boolean;
}>();
defineEmits<{
  navigate: [string];
  open: [Dataset];
  reset: [];
  select: [number | undefined];
}>();
</script>
<template>
  <div class="genomic-overview">
    <section class="editorial-opening">
      <div class="opening-copy">
        <p class="folio">VariantScope / 基因组变异图谱</p>
        <h1>读懂变异<br />从坐标开始<span>。</span></h1>
        <p>
          把 VCF
          中的记录放回坐标、类型与质量的上下文。从位置箱进入替换谱，再回到可核对的原始记录。
        </p>
        <button class="button primary" @click="$emit('navigate', 'variants')">
          查看变异记录 <UiIcon name="chevron" />
        </button>
      </div>
      <GenomePlate :positions="stats.positions" />
    </section>
    <DatasetStudio
      :stats="stats"
      :current="current"
      :datasets="datasets"
      :selected="selected"
      :filtered="filtered"
      @select="$emit('select', $event)"
      @browse="$emit('navigate', 'variants')"
      @reset="$emit('reset')"
    />
    <div class="studio-bench">
      <SubstitutionMatrix :data="stats.substitutions" /><EvidencePanel
        :stats="stats"
      />
    </div>
    <section class="studio-recent">
      <header>
        <h2>
          研究资料库 <span>{{ datasets.length }} 个文件</span>
        </h2>
        <button class="text-button" @click="$emit('navigate', 'datasets')">
          管理文件 <UiIcon name="chevron" />
        </button>
      </header>
      <button
        v-for="d in datasets.slice(0, 2)"
        :key="d.id"
        class="studio-file-row"
        :disabled="d.status !== 'READY'"
        @click="$emit('open', d)"
      >
        <span class="file-extension">VCF</span
        ><span class="studio-recent-name"
          >{{ d.name
          }}<small>{{ d.reference_name || "参考版本未提供" }}</small></span
        ><span class="tabular">{{ number(d.record_count) }} 条</span
        ><StatusBadge :status="d.status" /><time>{{ dateTime(d.created) }}</time
        ><UiIcon name="chevron" />
      </button>
    </section>
  </div>
</template>
