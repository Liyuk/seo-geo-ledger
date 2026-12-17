import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { auditMigrationRules, auditPages, parseMigrationCsv } from '../audit/index.ts';
import {
  evaluateExperimentProtocol,
  freezeExperimentSpec,
  buildIncidentTriagePacket,
} from '../experiments/index.ts';
import { analyzeBotLogs, evaluateGeoLedger } from '../geo/index.ts';
import {
  buildLedgerReport,
  type CandidateGovernanceSpec,
} from '../ledger/index.ts';
import { sha256Hex } from '../shared/hash.ts';
import type {
  BotAccessLogRow,
  ContaminationEvent,
  DemoDatasetBundle,
  ExperimentDailyPoint,
  ExperimentObservationRow,
  ExperimentSpec,
  GenAiAggregateRow,
  GeoObservationInput,
  GeoSourcePageRecord,
  GscRow,
  IndexingQueueItem,
  LedgerDocument,
} from '../shared/types.ts';

export const DEMO_SEED = 20261214;
export const DEMO_ORIGIN = 'https://docs.acme-cloud.example';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1x1 valid PNG (68 bytes) and 1200x630 minimal valid PNG header helper for synthetic OG asset
function createMinimalPngBuffer(width: number, height: number): Buffer {
  // Minimal PNG signature + IHDR + IDAT + IEND with exact dimensions for header reader
  const buf = Buffer.alloc(33);
  buf.writeUInt32BE(0x89504e47, 0);
  buf.writeUInt32BE(0x0d0a1a0a, 4);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'latin1');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = 2;
  return buf;
}

interface BilingualTopicSpec {
  slug: string;
  zhTitle: string;
  enTitle: string;
  zhHeading: string;
  enHeading: string;
  zhSummary: string;
  enSummary: string;
  zhQueryCore: string;
  enQueryCore: string;
  linksTo: string[];
  recentUseCount: number;
}

