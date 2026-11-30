# Scientific Editorial Design

五张用户参考图分别提供五种构图方法。首页用主图、强调数字和深浅切换推进内容。目录用细线划分信息列。实践页把类别与位置留在边缘，让记录成为主角。说明页把图解嵌入正文。海报按编号编排等宽文字、宽图与横向流程。

VariantScope 采用横向页眉和连续版面。概览用不对称开篇展示标题、数据范围和真实位置图，随后进入深色构成段，再回到浅色替换图与证据旁注。分析先给出范围和可操作的主题索引，再以编号和图注串起构成、位置与质量。档案与浏览保留工具密度，用状态、字段和页边轨迹体现同一套设计语言。说明页按背景、流程、方法和来源组织。

暖白 #f7f4ec 为纸面，#142d3d 为深色段，#246c64 为数据强调，#78668e 为第二科学色。标题用本机宋体和 Georgia，正文用系统无衬线，数字及坐标等宽。细网格来自坐标图，大小和位置来自实际聚合。示意图及统计图明确注明口径。

## 页面实录

[概览](screenshots/editorial/overview.png) · [分析](screenshots/editorial/analysis.png) · [说明](screenshots/editorial/about.png) · [档案](screenshots/editorial/datasets.png) · [变异浏览](screenshots/editorial/variants.png) · [手机概览](screenshots/editorial/overview-mobile.png)

概览图用后端返回的非空 1 Mb 箱，按箱中心定位，纵轴表示记录数量。多 Contig 时可选择轨道。示例 ClinVar 文件只有一个非空箱，1,000 条记录集中显示为一个定位标记。说明页架构图为系统示意，与示例数据图版用途不同。

Chromium 在 1440×900 与 390×844 检查五页，无页面级横向溢出。分析构成选择插入后，变异页保留 35 条结果，分页进入第二页，CSV 实际含 35 条数据和表头。详情检查器和手机菜单均可打开。前端 31 项测试、TypeScript 与 Vite 构建和 MySQL HTTP 回归通过。本轮浏览器验收覆盖 Chromium。
