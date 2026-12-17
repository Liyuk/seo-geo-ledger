---
title: "seo-geo-ledger：把页面合同、GSC 台账、实验时间线与 GEO 证据回放收进本地工程账本"
seoTitle: "seo-geo-ledger：零黑箱分数的 SEO 与 GEO 工程台账"
description: "拒绝把 AI 引用和搜索表现揉成一个 0–100 虚荣分数：用零运行时依赖的 Node 24 + TypeScript 台账连接 dist/ 页面合同、GSC 与 GenAI 信号、SRM 冻结实验和可回放主张核验。"
primaryQuery: "开源 GEO 优化工具 证据台账"
searchIntent: project
relatedQueries:
  - "SEO 页面合同 CI 检查工具"
  - "GSC GenAI API 机会台账"
  - "SEO 实验 SRM 与 CUPED 检验"
  - "robots.txt AI 爬虫审计"
createdAt: 2026-12-14
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/seo-geo-ledger
draft: true
tags: [seo, technical-seo, ai, observability, reliability, metrics, open-source, typescript]
translationKey: 2026/12/seo-geo-ledger
---

[GitHub 仓库](https://github.com/Liyuk/seo-geo-ledger) · [在线交互式 5 视图控制台](https://liyuk.github.io/seo-geo-ledger/) · [v1.3.0 发布说明](https://github.com/Liyuk/seo-geo-ledger/releases/tag/v1.3.0)

今年八月我在个人站里连续写了五篇搜索增长工程笔记，从技术 SEO 页面合同、提交与收录状态机、关键词需求台账，一直追到 SEO 实验时间线和从 SEO 到 GEO 的证据核验。当时站里也已经跑着几套脚本：`audit-seo.mjs` 拦住上线前的页面元数据事故，`seo-signals.mjs` 与 `seo-match.mjs` 负责把 Google Search Console 数据写进本地 JSONL 再生成每周机会报告。

写完以后反而越发觉得别扭。一方面，站内脚本跟博客自身紧耦合（硬编码着域名和目录约定），换个静态站或文档库就不能直接拿来用；另一方面，市面上涌出大量打着 GEO 旗号的工具，动辄给网站打出 `78/100` 之类的"AI 可见性总分"，或者跑一次模型问句就打印绿勾 `CITED`，却没有人把 **被提到、被引用、引用片段真的支持回答主张** 这三件完全不同的事分开记账，也没有工具肯老老实实承认 `403` / `robots.txt` 拦截就是 `Blocked` 而不是 `Pass`。于是我把那套工程做法抽出来做成独立工具，就是 [seo-geo-ledger](https://github.com/Liyuk/seo-geo-ledger)。

## 问题出在分数和割裂的工具链

做独立站点或技术文档的搜索增长，日常经常在四种互相不认账的数据里打转：

- **构建期 HTML 与 301 迁移：** 上线前漏掉双向 `hreflang`、把 `noindex` 页放进 Sitemap、或者重构目录时留下一条两跳 301 链。
- **GSC 与新版 GenAI 聚合：** 传统 Web 查询有平均排名，但 2026 年 12 月 Google Search Console API 补上 AI Overviews / AI Mode 数据后，明确省略了平均排名和 prompt 级别拆解——拿不到排名位置，按常规 CTR 曲线算机会就会失真。
- **实验归因和爬虫延迟：** 今天上线新模板，搜索系统过一周才重抓重索引；分流键撞上 CDN 缓存导致处理组比例偏到 56.8%，或者一篇热点文章拉高均值，没有先过样本比例检验就宣布实验有效。
- **生成式回答漂移：** 同一个问题跑三次 AI 搜索，结果本身就会抖动；甚至模型引用了你的官网链接，正文给的步骤却是上一版本的旧参数。

大部分工具解决的是其中某一段，或者直接用一个复合总分把四件事盖住。我需要的是一个足够薄、能放进 CI、能在本地离线回放、并且坚决拒绝替人编造确定性的本地工程台账。

## 系统结构与关键设计取舍

整个仓库只放 Node 24 与严格模式 TypeScript（唯一运行时零第三方依赖，仅 `typescript` 与 `@types/node` 作为开发依赖），避免日后被数据库容器或重型框架拖垮维护成本。四条模块围绕同一套页面、版本哈希和查询标识串联：

```mermaid
flowchart LR
    A["Static Build (dist/) & 301 CSV"] --> B["Page Contract & Migration Gate (src/audit/)"]
    C["GSC CSV/API & Dec 2026 GenAI API"] --> D["Append-Only Privacy-Guarded Ledger (src/ledger/)"]
    B --> D
    E["Offline Replay / BYOK (N >= 3) & robots.txt"] --> F["Tri-Label GEO Evidence State Machine (src/geo/)"]
    G["Frozen Spec + 4 Lag Timestamps"] --> H["SRM Chi-Square, CUPED & 6-Layer Triage (src/experiments/)"]
    B --> I["CLI, Read-Only MCP & 4-Tab Dashboard"]
    D --> I
    F --> I
    H --> I
```

设计过程中有三处取舍如果反着选看起来会更讨巧，但放到真实工程约束下都会出问题：

1. **为什么坚决砍掉 `0–100` 复合总分，改用三层分立标签和单独的分子分母。**  
   如果把 Mention、Citation、Claim Support 和技术巡检按权重加成一个 `82/100`，业务方只会盯着总分涨了两分还是跌了两分，却看不出"Citation 是 `76.7%`，但引用段落真正支持主张的只有 `36.7%`，另有超过一半是没提品牌或缺乏支持的幽灵引用"。而且一旦某个页面返回 HTTP 403 WAF 拦截或被 `robots.txt` 屏蔽，加权分数往往被迫按 `0` 处理或直接跳过。`seo-geo-ledger` 在代码里直接把 `Blocked`、`Excluded`、`Unknown` 设为阻断终态：只要存在未核验或被拦截的目标，总体覆盖判定就锁死在 `INCOMPLETE_OR_BLOCKED`，不会伪造 `Pass`。

2. **为什么选无数据库的 JSONL + 单页离线看板，而不是像 Elmo 那样上 Docker + PostgreSQL。**  
   自托管 Postgres 适合团队长期跑后台任务和消费者界面爬虫，但对静态站、文档工程仓库和本地 AI Coding Agent 工作流来说太重了。我们选择把 GSC 查询与 GenAI 聚合数据放进带路径守卫的只增不改 JSONL 目录（代码强制拒绝写进 `dist/`、`docs/`、`public/`），按 `date|page|query` 去重，最新快照覆盖旧行；这样换取的代价是不支持跨千万级网页的在线分布式爬取，但换来零数据库迁移成本、随 `git` 分离私有数据，以及本地一键出图和进 CI 门禁。

3. **为什么给实验引擎加硬性的 SRM 卡方阻断，而不是直接输出 CUPED 方差缩减后的 uplift。**  
   CUPED 确实能用实验前协变量压低方差，但它修复不了分流泄漏或抓取滞后。实操里最容易发生的陷阱是："实验组表面涨了 9%，用 CUPED 一算显著了，赶紧全量。"所以在 `src/experiments/protocol.ts` 里，规范化 SHA-256 冻结校验、样本比例卡方检验（`alpha = 0.001`）和版本一致性检查必须排在 CUPED 之前；任何一项没过，引擎直接返回 `BlockedBySRM` 并将 `cupedMetrics` 置空，逼着先把分流和缓存查清楚。

## 和现有开源、商业方案的边界对比

动手前，我按 2026 年 12 月 14 日实测的公开仓库状态、基准测试结果和商业定价，把几类代表方案放在同一张表里对照过：

| 工具 / 产品 | 授权与成本（2026-12） | 核心定位 | 技术栈与部署门槛 | 数据与隐私边界 | 主要长处 | 真实局限与不适配处 |
|---|---|---|---|---|---|---|
| **geo-seo-claude** | MIT / 免费（导流社群） | Claude Code 技能包（`12,306★`），偏 0–100 审计与客户 PDF 提案 | 低：Markdown 技能 + Python PDF 脚本 | 本地抓取，经用户 Claude Code 会话分析 | 出报告快、客户提案展示好看 | 输出黑箱 0–100 分；公开基准测出 2 条虚假结论（跳过 `robots.txt` 屏蔽页后幻觉报错）；缺 GSC 与实验时间线 |
| **Elmo** | MIT / Elmo Cloud 付费版 | 开源 AEO/GEO 可见性追踪器（`869★`） | 中偏高：Docker Compose + Postgres + 采集 worker | 自托管 Postgres 存原始回答与引用 | 所有指标可由原始回答重算，带 query fan-out 与 MCP | 运维重；缺 `page_version` 哈希绑定、主张证据核验状态机与构建期页面合同 |
| **searchstack-aeo** | MIT / 免费 CLI（BYOK） | 面向独立创始人的多合一 Python CLI（`115★`） | 低：`pip install` + TOML 配置 | 本地快照与配置，可接 Ollama | 把 GSC、站点检查和多 LLM 引用放进同一条 cron 命令 | 把单次提问结果当成真值；重度依赖 DataForSEO；无来源片段核验与实验 SRM 门禁 |
| **Unlighthouse** | MIT / 免费开源 | 全站并发 Lighthouse 扫描器（`4,996★`） | 低：Node + 无头 Chromium | 本地或 CI 输出产物 | 模板级性能、无障碍与基础 SEO 回归极快 | 不查 AI 爬虫、不查双向 `hreflang` 与 JSON-LD `@graph`，无 GSC 或实验模块 |
| **Profound** | 商业 SaaS / 企业定制（估算 \$36k–\$100k+/yr） | 企业级 AI 可见性与 Prompt Demand 平台 | 零本地部署，需走销售演示签约 | 多租户云端托管（SOC 2） | 覆盖 10+ 引擎、URL 级引用、Prompt Volumes 与 CDN Bot 日志 | 个人工程师与中小团队成本不可承受；捆绑"AI Marketer"自动产文且评分黑箱 |
| **Peec AI** | 商业 SaaS / \$95–\$495+/mo | 面向市场团队的自助 AI 搜索分析与 CDN 日志 | 零本地部署（SaaS） | 多租户云端（SOC 2），全档位提供 MCP | 按条计费清晰，支持基于用户提供事实做有限条数核查 | 自助档位事实核查上限 5–25 条；缺页面版本绑定、CI 构建合同与实验因果校验 |
| **Ahrefs Brand Radar** | 商业 SaaS / \$199/mo 起 | 基于 5.78 亿提示词索引的 AI Share of Voice | 零本地部署（SaaS） | 专有点击流与词库托管在 Ahrefs | 公开统计口径，带 `Found in` 未引用召回页与外链关联 | 高频定制检查昂贵；月度刷新节奏；无本地 GSC 台账与主张级验证 |
| **Screaming Frog SEO Spider** | 桌面商业软件 / \$279/年/人 | 行业标准技术 SEO 桌面爬虫 | 桌面端安装，受本机内存与 SSD 约束 | 100% 本机运行 | 抓取状态码、重定向链、Schema 与迁移对比精度极高 | 不是 CI 构建产物门禁；按人头付费；不含 GEO 多次回放、主张核验与 SRM 实验引擎 |
| **`seo-geo-ledger`** | MIT / 免费开源 | 证据优先的本地 SEO & GEO 工程台账 | 极轻：Node 24 + TypeScript，零运行时依赖 | 100% 本地优先，隐私守卫阻断落盘到构建目录 | 把 `dist/` 合同、GSC/GenAI 台账、SRM 实验、`Found-in` 召回与 `geo bot-logs` 串在同一份可审计数据模型里 | 故意不做营销托管面板、客户提案 PDF、千万级桌面爬虫与自动产文流水线 |

### 融合的竞品能力 vs 刻意排除的边界

`v1.2.0` 吸收了上述工具里经得起工程检验的关键能力，同时把误导性的商业外壳挡在门外：

| 来源工具 | 融合进 `seo-geo-ledger` 的能力 | 刻意排除与原因 |
|---|---|---|
| **geo-seo-claude** | AI 爬虫 `robots.txt` 审计与可选 `llms.txt` 检查（严格限定为导航卫生校验） | **黑箱 `0–100` 总分与客户提案 PDF** —— 复合总分掩盖幻觉风险，`robots.txt` 跳过导致的误判不可接受 |
| **Elmo** | 可由原始回答重算指标、子查询 `fanOutQueries[]` 追踪与只读 MCP 接口 | **Docker + Postgres + 采集浏览器重运行时** —— 保持零运行时依赖与 Git 本地可移植 |
| **Peec AI** | 服务端/CDN 爬虫日志与 `robots.txt` 偏差分析（`geo bot-logs`）及事实核验 | **多租户云端 SaaS 与 5–25 条核查额度上限** —— 本地保留日志主权，无限制运行 |
| **Ahrefs Brand Radar** | `Retrieved (Found-in)`（进入检索召回但未引用）状态与 `FoundInRate` | **专有外链/词量数据库绑定** —— 只依赖第一方静态构建、访问日志、GSC 与固定条件回放 |
| **Unlighthouse** | 全站构建产物的模板级自动化巡检门禁 | **基础元数据检查对 Chromium 的重依赖** —— `audit-pages` 纯静态分析毫秒级进 CI |
| **Screaming Frog** | Canonical、双向 `hreflang`、重定向链/死循环与 301 迁移 `Mapping Coverage` | **桌面端按席位授权与手工导出** —— 转为可进 CI 的静态构建与迁移 CSV 门禁 |

## 100% 浏览器本地文件导入与编辑台账视图（v1.2.0）

最初版本只提供 CLI 离线运行和内置合成数据演示。但在真实排查场景里，工程师往往手里正握着刚从 Google Search Console 导出的 `Queries.csv`、准备修改的 `robots.txt` / `llms.txt`，或者一段从 Cloudflare 导出的 `.jsonl` 爬虫日志——如果每次都要先建目录跑一遍 CLI，上手门槛还是太高；而如果把原始 GSC 查询上传到某个第三方 Web 后端解析，又违背了本项目“私有搜索日志绝不离开本地”的底线。

因此在 `v1.2.0` 中，我们将 GSC CSV 解析、排名分桶中位数计算、三问可回答性门禁（`src/ledger/gsc-core.ts`）以及 `llms.txt` 导航卫生校验（`src/audit/llms-core.ts`）拆成**零 Node.js 依赖的纯 TypeScript 核心模块**，与 `src/geo/robots.ts`、`src/geo/bot-logs.ts` 一起直接编译给浏览器复用：

- **100% 浏览器本地解析（零上传）：** 拖入或选择 `Queries.csv`（同时兼容英文表头 `Top queries,Clicks,Impressions,CTR,Position` 与中文表头 `热门查询,点击次数,展示次数,点击率,排名`）、`robots.txt`、`llms.txt` 或 `.jsonl` 访问日志，全部通过 `File.text()` 在浏览器内存就地重算，动态刷新所有 KPI 卡片、查询机会台账、内容缺口与三问门禁、AI 爬虫策略矩阵和日志偏差清单。
- **保持同一条审计底线：** 浏览器重算 `robots.txt` 时同样遵守 Audit Integrity Guard——原本因 `403/429` WAF 被拦的样本不会变成通过，被新规则 `Disallow` 的路径会立刻降级为 `Excluded`，而原本被 `robots.txt` 排除但没有历史回答快照的样本放开后也只会标记为 `Unknown`，绝不替人伪造回答内容。
- **内置一键测试与重置：** 顶部工作条提供 **下载示例 CSV / Download Sample CSV**（按当前语言自动生成真实格式的 EN/ZH GSC 示例表）与 **恢复示例数据 / Reset Sample Data**，不用翻找真实文件就能立刻走完导入与重置闭环。

## 用确定性合成基线跑通四个工作台

为了让仓库克隆下来就能直接验证所有边界逻辑（而不依赖真实隐私账本或付费 API Key），项目内置了确定性合成数据生成器 `src/demo/synthetic-dataset.ts`（固定种子 `Seed = 20261214`），并在构建 `docs/index.html` 时把 48 个双语页面直接喂给真实的 `auditPages()` 引擎现算。整个交互式看板采用暖新闻纸底色与等宽数字排版，支持顶部 `中文 / EN` 一键切换和 `?lang=zh|en` URL 参数。

### Tab 1：GEO 证据状态机、`Found-in` 与爬虫日志守卫

![GEO 证据状态机与审计完整性守卫看板，展示 5 项独立比率卡片、多引擎 N=3 堆叠柱图与单条 SHA-256 证据溯源面板](/images/projects/seo-geo-ledger/hero.webp)
*Tab 1（`?tab=geo`）：36 条多引擎回放（4 个问题 × 3 个引擎 × N=3 轮），明确区分 Mention、Found-in（召回未引）、Citation、Claim Support 与被拦截样本，并在下方比对 13 条 CDN 访问日志。*

这组合成数据里放进了几种线上最容易漏掉的边界情形：

- 在拆分 **Mention Rate**、**Found-in Rate**（子查询检索召回但未给引用链接）、**Citation Rate** 与 **Claim Support Rate** 后，一眼就能看到哪些回答虽然进入检索召回（并伴随 `fanOutQueries[]` 扩展词），却没有形成带证据支持的引用，以及哪些属于没提品牌或缺乏支持的 **Ghost Citation**。
- `Q-002`（Webhook 签名验证）在 ChatGPT Search 出现两次 `Contradicted`（把 `v3.2` 要求的 `HMAC-SHA256` 错答成已废弃的 `HMAC-SHA1`），在 Perplexity 出现两次 `Stale`（引用的 `page_version_sha` 仍是旧版哈希，和当前文档版本不一致）。
- `Q-004`（企业 SLA 页面）在 Perplexity 遇到 HTTP `403` WAF 拦截（`3` 条 `Blocked`），在 Claude Search 被 `robots.txt` 禁止抓取 `/enterprise/`（`3` 条 `Excluded`）。状态机把这 `6` 条锁在不可通过状态，整份报告判定为 `INCOMPLETE_OR_BLOCKED`，而不是强行给一个好看的及格分。
- 下方 **AI 爬虫服务端 / CDN 访问日志分析** 同时抓出两类真实线上常见偏差：`GPTBot` 与 `Google-Extended` 在 `robots.txt` 中已被 `Disallow: /`，CDN 却仍返回 `200`；而原本放行的 `PerplexityBot` 却在 `/en/docs/oauth-pkce/` 与 `/en/docs/webhook-signatures/` 上被 WAF 返回了 `403` / `429`。

### Tab 2：GSC 机会台账、GenAI 隔离表与三问门禁

![GSC 与 GenAI 机会台账看板，展示按排名分桶的站内中位数 CTR 基线图、180 条查询筛选表与三问可回答性门禁](/images/projects/seo-geo-ledger/ledger-tab.webp)
*Tab 2（`?tab=ledger`）：180 条双语查询跨越 12 周，结合 2026 年 12 月 GSC GenAI 聚合视图与三问门禁。*

台账模块按本站自身排名段中位数算 CTR 基线（例如 `Pos 1-3` 中位数 `13.4%`，`Pos 4-7` 中位数 `7.7%`），从中筛出 `10` 条冲刺词（`Pos 8-20`）、`11` 条低 CTR 异常词、`8` 条内部蚕食、`15` 条衰退词、`6` 条内容缺口和 `6` 条内链遗漏。每条内容缺口在准许新建页面之前，必须过一遍"需求证据 → 已有页面覆盖度 < 80% → 负责人与过期退场规则"三问门禁：演示中给 `grpc bidirectional streaming` 补齐了负责人和 90 天退场条件后放行 `CREATE_NEW_PAGE`，而缺少退场条件的候选则被卡在 `RESEARCH_QUEUE`。同时 GenAI 聚合视图合计 `25,940` 次展示与 `907` 次点击，但 `Pos` 列强制显示为 `N/A`，不伪造 `0`。

### Tab 3：双阶段页面合同、`llms.txt` 导航卫生与 301 迁移链检查

![页面合同与 301 迁移审计看板，展示 48 个双语静态页面检查矩阵、路由详情面板与 14 条重定向映射校验表](/images/projects/seo-geo-ledger/contract-tab.webp)
*Tab 3（`?tab=contract`）：真实运行 `auditPages()` 扫描 48 个生成 HTML 页、可选 `llms.txt` 导航链接与 14 条迁移规则。*

`48` 个页面里有 `43` 个通过、`1` 个正常排除（`noindex`）、`4` 个在构建期被精准拦下：`TITLE_OVER_BUDGET`（超 60 视觉列）、`HREFLANG_NOT_BIDIRECTIONAL`（英文页缺中文反向链接）、`EMPTY_JS_SHELL`（无 SSR 正文与 `<h1>`）以及 `NOINDEX_IN_SITEMAP`（不索引页误进 Sitemap）。下方可选 **`llms.txt` 导航卫生校验器** 扫描 8 条索引链接，确认 `5` 条有效，同时精准拦下 `1` 条缺少结尾斜杠的 Canonical 不匹配、 `1` 条 `noindex` 内部调试页泄露以及 `1` 条死链（并明确标注仅作导航卫生，不作为引用保证）。右侧 301 迁移表对 14 条规则算得 `85.7%` 清洁覆盖率（`12/14`），提前揪出了 `/v1/limits -> /v2/rate-limiting -> /docs/rate-limits/` 这条两跳链和 `/v2/quotas` 的 canonical 指向冲突。

### Tab 4：冻结时间线实验、SRM 门禁与事故分诊

![冻结时间线实验与流量事故分诊看板，展示 EXP-2026-11A 被 SRM 卡方检验阻断的红色警戒横幅、4 个错位时间戳轨迹图与六层排查清单](/images/projects/seo-geo-ledger/experiment-timeline.webp)
*Tab 4（`?tab=experiments`）：对照展示被阻断的 SRM/抓取滞后陷阱实验与通过 CUPED 采纳的对照实验。*

`EXP-2026-11A` 复现的是线上最容易误判的陷阱：分流受 CDN 缓存泄漏影响偏成 `56.8% / 43.2%`（卡方 $\chi^2 = 18.50$，$p = 1.70 \times 10^{-5} < 0.001$），版本一致率只有 `88.0%`，还叠加了一篇热点页污染和仅 4 天的索引后观察窗口。系统直接锁死成 `BlockedBySRM` 并拒绝输出任何 uplift 或 CUPED 值；切换到 `EXP-2026-12B` 时，分流通过（$p = 0.613$）、21 天索引后窗口走完、版本一致率 `99.2%`，CUPED 才解锁出方差下降 `61.9%`、净提升 `+11.07%`（95% CI `[+8.88%, +13.26%]`）并给出 `Adopt`。下方 `INC-2026-12-10` 则按六层因果顺序保留前两层"已查且无变化"的负向证据，把故障定在第三层误配的 `noindex` 与站点地图冲突，而不是一上来甩锅给核心算法更新。

## v1.3.0：从“AI 论文看板”转向 Ahrefs / GSC 工程控制台与真实站点基线

最早的 `v1.0.0`–`v1.2.0` 看板使用了虚构的 `"Acme Cloud"` 文档字符串、暖新闻纸杂志风版式，还在页面顶部挂了一整条“审计完整性守卫已启用”的宣言横幅——读起来很像 AI 自己写的一篇技术论证，反而离 Ahrefs Site Audit、Google Search Console 和 Screaming Frog 这类真正每天打开的工具很远；也没有正面回答工程师最现实的疑问：**“我把网页贴给 ChatGPT 读 SEO，跟用你这个工具有什么区别？”**

因此在 `v1.3.0` 中我们做了两件彻底的改造：

1. **用 `liyuk.com` 真实公开页面替换假合成数据（`src/demo/real-site-snapshot.ts`）：** 从站内已公开发布的双语文章中抽取 44 个真实 URL（覆盖 Astro Fourfold、Quota Router、Comment 101、送礼提问框架、VLESS + Reality、博客 RAG 检索、技术 SEO 与《AI 能把事情做到 60 分》）和真实的 `public/robots.txt`，再刻意注入 3 个明确的 Staging PR 回归样本（漏掉双向 `en` `hreflang` 回指、68 列超长标题截断、`migrations.csv` 重定向死循环），让巡检结果展示真实可修的问题，而 GSC 遥测与爬虫日志明确标注为示例数据。
2. **Ahrefs / GSC 左侧栏 5 视图控制台与“为什么不直接问 AI？”正面对照：**
   - **Site Audit（技术体检）：** 砍掉所有口号式横幅与虚荣 `0–100` 总分，只保留 `Crawled URLs (48)`、`Errors`、`Warnings`、`Notices`、`Hreflang Pairs`、`Sitemap & robots.txt` 六张卡片；问题表按严重度分组并支持展开受影响 URL 与一键复制 HTML/重定向修复代码；内置 **浏览器本地粘贴 / 拖放审计器**，直接粘贴原始 HTML、`robots.txt`、`sitemap.xml` 或 `Queries.csv` 即时校验。
   - **Search Performance（搜索表现与机会）：** 回归经典的 GSC 4 卡片指标条（`Total Clicks`、`Total Impressions`、`Avg CTR`、`Avg Position`）、12 周点击/展示趋势图，以及 `Striking Distance (Pos 8–20)`、`Low-CTR Title Fixes`、`Cannibalization`、`Content Gaps` 直达筛选，支持中英文 `Queries.csv` 零上传拖入重算。
   - **AI Crawlers & Citations（AI 爬虫与引用）：** 同屏对照 `robots.txt` 与 CDN HTTP `200 / 403 / 429` 状态码偏差，并将学术状态词替换为 `Verified & Supported`、`Cited Outdated Version`、`Mentioned · No Link`、`Blocked` 等人话标签。
   - **Experiments & Drops（改版与掉量排查）：** 保留 SRM 卡方阻断、错位发布延迟时间线与六步流量掉量排查清单。
   - **Why Not Just Ask AI?（为什么不直接问 AI？）：** 用五条具体场景（200 页双向 `hreflang` 图谱、WAF 拦截诚实度、5,000 行 GSC 本站分桶 CTR、CDN `200/403` vs `robots.txt` 对账、CI 退出码与 SRM 卡方门禁）直接给出可点击验证的工程证据。

## 当前进度、限制与明确不做的边界

当前 `v1.3.0` 已在本地与 GitHub Actions（Node 24）跑通 `25` 项单元测试与集成测试、三目标 `tsc --noEmit` 类型检查、无头 Chromium 交互式端到端验证（覆盖全部 5 个侧栏视图、Issues 展开、本地 HTML 粘贴审计、EN/ZH `Queries.csv` 拖入及零控制台报错）、`npm pack` 运行时精简打包以及中英双语浏览器本地控制台构建，并打包了只读 `--mcp` stdio 服务（`geo_eval_summary`、`geo_robots_check`、`geo_bot_logs_analyze`、`audit_pages_summary`、`ledger_opportunity_summary`、`experiment_gate_check`）。

真实的限制也写清楚：

1. **未内置官方爬虫 IP 库自动反查：** `geo bot-logs` 会把 `robots.txt` 与 HTTP 访问日志对账，但如果日志里没有前置 CDN/ASN 验证标记，未核验 IP 的 User-Agent 依然可能被伪造，确认真实抓取仍需对照官方 IP 段或反向 DNS。
2. **不包含消费端无头浏览器反代抓取：** BYOK 适配器走标准 API 探测；Google AI Overviews 或 ChatGPT 网页端的流式 DOM 差异仍需使用固定回放快照或合法外部采集数据源导入 `--answers`。
3. **只读边界不可越权：** CLI 和 MCP 都刻意不提供改写文章正文、自动发布草稿或直接提交平台收录的写入动作，所有修订队列和机会报告都需要人审后改动源码。

如果你需要面向非技术市场团队的云端看板、SEO 代理商用的 0–100 客户提案报告、千万级电商视觉爬虫、自动扩写生成流水线，或者第三方外链与词量数据库，**不要用 `seo-geo-ledger`** —— Peec AI、geo-seo-claude、Screaming Frog 和 Ahrefs 各自覆盖那些层。这套工具面向的是希望把搜索和生成式回答表现当作可复现工程账本、愿意把门禁接进本地和 CI 的工程师与技术文档团队。