const TOPICS: BilingualTopicSpec[] = [
  { slug: 'rate-limits', zhTitle: 'API 限流与配额控制指南', enTitle: 'API Rate Limits & Quota Guide', zhHeading: '限流策略与 429 重试', enHeading: 'Rate Limit Policies and 429 Retries', zhSummary: '说明 API 网关限流窗口、429 Retry-After 头部与令牌桶配额重置规则。', enSummary: 'Explains token-bucket rate limit windows, 429 Retry-After headers, and quota resets.', zhQueryCore: 'api 限流 429', enQueryCore: 'api rate limit 429', linksTo: ['/docs/retry-backoff/', '/docs/gateway-errors/'], recentUseCount: 412 },
  { slug: 'webhook-signatures', zhTitle: 'Webhook 签名校验与防重放', enTitle: 'Webhook Signature Verification', zhHeading: 'HMAC-SHA256 签名验证步骤', enHeading: 'HMAC-SHA256 Verification Steps', zhSummary: 'v3.2 及以上必须使用 X-Acme-Signature HMAC-SHA256 与 300 秒时间戳窗口校验，已废弃 SHA-1。', enSummary: 'Use X-Acme-Signature HMAC-SHA256 with a 300s timestamp window in v3.2+; SHA-1 is deprecated.', zhQueryCore: 'webhook 签名校验', enQueryCore: 'webhook signature verification', linksTo: ['/docs/api-keys/', '/docs/gateway-errors/'], recentUseCount: 358 },
  { slug: 'oauth-pkce', zhTitle: 'OAuth 2.1 PKCE 授权接入', enTitle: 'OAuth 2.1 PKCE Integration', zhHeading: 'PKCE code_verifier 与错误码', enHeading: 'PKCE code_verifier and Error Codes', zhSummary: '配置 S256 code_challenge、回调 URL 白名单及 invalid_grant 排错步骤。', enSummary: 'Configure S256 code_challenge, redirect URI allowlists, and invalid_grant troubleshooting.', zhQueryCore: 'oauth pkce 接入', enQueryCore: 'oauth pkce setup', linksTo: ['/docs/sso-saml/', '/docs/api-keys/'], recentUseCount: 294 },
  { slug: 'retry-backoff', zhTitle: '指数退避与幂等键设计', enTitle: 'Exponential Backoff & Idempotency', zhHeading: 'Idempotency-Key 与抖动重试', enHeading: 'Idempotency-Key and Jitter Retries', zhSummary: '面向支付与异步任务的幂等键缓存语义、抖动退避间隔与死信隔离。', enSummary: 'Idempotency key caching semantics, jittered backoff intervals, and dead-letter isolation.', zhQueryCore: '幂等键 重试退避', enQueryCore: 'idempotency key retry backoff', linksTo: ['/docs/rate-limits/', '/docs/async-queues/'], recentUseCount: 276 },
  { slug: 'gateway-errors', zhTitle: '网关常见错误码排查手册', enTitle: 'Gateway Error Codes Reference', zhHeading: '502/504 与上游超时定位', enHeading: 'Diagnosing 502 and 504 Timeouts', zhSummary: '区分客户端 4xx、限流 429 与上游连接重置 502/504 的排查清单。', enSummary: 'Triage checklist separating client 4xx, 429 throttling, and upstream 502/504 resets.', zhQueryCore: '网关 502 超时排查', enQueryCore: 'gateway 502 timeout fix', linksTo: ['/docs/rate-limits/'], recentUseCount: 319 },
  { slug: 'connection-pooling', zhTitle: '数据库连接池与长连接调优', enTitle: 'Database Connection Pooling Guide', zhHeading: '连接数上限与事务池模式', enHeading: 'Pool Sizing and Transaction Mode', zhSummary: '无服务器环境下使用事务池模式避免连接耗尽与空闲超时。', enSummary: 'Use transaction pooling in serverless runtimes to prevent connection exhaustion.', zhQueryCore: '数据库连接池 调优', enQueryCore: 'database connection pooling', linksTo: ['/docs/serverless-runtime/'], recentUseCount: 245 },
  { slug: 'sso-saml', zhTitle: '企业级 SAML 2.0 单点登录', enTitle: 'Enterprise SAML 2.0 SSO Setup', zhHeading: 'IdP 元数据与角色映射', enHeading: 'IdP Metadata and Role Mapping', zhSummary: '配置 Okta/Entra SAML 断言属性、证书轮换与 JIT 账号开通。', enSummary: 'Configure Okta/Entra SAML assertions, certificate rotation, and JIT provisioning.', zhQueryCore: 'saml 单点登录 配置', enQueryCore: 'saml sso configuration', linksTo: ['/docs/oauth-pkce/'], recentUseCount: 184 },
  { slug: 'api-keys', zhTitle: 'API 密钥轮换与最小权限', enTitle: 'API Key Rotation & Scopes', zhHeading: '双密钥平滑轮换流程', enHeading: 'Zero-Downtime Key Rotation', zhSummary: '支持双活密钥并存、作用域限制、IP 白名单与泄露吊销流程。', enSummary: 'Dual active keys, least-privilege scopes, IP allowlists, and emergency revocation.', zhQueryCore: 'api key 轮换', enQueryCore: 'api key rotation', linksTo: ['/docs/webhook-signatures/'], recentUseCount: 263 },
  { slug: 'sdk-typescript', zhTitle: 'TypeScript SDK v4 迁移指南', enTitle: 'TypeScript SDK v4 Migration', zhHeading: 'ESM 原生包与流式响应变更', enHeading: 'Native ESM and Streaming Changes', zhSummary: '从 v3 CJS 迁移到 v4 Node 24 原生 ESM、AbortSignal 超时与强类型错误。', enSummary: 'Migrate from v3 CJS to v4 Node 24 native ESM, AbortSignal timeouts, and typed errors.', zhQueryCore: 'typescript sdk 迁移', enQueryCore: 'typescript sdk v4 migration', linksTo: ['/docs/streaming-sse/'], recentUseCount: 210 },
  { slug: 'streaming-sse', zhTitle: 'SSE 流式输出与断线续传', enTitle: 'SSE Streaming & Resume Tokens', zhHeading: 'Last-Event-ID 续传机制', enHeading: 'Last-Event-ID Stream Resume', zhSummary: '保障代理缓冲关闭、心跳保活帧与客户端断线重连后的事件连续性。', enSummary: 'Disable proxy buffering, emit keepalive frames, and resume streams with Last-Event-ID.', zhQueryCore: 'sse 流式 断线重连', enQueryCore: 'sse streaming reconnect', linksTo: ['/docs/sdk-typescript/'], recentUseCount: 196 },
  { slug: 'async-queues', zhTitle: '异步任务队列与死信重试', enTitle: 'Async Job Queues & Dead Letters', zhHeading: '租约超时与死信重放', enHeading: 'Visibility Timeout and DLQ Replay', zhSummary: '处理队列积压、租约到期重投、指数退避与死信队列人工重放。', enSummary: 'Handle queue backlog, visibility timeouts, exponential backoff, and DLQ replay.', zhQueryCore: '异步队列 死信重试', enQueryCore: 'async queue dead letter', linksTo: ['/docs/retry-backoff/'], recentUseCount: 162 },
  { slug: 'serverless-runtime', zhTitle: '边缘无服务器函数冷启动优化', enTitle: 'Edge Serverless Cold Start Tuning', zhHeading: '连接复用与包体积裁剪', enHeading: 'Bundle Trimming and Connection Reuse', zhSummary: '将边缘函数冷启动 P95 控制在 45ms 以内的依赖裁剪与 TLS 会话复用方案。', enSummary: 'Keep edge P95 cold starts under 45ms via dependency trimming and TLS session reuse.', zhQueryCore: '边缘函数 冷启动 优化', enQueryCore: 'edge serverless cold start', linksTo: ['/docs/connection-pooling/'], recentUseCount: 148 },
  { slug: 'edge-caching', zhTitle: 'CDN 边缘缓存与 Vary 策略', enTitle: 'Edge CDN Caching & Vary Rules', zhHeading: 'Surrogate-Key 主动失效', enHeading: 'Surrogate-Key Cache Purging', zhSummary: '按语言与版本隔离缓存键，避免实验分流跨组串味与旧页面滞留。', enSummary: 'Isolate cache keys by locale and release version to prevent split-test cache leaks.', zhQueryCore: 'cdn 缓存 vary 隔离', enQueryCore: 'cdn cache vary key', linksTo: ['/docs/rate-limits/'], recentUseCount: 175 },
  { slug: 'audit-logs', zhTitle: '安全审计日志导出与保留', enTitle: 'Security Audit Log Streaming', zhHeading: 'SIEM 实时推送与不可变签名', enHeading: 'SIEM Streaming and Log Integrity', zhSummary: '将管理操作、密钥变更与权限审计事件实时导出到 S3 或 SIEM。', enSummary: 'Stream admin, key-rotation, and RBAC events to S3 or SIEM with SHA-256 manifests.', zhQueryCore: '审计日志 导出', enQueryCore: 'audit log export', linksTo: ['/docs/sso-saml/'], recentUseCount: 132 },
  { slug: 'custom-domains', zhTitle: '自定义域名与 TLS 证书托管', enTitle: 'Custom Domains & Managed TLS', zhHeading: 'CNAME 校验与 CAA 记录排错', enHeading: 'CNAME Verification and CAA Records', zhSummary: '自动化 ACME 证书签发、CAA 授权记录检查与 HSTS 预加载边界。', enSummary: 'Automated ACME issuance, CAA record checks, and HSTS preload boundaries.', zhQueryCore: '自定义域名 tls 证书', enQueryCore: 'custom domain tls certificate', linksTo: ['/docs/edge-caching/'], recentUseCount: 118 },
  { slug: 'billing-quotas', zhTitle: '用量计量与配额告警阈值', enTitle: 'Usage Metering & Quota Alerts', zhHeading: '并发与月度配额对账', enHeading: 'Concurrency vs Monthly Quota Math', zhSummary: '说明超额软限制、Webhook 配额预警与按小时聚合的计费延迟口径。', enSummary: 'Explains soft overage limits, quota alert webhooks, and hourly metering lag.', zhQueryCore: '用量计量 配额告警', enQueryCore: 'usage metering quota alerts', linksTo: ['/docs/rate-limits/'], recentUseCount: 109 },
  { slug: 'multi-region', zhTitle: '多活区域路由与故障切换', enTitle: 'Multi-Region Routing & Failover', zhHeading: '主从切换与数据驻留边界', enHeading: 'Active-Active Failover and Residency', zhSummary: '按 EU/US 数据驻留策略路由请求并避免跨区写入产生时钟冲突。', enSummary: 'Route traffic by EU/US residency rules with automatic health-checked failover.', zhQueryCore: '多区域 故障切换', enQueryCore: 'multi region failover', linksTo: ['/docs/gateway-errors/'], recentUseCount: 141 },
  { slug: 'cli-reference', zhTitle: 'CLI 命令行工具与 JSON 输出', enTitle: 'CLI Reference & JSON Automation', zhHeading: 'CI 退出码与管道脚本示例', enHeading: 'CI Exit Codes and JSON Piping', zhSummary: '在 GitHub Actions 中调用零依赖 CLI 执行校验、快照与退出码门禁。', enSummary: 'Run zero-dependency CLI gates in GitHub Actions with deterministic exit codes.', zhQueryCore: 'cli 自动化 退出码', enQueryCore: 'cli exit codes automation', linksTo: ['/docs/sdk-typescript/'], recentUseCount: 165 },
  { slug: 'terraform-provider', zhTitle: 'Terraform IaC 资源编排', enTitle: 'Terraform Provider Configuration', zhHeading: '状态锁定与漂移检测', enHeading: 'State Locking and Drift Detection', zhSummary: '使用 Terraform 管理路由规则、配额策略与环境密钥而不触发重建停机。', enSummary: 'Manage routing rules, quotas, and environment bindings safely with Terraform.', zhQueryCore: 'terraform 编排 配置', enQueryCore: 'terraform provider setup', linksTo: ['/docs/cli-reference/'], recentUseCount: 92 },
  { slug: 'observability-otel', zhTitle: 'OpenTelemetry 链路追踪接入', enTitle: 'OpenTelemetry Tracing Setup', zhHeading: 'W3C traceparent 透传约定', enHeading: 'W3C traceparent Propagation', zhSummary: '把网关请求 ID 与业务 Span 串联，定位慢请求是 TLS、限流还是上游。', enSummary: 'Propagate W3C traceparent headers to isolate TLS, throttling, and upstream latency.', zhQueryCore: 'opentelemetry 链路追踪', enQueryCore: 'opentelemetry tracing setup', linksTo: ['/docs/gateway-errors/'], recentUseCount: 154 },
  { slug: 'schema-validation', zhTitle: '请求体 JSON Schema 强校验', enTitle: 'Strict JSON Schema Validation', zhHeading: 'Draft 2020-12 拒绝未知字段', enHeading: 'Rejecting Unknown Fields at Edge', zhSummary: '在网关边缘执行 Draft 2020-12 Schema 校验并返回结构化字段错误。', enSummary: 'Enforce Draft 2020-12 schema checks at the edge with structured field errors.', zhQueryCore: 'json schema 校验', enQueryCore: 'json schema validation edge', linksTo: ['/docs/sdk-typescript/'], recentUseCount: 87 },
  { slug: 'sla-pricing', zhTitle: '企业版 SLA 与专享部署咨询', enTitle: 'Enterprise SLA & Dedicated Hosting', zhHeading: '99.99% 可用性条款与支持方案', enHeading: '99.99% SLA Terms and Architecture Review', zhSummary: '企业私有 VPC 接入、专属技术支持与年度采购架构咨询说明。', enSummary: 'Dedicated VPC deployment, 99.99% uptime SLA, and enterprise architecture consulting.', zhQueryCore: '企业版 sla 咨询', enQueryCore: 'enterprise sla consulting', linksTo: ['/docs/multi-region/'], recentUseCount: 64 },
  { slug: 'deprecation-policy', zhTitle: 'API 版本弃用与迁移窗口规则', enTitle: 'API Versioning & Deprecation Policy', zhHeading: '12 个月支持周期与 Sunset 头', enHeading: '12-Month Support & Sunset Headers', zhSummary: '每次破坏性变更至少提供 12 个月 Sunset 通知期和一对一迁移指南。', enSummary: 'Minimum 12-month Sunset notice and 1:1 migration guides for breaking API changes.', zhQueryCore: 'api 版本 弃用策略', enQueryCore: 'api deprecation sunset policy', linksTo: ['/docs/sdk-typescript/'], recentUseCount: 73 },
  { slug: 'internal-search', zhTitle: '站内文档检索调试页（不索引）', enTitle: 'Internal Docs Search Debug (Noindex)', zhHeading: '仅内部调试使用的检索状态视图', enHeading: 'Internal Search Debug View', zhSummary: '供内部排查索引延迟与分面过滤的调试页面，配置了 noindex。', enSummary: 'Internal facet and query debug route marked noindex.', zhQueryCore: '内部检索调试', enQueryCore: 'internal search debug', linksTo: [], recentUseCount: 0 },
];

