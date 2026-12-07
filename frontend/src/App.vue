<script setup lang="ts">
import {
  ref,
  computed,
  nextTick,
  onMounted,
  onBeforeUnmount,
  watch,
} from "vue";
import { positionFilters } from "./lib/positions";
import OverviewView from "./views/OverviewView.vue";
import AnalysisView from "./views/AnalysisView.vue";
import UiIcon from "./components/UiIcon.vue";
import LoadingSkeleton from "./components/LoadingSkeleton.vue";
import DatasetContext from "./components/DatasetContext.vue";
import FilterBar from "./components/FilterBar.vue";
import VariantTable from "./components/VariantTable.vue";
import VariantDetail from "./components/VariantDetail.vue";
import UiDialog from "./components/UiDialog.vue";
import DatasetManager from "./views/DatasetManager.vue";
import type {
  Dataset,
  Statistics,
  Variant,
  Filters,
  PositionBin,
} from "./lib/domain";
import { emptyFilters, filterQuery, number, dateTime } from "./lib/domain";
const pages = [
  {
    id: "overview",
    label: "概览工作台",
    icon: "overview",
    description: "从数据全貌，到每一条变异记录。",
  },
  {
    id: "datasets",
    label: "数据集管理",
    icon: "datasets",
    description: "管理导入文件、数据来源与解析状态。",
  },
  {
    id: "variants",
    label: "变异浏览",
    icon: "variants",
    description: "组合筛选与逐条核验，保留完整的数据上下文。",
  },
  {
    id: "analysis",
    label: "统计分析",
    icon: "analysis",
    description: "在同一个筛选范围内，观察分布与质量特征。",
  },
  {
    id: "about",
    label: "项目说明",
    icon: "info",
    description: "理解数据来源、指标口径与分析边界。",
  },
];
function hashPage() {
  const id = location.hash.slice(1);
  return pages.some((x) => x.id === id) ? id : "overview";
}
const view = ref(hashPage());
const importRequest = ref(0);
const sidebarCollapsed = ref(false);
const isNarrow = ref(window.innerWidth <= 850);
function resizeLayout() {
  isNarrow.value = window.innerWidth <= 850;
  if (isNarrow.value) sidebarCollapsed.value = false;
  if (!isNarrow.value) navOpen.value = false;
}
const navOpen = ref(false);
function toggleSidebar() {
  if (window.innerWidth <= 850) navOpen.value = !navOpen.value;
  else sidebarCollapsed.value = !sidebarCollapsed.value;
}
function closeNavigation(event: KeyboardEvent) {
  if (event.key === "Escape") navOpen.value = false;
}

