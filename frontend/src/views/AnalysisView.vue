<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from "vue";
import type { Statistics, Filters } from "../lib/domain";
import { number, percentage } from "../lib/domain";
import { qualityAvailability, fraction } from "../lib/studio";
import SubstitutionMatrix from "../components/SubstitutionMatrix.vue";
import CompositionProfile from "../components/CompositionProfile.vue";
const Chart = defineAsyncComponent(() => import("../Chart.vue"));
const p = defineProps<{ stats: Statistics }>();
const emit = defineEmits<{
  filter: [keyof Filters, string];
  substitution: [string, string];
}>();
const measure = ref<"count" | "share">("count"),
  section = ref("all");
const quality = computed(() => qualityAvailability(p.stats));
const eligible = computed(() => p.stats.transitions + p.stats.transversions);
const positions = computed(() =>
  p.stats.positions.map((x) => ({
    label: `${x.chromosome}:${number(x.bin * 1e6 + 1)}–${number((x.bin + 1) * 1e6)}`,
    value: x.value,
  })),
);
</script>
<template>
  <div class="studio-analysis">
    <header class="analysis-digest">
      <div>
        <span class="section-index">当前分析范围</span>
        <h2>
          <strong class="tabular">{{ number(stats.total) }}</strong>
          条记录的结构与质量
        </h2>
      </div>
      <div class="analysis-titv">
        <span
          >Ti/Tv
          <b>{{ stats.titv == null ? "—" : stats.titv.toFixed(3) }}</b></span
        >
        <div class="titv-track">
          <i :style="{ width: fraction(stats.transitions, eligible) + '%' }"></i
          ><i
            :style="{ width: fraction(stats.transversions, eligible) + '%' }"
          ></i>
        </div>
        <small
          >Ti {{ number(stats.transitions) }} / Tv
          {{ number(stats.transversions) }} · 仅标准 SNV</small
        >
      </div>
    </header>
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
      {{
        measure === "share"
          ? "各图按自身记录总数计算占比；替换矩阵分母仅为标准 SNV。"
          : "使用当前已应用筛选；所有可视化共享数据范围。"
      }}
      点击类型、Contig 或 FILTER 可继续筛选。
    </p>
    <header v-if="section !== 'quality'" class="report-chapter">
      <span class="folio">替换与构成</span>
      <h2>哪些记录进入替换谱？</h2>
      <p>用类型构成核对统计分母，再逐格查看 REF → ALT 的方向与计数。</p>
    </header>
    <div v-if="section !== 'quality'" class="studio-analysis-composition">
      <SubstitutionMatrix
        :data="stats.substitutions"
        :measure="measure"
        interactive
        @select="(ref, alt) => emit('substitution', ref, alt)"
      />
      <section class="analysis-composition-panel">
        <header class="studio-panel-heading">
          <div>
            <span class="section-index">COMPOSITION</span>
            <h2>组成与标准 SNV 的关系</h2>
          </div>
        </header>
        <CompositionProfile
          :stats="stats"
          interactive
          @select="emit('filter', 'type', $event)"
        />
        <div class="eligibility-note">
          <span
            >Ti/Tv 纳入 <b>{{ number(eligible) }}</b> 条</span
          ><span
            >其余 <b>{{ number(stats.total - eligible) }}</b> 条不计入</span
          >
        </div>
        <p>
          仅 A/C/G/T 双等位 SNV 参与替换与 Ti/Tv。类型中的非标准 SNV
          与其他记录保留在总量中。
        </p>
      </section>
    </div>
    <section v-if="section !== 'quality'" class="genome-scope">
      <header>
        <span class="folio">基因组范围</span>
        <h2>位置与范围</h2>
      </header>
      <div class="scope-contigs">
        <button
          v-for="x in stats.chromosomes"
          :key="x.label"
          @click="emit('filter', 'chrom', x.label)"
        >
          <span class="contig-token">{{ x.label }}</span
          ><b>{{ number(x.value) }}</b
          ><small>{{ percentage(x.value, stats.total) }}</small></button
        ><span v-if="!stats.chromosomes.length" class="muted"
          >无匹配 Contig</span
        >
      </div>
      <p v-if="positions.length === 1" class="bin-evidence">
        <span>唯一非空 1 Mb 箱</span><code>{{ positions[0].label }}</code
        ><b>{{ number(positions[0].value) }} 条</b>
      </p>
      <Chart
        v-else-if="positions.length > 1"
        title="基因组位置"
        description="1-based 闭区间 · 1 Mb 非空箱"
        :data="positions"
        :measure="measure"
        note="最多 10,000 个非空箱；计数不是覆盖深度"
      />
      <p class="scope-boundary">
        {{
          stats.chromosomes.length === 1
            ? "仅一个 Contig，不能代表全基因组分布。"
            : "Contig 保留文件原始命名，不自动合并。"
        }}
        位置箱不表示测序覆盖。
      </p>
    </section>
    <header
      v-if="section !== 'composition'"
      class="report-chapter report-quality"
    >
      <span class="folio">记录质量</span>
      <h2>读出质量值与过滤标签</h2>
    </header>
    <div v-if="section !== 'composition'" class="studio-quality-grid">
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
          }}</span
          ><strong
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
  </div>
</template>
