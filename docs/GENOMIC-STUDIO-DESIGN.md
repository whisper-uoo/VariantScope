# Genomic Research Studio：实现前构图与 Token

本轮以当前提交 e27e25a 为对照；保留 Java、MySQL、API 和真实统计范围。

## 1440 × 900 构图

- 导航成为窄幅研究资料栏，深墨蓝文字、青绿状态与轨道式品牌标记；内容区采用纸面底色与局部浅青表面，避免全页灰色。
- 概览不再显示常规页面标题、独立数据集范围栏、四指标带。改为一个数据驱动的 Studio 概览：左侧文件身份、选择器、样本/参考版本与总记录数，右侧真实类型构成环、比例带和 Ti/Tv 对照。局部海军蓝至青绿渐变限于该区域；细线轨道是抽象界面纹理，不生成假碱基序列或伪造基因组位置。
- 第二层为非对称分析画布：左侧 4×4 REF→ALT 替换矩阵，12 个有向替换单元显示实际计数、转换/颠换与线性强度；对角线不适用。右侧为质量可用性与 InDel 分解，均来自同一筛选范围。单 Contig 仅占范围说明行；多 Contig 才展开实际分布图。
- 最近文件压缩为底部资料行。桌面首屏突出文件身份与替换矩阵，不再按等尺寸卡片逐层堆叠。
- 变异浏览改为研究记录工作区：左侧独立筛选栏，右侧范围/表格与选中详情；详情标题、坐标、字段分区采用相同科研视觉语义。窄屏筛选可折叠、详情在表前定位。
- 分析页使用组成/地理范围/质量的探索分区，矩阵与类型构成共同解释 Ti/Tv；单位置箱、单 Contig 与完全缺失 QUAL 使用紧凑证据条，不生成巨型进度条。保留度量切换、图表筛选与导出。
- 数据集页改为目录/导入双区：目录为主，右侧为真正可操作的导入工作区；状态计数、搜索与来源说明靠近文件。移动端顺序重排。

## Token（先定义后实现）

| 类别 | 规范 |
| --- | --- |
| 字体 | -apple-system / BlinkMacSystemFont / Segoe UI / PingFang SC；无专有字体分发；数值 tabular-nums，坐标 ui-monospace |
| 文字 | 主色 #20343f；辅助 #526773；弱标签 #667d87；Hero #f3faf8 / #aec8cd |
| 品牌 | ink #102b3b；teal #247e78；mint #7fc7b1；violet #8175b6；amber #ba8d55 |
| 表面 | canvas #f3f6f4；paper #fffefa；tint #e9f1ef；line #d8e2df |
| 字阶 | 页面 22；数据集身份 25；区块 14；正文 13；辅助 11–12；核心数字 32（仅一个总量重点） |
| 几何 | 4px 基准；间距 8/12/16/24；控件 32px；面板圆角 10px；细线分隔；仅浮层弱阴影 |
| 图形 | 真实数量控制环/比例带/矩阵；空分母显示“—”；非标准 SNV 不纳入替换矩阵与 Ti/Tv；不增加历史趋势 |
| 状态 | 明确加载、无匹配、未提供、错误、禁用；键盘焦点与 reduced-motion 保留 |

## 验证要求

修改前采集当前三页 1440×900 截图。实现后同数据同视口对照；检查 1280、768、390 视口与五页一致性。测试真实 VCF 导入、筛选、分页、详情、分析联动、CSV、矩阵 SVG / 原图 PNG 导出。实际运行测试与构建，分阶段提交；最终截图与报告按用户规则归档。

## 实际实现与验收（2026-11-30）

### 页面结构变化

- 概览：移除常规标题、独立文件范围栏与四指标摘要。`DatasetStudio` 将文件身份、选择、总记录、真实构成环和 Ti/Tv 关系放进同一研究区域；`SubstitutionMatrix` 与 `EvidencePanel` 组成非对称分析台；最近文件收敛为资料行。
- 替换表达：由 12 根柱子改为 REF 行 × ALT 列的矩阵。对角线不适用，转换用青绿、颠换用紫色；颜色强度按实际计数/最大值线性插值，单元格始终提供精确计数或占比。支持悬停、键盘聚焦、当前单元格说明与 SVG 导出。没有增加后端不支持的 REF/ALT 筛选。
- 构成表达：分类环、精确数量与占比表、Ti/Tv 分段关系、插入/缺失比例共同表达结构，未生成时间趋势。`CompositionProfile` 在概览与分析复用，可导出含图例和计数的 SVG。
- 数据适配：单 Contig 与单位置箱改为精确范围证据，完全缺失 QUAL 显示可用性与说明；有多个类别、有值质量和多 Contig 才显示对应分布图。不会把缺失质量替换为零。
- 变异浏览：`FilterBar` 在宽屏成为独立左筛选轨；记录表格、范围摘要和并列检查器构成主工作区。调整列宽与数字对齐，保留固定表头、原始字段、省略值详情、分页、排序和 CSV。详情在较窄屏放到表前，定位断点与布局断点统一到 1250px。
- 数据集：目录与导入工作区形成两栏；状态计数基于真实数据，文件搜索、状态筛选和排序保留。窄屏按目录→导入排序。上传表单、文件校验、进度与删除确认保留原逻辑。
- 分析：矩阵、构成与标准 SNV 纳入数量相互解释；范围区与质量/过滤形成辅助层，默认收起筛选以展示结果。数量/占比、主题切换、类型/Contig/FILTER 联动保留。
- 全局：导航品牌、纸面/浅青材料、细边线、字段颜色、按钮与控件统一；加载骨架与新概览一致。没有新增外部图片、字体包、专有字体或装饰性序列。背景细线是抽象轨道纹理，不代表实际基因组坐标。

