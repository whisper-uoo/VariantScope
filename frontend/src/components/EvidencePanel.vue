<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";
import type { Statistics } from "../lib/domain";
import { number, percentage, groupCount } from "../lib/domain";
import { qualityAvailability, fraction } from "../lib/studio";
const Chart = defineAsyncComponent(() => import("../Chart.vue"));
const p = defineProps<{ stats: Statistics }>();
const quality = computed(() => qualityAvailability(p.stats));
const ins = computed(() => groupCount(p.stats, "INSERTION"));
const del = computed(() => groupCount(p.stats, "DELETION"));
</script>
<template>
  <aside class="evidence-panel">
    <header class="studio-panel-heading">
      <div>
        <span class="section-index">02 / DATA PROFILE</span>
        <h2>数据特征</h2>
      </div>
      <span class="profile-badge">当前范围</span>
    </header>
    <section class="evidence-block">
      <div class="evidence-title">
        <h3>插入与缺失</h3>
        <strong class="tabular"
          >{{ number(ins + del) }} <small>条</small></strong
        >
      </div>
      <div
        class="indel-track"
        role="img"
        :aria-label="`插入 ${ins} 条，缺失 ${del} 条`"
      >
        <i :style="{ width: fraction(ins, ins + del) + '%' }"></i
        ><i :style="{ width: fraction(del, ins + del) + '%' }"></i>
      </div>
      <div class="indel-labels">
        <span
          ><i></i>插入 <b>{{ number(ins) }}</b></span
        ><span
          ><i></i>缺失 <b>{{ number(del) }}</b></span
        >
      </div>
    </section>
    <section class="evidence-block quality-evidence">
      <div class="evidence-title">
        <h3>QUAL 可用性</h3>
        <strong>{{ percentage(quality.provided, stats.total) }}</strong>
      </div>
      <p v-if="quality.provided === 0">
        {{ stats.total ? "当前记录均未提供质量分数。" : "当前范围无记录。"
        }}<span>不替换为 0，不推断质量。</span>
      </p>
      <p v-else>
        <b>{{ number(quality.provided) }}</b> 条有质量值 ·
        {{ number(quality.missing) }} 条缺失
      </p>
      <Chart
        v-if="quality.provided > 0"
        title="质量分数"
        description="有值分箱与 Missing 分别统计"
        :data="stats.quality"
      />
    </section>
    <section class="evidence-block contig-evidence">
      <div class="evidence-title">
        <h3>基因组范围</h3>
        <strong>{{ stats.chromosomes.length }} <small>Contig</small></strong>
      </div>
      <p v-if="stats.chromosomes.length === 1">
        <span class="contig-token">{{ stats.chromosomes[0].label }}</span
        >{{ number(stats.chromosomes[0].value) }} 条记录<span
          >仅当前 Contig，不代表全基因组覆盖。</span
        >
      </p>
      <Chart
        v-else-if="stats.chromosomes.length > 1"
        title="染色体分布"
        description="保留原始 Contig 命名"
        :data="stats.chromosomes"
      />
      <p v-else>当前范围无 Contig。</p>
    </section>
  </aside>
</template>
