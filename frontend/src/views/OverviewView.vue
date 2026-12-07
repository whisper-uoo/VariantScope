<script setup lang="ts">
import type { Statistics, Dataset } from "../lib/domain";
import { number, dateTime } from "../lib/domain";
import CoordinateReadout from "../components/CoordinateReadout.vue";
import DatasetStudio from "../components/DatasetStudio.vue";
import SubstitutionMatrix from "../components/SubstitutionMatrix.vue";
import ResearchFindings from "../components/ResearchFindings.vue";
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
  substitution: [string, string];
  category: [string];
  select: [number | undefined];
  extent: [{ chrom: string; start: string; end: string }];
}>();
</script>
<template>
  <div class="genomic-overview">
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
    <section class="research-chapter" aria-labelledby="overview-spectrum">
      <header class="research-heading">
        <span class="research-index" aria-hidden="true">01</span>
        <div>
          <h2 id="overview-spectrum">替换与构成</h2>
          <p>按 REF → ALT 阅读标准 SNV，再与当前范围的变异类型对照。</p>
        </div>
      </header>
      <div class="research-spread">
        <SubstitutionMatrix
          :data="stats.substitutions"
          interactive
          @select="(ref, alt) => $emit('substitution', ref, alt)"
        />
        <div class="overview-readouts">
          <ResearchFindings
            :stats="stats"
            @category="$emit('category', $event)"
          />
          <CoordinateReadout :stats="stats" @select="$emit('extent', $event)" />
        </div>
      </div>
    </section>
    <section
      class="research-chapter overview-evidence"
      aria-labelledby="overview-evidence"
    >
      <header class="research-heading">
        <span class="research-index" aria-hidden="true">02</span>
        <h2 id="overview-evidence">数据特征</h2>
      </header>
      <EvidencePanel :stats="stats" />
    </section>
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