const currentPage = computed(() => pages.find((x) => x.id === view.value)!);
function navigate(id: string) {
  navOpen.value = false;
  view.value = id;
  location.hash = id;
  success.value = "";
  window.scrollTo({ top: 0, behavior: "instant" });
}
function documentSection(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function syncHash() {
  view.value = hashPage();
}
// Match the bundled artifact by content, independent of its display name.
const clinvarSha =
  "e4dd025428dec888548fca3b0936a6c015777f3a7a5363ab74dcfb09a87bc115";
const clinvarPath = "/data/clinvar-grch38-subset.vcf";
const clinvarName = "ClinVar · GRCh38 公开子集";
let initialCatalogLoaded = false;
const datasets = ref<Dataset[]>([]);
const selected = ref<number>();
const current = computed(() =>
  datasets.value.find((x) => x.id === selected.value),
);
const stats = ref<Statistics>();
const rows = ref<Variant[]>([]);
const total = ref(0);
const page = ref(0);
const detail = ref<Variant>();
const pendingDelete = ref<Dataset>();
const initializing = ref(true);
const loading = ref(false);
const operation = ref(false);
const busy = computed(
  () => initializing.value || loading.value || operation.value,
);
const error = ref("");
const success = ref("");
const progress = ref("");
const draft = ref<Filters>(emptyFilters());
const applied = ref<Filters>(emptyFilters());
const sort = ref("id");
const direction = ref("asc");
let generation = 0;
const query = computed(() => filterQuery(applied.value));
const exportUrl = computed(
  () => `/api/datasets/${selected.value}/export?${query.value}`,
);
async function api(url: string, options?: RequestInit) {
  let r: Response;
  try {
    r = await fetch("/api" + url, options);
  } catch (e) {
    if (e instanceof TypeError)
      throw new Error("无法连接数据服务，请检查后端连接后重试");
    throw e;
  }
  if (!r.ok) {
    const x = await r
      .json()
      .catch(() => ({ message: "服务暂不可用，请检查后端连接" }));
    throw Error(x.message || "请求失败");
  }
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}
function clearResults() {
  stats.value = undefined;
  rows.value = [];
  total.value = 0;
  detail.value = undefined;
}
async function load(onlyRows = false) {
  const gen = ++generation;
  detail.value = undefined;
  if (!selected.value || current.value?.status !== "READY") {
    loading.value = false;
    clearResults();
    return;
  }
  loading.value = true;
  error.value = "";
  try {
    const [s, v] = await Promise.all([
      onlyRows && stats.value
        ? Promise.resolve(stats.value)
        : api(`/datasets/${selected.value}/stats?${query.value}`),
      api(
        `/datasets/${selected.value}/variants?${query.value}&page=${page.value}&size=25&sort=${sort.value}&direction=${direction.value}`,
      ),
    ]);
    if (gen === generation) {
      stats.value = s;
      rows.value = v.items;
      total.value = v.total;
    }
  } catch (e: any) {
    if (gen === generation) {
      error.value = e.message;
      stats.value = undefined;
      rows.value = [];
      total.value = 0;
    }
  } finally {
    if (gen === generation) loading.value = false;
  }
}
async function retry() {
  error.value = "";
  loading.value = true;
  try {
    await refreshList();
  } catch (e: any) {
    error.value = e.message;
    clearResults();
  } finally {
    loading.value = false;
  }
}
async function defaultExample() {
  const response = await fetch(clinvarPath);
  if (!response.ok) throw Error("无法读取内置 ClinVar 示例");
  const form = new FormData();
  form.append("file", await response.blob(), "ClinVar-GRCh38-1000.vcf");
  form.append("name", clinvarName);
  try {
    const result: Dataset = await api("/datasets", {
      method: "POST",
      body: form,
    });
    if (result.status !== "READY")
      throw Error(result.error || "ClinVar 示例导入失败");
  } catch (error) {
    // Another browser may have imported the same file concurrently.
    const catalog: Dataset[] = await api("/datasets");
    if (!catalog.some((d) => d.sha === clinvarSha && d.status === "READY"))
      throw error;
    return catalog;
  }
  return api("/datasets") as Promise<Dataset[]>;
}

async function refreshList() {
  let catalog: Dataset[] = await api("/datasets");
  if (!initialCatalogLoaded && !catalog.length)
    catalog = await defaultExample();
  datasets.value = catalog;
  initialCatalogLoaded = true;
  if (!selected.value || !datasets.value.some((x) => x.id === selected.value)) {
    selected.value = (
      catalog.find((x) => x.status === "READY" && x.sha === clinvarSha) ??
      catalog.find((x) => x.status === "READY")
    )?.id;
    draft.value = emptyFilters();
    applied.value = emptyFilters();
    page.value = 0;
  }
  await load();
}
async function choose(id: number | undefined) {
  error.value = "";
  success.value = "";
  selected.value = id;
  clearResults();
  page.value = 0;
  sort.value = "id";
  direction.value = "asc";
  draft.value = emptyFilters();
  applied.value = emptyFilters();
  await load();
}
function apply() {
  applied.value = { ...draft.value };
  page.value = 0;
  load();
}
function reset() {
  draft.value = emptyFilters();
  apply();
}
function browseSelection(filters: Partial<Filters>) {
  draft.value = { ...applied.value, ...filters };
  navigate("variants");
  apply();
}
function browsePosition(position: PositionBin) {
  browseSelection(positionFilters(position, applied.value));
}
function browseSubstitution(ref: string, alt: string) {
  browseSelection({ type: "SNV", ref, alt });
}
function browseCategory(type: string) {
  browseSelection({ type, ref: "", alt: "" });
}
async function focusSearch() {
  navigate("variants");
  await nextTick();
  const panel = document.querySelector(".variant-lab .filter-panel");
  const toggle = panel?.querySelector<HTMLButtonElement>(
    "[aria-expanded=false]",
  );
  toggle?.click();
  await nextTick();
  (
    panel?.querySelector<HTMLInputElement>('input[aria-label="变异 ID"]') ??
    document.querySelector<HTMLSelectElement>("#active-dataset")
  )?.focus();
}
function chartFilter(key: keyof Filters, v: string) {
  draft.value = {
    ...applied.value,
    ...(key === "type" ? { ref: "", alt: "" } : {}),
    [key]: v,
  };
  applied.value = { ...draft.value };
  page.value = 0;
  load();
}
async function upload(payload: {
  file: File;
  name: string;
  reference: string;
}) {
  if (busy.value) return;
  operation.value = true;
  error.value = "";
  success.value = "";
  progress.value = "准备上传";
  try {
    const form = new FormData();
    form.append("file", payload.file);
    form.append("name", payload.name);
    if (payload.reference) form.append("reference", payload.reference);
    const result: Dataset = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/datasets");
      xhr.upload.onprogress = (e) => {
        progress.value = e.lengthComputable
          ? e.loaded === e.total
            ? "上传完成，正在解析与写入…"
            : `正在上传 ${Math.round((e.loaded / e.total) * 100)}%`
          : "正在上传…";
      };
      xhr.onload = () => {
        try {
          const x = JSON.parse(xhr.responseText);
          xhr.status < 300
            ? resolve(x)
            : reject(Error(x.message || "导入失败"));
        } catch {
          reject(Error("服务器返回无效响应，请稍后重试"));
        }
      };
      xhr.onerror = () => reject(Error("网络连接失败"));
      xhr.send(form);
    });
    selected.value = result.id;
    clearResults();
    sort.value = "id";
    direction.value = "asc";
    draft.value = emptyFilters();
    applied.value = emptyFilters();
    page.value = 0;
    await refreshList();
    navigate("datasets");
    if (result.status === "FAILED")
      error.value = result.error || "解析失败，请查看数据集错误记录";
    else
      success.value = `已导入 ${number(result.record_count)} 条变异记录：${result.name}`;
  } catch (e: any) {
    error.value = e.message;
  } finally {
    operation.value = false;
    progress.value = "";
  }
}
async function example(kind: "clinvar" | "synthetic" = "clinvar") {
  if (busy.value) return;
  error.value = "";
  operation.value = true;
  success.value = "";
  progress.value = "正在读取示例文件…";
  const synthetic = kind === "synthetic";
  try {
    const r = await fetch(
      synthetic ? "/data/synthetic-boundaries.vcf" : clinvarPath,
    );
    if (!r.ok) throw Error("示例文件不可用");
    const blob = await r.blob();
    operation.value = false;
    await upload({
      file: new File(
        [blob],
        synthetic ? "synthetic-boundaries.vcf" : "ClinVar-GRCh38-1000.vcf",
      ),
      name: synthetic ? "合成测试 · 多 Contig 与 QUAL" : clinvarName,
      reference: "",
    });
  } catch (e: any) {
    error.value = e.message;
  } finally {
    operation.value = false;
    progress.value = "";
  }
}
async function remove() {
  if (!pendingDelete.value || busy.value) return;
  operation.value = true;
  error.value = "";
  try {
    await api(`/datasets/${pendingDelete.value.id}`, { method: "DELETE" });
    pendingDelete.value = undefined;
    await refreshList();
    success.value = "数据集及其变异记录已删除";
  } catch (e: any) {
    error.value = e.message;
  } finally {
    operation.value = false;
  }
}
async function reanalyze(ds: Dataset) {
  if (busy.value) return;
  operation.value = true;
  error.value = "";
  try {
    await api(`/datasets/${ds.id}/reanalyze`, { method: "POST" });
    await choose(ds.id);
    navigate("analysis");
    success.value = "已根据存储记录重新计算统计";
  } catch (e: any) {
    error.value = e.message;
  } finally {
    operation.value = false;
  }
}
function openDataset(ds: Dataset) {
  if (ds.status !== "READY") return;
  choose(ds.id);
  navigate("variants");
}
function changeSort(value: string) {
  sort.value = value;
  page.value = 0;
  load(true);
}
function changeDirection(value: string) {
  direction.value = value;
  page.value = 0;
  load(true);
}
watch(view, () => {
  detail.value = undefined;
  if (view.value !== "datasets") importRequest.value = 0;
});
onMounted(() => {
  window.addEventListener("hashchange", syncHash);
  window.addEventListener("keydown", closeNavigation);
  window.addEventListener("resize", resizeLayout);
  refreshList()
    .catch((e) => (error.value = e.message))
    .finally(() => (initializing.value = false));
});
onBeforeUnmount(() => {
  window.removeEventListener("hashchange", syncHash);
  window.removeEventListener("keydown", closeNavigation);
  window.removeEventListener("resize", resizeLayout);
});
</script>
<template>
  <div
    :class="[
      'app-shell',
      'view-' + view,
      { 'sidebar-collapsed': sidebarCollapsed, 'nav-open': navOpen },
    ]"
  >
    <main class="main-content">
      <header class="workspace-header">
        <button
          class="icon-button sidebar-toggle"
          aria-label="切换侧边栏"
          title="切换导航"
          :aria-expanded="isNarrow ? navOpen : !sidebarCollapsed"
          @click="toggleSidebar"
        >
          <UiIcon name="menu" />
        </button>
        <a
          class="editorial-brand"
          href="#overview"
          @click.prevent="navigate('overview')"
          ><span aria-hidden="true">V</span>VariantScope</a
        >
        <nav class="editorial-nav" aria-label="主导航">
          <a
            v-for="p in pages"
            :key="p.id"
            :href="'#' + p.id"
            :aria-current="view === p.id ? 'page' : undefined"
            @click.prevent="navigate(p.id)"
            >{{ p.label }}</a
          >
        </nav>
        <div class="toolbar-actions">
          <button
            class="icon-button"
            title="搜索变异 ID"
            aria-label="搜索变异 ID"
            @click="focusSearch"
          >
            <UiIcon name="search" /></button
          ><button
            class="icon-button"
            title="刷新数据"
            aria-label="刷新数据"
            :disabled="busy"
            @click="retry"
          >
            <UiIcon name="refresh" /></button
          ><span class="toolbar-divider"></span
          ><button
            class="button secondary"
            :disabled="busy"
            @click="
              navigate('datasets');
              importRequest++;
            "
          >
            <UiIcon name="plus" />导入 VCF
          </button>
        </div>
      </header>
      <div class="page-content">
        <header
          v-if="(view !== 'overview' || !stats) && view !== 'about'"
          class="page-heading"
        >
          <div>
            <h1>{{ currentPage.label }}</h1>
            <p>{{ currentPage.description }}</p>
          </div>
        </header>
        <div v-if="error" class="notice error" role="alert">
          <UiIcon name="info" />
          <div>
            <strong>操作未完成</strong>
            <p>{{ error }}</p>
          </div>
          <button class="text-button" :disabled="busy" @click="retry">
            刷新数据
          </button>
          <button
            class="icon-button"
            aria-label="关闭错误提示"
            @click="error = ''"
          >
            <UiIcon name="close" />
          </button>
        </div>
        <div v-if="success" class="notice success" role="status">
          <UiIcon name="check" />
          <p>{{ success }}</p>
          <button
            class="icon-button"
            aria-label="关闭成功提示"
            @click="success = ''"
          >
            <UiIcon name="close" />
          </button>
        </div>
        <div v-if="busy" class="activity" role="status">
          <span class="spinner"></span>{{ progress || "正在读取真实数据…"
          }}<span class="activity-line"></span>
        </div>
        <DatasetManager
          v-if="view === 'datasets'"
          :datasets="datasets"
          :busy="busy"
          :progress="progress"
          :import-request="importRequest"
          @upload="upload"
          @example="example"
          @open="openDataset"
          @reanalyze="reanalyze"
          @remove="pendingDelete = $event"
        />
        <template v-else-if="view === 'about'">
          <section class="about-cover">
            <div>
              <p class="folio">VariantScope / 项目说明</p>
              <h1>项目说明</h1>
              <p>
                面向软件工程与生物信息学课程的 VCF
                工作台。每一项统计都有明确的输入范围，每一条结果都可回到文件中的原始字段。
              </p>
            </div>
            <figure class="architecture-plate">
              <svg
                viewBox="0 0 360 204"
                role="img"
                aria-label="架构图，Vue 经 HTTP 调用 Spring Boot，服务从 VCF 导入并读写 MySQL"
              >
                <g fill="none" stroke="#537e7b" stroke-width="1.5">
                  <path
                    d="M180 58v32m-6-6 6 6 6-6M180 130v28m-6-6 6 6 6-6M80 109h34m-6-6 6 6-6 6"
                  />
                  <rect x="115" y="18" width="130" height="40" rx="20" />
                  <rect x="114" y="90" width="132" height="40" rx="4" />
                  <rect x="13" y="90" width="67" height="40" rx="4" />
                  <ellipse cx="180" cy="167" rx="62" ry="10" />
                  <path d="M118 167v15c0 14 124 14 124 0v-15" />
                </g>
                <g fill="#283f4b" text-anchor="middle" font-size="13">
                  <text x="180" y="43">Vue 3</text>
                  <text x="180" y="114">Spring Boot</text>
                  <text x="46" y="114">VCF</text>
                  <text x="180" y="185">MySQL</text>
                </g>
                <text x="197" y="77" fill="#4a676f" font-size="10">HTTP</text>
              </svg>
              <figcaption>客户端请求与数据流</figcaption>
            </figure>
          </section>
          <section class="workflow-spread" aria-labelledby="workflow-title">
            <div>
              <span class="folio">01 / 系统流程</span>
              <h2 id="workflow-title">一份 VCF 如何进入图谱</h2>
            </div>
            <ol>
              <li>
                <b>导入</b><span>读取文件头与记录，校验字段并保留原文。</span>
              </li>
              <li>
                <b>存储</b
                ><span>Java 17 与 Spring Boot 服务分批写入 MySQL。</span>
              </li>
              <li>
                <b>分析</b
                ><span>同一筛选范围用于分页查询、指标和位置分箱。</span>
              </li>
              <li>
                <b>核对</b
                ><span>Vue 工作台联动图表、原始字段与 CSV 导出。</span>
              </li>
            </ol>
          </section>
          <div class="docs-layout">
            <aside class="docs-index">
              <span>本页内容</span
              ><a href="#methods" @click.prevent="documentSection('methods')"
                >指标与计算</a
              ><a href="#source" @click.prevent="documentSection('source')"
                >数据来源</a
              ><a href="#limits" @click.prevent="documentSection('limits')"
                >支持边界</a
              >
            </aside>
            <article class="docs-article">
              <p class="doc-lead">
                从 VCF 原始记录到可复现的统计，保留来源，明确每一步计算的边界。
              </p>
              <div class="about-grid">
                <section class="documentation-panel" id="methods">
                  <span class="folio">02 / 分析方法</span>
                  <h2>数据与计算</h2>
                  <dl class="method-list">
                    <dt>变异分类</dt>
                    <dd>
                      每行 VCF 记录计一次。单碱基替换归为
                      SNV；锚定的简单插入、缺失归为 InDel。多等位、符号 ALT
                      与结构变异保留原文并标记限制，不进行拆分或临床推断。
                    </dd>
                    <dt>Ti/Tv</dt>
                    <dd>
                      仅使用 A/C/G/T 的双等位 SNV。A↔G、C↔T
                      为转换，其余为颠换。颠换数为零时显示“—”。
                    </dd>
                    <dt>QUAL 与 FILTER</dt>
                    <dd>
                      质量分箱为
                      [0,20)、[20,50)、[50,100)、[100,+∞)，缺失值单独统计。PASS、未提供“.”及其他过滤标签分别分组。
                    </dd>
                    <dt>位置分布</dt>
                    <dd>
                      1-based 闭区间坐标，按 1 Mb 分箱；最多返回 10,000
                      个非空箱，不代表覆盖深度。染色体名称不会自动合并。
                    </dd>
                  </dl>
                </section>
                <div>
                  <section class="documentation-panel" id="source">
                    <span class="folio">03 / 数据来源</span>
                    <h2>公开示例来源</h2>
                    <p>NCBI ClinVar · GRCh38</p>
                    <p>
                      保留公开 VCF 头部与前 1,000
                      条记录，无个人样本列。属于局部截取，不能用于判断全基因组分布。参考版本仅在文件提供或用户指定时展示。
                    </p>
                    <a
                      href="https://www.ncbi.nlm.nih.gov/clinvar/docs/maintenance_use/"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-link"
                      >ClinVar 数据使用政策<UiIcon name="external"
                    /></a>
                  </section>
                  <section class="documentation-panel" id="limits">
                    <span class="folio">04 / 使用边界</span>
                    <h2>支持范围与边界</h2>
                    <ul>
                      <li>未压缩 VCF 4.x，单样本或无样本</li>
                      <li>最大 100 MB / 100 万条记录</li>
                      <li>除 GT 外的 FORMAT 仅展示原文</li>
                      <li>不支持 BCF、多样本、变异归一化</li>
                      <li>不提供医学诊断或系统致病性推断</li>
                    </ul>
                  </section>
                </div>
              </div>
            </article>
          </div></template
        >
        <template v-else>
          <DatasetContext
            v-if="view !== 'overview' || !stats"
            :datasets="datasets"
            :current="current"
            :selected="selected"
            @select="choose"
          />
          <LoadingSkeleton
            v-if="busy && !stats"
            :studio="view === 'overview'"
          />
          <div v-if="!selected && !busy" class="empty-state page-empty">
            <UiIcon name="datasets" />
            <h2>从一份 VCF 开始探索</h2>
            <p>导入真实变异记录，查看分布、质量与逐条详情。</p>
            <button class="button primary" @click="navigate('datasets')">
              导入第一个数据集
            </button>
          </div>
          <div
            v-else-if="current && current.status !== 'READY'"
            class="empty-state page-empty"
          >
            <UiIcon name="info" />
            <h2>
              {{
                current.status === "FAILED"
                  ? "这份数据尚未成功导入"
                  : "数据正在解析中"
              }}
            </h2>
            <p>{{ current.error || "请在数据集管理页面查看解析状态。" }}</p>
            <button class="button secondary" @click="navigate('datasets')">
              查看数据集状态
            </button>
          </div>
          <template v-else-if="selected">
            <div
              :class="[
                'result-workspace',
                { 'variant-lab': view === 'variants' },
              ]"
            >
              <FilterBar
                v-if="view !== 'overview'"
                :key="view"
                :initially-open="view === 'variants'"
                v-model="draft"
                :applied="applied"
                :busy="busy"
                @apply="apply"
                @reset="reset"
              />
              <div
                class="analysis-results"
                :class="{ refreshing: loading }"
                :aria-busy="loading"
              >
                <OverviewView
                  v-if="view === 'overview' && stats"
                  :stats="stats"
                  :datasets="datasets"
                  :filtered="!!query"
                  :current="current"
                  :selected="selected"
                  @select="choose"
                  @substitution="browseSubstitution"
                  @category="browseCategory"
                  @navigate="navigate"
                  @open="openDataset"
                  @extent="browseSelection"
                  @reset="reset"
                />
                <template v-else-if="view === 'variants'">
                  <div v-if="stats" class="browser-scope">
                    <span
                      ><strong>{{ number(stats.total) }}</strong>
                      条匹配记录</span
                    ><span>{{ stats.chromosomes.length }} 个 Contig</span
                    ><span
                      >Ti/Tv
                      {{
                        stats.titv == null ? "—" : stats.titv.toFixed(3)
                      }}</span
                    ><span class="muted"
                      >坐标 1-based · REF / ALT 保留原文</span
                    >
                  </div>
                  <div
                    class="browser-workspace"
                    :class="{ 'has-inspector': detail }"
                  >
                    <VariantTable
                      :rows="rows"
                      :total="total"
                      :page="page"
                      :busy="busy"
                      :sort="sort"
                      :direction="direction"
                      :export-url="exportUrl"
                      :active-id="detail?.id"
                      @open="detail = $event"
                      @page="
                        page = $event;
                        load(true);
                      "
                      @sort="changeSort"
                      @direction="changeDirection"
                    />
                    <VariantDetail
                      v-if="detail"
                      :key="detail.id"
                      :variant="detail"
                      inline
                      @close="detail = undefined"
                    />
                  </div>
                </template>
                <AnalysisView
                  v-else-if="view === 'analysis' && stats"
                  :key="selected"
                  :stats="stats"
                  :reference="current?.reference_name"
                  @substitution="browseSubstitution"
                  @filter="chartFilter"
                  @position="browsePosition"
                />
              </div>
            </div>
          </template>
        </template>
        <footer class="page-footer">
          <span>VariantScope · 保留来源，理解变异</span
          ><span>仅用于教学与科研探索，不用于临床诊断</span>
        </footer>
      </div>
    </main>
    <UiDialog
      v-if="pendingDelete"
      title="删除数据集"
      @close="
        () => {
          if (!busy) pendingDelete = undefined;
        }
      "
      ><div class="confirm-body">
        <p>
          确认删除 <strong>{{ pendingDelete.name }}</strong>？
        </p>
        <p class="muted">
          这将同时删除
          {{ number(pendingDelete.record_count) }} 条变异记录，操作无法撤销。
        </p>
      </div>
      <footer class="dialog-actions">
        <button
          class="button secondary"
          :disabled="busy"
          @click="pendingDelete = undefined"
        >
          取消</button
        ><button class="button danger" :disabled="busy" @click="remove">
          {{ operation ? "正在删除…" : "删除数据集" }}
        </button>
      </footer></UiDialog
    >
  </div>
</template>