function buildHtmlPage(opts: {
  origin: string;
  route: string;
  lang: string;
  title: string;
  ogTitle?: string;
  description: string;
  heading: string;
  bodyHtml: string;
  canonical: string;
  alternates: Record<string, string>;
  noindex?: boolean;
  ogImage?: string;
  ogWidth?: number;
  ogHeight?: number;
  omitH1?: boolean;
  omitJsonLd?: boolean;
  omitBodyText?: boolean;
}): string {
  const altTags = Object.entries(opts.alternates)
    .map(([hl, href]) => `<link rel="alternate" hreflang="${hl}" href="${href}">`)
    .join('\n  ');
  const jsonLd = opts.omitJsonLd
    ? ''
    : `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${opts.origin}/#website`, url: `${opts.origin}/` },
          {
            '@type': 'WebPage',
            '@id': `${opts.canonical}#webpage`,
            url: opts.canonical,
            inLanguage: opts.lang,
            name: opts.title,
          },
          {
            '@type': 'TechArticle',
            '@id': `${opts.canonical}#article`,
            url: opts.canonical,
            inLanguage: opts.lang,
            headline: opts.title,
            datePublished: '2026-10-01',
          },
        ],
      })}</script>`;

  const ogImg = opts.ogImage ?? `${opts.origin}/og/default-card.png`;
  return `<!doctype html>