保留现有 Controller/Service/Repository、MySQL、VCF 解析、请求生命周期和接口。新增纯计算投影与 SVG 导出工具；已有控件基础样式继续复用，176 条被 Studio 精确覆盖的旧声明已整理移除。没有复制其他项目或第三方页面。

### 计算口径

替换矩阵仅展示 A/C/G/T 的双等位 SNV；12 个有向替换、对角线不适用。缺少的合法替换类别计数为零，未知/非标准碱基不进入矩阵。占比分母是矩阵内标准 SNV 总量，而非整个 VCF；类型构成与 InDel 占比以当前筛选总记录为分母。Ti/Tv 沿用后端：A↔G、C↔T 为转换，其余为颠换，颠换零时为“—”。类型中可能存在非标准碱基 SNV，分析页明确区分类型总量与 Ti/Tv 纳入量。

ClinVar 截取文件实测：1,000 条；SNV 922、插入 35、缺失 37、复杂替换 5、未分类 1；Ti 630 / Tv 292，Ti/Tv ≈ 2.158。C>T 为 336 条，占本矩阵 36.4%。原文件仅 Contig 1、无样本列、QUAL 全缺失，最终截图照实展示。

### 实际验证

| 验证 | 结果 |
| --- | --- |
| 前端自动化 | 6 个文件，31 项全部通过；新增矩阵方向、标准碱基排除规则、零分母、质量缺失、键盘查看、占比分母、类别筛选和数据集选择回归 |
| 构建 | TypeScript 与 Vite 通过；入口 JS 139.13 kB / gzip 52.08 kB；CSS 59.37 kB / gzip 12.45 kB；ECharts 仍按需加载 |
| 后端测试 | Parser 6 + Integration 5，共 11 项，零失败/错误；测试库成功执行两份 Flyway 迁移 |
| 实际 MySQL HTTP 验收 | `scripts/smoke.py` 全通过：上传、GT、组合查询、分页、统计、重新分析、CSV 转义、重复/格式错误、非法查询、清理 |
| 新上传 UI | 实际导入明确命名 SYNTHETIC Studio UI acceptance 的 8 条边界记录；3 Contig、6 条有 QUAL / 2 条缺失；GT 为 0/1 |
| 新图表与导出 | ClinVar 矩阵/构成 SVG 实际下载并解析成功；边界样例质量图 PNG 726×436；插入联动后分析页为 1 条、矩阵无标准 SNV；CSV 实际为 1 条数据行 |
| 清理 | 仅删除本轮创建的合成测试数据集，原有 ClinVar 1,000 条保留 |
| 网络状态 | 实际节流加载骨架、断网错误、旧统计清空、恢复连接后重新读取均通过，未替换或模拟接口响应 |
| 布局 | 五页在 1440×900、390×844 检查；四个业务页另查 1280×900、768×900；所有页面 scrollWidth 等于视口宽度 |

1440×900 的概览身份区底部约 303px、矩阵底部约 692px，主要视觉区域与资料行完整落在首屏。检查数据见 [原始浏览器记录](studio-browser-audit.json)。这是当前真实 ClinVar 数据的布局结果，不保证任意超长名称或大量 Contig 都保持同样高度。

### 实际截图与对照

截图来自当前 Vue、Java、MySQL 运行页面；修改前截图采自本轮开始的 e27e25a，后端和文件相同。对照图仅将真实截图并排，不重画数据或界面。右上粉色翻译浮标来自本机浏览器扩展，不是项目组件。

![1440×900 概览](screenshots/studio/overview-1440x900.png)

| 页面 | 新版桌面 | 新版窄屏 | 本轮之前 |
| --- | --- | --- | --- |
| 概览 | [新版](screenshots/studio/after-overview.png) | [窄屏](screenshots/studio/mobile-overview.png) | [旧版](screenshots/studio/before-overview.png) |
| 变异 | [新版](screenshots/studio/after-variants.png) | [窄屏](screenshots/studio/mobile-variants.png) | [旧版](screenshots/studio/before-variants.png) |
| 分析 | [新版](screenshots/studio/after-analysis.png) | [窄屏](screenshots/studio/mobile-analysis.png) | [旧版](screenshots/studio/before-analysis.png) |
| 数据集 | [新版](screenshots/studio/after-datasets.png) | [窄屏](screenshots/studio/mobile-datasets.png) | — |
| 说明 | [新版](screenshots/studio/after-about.png) | [窄屏](screenshots/studio/mobile-about.png) | — |

[概览对照](screenshots/studio/compare-overview.png) · [变异对照](screenshots/studio/compare-variants.png) · [分析对照](screenshots/studio/compare-analysis.png)

[空态](screenshots/studio/empty.png) · [加载](screenshots/studio/loading.png) · [错误](screenshots/studio/error.png)

### 仍存在的限制

- 文件目录仍只在接口返回的最近 200 文件内搜索和排序。
- 宽表格、长 REF/ALT 在受限空间内仍需横向滚动或打开详情，移动端详情可独立滚动。
- 矩阵是标准碱基 SNV 的有向计数表，不代表突变机制推断；颜色不能替代精确数值和口径。
- 图表继续受位置箱上限 10,000、现有 VCF 支持范围等后端限制；未新增注释、覆盖、频率、归一化或临床诊断能力。
- 已检查当前 Chromium 环境，未完成 Safari/Firefox 与移动真机覆盖；本轮未重复后端性能基准，也未声称性能提升。
