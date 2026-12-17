# seo-geo-ledger

**证据优先的 SEO 与 GEO 工程台账 —— 构建期页面合同门禁、只增不改的 GSC 与 GenAI 台账、冻结时间线实验与可回放主张证据验证（零黑箱分数）。**

[![CI](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/seo-geo-ledger/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)
[![Node 24](https://img.shields.io/badge/Node-24.18.0-339933.svg)](.node-version)

[在线交互式 5 视图控制台](https://liyuk.github.io/seo-geo-ledger/) · [English README](README.md) · [竞品对比与设计论证](docs/COMPETITIVE_LANDSCAPE.md) · [项目工程实录（博客稿）](docs/PROJECT_STORY.md) · [贡献指南](CONTRIBUTING.md) · [安全策略](SECURITY.md)

---

## 为什么做这个工具

搜索与生成式回答相关的工具链长期被割裂，或者用单一虚荣数字掩盖真实缺陷：

1. **黑箱 `0–100` "GEO 分数" 掩盖具体失败模式。** 品牌被提及（Mention）、附带来源链接（Citation）、以及引用段落真正支持回答中的主张（Claim Support），是三件互相独立的事。把三者揉成一个分数，会掩盖“挂着你的 URL 却给出错误排查步骤”的事故；公开基准测试也表明，部分 LLM 审计 Skill 会跳过被 `robots.txt` 拦截的页面，却反手编造出缺失 Schema 的错误结论。
2. **直接让 ChatGPT 读 SEO 无法替代确定性工程门禁。** 聊天框一次只能贴 1–2 个 URL、无法验证全站 200 页双向 `hreflang` 对称图谱、无法核对 `robots.txt` 与 Cloudflare WAF `403/429` 访问日志的冲突、无法在本地对 5,000+ 行 GSC 数据计算站内分桶中位数，更无法在 CI 中输出确定的退出码（`exit 1` / `exit 2`）。
3. **静态构建验收、GSC 需求台账与实验统计各自孤立。** 上线前 HTML 页面合同、只增不改的 Search Console 查询、2026 年 12 月起缺少平均排名的 GSC GenAI 聚合数据，以及实验的样本比例失衡（SRM）门禁，需要同一份本地优先、不泄露私有数据到 `dist/` 的工程台账。

`seo-geo-ledger` 使用 **Node 24 + 严格模式 TypeScript** 实现上述闭环，**零运行时第三方依赖**、**零外部 CDN 依赖**，采用 **仿 Ahrefs / GSC 左侧栏 5 视图控制台**（`技术体检`、`搜索表现与机会`、`AI 爬虫与引用`、`改版与掉量排查`、`为什么不直接问 AI？`），并内置 **44 个真实已发布 `liyuk.com` 双语 URL + 3 个标注清晰的 Staging PR 回归测试样本**。

![seo-geo-ledger v1.3.0 仿 Ahrefs 技术体检控制台（中文版）](docs/screenshots/hero-zh.webp)

---

## 100% 浏览器本地工作流（零上传）

打开[在线交互式控制台](https://liyuk.github.io/seo-geo-ledger/)（或本地预览 `docs/`），即可直接在浏览器粘贴或拖入本地文件：

- **粘贴 / 拖放 HTML 与 Sitemap 本地审计器（技术体检视图）：** 直接粘贴页面原始 HTML、`robots.txt`、`sitemap.xml` 或 `Queries.csv`，即时完成 60 列视觉标题宽度（中文=2, ASCII=1）、Canonical、双向 `hreflang`、SSR 正文与 JSON-LD 检查，并输出可直接复制的修复代码片段。
- **Google Search Console `Queries.csv`（搜索表现视图）：** 同时兼容英文表头（`Top queries,Clicks,Impressions,CTR,Position`）与中文表头（`热门查询,点击次数,展示次数,点击率,排名`），即时重算 4 卡片 GSC 指标条、12 周趋势图、排名分桶中位数 CTR 基线、`冲刺词 (8–20 名)` / `低 CTR` / `内部蚕食` / `内容缺口` 筛选与三问可回答性门禁。
- **`robots.txt`、`llms.txt` 与 CDN 爬虫访问日志（`.jsonl`）：** 实时重算 `OAI-SearchBot`、`GPTBot`、`PerplexityBot`、`ClaudeBot`、`Google-Extended` 与 `Googlebot` 策略覆盖度与日志偏差（禁爬仍返 `200`、放行遭 WAF `403/429` 拦截），以及 `llms.txt` 导航卫生。
- **即时体验工具：** 一键点击 **下载示例 CSV**（中英文自动适配）或 **填入示例 HTML / robots.txt / sitemap.xml** 立即测试，点击 **恢复示例** 随时重置为 `liyuk.com` 基线。

---

## 核心模块

### 1. 三态 GEO 证据状态机、`Found-in` 与爬虫日志分析（`src/geo/`）
- **禁用 `0–100` 复合总分。** 拆开输出精确分子分母：`MentionRate`、`FoundInRate`（进入检索召回/片段但未附引用 URL）、`CitationRate`、`ClaimSupportRate`、`CitedSupportRate` 与 `GhostCitationRate`（无品牌提及或无证据支持的幽灵引用率）。
- 记录子查询扩展（`fanOutQueries[]`），并按 `(prompt_id, engine, run_idx, page_version_sha)` 追踪：
  - **覆盖守卫：** `Checked | Blocked | Excluded | Unknown | NotApplicable`
  - **出现层级：** `NotMentioned | Retrieved (Found-in) | Mentioned | Cited`
  - **证据核验：** `ClaimSupported | Contradicted | Unverified | Stale | NotApplicable`
- **审计完整性守卫：** 解析 RFC 9309 `robots.txt`，区分搜索抓取（`Googlebot`、`OAI-SearchBot`、`PerplexityBot`、`Claude-SearchBot`）、模型训练（`Google-Extended`、`GPTBot`、`ClaudeBot`）与用户触发访问（`ChatGPT-User`、`Perplexity-User`、`Claude-User`）。被 `403/429/WAF`、`robots.txt` 或超时阻断的页面永远保持 `Blocked` / `Excluded` / `Unknown`，**物理阻止**被强行归为 `Retrieved`、`Pass` 或 `0`。
- **AI 爬虫服务端 / CDN 日志分析器（`geo bot-logs`）：** 对比 `robots.txt` 策略与真实 HTTP 访问日志（覆盖 `OAI-SearchBot`、`GPTBot`、`ClaudeBot`、`PerplexityBot`、`Google-Extended`、`Googlebot`），精准揪出“禁爬却仍返回 200”与“放行却被 WAF 403/429 拦截”的偏差。
- **SHA-256 溯源与多次回放：** 绑定 `page_version_sha`、`claim_hash` 与 `evidence_snapshot_sha256`；源码版本变化自动标记 `Stale`；BYOK 探测适配器强制 `repeat_n >= 3`，同时内置确定性离线回放（`--answers`）。

![AI 爬虫策略 vs CDN 日志分析与引用核验](docs/screenshots/contract-tab.webp)

### 2. 双阶段页面合同门禁、`llms.txt` 导航卫生与 301 迁移审计（`src/audit/`）
- 通过 `--origin` 参数化适配任意静态构建目录（无硬编码域名）。
- 检查唯一自指 `canonical`、双向 `hreflang` 对称性、JSON-LD `@graph` 完整性、`60` 列视觉宽度预算（中文按 `2` 列、ASCII 按 `1` 列）、`noindex` 从 Sitemap 排除、SSR 可读正文（拦截空 JS 壳与软 404）、OG 图片实际字节宽高（`WebP/PNG/JPEG/GIF/SVG`）、`robots.txt` 以及可选 **`llms.txt` 导航卫生校验**（逐条核对链接在 `dist/` 中真实存在、非 `noindex`、且与 `canonical` 一致——明确标注仅作导航卫生，绝非 AI 引用保证）。
- 校验 301/308 迁移 CSV，识别多跳重定向链、重定向死循环、canonical 冲突、全跳首页反模式与 `Mapping Coverage`。

### 3. 只增不改本地 GSC 与隔离 GenAI 台账（`src/ledger/`）
- **Fail-closed 隐私边界：** 拒绝将 GSC 原始行写入 `dist/`、`docs/`、`public/` 等构建或跟踪目录。
- 按 `date|page|query` 去重合并 JSONL 快照（新快照覆盖旧快照），兼容中英文 GSC CSV 与 Search Analytics API。
- **独立隔离 GenAI 表：** 单独存储 2026 年 12 月起 Google Search Console GenAI 聚合数据（`ai-overviews`、`ai-mode`、`discover`）与 Bing AI Performance 采样 grounding 短语，显式标注 `positionAvailable: false` 与 `queryBreakdownAvailable: false`，绝不伪造排名 `0`。
- 按本站排名段中位数划分 `sprint`（8–20 名）、`low-ctr`（低于同段中位数一半）、`cannibalization`、`declining`、`new`、内容缺口与内链机会；拒绝仅凭 meta `keywords` 判定可回答性，并执行 **三问可回答性门禁** 与 `Useful Page Rate`。

![GSC 搜索表现与机会控制台](docs/screenshots/ledger-tab.webp)

### 4. 冻结时间线实验与流量事故分诊引擎（`src/experiments/`）
- 上线前对实验协议生成规范化 SHA-256 冻结哈希，防止事后修改指标或窗口。
- 追踪四个错位时间戳（`deployed_at` → `crawled_at` → `indexed_at` → `observed_at`），避免抓取与索引延迟造成误杀回滚。
- 先运行 **样本比例失衡检验（SRM 卡方检验）** 与版本一致性门禁，再计算 CUPED 方差缩减；SRM 未通过时**物理阻断** uplift 展示（`BlockedBySRM`）。
- 显式保留污染样本标记而不偷偷删行，将结论严格限定为 `Adopt | Extend | Rollback | Refuted | BlockedBySRM`，并提供六层因果顺序的 **流量事故证据包**（保留“已检查且无变化”的负向证据）与幂等索引队列（`acknowledged ≠ indexed`）。

![改版实验时间线、SRM 门禁与六步掉量排查](docs/screenshots/experiment-timeline.webp)

---

## 快速开始

依赖 **Node `>= 24.0.0`**（`.node-version` 锁定 `24.18.0`）。

```bash
git clone https://github.com/Liyuk/seo-geo-ledger.git
cd seo-geo-ledger
npm ci
npm run typecheck
npm test
npm run build:demo
```

在本地启动 `docs/` 预览中英双语（`?lang=zh` / `?lang=en`）5 视图控制台：

```bash
python3 -m http.server 8080 --directory docs
# 访问 http://localhost:8080/?tab=audit&lang=zh | ?tab=performance | ?tab=ai-crawlers | ?tab=experiments | ?tab=why-not-ai
```

---

## CLI 与只读 MCP 用法

```bash
# 检查构建产物页面合同、可选 llms.txt 导航卫生与 301 迁移表
node bin/seo-geo-ledger.mjs audit-pages --dist dist --origin https://example.com --migrations migrations.csv --json

# 导入 Search Console CSV / API JSON / GenAI 聚合数据到本地隔离目录 .seo-geo-ledger/
node bin/seo-geo-ledger.mjs ledger ingest --csv Queries.csv --date 2026-12-14
node bin/seo-geo-ledger.mjs ledger ingest --genai-json genai-aggregate.json
node bin/seo-geo-ledger.mjs ledger report --dist dist --origin https://example.com --out .seo-geo-ledger/weekly.md

# 检查 robots 策略、比对服务端/CDN 爬虫日志与离线回放 GEO 证据状态
node bin/seo-geo-ledger.mjs geo robots --robots dist/robots.txt --url /docs/rate-limits/
node bin/seo-geo-ledger.mjs geo bot-logs --robots dist/robots.txt --logs access.jsonl --json
node bin/seo-geo-ledger.mjs geo eval --answers replay.json --pages pages.json --robots dist/robots.txt --min-runs 3 --json

# 运行冻结实验 SRM/CUPED 校验与流量事故分诊
node bin/seo-geo-ledger.mjs exp check --spec spec.json --observations obs.json --events events.json --json
node bin/seo-geo-ledger.mjs exp triage --packet incident.json --json

# 启动只读 stdio MCP Server（暴露 6 个只读工具）
node bin/seo-geo-ledger.mjs --mcp
```

## 编程接口导出（ESM + TypeScript）

```ts
import { auditPages, auditMigrationRules } from 'seo-geo-ledger/audit';
import { evaluateGeoLedger, analyzeBotLogs, auditRobotsPolicies } from 'seo-geo-ledger/geo';
import { parseGscCsv, buildLedgerReport } from 'seo-geo-ledger/ledger';
import { evaluateExperimentProtocol, buildIncidentTriagePacket } from 'seo-geo-ledger/experiments';
```

---

## 融合的竞品能力 vs 刻意排除的边界

| 参考工具 | `seo-geo-ledger`（`v1.3.0`）融合的能力 | 刻意排除的内容与原因 |
|---|---|---|
| **geo-seo-claude** | AI 爬虫 `robots.txt` 检查与可选 `llms.txt` 校验（严格限定为导航卫生） | **黑箱 `0–100` 总分与客户提案 PDF 漏斗** —— 复合分数掩盖回答谬误，且跳过 `robots.txt` 屏蔽页后极易幻觉报错 |
| **Elmo** | 可由原始回答重算指标、`fanOutQueries[]` 子查询跟踪与只读 MCP 接口 | **Docker + PostgreSQL + 无头浏览器爬虫依赖** —— 保持零运行时依赖与 Git 本地台账轻量化 |
| **Peec AI** | 服务端/CDN 爬虫访问日志与 `robots.txt` 偏差比对（`geo bot-logs`）及主张核验 | **多租户 SaaS 与 5–25 条核查额度上限** —— 工程师完全保留原始日志并在本地不限次校验 |
| **Ahrefs Site Audit & Brand Radar** | 按 `Error / Warning / Notice` 分组的问题清单 + 可复制修复片段、`Retrieved (Found-in)` 与 `FoundInRate` | **专有外链与搜索量索引绑定** —— 专注于第一方构建产物、本地 GSC 与可复现回放证据 |
| **Unlighthouse** | 全构建目录自动化扫描与模板回归门禁 | **基础 HTML 合同检查对无头 Chromium 的强依赖** —— 毫秒级静态确定性校验更适合 CI 门禁 |
| **Screaming Frog** | Canonical、双向 `hreflang`、重定向链/死循环与 301 迁移 `Mapping Coverage` | **按人头收费的桌面 GUI 爬虫** —— 将规则固化为可进 CI 的静态构建与迁移 CSV 门禁 |

## 谁不适合用这个工具

- **需要托管式营销 SaaS 面板与每日全自动界面抓取的团队：** 请选择 **Peec AI**、**Otterly.AI**、**Profound** 或自托管 **Elmo**。
- **需要一键导出 0–100 客户提案 PDF 的 SEO 代理商：** **geo-seo-claude** 或 **Semrush** 更合适；本工具故意不输出讨好性的总分。
- **需要千万级 URL 可视化抓取图谱的大型电商站点：** 请使用 **Screaming Frog SEO Spider** 或 **SiteOne Crawler**。
- **寻找全自动批量生成与发布 SEO 文章的工具：** 本项目只做需求台账、门禁与退场队列，不自动代写或发布正文。
- **开箱即用的第三方外链与搜索量数据库：** **Ahrefs** 与 **Semrush** 才拥有外部链接图谱。

完整竞品与生态对比见 [docs/COMPETITIVE_LANDSCAPE.md](docs/COMPETITIVE_LANDSCAPE.md)。

---

## 贡献、安全与开源协议

- [CONTRIBUTING.md](CONTRIBUTING.md) —— 本地校验命令、工程不变量与爬虫规则提交流程
- [SECURITY.md](SECURITY.md) —— 隐私边界与安全漏洞报告方式
- [CHANGELOG.md](CHANGELOG.md) —— 版本变更记录（`v1.3.0`）
- MIT — 见 [LICENSE](LICENSE)。