<html lang="${opts.lang}">
<head>
  <meta charset="utf-8">
  <title>${opts.title}</title>
  <meta name="description" content="${opts.description}">
  ${opts.noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow">'}
  <link rel="canonical" href="${opts.canonical}">
  ${altTags}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${opts.ogTitle ?? opts.title}">
  <meta property="og:description" content="${opts.description}">
  <meta property="og:url" content="${opts.canonical}">
  <meta property="og:image" content="${ogImg}">
  <meta property="og:image:width" content="${opts.ogWidth ?? 1200}">
  <meta property="og:image:height" content="${opts.ogHeight ?? 630}">
  <meta name="twitter:card" content="summary_large_image">
  ${jsonLd}
</head>
<body>
  <main>
    ${opts.omitH1 ? '' : `<h1>${opts.heading}</h1>`}
    ${opts.omitBodyText ? '<div id="root"></div>' : opts.bodyHtml}
  </main>
</body>
</html>`;
}

export async function buildSyntheticDemoDataset(): Promise<DemoDatasetBundle> {
  const rng = createRng(DEMO_SEED);
  const origin = DEMO_ORIGIN;

  // -------------------------------------------------------------------------
  // 1. Build real 48 bilingual HTML pages in temp dir & run real auditPages()
  // -------------------------------------------------------------------------
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'sgl-demo-dist-'));
  const documents: LedgerDocument[] = [];
  let contractReport;
  try {
    await mkdir(path.join(tempDir, 'og'), { recursive: true });
    await writeFile(path.join(tempDir, 'og', 'default-card.png'), createMinimalPngBuffer(1200, 630));

    const sitemapRoutes: string[] = [];

    for (let i = 0; i < TOPICS.length; i += 1) {
      const topic = TOPICS[i]!;
      const isNoindexTopic = topic.slug === 'internal-search';
      const zhRoute = topic.slug === 'sla-pricing' ? `/consulting/${topic.slug}/` : `/docs/${topic.slug}/`;
      const enRoute = topic.slug === 'sla-pricing' ? `/en/consulting/${topic.slug}/` : `/en/docs/${topic.slug}/`;

      const zhCanonical = `${origin}${zhRoute}`;
      const enCanonical = `${origin}${enRoute}`;

      // Deliberately inject 4 realistic contract defects so Tab 3 demonstrates real audit catches!
      const isOverBudgetZh = topic.slug === 'serverless-runtime';
      const isBrokenHreflangEn = topic.slug === 'multi-region';
      const isEmptyShellEn = topic.slug === 'schema-validation';
      const isNoindexSitemapLeakEn = topic.slug === 'internal-search';

      const zhTitle = isOverBudgetZh
        ? '边缘无服务器函数冷启动与全链路依赖裁剪调优终极实战手册（2026完整版）'
        : topic.zhTitle;
      const zhLinksHtml = topic.linksTo
        .map((l) => `<a href="${origin}${l}">${l}</a>`)
        .join(' ');
      const enLinksHtml = topic.linksTo
        .map((l) => `<a href="${origin}/en${l}">/en${l}</a>`)
        .join(' ');
      // Mention a neighbor topic's exact query core without linking to it on ~8 pages so linkOpp > 0
      const unlinkedNeighbor = TOPICS[(i + 7) % 22]!;
      const extraEnMention = i % 3 === 0 ? ` Teams debugging ${unlinkedNeighbor.enQueryCore} often align proxy retries first.` : '';
      const extraZhMention = i % 3 === 0 ? ` 在处理 ${unlinkedNeighbor.zhQueryCore} 时也建议先核对网关超时。` : '';

      const zhHtml = buildHtmlPage({
        origin,
        route: zhRoute,
        lang: 'zh-CN',
        title: zhTitle,
        description: topic.zhSummary,
        heading: topic.zhHeading,
        canonical: zhCanonical,
        alternates: {
          'zh-CN': zhCanonical,
          en: enCanonical,
          'x-default': zhCanonical,
        },
        noindex: isNoindexTopic,
        bodyHtml: `<h2>${topic.zhHeading}</h2><p>${topic.zhSummary}</p><p>核心检索边界覆盖 ${topic.zhQueryCore}，确保文档事实与版本保持一致。${extraZhMention} 相关参考：${zhLinksHtml}</p>`,
      });

      const enHtml = buildHtmlPage({
        origin,
        route: enRoute,
        lang: 'en',
        title: topic.enTitle,
        description: topic.enSummary,
        heading: topic.enHeading,
        canonical: enCanonical,
        alternates: isBrokenHreflangEn
          ? { en: enCanonical, 'x-default': zhCanonical } // Missing zh-CN back-link!
          : { 'zh-CN': zhCanonical, en: enCanonical, 'x-default': zhCanonical },
        noindex: isNoindexTopic,
        omitBodyText: isEmptyShellEn,
        omitH1: isEmptyShellEn,
        bodyHtml: `<h2>${topic.enHeading}</h2><p>${topic.enSummary}</p><p>Covers ${topic.enQueryCore} with verifiable steps and version boundaries.${extraEnMention} See also: ${enLinksHtml}</p>`,
      });

      const zhFile = path.join(tempDir, zhRoute.slice(1), 'index.html');
      const enFile = path.join(tempDir, enRoute.slice(1), 'index.html');
      await mkdir(path.dirname(zhFile), { recursive: true });
      await mkdir(path.dirname(enFile), { recursive: true });
      await writeFile(zhFile, zhHtml);
      await writeFile(enFile, enHtml);

      if (!isNoindexTopic) {
        sitemapRoutes.push(zhCanonical, enCanonical);
      } else if (isNoindexSitemapLeakEn) {
        // Intentional bug caught by Page Contract Gate: noindex page leaked into sitemap!
        sitemapRoutes.push(enCanonical);
      }

      if (!isNoindexTopic) {
        documents.push({
          url: zhRoute,
          locale: 'zh-CN',
          title: zhTitle,
          description: topic.zhSummary,
          keywords: [topic.zhQueryCore],
          links: topic.linksTo,
          excerpts: [`# ${topic.zhHeading}\n\n${topic.zhSummary}\n\n覆盖 ${topic.zhQueryCore}${extraZhMention}`],
          isStaticPage: true,
          recentUseCount: topic.recentUseCount,
          owner: 'docs-platform',
        });
        documents.push({
          url: enRoute,
          locale: 'en',
          title: topic.enTitle,
          description: topic.enSummary,
          keywords: [topic.enQueryCore],
          links: topic.linksTo.map((l) => `/en${l}`),
          excerpts: [`# ${topic.enHeading}\n\n${topic.enSummary}\n\nCovers ${topic.enQueryCore}${extraEnMention}`],
          isStaticPage: true,
          recentUseCount: Math.round(topic.recentUseCount * 1.15),
          owner: 'docs-platform',
        });
      }
    }

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>\n`;
    await writeFile(path.join(tempDir, 'sitemap-0.xml'), sitemapXml);

    const robotsTxt = [
      'User-agent: Googlebot',
      'Allow: /docs/',
      'Allow: /en/docs/',
      '',
      'User-agent: Google-Extended',
      'Disallow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /docs/',
      'Allow: /en/docs/',
      '',
      'User-agent: GPTBot',
      'Disallow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /docs/',
      'Allow: /en/docs/',
      '',
      'User-agent: Claude-SearchBot',
      'Allow: /docs/',
      'Disallow: /enterprise/',
      '',
      'User-agent: ClaudeBot',
      'Disallow: /',
      '',
      'User-agent: *',
      'Allow: /',
      'Disallow: /internal-search/',
      `Sitemap: ${origin}/sitemap-index.xml`,
      '',
    ].join('\n');
    await writeFile(path.join(tempDir, 'robots.txt'), robotsTxt);

    const llmsTxt = [
      '# Acme Cloud Documentation (Optional Navigation Index)',
      '',
      '## Core Guides',
      `- [API Rate Limits](${origin}/en/docs/rate-limits/)`,
      `- [Webhook Signatures](${origin}/en/docs/webhook-signatures/)`,
      `- [OAuth 2.1 PKCE](${origin}/en/docs/oauth-pkce/)`,
      `- [API 限流指南](/docs/rate-limits/)`,
      `- [Webhook 签名校验](/docs/webhook-signatures/)`,
      '',
      '## Hygiene Cases Caught by Validator',
      `- [Retry Backoff (missing trailing slash)](${origin}/en/docs/retry-backoff)`,
      `- [Internal Search Debug (noindex)](${origin}/docs/internal-search/)`,
      `- [Retired Legacy FAQ (dead link)](${origin}/en/docs/v1-legacy-faq/)`,
      '',
    ].join('\n');
    await writeFile(path.join(tempDir, 'llms.txt'), llmsTxt);

    contractReport = await auditPages({
      distDir: tempDir,
      origin,
      titleBudget: 60,
      requireJsonLd: true,
      requireOg: true,
      requireSitemap: true,
      requireRobots: true,
    });
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  // Normalize file paths in contractReport so no tmp path leaks into docs
  contractReport.distDir = 'demo-build/dist';
  for (const p of contractReport.pages) {
    p.file = `dist${p.route}index.html`;
  }

  // -------------------------------------------------------------------------
  // 2. 301 Migration CSV Audit (14 rules: 12 clean, 1 chain, 1 canonical conflict)
  // -------------------------------------------------------------------------
  const migrationCsv = [
    'old_url,new_url,action,reason,canonical_target,owner,test_case,rollback_note',
    '/v2/rate-limiting,/docs/rate-limits/,redirect_301,Unified v3 docs path,/docs/rate-limits/,platform-eng,curl -I 301 -> 200,Revert edge worker route map',
    '/v2/webhooks-security,/docs/webhook-signatures/,redirect_301,Merged security guide,/docs/webhook-signatures/,security-eng,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/oauth-flow,/docs/oauth-pkce/,redirect_301,Updated OAuth 2.1 PKCE,/docs/oauth-pkce/,auth-eng,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/idempotency,/docs/retry-backoff/,redirect_301,Consolidated retry spec,/docs/retry-backoff/,platform-eng,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/502-errors,/docs/gateway-errors/,redirect_301,Error catalog consolidation,/docs/gateway-errors/,sre-team,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/pg-pool,/docs/connection-pooling/,redirect_301,Database guide move,/docs/connection-pooling/,data-eng,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/saml,/docs/sso-saml/,redirect_308,Permanent SSO route,/docs/sso-saml/,auth-eng,curl -I 308 -> 200,Revert 308 edge rule',
    '/v2/keys,/docs/api-keys/,redirect_301,Key management path,/docs/api-keys/,security-eng,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/sdk-js,/docs/sdk-typescript/,redirect_301,JS to TS SDK docs,/docs/sdk-typescript/,dx-team,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/sse,/docs/streaming-sse/,redirect_301,Streaming path cleanup,/docs/streaming-sse/,dx-team,curl -I 301 -> 200,Restore v2 route alias',
    '/v2/legacy-xml-soap,,gone_410,Retired SOAP endpoint; no equivalent,,platform-eng,curl -I returns 410,Re-enable archive static page',
    '/v2/old-sla,/consulting/sla-pricing/,redirect_301,Moved to consulting SLA,/consulting/sla-pricing/,revops,curl -I 301 -> 200,Restore old SLA static page',
    // Defect 1: 2-hop chain (/v1/limits -> /v2/rate-limiting -> /docs/rate-limits/)
    '/v1/limits,/v2/rate-limiting,redirect_301,Legacy v1 pointer left chained,/v2/rate-limiting,platform-eng,Pending chain flatten,Flatten directly to /docs/rate-limits/',
    // Defect 2: canonical conflict (canonical points to /docs/rate-limits/ instead of /docs/billing-quotas/)
    '/v2/quotas,/docs/billing-quotas/,redirect_301,Billing quotas migration,/docs/rate-limits/,billing-eng,Canonical mismatch detected,Update canonical_target to /docs/billing-quotas/',
  ].join('\n');
  const migrationReport = auditMigrationRules(
    parseMigrationCsv(migrationCsv),
    contractReport,
  );

  // -------------------------------------------------------------------------
  // 3. 180 GSC Queries across 12 weeks + Segregated GenAI Aggregate Rows
  // -------------------------------------------------------------------------
  const webRows: GscRow[] = [];
  const baseMonday = new Date('2026-09-21T00:00:00Z'); // 12 weeks: W39 .. W50
  const weekDates = Array.from({ length: 12 }, (_, w) => {
    const d = new Date(baseMonday.getTime() + w * 7 * 86_400_000);
    return d.toISOString().slice(0, 10);
  });

  // Distinct domain qualifiers ensure all 180 queries preserve distinct query cores!
  const enSubQualifiers = [
    'token header checklist',
    'production timeout spec',
    'sdk v4 middleware',
    'edge worker policy',
    'cli debug trace',
  ];
  const zhSubQualifiers = [
    '生产环境参数',
    '边缘节点策略',
    '网关校验规范',
    '版本兼容说明',
  ];

  const querySpecs: {
    query: string;
    page: string;
    secondPage?: string;
    pattern: 'healthy' | 'sprint' | 'low-ctr' | 'declining' | 'new' | 'cannibal' | 'gap';
  }[] = [];

  for (let i = 0; i < 22; i += 1) {
    const t = TOPICS[i]!;
    const enRoute = t.slug === 'sla-pricing' ? `/en/consulting/${t.slug}/` : `/en/docs/${t.slug}/`;
    const zhRoute = t.slug === 'sla-pricing' ? `/consulting/${t.slug}/` : `/docs/${t.slug}/`;
    for (let m = 0; m < 4; m += 1) {
      const mod = m === 0 ? 'how to fix' : enSubQualifiers[(i + m) % enSubQualifiers.length]!;
      const qStr = m === 0 ? `${t.enQueryCore} ${mod}` : `${t.enQueryCore} ${mod} ${m}`;
      const pattern: typeof querySpecs[number]['pattern'] =
        i % 5 === 0 && m === 1
          ? 'sprint'
          : i % 4 === 1 && m === 0
            ? 'low-ctr'
            : i % 6 === 2 && m === 2
              ? 'cannibal'
              : i % 7 === 3 && m === 1
                ? 'declining'
                : i % 8 === 4 && m === 3
                  ? 'new'
                  : 'healthy';
      querySpecs.push({
        query: qStr,
        page: enRoute,
        secondPage:
          pattern === 'cannibal'
            ? `/en/docs/${TOPICS[(i + 1) % 20]!.slug}/`
            : undefined,
        pattern,
      });
    }
    for (let m = 0; m < 4; m += 1) {
      const mod = m === 0 ? '最佳实践' : `${zhSubQualifiers[(i + m) % zhSubQualifiers.length]!} ${m}`;
      const qStr = `${t.zhQueryCore} ${mod}`;
      const pattern: typeof querySpecs[number]['pattern'] =
        i % 5 === 0 && m === 1
          ? 'sprint'
          : i % 4 === 2 && m === 0
            ? 'low-ctr'
            : i % 6 === 1 && m === 2
              ? 'cannibal'
              : i % 7 === 4 && m === 1
                ? 'declining'
                : i % 8 === 3 && m === 3
                  ? 'new'
                  : 'healthy';
      querySpecs.push({
        query: qStr,
        page: zhRoute,
        secondPage:
          pattern === 'cannibal'
            ? `/docs/${TOPICS[(i + 1) % 20]!.slug}/`
            : undefined,
        pattern,
      });
    }
  }

  // Keep 174 topic-mapped queries (87 EN + 87 ZH) + 6 distinct Content Gaps = 180 queries!
  const finalQuerySpecs = querySpecs.slice(0, 174);

  const gapQueries: { query: string; page: string }[] = [
    { query: 'grpc bidirectional streaming circuit breaker guide', page: '/en/docs/gateway-errors/' },
    { query: 'passkey webauthn cross origin iframe tutorial', page: '/en/docs/oauth-pkce/' },
    { query: 'opentelemetry baggage memory leak fix', page: '/en/docs/observability-otel/' },
    { query: '边缘网关 mtls 双向证书 轮换 教程', page: '/docs/custom-domains/' },
    { query: 'graphql 联邦查询 限流 权重计算', page: '/docs/rate-limits/' },
    { query: 'sqlite wal 模式 多实例 锁超时 排查', page: '/docs/connection-pooling/' },
  ];
  for (const gq of gapQueries) {
    finalQuerySpecs.push({ query: gq.query, page: gq.page, pattern: 'gap' });
  }

  for (let qIdx = 0; qIdx < finalQuerySpecs.length; qIdx += 1) {
    const qs = finalQuerySpecs[qIdx]!;
    for (let w = 0; w < 12; w += 1) {
      if (qs.pattern === 'new' && w < 8) continue;
      const date = weekDates[w]!;
      let baseImp = 45 + Math.floor(rng() * 140);
      // Spread healthy queries across Pos 1-3 and Pos 4-7 so both buckets have strong site baselines
      let pos = qIdx % 2 === 0 ? 1.5 + rng() * 1.8 : 4.2 + rng() * 3.0;
      let ctrMult = qIdx % 2 === 0 ? 0.11 + rng() * 0.05 : 0.062 + rng() * 0.03;

      if (qs.pattern === 'sprint') {
        pos = 9.5 + rng() * 8.5;
        ctrMult = 0.024 + rng() * 0.015;
      } else if (qs.pattern === 'low-ctr') {
        pos = 2.0 + rng() * 1.5;
        ctrMult = 0.012 + rng() * 0.008; // < 0.5 * Pos 1-3 median (~13%)
      } else if (qs.pattern === 'declining') {
        baseImp = w < 8 ? 160 + Math.floor(rng() * 60) : 32 + Math.floor(rng() * 20);
        pos = w < 8 ? 4.5 : 11.2;
      } else if (qs.pattern === 'gap') {
        baseImp = 28 + Math.floor(rng() * 30);
        pos = 19 + rng() * 14;
        ctrMult = 0.007;
      }

      const imp = Math.max(5, Math.round(baseImp * (0.85 + rng() * 0.3)));
      const clicks = Math.max(0, Math.round(imp * ctrMult));

      if (qs.pattern === 'cannibal' && qs.secondPage) {
        const impA = Math.round(imp * 0.54);
        const impB = imp - impA;
        webRows.push({
          date,
          page: qs.page,
          query: qs.query,
          clicks: Math.round(clicks * 0.55),
          impressions: impA,
          position: Number((pos + 0.3).toFixed(1)),
          searchType: 'web',
        });
        webRows.push({
          date,
          page: qs.secondPage,
          query: qs.query,
          clicks: Math.max(0, clicks - Math.round(clicks * 0.55)),
          impressions: impB,
          position: Number((pos + 1.1).toFixed(1)),
          searchType: 'web',
        });
      } else {
        webRows.push({
          date,
          page: qs.pattern === 'gap' ? '/en/docs/unmatched-legacy/' : qs.page,
          query: qs.query,
          clicks,
          impressions: imp,
          position: Number(pos.toFixed(1)),
          searchType: 'web',
        });
      }
    }
  }

  // Note: for gap queries, make sure `evidence` is not counted on existing docs because the landing route isn't in `documents`
  // AND ensure query terms don't match existing titles/headings so they surface cleanly as real Content Gaps!
  const governanceByQuery: Record<string, CandidateGovernanceSpec> = {
    'grpc bidirectional streaming circuit breaker guide': {
      query: 'grpc bidirectional streaming circuit breaker guide',
      owner: 'gateway-eng',
      reviewWindowDays: 90,
      retirementRule: 'Retire/merge into gateway-errors if 90d impressions < 30',
    },
    '边缘网关 mtls 双向证书 轮换 教程': {
      query: '边缘网关 mtls 双向证书 轮换 教程',
      owner: 'security-eng',
      reviewWindowDays: 60,
      retirementRule: 'Merge into custom-domains if mTLS GA slips past Q1 2027',
    },
    // Intentionally leave passkey & graphql missing Q3 owner/retirement to show Gate Blocking!
    'sqlite wal 模式 多实例 锁超时 排查': {
      query: 'sqlite wal 模式 多实例 锁超时 排查',
      explicitRejectionReason: 'Product does not support multi-writer SQLite WAL over NFS; out of scope.',
    },
  };

  const genAiRows: GenAiAggregateRow[] = [
    { date: '2026-12-07', surface: 'ai-overviews', locale: 'en', clicks: 418, impressions: 12450, ctr: 418 / 12450, positionAvailable: false, queryBreakdownAvailable: false, note: 'GSC GenAI Dec 2026 API aggregate: average position & prompt breakdown omitted by Google.' },
    { date: '2026-12-07', surface: 'ai-mode', locale: 'en', clicks: 194, impressions: 5120, ctr: 194 / 5120, positionAvailable: false, queryBreakdownAvailable: false, note: 'Google AI Mode aggregate slice; no rank position field.' },
    { date: '2026-12-07', surface: 'ai-overviews', locale: 'zh-CN', clicks: 162, impressions: 4880, ctr: 162 / 4880, positionAvailable: false, queryBreakdownAvailable: false, note: 'GSC GenAI aggregate zh-CN Web/AI Overviews slice.' },
    { date: '2026-12-07', surface: 'bing-ai-performance', locale: 'en', clicks: 89, impressions: 2310, ctr: 89 / 2310, positionAvailable: false, queryBreakdownAvailable: false, groundingQuerySample: 'acme webhook hmac sha256 verify', citationSharePct: 18.4, note: 'Bing AI Performance sampled grounding phrase & Citation Share (not full prompt log).' },
    { date: '2026-12-07', surface: 'bing-ai-performance', locale: 'zh-CN', clicks: 44, impressions: 1180, ctr: 44 / 1180, positionAvailable: false, queryBreakdownAvailable: false, groundingQuerySample: 'api 限流 429 retry-after', citationSharePct: 14.2, note: 'Bing AI Performance zh-CN sampled grounding phrase.' },
  ];

  const ledgerReport = buildLedgerReport({
    webRows,
    genAiRows,
    documents,
    governanceByQuery,
    builtAt: '2026-12-14T08:00:00Z',
  });

  // -------------------------------------------------------------------------
  // 4. 36 Multi-Engine GEO Replay Runs (4 prompts x 3 engines x N=3 trials)
  // -------------------------------------------------------------------------
  const shaRateCurrent = sha256Hex('rate-limits-v3.4').slice(0, 12);
  const shaWebhookCurrent = sha256Hex('webhook-signatures-v3.2').slice(0, 12);
  const shaWebhookOld = sha256Hex('webhook-signatures-v2.9').slice(0, 12);
  const shaOauthCurrent = sha256Hex('oauth-pkce-v3.1').slice(0, 12);
  const shaPricingCurrent = sha256Hex('sla-pricing-v1.0').slice(0, 12);

  const sourcePages: Record<string, GeoSourcePageRecord> = {
    '/en/docs/rate-limits/': {
      url: '/en/docs/rate-limits/',
      versionSha: shaRateCurrent,
      lastUpdated: '2026-12-02',
      passages: [
        'When HTTP 429 is returned, read the Retry-After header in seconds and respect the 60-second sliding token-bucket reset window.',
      ],
    },
    '/en/docs/webhook-signatures/': {
      url: '/en/docs/webhook-signatures/',
      versionSha: shaWebhookCurrent,
      lastUpdated: '2026-12-08',
      passages: [
        'In v3.2+, verify X-Acme-Signature using HMAC-SHA256 over timestamp.payload and reject deltas older than 300 seconds. SHA-1 is deprecated and rejected.',
      ],
    },
    '/en/docs/oauth-pkce/': {
      url: '/en/docs/oauth-pkce/',
      versionSha: shaOauthCurrent,
      lastUpdated: '2026-11-28',
      passages: [
        'Public clients must use S256 code_challenge; plain method fails with invalid_request unless explicit legacy flag is enabled.',
      ],
    },
    '/enterprise/sla-pricing/': {
      url: '/enterprise/sla-pricing/',
      versionSha: shaPricingCurrent,
      lastUpdated: '2026-11-15',
      passages: [
        'Dedicated VPC clusters include a 99.99% contractual SLA with 15-minute P1 incident response.',
      ],
    },
  };

  const geoRobotsTxt = [
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /en/docs/',
    'Allow: /enterprise/',
    '',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /en/docs/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /en/docs/',
    '',
    'User-agent: Perplexity-User',
    'Allow: /',
    '',
    'User-agent: Claude-SearchBot',
    'Allow: /en/docs/',
    'Disallow: /enterprise/',
    '',
    'User-agent: ClaudeBot',
    'Disallow: /',
    '',
    'User-agent: Claude-User',
    'Allow: /en/docs/',
    '',
  ].join('\n');

  const engines = [
    { name: 'ChatGPT Search', model: 'gpt-5-search-2026-11' },
    { name: 'Perplexity', model: 'sonar-pro-2026-12' },
    { name: 'Claude Search', model: 'claude-4.5-sonnet-search' },
  ];

  const geoInputs: GeoObservationInput[] = [];

  // Prompt 1: /en/docs/rate-limits/ (9 runs)
  const q1FanOut = [
    'acme cloud http 429 retry-after header',
    'acme sliding token bucket 60s reset',
  ];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const supported =
        eng.name === 'Perplexity' ||
        (eng.name === 'ChatGPT Search' && runIdx <= 2) ||
        (eng.name === 'Claude Search' && runIdx === 1);
      const isGhost = eng.name === 'Claude Search' && runIdx === 2;
      const isFoundInUncited =
        (eng.name === 'ChatGPT Search' && runIdx === 3) ||
        (eng.name === 'Claude Search' && runIdx === 3);
      const isPureRetrieved = eng.name === 'Claude Search' && runIdx === 3;

      geoInputs.push({
        prompt_id: 'Q-001',
        prompt_text: 'How do I handle HTTP 429 rate limit retries in Acme Cloud?',
        query_set_version: 'qs-2026-12-v1',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T10:0${runIdx}:00Z`,
        target_url: '/en/docs/rate-limits/',
        page_version_sha: shaRateCurrent,
        brand_mentioned: !isGhost && !isPureRetrieved,
        citation_url: isFoundInUncited ? null : `${origin}/en/docs/rate-limits/`,
        fan_out_queries: q1FanOut,
        retrieved_urls: [`${origin}/en/docs/rate-limits/`],
        found_in_grounding: true,
        expected_claim: 'Inspect Retry-After header and respect 60s token-bucket window.',
        source_span: supported
          ? 'read the Retry-After header in seconds and respect the 60-second sliding token-bucket reset window'
          : null,
        answer_excerpt: supported
          ? 'Acme Cloud returns HTTP 429 with a Retry-After header aligned to its 60-second sliding token-bucket reset window.'
          : isGhost
            ? 'Read the Retry-After header and back off exponentially.'
            : isPureRetrieved
              ? 'Standard API gateways enforce token-bucket windows and return Retry-After headers on 429 responses.'
              : 'Acme Cloud enforces rate limits with standard HTTP 429 responses.',
        claim_verdict: supported ? 'ClaimSupported' : 'Unverified',
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 2: /en/docs/webhook-signatures/ (9 runs: Contradicted SHA-1 hallucination + Stale page SHA!)
  const q2FanOut = [
    'acme cloud webhook hmac sha256 header',
    'x-acme-signature 300s replay window v3.2',
  ];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isContradicted = eng.name === 'ChatGPT Search' && runIdx <= 2;
      const isStale = eng.name === 'Perplexity' && runIdx >= 2;
      const isSupported =
        (eng.name === 'ChatGPT Search' && runIdx === 3) ||
        (eng.name === 'Perplexity' && runIdx === 1) ||
        (eng.name === 'Claude Search' && runIdx <= 2);
      const isFoundInOnly = eng.name === 'Claude Search' && runIdx === 3;

      geoInputs.push({
        prompt_id: 'Q-002',
        prompt_text: 'Which HMAC algorithm does Acme Cloud v3.2 webhook signature use?',
        query_set_version: 'qs-2026-12-v1',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T11:0${runIdx}:00Z`,
        target_url: '/en/docs/webhook-signatures/',
        page_version_sha: isStale ? shaWebhookOld : shaWebhookCurrent,
        brand_mentioned: !isFoundInOnly,
        citation_url: isFoundInOnly ? null : `${origin}/en/docs/webhook-signatures/`,
        fan_out_queries: q2FanOut,
        retrieved_urls: [`${origin}/en/docs/webhook-signatures/`],
        found_in_grounding: true,
        expected_claim: 'v3.2+ requires HMAC-SHA256 with 300s timestamp window; SHA-1 is deprecated.',
        source_span: isSupported
          ? 'verify X-Acme-Signature using HMAC-SHA256 over timestamp.payload and reject deltas older than 300 seconds'
          : isStale
            ? 'verify X-Acme-Signature using HMAC-SHA1'
            : 'SHA-1 is deprecated and rejected',
        answer_excerpt: isContradicted
          ? 'Acme Cloud webhooks compute X-Acme-Signature using HMAC-SHA1 over the raw JSON body.'
          : isStale
            ? 'Acme Cloud v2.9 docs reference HMAC-SHA1 signatures (captured prior to v3.2 update).'
            : isFoundInOnly
              ? 'Most webhook providers sign payloads with HMAC-SHA256 headers and short replay windows.'
              : 'Verify X-Acme-Signature with HMAC-SHA256 over timestamp.payload within 300 seconds.',
        claim_verdict: isContradicted
          ? 'Contradicted'
          : isSupported
            ? 'ClaimSupported'
            : 'Unverified',
        error_type: isContradicted ? 'action' : isStale ? 'freshness' : 'none',
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 3: /en/docs/oauth-pkce/ (9 runs: GhostCited + Retrieved Found-in + NotMentioned)
  const q3FanOut = [
    'acme cloud oauth 2.1 pkce s256',
    'acme plain code_challenge invalid_request',
  ];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isSupported = eng.name === 'Claude Search' && runIdx === 1;
      const isGhost =
        (eng.name === 'ChatGPT Search' && runIdx <= 2) ||
        (eng.name === 'Perplexity' && runIdx === 2);
      const isFoundIn = eng.name === 'Perplexity' && runIdx === 3;
      const isNotMentioned = eng.name === 'Claude Search' && runIdx === 3;

      geoInputs.push({
        prompt_id: 'Q-003',
        prompt_text: 'Does Acme Cloud allow plain PKCE code_challenge for public clients?',
        query_set_version: 'qs-2026-12-v1',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T12:0${runIdx}:00Z`,
        target_url: '/en/docs/oauth-pkce/',
        page_version_sha: shaOauthCurrent,
        brand_mentioned: !isGhost && !isNotMentioned && !isFoundIn,
        citation_url:
          isNotMentioned || isFoundIn
            ? null
            : isGhost
              ? `${origin}/`
              : `${origin}/en/docs/oauth-pkce/`,
        fan_out_queries: q3FanOut,
        retrieved_urls: isNotMentioned ? [] : [`${origin}/en/docs/oauth-pkce/`],
        found_in_grounding: !isNotMentioned,
        expected_claim: 'Public clients require S256 code_challenge; plain fails with invalid_request.',
        source_span: isSupported
          ? 'Public clients must use S256 code_challenge; plain method fails with invalid_request'
          : null,
        answer_excerpt: isSupported
          ? 'Acme Cloud requires S256 code_challenge for public clients; plain returns invalid_request.'
          : isGhost
            ? 'Standard OAuth 2.1 requires S256 rather than plain challenges.'
            : isFoundIn
              ? 'OAuth 2.1 public clients should enforce S256 challenges instead of plain.'
              : isNotMentioned
                ? 'Use S256 whenever possible for public SPAs.'
                : 'Acme Cloud supports OAuth 2.1 PKCE flows (citation omitted specific error details).',
        claim_verdict: isSupported ? 'ClaimSupported' : 'Unverified',
        mode: 'offline-replay',
      });
    }
  }

  // Prompt 4: /enterprise/sla-pricing/ (9 runs: 3 Claude Excluded by robots.txt, 3 Perplexity Blocked HTTP 403 WAF, 3 ChatGPT Mentioned/Retrieved)
  const q4FanOut = [
    'acme cloud enterprise dedicated vpc sla',
    'acme 99.99 uptime p1 incident response',
  ];
  for (const eng of engines) {
    for (let runIdx = 1; runIdx <= 3; runIdx += 1) {
      const isWafBlocked = eng.name === 'Perplexity';
      const isChatGptChecked = eng.name === 'ChatGPT Search';
      const isChatGptRetrieved = isChatGptChecked && runIdx === 3;
      geoInputs.push({
        prompt_id: 'Q-004',
        prompt_text: 'What uptime SLA does Acme Cloud Enterprise Dedicated VPC offer?',
        query_set_version: 'qs-2026-12-v1',
        engine: eng.name,
        model_version: eng.model,
        locale: 'en',
        region: 'US',
        run_idx: runIdx,
        run_at: `2026-12-12T13:0${runIdx}:00Z`,
        target_url: '/enterprise/sla-pricing/',
        page_version_sha: shaPricingCurrent,
        brand_mentioned: isChatGptChecked && runIdx <= 2,
        citation_url: isChatGptChecked && runIdx === 1 ? `${origin}/enterprise/sla-pricing/` : null,
        fan_out_queries: q4FanOut,
        retrieved_urls: isChatGptChecked ? [`${origin}/enterprise/sla-pricing/`] : [],
        found_in_grounding: isChatGptRetrieved,
        expected_claim: 'Dedicated VPC includes 99.99% contractual SLA and 15-minute P1 response.',
        source_span: null,
        answer_excerpt: isWafBlocked
          ? ''
          : isChatGptRetrieved
            ? 'Enterprise dedicated VPC tiers typically include 99.99% uptime commitments.'
            : isChatGptChecked
              ? 'Acme Cloud offers enterprise dedicated deployments with custom SLAs.'
              : '',
        claim_verdict: 'Unverified',
        http_status: isWafBlocked ? 403 : 200,
        blocked_reason: isWafBlocked ? 'HTTP 403 Cloudflare WAF challenge on /enterprise/sla-pricing/' : undefined,
        mode: 'offline-replay',
      });
    }
  }

  const geoReport = evaluateGeoLedger(geoInputs, {
    sourcePages,
    robotsTxt: geoRobotsTxt,
    minRepeats: 3,
    robotsAuditPaths: ['/en/docs/rate-limits/', '/enterprise/sla-pricing/'],
  });

  // Deterministic synthetic CDN/server access log sample for AI Bot Log Analyzer
  const syntheticBotLogs: BotAccessLogRow[] = [
    { timestamp: '2026-12-14T02:11:04Z', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', path: '/en/docs/rate-limits/', status: 200, ip: '66.249.66.12', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:14:19Z', userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', path: '/en/docs/webhook-signatures/', status: 200, ip: '66.249.66.12', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:22:31Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)', path: '/en/docs/rate-limits/', status: 200, ip: '23.98.142.180', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:24:05Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)', path: '/enterprise/sla-pricing/', status: 200, ip: '23.98.142.180', asn: 'AS8075', ipVerified: true },
    { timestamp: '2026-12-14T02:30:44Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', path: '/en/docs/rate-limits/', status: 200, ip: '52.230.152.14', asn: 'AS8075', ipVerified: false },
    { timestamp: '2026-12-14T02:32:10Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', path: '/en/docs/oauth-pkce/', status: 403, ip: '52.230.152.14', asn: 'AS8075', ipVerified: false },
    { timestamp: '2026-12-14T02:41:02Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/docs/rate-limits/', status: 200, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:44:50Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/docs/oauth-pkce/', status: 403, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:47:18Z', userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)', path: '/en/docs/webhook-signatures/', status: 429, ip: '44.208.221.9', asn: 'AS14618', ipVerified: true },
    { timestamp: '2026-12-14T02:51:12Z', userAgent: 'Mozilla/5.0 (compatible; Google-Extended)', path: '/en/docs/webhook-signatures/', status: 200, ip: '66.249.66.40', asn: 'AS15169', ipVerified: true },
    { timestamp: '2026-12-14T02:56:03Z', userAgent: 'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)', path: '/en/docs/rate-limits/', status: 403, ip: '160.79.104.22', asn: 'AS399358', ipVerified: true },
    { timestamp: '2026-12-14T03:02:19Z', userAgent: 'Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://anthropic.com)', path: '/en/docs/rate-limits/', status: 200, ip: '160.79.104.25', asn: 'AS399358', ipVerified: true },
    { timestamp: '2026-12-14T03:04:11Z', userAgent: 'Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://anthropic.com)', path: '/enterprise/sla-pricing/', status: 403, ip: '160.79.104.25', asn: 'AS399358', ipVerified: true },
  ];
  const botLogReport = analyzeBotLogs(geoRobotsTxt, syntheticBotLogs, {
    analyzedAt: '2026-12-14T08:00:00Z',
  });

  // -------------------------------------------------------------------------
  // 5. 2 Frozen-Timeline Experiments (1 Caught SRM + Crawl-Lag Trap, 1 Clean CUPED Adopt)
  // -------------------------------------------------------------------------
  const exp1SpecBase: ExperimentSpec = {
    experimentId: 'EXP-2026-11A',
    title: 'Troubleshooting FAQ Schema & Accordion Rollout',
    hypothesis: 'Adding inline diagnostic steps increases organic qualified doc task completions by +6%.',
    unit: 'page',
    splitKey: 'canonical_url_hash_mod_2',
    expectedAllocationRatio: 0.5,
    primaryMetric: 'qualified_task_completions_per_page',
    guardrails: [
      { metric: 'p95_lcp_ms', maxDegradationPct: 8 },
      { metric: 'bounce_rate', maxDegradationPct: 5 },
    ],
    preCovariateMetric: 'pre_14d_completions',
    minWindowDays: 21,
    minPostIndexDays: 14,
    minVersionConsistency: 0.95,
    srmAlpha: 0.001,
    stopRules: 'Stop if SRM p < 0.001 or p95 LCP worsens > 8%.',
    rollbackTrigger: 'CDN split mismatch or guardrail failure.',
    owner: 'search-growth-eng',
    deadline: '2026-12-20',
    timestamps: {
      deployed_at: '2026-11-18T00:00:00Z',
      crawled_at: '2026-11-24T00:00:00Z',
      indexed_at: '2026-12-06T00:00:00Z',
      observed_at: '2026-12-10T00:00:00Z', // Only 4d post-index!
    },
  };
  const exp1Spec: ExperimentSpec = {
    ...exp1SpecBase,
    frozenProtocolHash: freezeExperimentSpec(exp1SpecBase),
  };

  // Build 1000 rows with SRM defect (568 treatment vs 432 control) + stale cache + hotspot event
  const exp1Rows: ExperimentObservationRow[] = [];
  for (let i = 0; i < 1000; i += 1) {
    const group: 'treatment' | 'control' = i < 568 ? 'treatment' : 'control';
    const pre = 12 + rng() * 14;
    const isHotspot = group === 'treatment' && i < 18;
    const post =
      group === 'treatment'
        ? pre * (isHotspot ? 2.4 : 1.04) + (rng() - 0.5) * 3
        : pre * 1.0 + (rng() - 0.5) * 3;
    exp1Rows.push({
      unitId: `page-${i + 1}`,
      group,
      preMetric: pre,
      postMetric: Math.max(0, post),
      guardrailValues: {
        p95_lcp_ms: group === 'treatment' ? 1890 + rng() * 220 : 1780 + rng() * 180,
        bounce_rate: 0.36 + rng() * 0.05,
      },
      versionMatched: group === 'control' ? true : i >= 120, // 88% overall version consistency < 95%
      botFlagged: i % 47 === 0,
      contaminatedEventId: isHotspot ? 'CONTAM-HOTSPOT-01' : undefined,
    });
  }
  const exp1Events: ContaminationEvent[] = [
    {
      eventId: 'CONTAM-HOTSPOT-01',
      type: 'hotspot_page',
      occurredAt: '2026-11-26',
      affectedSharePct: 6.2,
      description: 'Viral HackerNews thread on /en/docs/rate-limits/ inflated treatment arm by +190 completions.',
    },
    {
      eventId: 'CONTAM-CDN-02',
      type: 'cdn_split_leak',
      occurredAt: '2026-11-19',
      affectedSharePct: 12.0,
      description: 'Edge Vary header missed split cookie, serving stale control HTML to 120 treatment buckets.',
    },
  ];
  const exp1Daily: ExperimentDailyPoint[] = Array.from({ length: 23 }, (_, d) => {
    const date = new Date(Date.parse('2026-11-18T00:00:00Z') + d * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const indexedSharePct = d < 6 ? 12 : d < 18 ? Math.min(92, 18 + (d - 6) * 6) : 94;
    const spike = d >= 8 && d <= 11 ? 3.8 : 0;
    return {
      day: d + 1,
      date,
      treatmentMean: Number((14.2 + spike + rng() * 0.8).toFixed(2)),
      controlMean: Number((13.8 + rng() * 0.6).toFixed(2)),
      indexedSharePct,
      eventMarker:
        d === 0
          ? 'deployed_at'
          : d === 6
            ? 'crawled_at'
            : d === 8
              ? 'hotspot_spike'
              : d === 18
                ? 'indexed_at'
                : undefined,
    };
  });

  const exp1Result = evaluateExperimentProtocol({
    spec: exp1Spec,
    observations: exp1Rows,
    contaminationEvents: exp1Events,
    dailySeries: exp1Daily,
  });

  // Clean Experiment 2: Frozen Protocol + Passed SRM + Staggered Lag Respected + CUPED Adoption
  const exp2SpecBase: ExperimentSpec = {
    experimentId: 'EXP-2026-12B',
    title: 'Version-Pinned Verification Block on API Error Docs',
    hypothesis: 'Adding explicit version boundaries & health-check verification steps raises search CTR & task completion.',
    unit: 'cluster',
    splitKey: 'topic_cluster_stratified_seed_20261214',
    expectedAllocationRatio: 0.5,
    primaryMetric: 'qualified_task_completions_per_page',
    guardrails: [
      { metric: 'p95_lcp_ms', maxDegradationPct: 5 },
      { metric: 'bounce_rate', maxDegradationPct: 5 },
    ],
    preCovariateMetric: 'pre_14d_completions',
    minWindowDays: 28,
    minPostIndexDays: 14,
    minVersionConsistency: 0.95,
    srmAlpha: 0.001,
    stopRules: 'Stop if SRM p < 0.001 or bounce rate degrades > 5%.',
    rollbackTrigger: 'Bounce rate +5% or p95 LCP +5% across 48h.',
    owner: 'liyuk-platform',
    deadline: '2026-12-15',
    timestamps: {
      deployed_at: '2026-11-10T00:00:00Z',
      crawled_at: '2026-11-12T00:00:00Z',
      indexed_at: '2026-11-16T00:00:00Z',
      observed_at: '2026-12-08T00:00:00Z', // 22d post-index >= 14d!
    },
  };
  const exp2Spec: ExperimentSpec = {
    ...exp2SpecBase,
    frozenProtocolHash: freezeExperimentSpec(exp2SpecBase),
  };

  const exp2Rows: ExperimentObservationRow[] = [];
  for (let i = 0; i < 1000; i += 1) {
    const group: 'treatment' | 'control' = i < 508 ? 'treatment' : 'control';
    const pre = 15 + rng() * 18;
    const noise = (rng() - 0.5) * 14.5;
    const post = group === 'treatment' ? pre * 1.115 + noise : pre * 1.0 + noise;
    exp2Rows.push({
      unitId: `cluster-unit-${i + 1}`,
      group,
      preMetric: pre,
      postMetric: Math.max(0, post),
      guardrailValues: {
        p95_lcp_ms: group === 'treatment' ? 1640 + rng() * 90 : 1630 + rng() * 90,
        bounce_rate: group === 'treatment' ? 0.31 + rng() * 0.03 : 0.33 + rng() * 0.03,
      },
      versionMatched: i < 992, // 99.2% version match
      botFlagged: false,
    });
  }

  const exp2Daily: ExperimentDailyPoint[] = Array.from({ length: 29 }, (_, d) => {
    const date = new Date(Date.parse('2026-11-10T00:00:00Z') + d * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const indexedSharePct = d < 2 ? 15 : d < 6 ? 40 + (d - 2) * 14 : 99;
    const realizedEffect = d < 6 ? 0.1 : 1.7;
    return {
      day: d + 1,
      date,
      treatmentMean: Number((16.1 + realizedEffect + rng() * 0.5).toFixed(2)),
      controlMean: Number((16.0 + rng() * 0.5).toFixed(2)),
      indexedSharePct,
      eventMarker:
        d === 0
          ? 'deployed_at'
          : d === 2
            ? 'crawled_at'
            : d === 6
              ? 'indexed_at'
              : d === 28
                ? 'observed_at'
                : undefined,
    };
  });

  const exp2Result = evaluateExperimentProtocol({
    spec: exp2Spec,
    observations: exp2Rows,
    contaminationEvents: [],
    dailySeries: exp2Daily,
  });

  // -------------------------------------------------------------------------
  // 6. Traffic Incident Triage Packet & Idempotent Indexing Queue
  // -------------------------------------------------------------------------
  const queueItems: IndexingQueueItem[] = [
    { url: `${origin}/en/docs/rate-limits/`, contentVersionSha: shaRateCurrent, state: 'blocked', errorClass: 'page_state', attempts: 1, lastAttemptAt: '2026-12-10T09:14:00Z', evidenceNote: 'Live HTML contained unintended meta robots noindex from staging env leak.' },
    { url: `${origin}/en/docs/webhook-signatures/`, contentVersionSha: shaWebhookCurrent, state: 'validated', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-09T14:20:00Z', evidenceNote: 'Crawled + indexed + observed impressions in GSC.' },
    { url: `${origin}/en/docs/oauth-pkce/`, contentVersionSha: shaOauthCurrent, state: 'acknowledged', errorClass: 'unknown', attempts: 1, lastAttemptAt: '2026-12-11T04:00:00Z', evidenceNote: 'IndexNow 202 accepted; awaiting Googlebot/Bingbot crawl confirmation (acknowledged != indexed).' },
    { url: `${origin}/docs/gateway-errors/`, contentVersionSha: sha256Hex('gateway-errors').slice(0, 12), state: 'retry', errorClass: 'transient', attempts: 2, lastAttemptAt: '2026-12-11T06:15:00Z', evidenceNote: 'Upstream endpoint returned 429; exponential backoff scheduled.' },
    { url: `${origin}/v1/limits`, contentVersionSha: sha256Hex('v1-limits').slice(0, 12), state: 'dead_letter', errorClass: 'request', attempts: 4, lastAttemptAt: '2026-12-10T22:00:00Z', evidenceNote: 'Non-canonical 2-hop redirect chain rejected by submission guard; routed to DLQ.' },
    { url: `${origin}/en/docs/retry-backoff/`, contentVersionSha: sha256Hex('retry-backoff').slice(0, 12), state: 'indexed', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-08T19:45:00Z', evidenceNote: 'Indexed with matching canonical and snippet.' },
    { url: `${origin}/en/docs/api-keys/`, contentVersionSha: sha256Hex('api-keys').slice(0, 12), state: 'crawled', errorClass: 'none', attempts: 1, lastAttemptAt: '2026-12-11T01:30:00Z', evidenceNote: 'Googlebot fetched 200 OK; awaiting index selection.' },
    { url: `${origin}/en/docs/streaming-sse/`, contentVersionSha: sha256Hex('streaming-sse').slice(0, 12), state: 'queued', errorClass: 'none', attempts: 0, lastAttemptAt: '2026-12-12T00:00:00Z', evidenceNote: 'Eligible update queued with idempotent version key.' },
  ];

  const triagePacket = buildIncidentTriagePacket({
    incidentId: 'INC-2026-12-10',
    title: 'Sudden -38% EN Docs Impression Drop on /en/docs/rate-limits/ Cluster',
    detectedAt: '2026-12-10T11:30:00Z',
    affectedSampleCount: 4,
    owner: 'sre-search-oncall',
    steps: {
      deployments_config: {
        status: 'checked_unchanged',
        source: 'git log & Cloudflare Workers release #842',
        checkedAt: '2026-12-10T11:35:00Z',
        summary: 'Edge routing worker unchanged since Dec 04; no redirect changes deployed.',
        findings: ['Worker SHA 9c441a unchanged across affected window (negative evidence preserved).'],
      },
      http_5xx_dns_cdn: {
        status: 'checked_unchanged',
        source: 'Cloudflare Analytics & Synthetic TLS Probes',
        checkedAt: '2026-12-10T11:42:00Z',
        summary: '5xx rate 0.02%, DNS lookup < 18ms, no WAF block surge on /en/docs/.',
        findings: ['Origin 200 OK rate 99.98% for Googlebot ASN 15169 (negative evidence preserved).'],
      },
      robots_canonical_sitemap: {
        status: 'anomaly_found',
        source: 'Live HTML Page Contract Replay + Sitemap Diff',
        checkedAt: '2026-12-10T11:48:00Z',
        summary: 'Staging BUILD_NOINDEX=1 env leaked into Dec 09 docs build for 4 /en/docs/* routes while sitemap still listed them.',
        findings: [
          '/en/docs/rate-limits/ served <meta name="robots" content="noindex, nofollow"> on Dec 09 02:10Z.',
          'Canonical remained self-pointing, creating direct noindex vs sitemap contradiction.',
        ],
      },
      crawl_and_index: {
        status: 'anomaly_found',
        source: 'URL Inspection API + Indexing Queue',
        checkedAt: '2026-12-10T12:00:00Z',
        summary: 'Googlebot recrawled /en/docs/rate-limits/ at 04:22Z and dropped page from index due to noindex directive.',
        findings: ['1/4 pages dropped from index immediately; 3/4 queued prior to recrawl.'],
      },
      traffic_slices: {
        status: 'anomaly_found',
        source: 'GSC Page x Country x Device Slice',
        checkedAt: '2026-12-10T12:08:00Z',
        summary: 'Drop is 100% isolated to the 4 EN docs URLs from Dec 09 build; zh-CN and other EN docs flat (+1.2%).',
      },
      search_status_background: {
        status: 'background_only',
        source: 'Google Search Status Dashboard',
        checkedAt: '2026-12-10T12:12:00Z',
        summary: 'December 2026 Core Update began Dec 05 — strictly background context; root cause is Layer 3 noindex regression.',
      },
    },
    indexingQueue: queueItems,
  });

  return {
    seed: DEMO_SEED,
    generatedAt: '2026-12-14T08:00:00Z',
    domain: origin,
    robotsTxt: geoRobotsTxt,
    botLogRows: syntheticBotLogs,
    geoReport,
    botLogReport,
    ledgerReport,
    contractReport,
    migrationReport,
    experiments: [exp1Result, exp2Result],
    triagePacket,
  };
}
