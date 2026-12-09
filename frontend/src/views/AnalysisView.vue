<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from "vue";
import type { Statistics, Filters, PositionBin } from "../lib/domain";
import { number, percentage } from "../lib/domain";
import { qualityAvailability } from "../lib/studio";
import SubstitutionMatrix from "../components/SubstitutionMatrix.vue";
import ResearchFindings from "../components/ResearchFindings.vue";
import PositionTrack from "../components/PositionTrack.vue";
const Chart = defineAsyncComponent(() => import("../Chart.vue"));
const p = defineProps<{ stats: Statistics; reference?: string | null }>();
const emit = defineEmits<{
  filter: [keyof Filters, string];
  substitution: [string, string];
  position: [PositionBin];
  extent: [{ chrom: string; start: string; end: string }];
}>();
const measure = ref<"count" | "share">("count"),
  section = ref("all");
const quality = computed(() => qualityAvailability(p.stats));
</script>
<template>
  <div class="studio-analysis">
    <div class="analysis-toolbar">
      <div class="view-tabs" aria-label="分析主题">
        <button
          v-for="s in [
            { id: 'all', label: '关联视图' },
            { id: 'composition', label: '变异组成' },
            { id: 'quality', label: '质量与过滤' },
          ]"
          :key="s.id"
          :class="{ active: section === s.id }"
          :aria-pressed="section === s.id"
          @click="section = s.id"
        >
          {{ s.label }}
        </button>
      </div>
      <div class="segmented" aria-label="图表度量">
        <button
          :class="{ active: measure === 'count' }"
          :aria-pressed="measure === 'count'"
          @click="measure = 'count'"
        >
          数量</button
        ><button
          :class="{ active: measure === 'share' }"
          :aria-pressed="measure === 'share'"
          @click="measure = 'share'"
        >
          占比
        </button>
      </div>
    </div>
    <p class="analysis-context">
      <strong class="tabular">{{ number(stats.total) }}</strong> 条匹配记录 ·
      {{
        measure === "share"
          ? "各图按自身记录总数计算占比；替换矩阵分母仅为标准 SNV。"
          : "使用当前已应用筛选；所有可视化共享数据范围。"
      }}
      点击类型、Contig 或 FILTER 可继续筛选。
    </p>
    <section
      v-if="section !== 'quality'"
      class="research-chapter"
      aria-labelledby="analysis-spectrum"
    >
      <header class="research-heading">
        <span class="research-index" aria-hidden="true">01</span>
        <div>
          <h2 id="analysis-spectrum">替换与构成</h2>
          <p>
            矩阵与 Ti/Tv 仅统计标准双等位
            SNV；类型构成包含当前范围内的所有记录。
          </p>
        </div>
      </header>
      <div class="research-spread">
        <SubstitutionMatrix
          :data="stats.substitutions"
          :measure="measure"
          interactive
          @select="(ref, alt) => emit('substitution', ref, alt)"
        />
        <ResearchFindings
          :stats="stats"
          @category="emit('filter', 'type', $event)"
        />
      </div>
    </section>
    <PositionTrack
      v-if="section !== 'quality'"
      :stats="stats"
      :reference="reference"
      :measure="measure"
      @select="emit('position', $event)"
      @contig="emit('filter', 'chrom', $event)"
      @extent="emit('extent', $event)"
    />
    <section
      v-if="section !== 'composition'"
      class="research-chapter"
      aria-labelledby="analysis-quality"
    >
      <header class="research-heading">
        <span class="research-index" aria-hidden="true">03</span>
        <div>
          <h2 id="analysis-quality">质量与过滤</h2>
          <p>
            QUAL 可用 {{ number(quality.provided) }} 条（{{
              percentage(quality.provided, stats.total)
            }}） · 缺失 {{ number(quality.missing) }} 条。FILTER
            按原始标签统计。
          </p>
        </div>
      </header>
      <div class="studio-quality-grid research-quality">
        <Chart
          v-if="quality.provided > 0"
          title="质量分数"
          description="质量区间与缺失分别统计"
          :data="stats.quality"
          :measure="measure"
          note="半开区间；缺失不替换为 0"
        />
        <section v-else class="quality-empty-panel">
          <span class="section-index">QUALITY AVAILABILITY</span>
          <h2>{{ stats.total ? "QUAL 未提供" : "当前范围没有记录" }}</h2>
          <p>{{ number(quality.missing) }} 条缺失 · 无可计算的质量均值。</p>
          <div class="quality-symbol">QUAL <span>—</span></div>
        </section>
        <Chart
          v-if="stats.filters.length > 1"
          title="FILTER 状态"
          description="按原始标签分组"
          :data="stats.filters"
          :measure="measure"
          interactive
          @select="emit('filter', 'filter', $event)"
        />
        <section v-else class="filter-evidence">
          <span class="section-index">FILTER STATUS</span>
          <h2>过滤标签</h2>
          <button
            v-if="stats.filters.length"
            @click="emit('filter', 'filter', stats.filters[0].label)"
          >
            <span>{{
              stats.filters[0].label === "."
                ? "未提供（.）"
                : stats.filters[0].label
            }}</span><strong
              >{{ number(stats.filters[0].value) }} <small>条</small></strong
            >
          </button>
          <p>
            {{
              stats.filters.length
                ? "点击标签筛选；未提供不等同于 PASS。"
                : "当前范围无过滤记录。"
            }}
          </p>
        </section>
      </div>
    </section>
  </div>
</template>
