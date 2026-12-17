// Committed snapshot of 22 real published bilingual article pairs (44 URLs, draft !== true)
// extracted read-only from https://liyuk.com (liyuk.github.io/src/content/ & public/robots.txt),
// paired with 3 clearly-labeled deliberate staging PR regression fixtures for Site Audit testing.

export interface SnapshotLocaleEntry {
  title: string;
  seoTitle: string;
  description: string;
  primaryQuery: string;
  relatedQueries: string[];
  publishedAt: string;
  wordCount: number;
  snippet: string;
}

export interface RealSiteArticlePair {
  slug: string;
  zhRoute: string;
  enRoute: string;
  linksTo: string[];
  isFixture?: false;
  zh: SnapshotLocaleEntry;
  en: SnapshotLocaleEntry;
}

export interface StagingRegressionFixturePair {
  slug: string;
  zhRoute: string;
  enRoute: string;
  linksTo: string[];
  isFixture: true;
  fixtureKind: "missing-reciprocal-en-hreflang" | "title-truncation-68col";
  fixtureLabel: string;
  zh: SnapshotLocaleEntry;
  en: SnapshotLocaleEntry;
}

export const LIYUK_ORIGIN = "https://liyuk.com";

// Exact copy of public/robots.txt from liyuk.github.io
export const LIYUK_ROBOTS_TXT = [
  "User-agent: *",
  "Allow: /",
  "",
  "Sitemap: https://liyuk.com/sitemap-index.xml",
  "",
].join("\n");

export const REAL_LIYUK_ARTICLES: RealSiteArticlePair[] = [
  {
    "slug": "projects/2026/08/astro-fourfold",
    "zhRoute": "/projects/2026/08/astro-fourfold/",
    "enRoute": "/en/projects/2026/08/astro-fourfold/",
    "linksTo": [
      "/writing/2026/08/seo-technical-system/",
      "/writing/2026/10/blog-rag-retrieval-experiment/"
    ],
    "zh": {
      "title": "Fourfold",
      "seoTitle": "Fourfold",
      "description": "面向独立作者、工程师、研究者和创作者的静态优先个人出版物 starter，把写作、专栏、项目、研究、影像与发现组织成可持续的内容系统。",
      "primaryQuery": "Astro 个人博客框架 Fourfold",
      "relatedQueries": [
        "独立作者内容管理系统推荐",
        "博客专栏和标签组织结构",
        "静态网站生成器对比"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 5839,
      "snippet": "在 GitHub 查看 Fourfold ↗ https://github.com/Liyuk/astro-fourfold 项目定位 Fourfold 是一个面向独立作者、工程师、研究者和创作者的静态个人出版物 starter。 它要解决的不是“如何显示一篇 Markdown”，而是当个人内容开始积累后，如何让不同类型的作品仍然拥有清晰、可持续的关系： - 写作按时间沉淀； - 专栏按顺序组织学习； - 标签提供横向发现； - 项目和研究提供实践证据； - 影像和友链表达作者的其他兴趣； - 开始页帮助新读者找到"
    },
    "en": {
      "title": "Fourfold",
      "seoTitle": "Fourfold",
      "description": "A static-first personal publication starter for independent authors, engineers, researchers, and creators, organizing writing, columns, projects, research, photos, and discovery into a sustainable content system.",
      "primaryQuery": "astro static blog starter fourfold",
      "relatedQueries": [
        "personal publication information architecture",
        "static site content model design",
        "open source blogging template"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 2305,
      "snippet": "View Fourfold on GitHub ↗ https://github.com/Liyuk/astro-fourfold Project positioning Fourfold is a static-first personal publication starter for independent authors, engineers, researchers, and creators. It is not primarily about “how to display a Markdown fi"
    }
  },
  {
    "slug": "projects/2026/08/quota-router",
    "zhRoute": "/projects/2026/08/quota-router/",
    "enRoute": "/en/projects/2026/08/quota-router/",
    "linksTo": [
      "/projects/2026/08/quota-router-engineering/",
      "/writing/2026/09/what-ai-gateways-do/"
    ],
    "zh": {
      "title": "Quota Router：给 DSH 一条可解释的多源模型 fallback 链",
      "seoTitle": "Quota Router：给 DSH 一条可解释的多源模型 fallback 链",
      "description": "DeepSeek Harness 的纯策略插件：按任务选择有序、可解释、可审计的模型候选链，并在配额、限流或传输失败时沿链有界前进。",
      "primaryQuery": "DeepSeek Harness 多模型路由 fallback",
      "relatedQueries": [
        "AI 网关 模型自动切换 配额管理",
        "订阅+免费+付费 模型智能选择",
        "限流失败时自动降级到备用模型"
      ],
      "publishedAt": "2026-08-19",
      "wordCount": 1915,
      "snippet": "在 GitHub 查看 Quota Router ↗ https://github.com/Liyuk/dsh-quota-router · 在 npm 查看已发布的包 ↗ https://www.npmjs.com/package/@liyuk/dsh-quota-router @liyuk/dsh-quota-router 是 DeepSeek Harness（DSH）的一个 纯策略插件 ：它不注册 provider、不保存凭据、不猜模型能力，只在 DSH 已经知道的路由里，为每个任务选出一条有序、可解释、可审"
    },
    "en": {
      "title": "Quota Router: An Explainable Multi-Source Fallback Chain for DSH",
      "seoTitle": "Quota Router: Explainable Multi-Source LLM Fallback",
      "description": "A policy-only DeepSeek Harness plugin that builds ordered, explainable, auditable model candidate chains per task and advances along them within bounded failure rules.",
      "primaryQuery": "deepseek harness multi-source model fallback router",
      "relatedQueries": [
        "ai gateway automatic model failover",
        "quota-aware model selection with fallback",
        "transparent model routing for cost optimization"
      ],
      "publishedAt": "2026-08-19",
      "wordCount": 696,
      "snippet": "View Quota Router on GitHub ↗ https://github.com/Liyuk/dsh-quota-router · View the published package on npm ↗ https://www.npmjs.com/package/@liyuk/dsh-quota-router @liyuk/dsh-quota-router is a policy-only plugin for DeepSeek Harness DSH . It does not register "
    }
  },
  {
    "slug": "projects/2026/08/quota-router-engineering",
    "zhRoute": "/projects/2026/08/quota-router-engineering/",
    "enRoute": "/en/projects/2026/08/quota-router-engineering/",
    "linksTo": [
      "/projects/2026/08/quota-router/",
      "/writing/2026/09/what-ai-gateways-do/"
    ],
    "zh": {
      "title": "不只是模型切换：DSH Quota Router 的工程设计与路由算法",
      "seoTitle": "不只是模型切换：DSH Quota Router 的工程设计与路由算法",
      "description": "从候选链、失败分类、per-turn identity 到成本公式，解释一个可控、可审计的 DSH 多来源模型路由器如何工作。",
      "primaryQuery": "多模型多来源路由系统怎么设计",
      "relatedQueries": [
        "失败分类和 fallback 重试策略",
        "任务 Profile 和模型映射配置",
        "候选链算法展开和过滤",
        "路由决策和成本计算"
      ],
      "publishedAt": "2026-08-21",
      "wordCount": 5437,
      "snippet": "多模型、多 provider 的真正难点，通常不是“能不能切换模型”，而是切换之后是否仍然知道： - 这个请求原本属于什么任务？ - 当前候选为什么被选择？ - 当前失败应该重试，还是应该换来源？ - 换模型之后，是否会丢失原来的任务策略？ - 所谓“省钱”，究竟是少花了钱，还是只是把请求放到了便宜模型上？ dsh-quota-router 的目标，是把这些隐含在 hook 和错误处理里的判断，收敛成一个可配置、可测试、可观察的 DSH 策略层。 本文介绍它的工程设计和核心算法。它不是使用说明，也不把尚未实现的工具"
    },
    "en": {
      "title": "Beyond Model Switching: Engineering Design and Routing Algorithms in DSH Quota Router",
      "seoTitle": "DSH Quota Router: Engineering Design and Routing Algorithms",
      "description": "How candidate chains, failure classification, per-turn identity, and cost formulas make multi-source model routing controllable and auditable.",
      "primaryQuery": "designing multi-model multi-provider routing system",
      "relatedQueries": [
        "failure classification and fallback retry strategy",
        "task profile and model mapping configuration",
        "candidate chain expansion and filtering algorithm",
        "route decision and cost accounting"
      ],
      "publishedAt": "2026-08-21",
      "wordCount": 1726,
      "snippet": "The hard part of multi-model, multi-provider routing is not merely switching models. It is preserving the answers to a set of operational questions: - What task did this request originally belong to? - Why was this candidate selected? - Should this failure be "
    }
  },
  {
    "slug": "projects/2026/11/openbars",
    "zhRoute": "/projects/2026/11/openbars/",
    "enRoute": "/en/projects/2026/11/openbars/",
    "linksTo": [
      "/projects/2026/12/home-ledger-harness/"
    ],
    "zh": {
      "title": "openbars：给量化研究用的本地行情数据层",
      "seoTitle": "openbars 免费行情数据工具",
      "description": "openbars 在本地采集美股、加密、A 股和港股日线，留存各源原始 K 线并生成带时效和质量标记的规范数据，可通过本地 API、Python、DuckDB 或 Parquet 供回测和选股读取。",
      "primaryQuery": "免费股票历史行情数据",
      "relatedQueries": [
        "本地股票历史行情数据库",
        "股票代码复用和历史行情",
        "回测用免费行情数据"
      ],
      "publishedAt": "2026-11-14",
      "wordCount": 4785,
      "snippet": "最开始做量化回测和选股系统时，我把数据采集、策略和因子放在同一个项目里。后来发现，公开渠道的日线已经够跑不少回测，真正费时间的是数据拿回来之后：来源之间价格对不上、股票代码换过主人、拆股后历史价格没对齐、每日更新漏了交易日。 这些问题会影响所有策略。我花了差不多两个月，把行情获取、校对和清洗从量化系统里拆出来，做成了 openbars https://github.com/Liyuk/openbars 。它在本地聚合有免费额度的数据源，保存原始 K 线和整理后的结果，供回测和选股项目重复使用。 数据从 provid"
    },
    "en": {
      "title": "openbars: A Local Market Data Layer for Quant Research",
      "seoTitle": "openbars: Free Market Data Tool",
      "description": "openbars collects daily US, crypto, China A-share, and Hong Kong bars locally, retaining raw provider data and canonical bars with freshness and quality metadata for Python, API, DuckDB, and Parquet workflows.",
      "primaryQuery": "free historical stock market data",
      "relatedQueries": [
        "local stock price history database",
        "reused stock ticker historical data",
        "free market data for backtesting"
      ],
      "publishedAt": "2026-11-14",
      "wordCount": 2140,
      "snippet": "When I started building a quantitative backtesting and stock-screening system, I thought I would keep data collection, strategies, and factors in one project. Later, I realized I did not need as much data as I had expected. Daily bars from public sources were "
    }
  },
  {
    "slug": "projects/2026/12/home-ledger-harness",
    "zhRoute": "/projects/2026/12/home-ledger-harness/",
    "enRoute": "/en/projects/2026/12/home-ledger-harness/",
    "linksTo": [
      "/projects/2026/11/openbars/"
    ],
    "zh": {
      "title": "home-ledger-harness：本地家庭账本与超市 SKU 物价雷达",
      "seoTitle": "本地家庭记账工具 home-ledger-harness：小票对账与物价雷达",
      "description": "本地优先的开源家庭账本与超市物价雷达：AI Agent 解析小票照片与口头支出，Python 标准库执行 $0.00 对账和三阶梯成本汇总，打包单文件 HTML 看板。",
      "primaryQuery": "本地家庭记账工具 小票 SKU 对账",
      "relatedQueries": [
        "不绑银行卡的家庭记账方案",
        "超市小票单品价格追踪",
        "AI Agent 本地记账工作流",
        "开源家庭账本对比"
      ],
      "publishedAt": "2026-12-13",
      "wordCount": 11955,
      "snippet": "GitHub 仓库 https://github.com/Liyuk/home-ledger-harness · 在线体验 6 个月合成数据 Demo https://liyuk.github.io/home-ledger-harness/ · v1.0.0 发布说明 https://github.com/Liyuk/home-ledger-harness/releases/tag/v1.0.0 银行流水能告诉你某天在某家店刷了多少钱，却看不出小票里哪些菜涨了价、哪些是娃的日用品、哪些是一次性耐用品。做净资产的 M"
    },
    "en": {
      "title": "home-ledger-harness: A Local-First Household Ledger and Grocery Price Radar",
      "seoTitle": "home-ledger-harness: Local-First Household Ledger",
      "description": "Local-first household ledger and grocery SKU price radar: AI agents parse receipts, Python stdlib enforces $0.00 reconciliation, building one HTML dashboard.",
      "primaryQuery": "local-first household ledger receipt tracker",
      "relatedQueries": [
        "household budget without bank sync",
        "grocery receipt SKU price tracker",
        "AI coding agent personal finance workflow",
        "open-source personal finance tools comparison"
      ],
      "publishedAt": "2026-12-13",
      "wordCount": 3619,
      "snippet": "GitHub Repository https://github.com/Liyuk/home-ledger-harness · Try the 6-Month Synthetic Demo https://liyuk.github.io/home-ledger-harness/ · v1.0.0 Release Notes https://github.com/Liyuk/home-ledger-harness/releases/tag/v1.0.0 A bank statement tells you how "
    }
  },
  {
    "slug": "research/2026/08/agent-interface-feedback-architecture",
    "zhRoute": "/research/2026/08/agent-interface-feedback-architecture/",
    "enRoute": "/en/research/2026/08/agent-interface-feedback-architecture/",
    "linksTo": [
      "/writing/2026/11/grok-bot-dispatch-and-autonomy/"
    ],
    "zh": {
      "title": "让 Agent 更像一个可以协作的对象：状态、反馈与结果确认",
      "seoTitle": "让 Agent 更像一个可以协作的对象：状态、反馈与结果确认",
      "description": "从 ChatLab 的实际设计出发，记录如何借用人和人协作中的在场、回应、等待和交付语法，让 Agent 的运行状态更容易被理解；这是一篇关于反馈、证据、关键介入和结果确认的 HCI 设计观察。",
      "primaryQuery": "AI Agent 交互设计",
      "relatedQueries": [
        "Agent 运行状态反馈",
        "Agent 结果确认",
        "Agent 失败重试设计",
        "人机协作 界面设计"
      ],
      "publishedAt": "2026-08-19",
      "wordCount": 12511,
      "snippet": "版本：v0.2（工作稿）。 这篇文章是一篇项目驱动的概念架构与设计研究，整理 ChatLab、Coding Agent Harness Study 与 CanonLoom 的设计经验，提出一套待验证的反馈架构，并报告后续实验协议；目前不报告用户实验数据或结果。 摘要 我做 ChatLab 时，先用未读、正在处理和已读位置回答几个很直接的问题：它还活着吗，我看到哪里，现在要不要回来？后来发现，状态提示还不够；用户还需要知道 Agent 为什么这样做、哪些结果有证据、哪些动作要批准，以及失败后能不能接着做。 所以这篇文"
    },
    "en": {
      "title": "Making an Agent a Collaborable Object: State, Feedback, and Result Confirmation",
      "seoTitle": "Agent Interface Design: State, Feedback, and Confirmation",
      "description": "An HCI design observation from ChatLab: borrowing presence, response, waiting, and delivery cues from human collaboration to make Agent states easier to read.",
      "primaryQuery": "AI agent UX design",
      "relatedQueries": [
        "agent status feedback design",
        "human-in-the-loop agent interface",
        "agent result confirmation",
        "agent failure recovery UX"
      ],
      "publishedAt": "2026-08-19",
      "wordCount": 4975,
      "snippet": "Version: 0.2 working paper . This is a project-driven conceptual architecture and design study. It organizes design experience from ChatLab, Coding Agent Harness Study, and CanonLoom, proposes a feedback architecture to be tested, and reports a follow-up exper"
    }
  },
  {
    "slug": "consulting/2026/12/how-to-revise-your-resume",
    "zhRoute": "/consulting/2026/12/how-to-revise-your-resume/",
    "enRoute": "/en/consulting/2026/12/how-to-revise-your-resume/",
    "linksTo": [
      "/writing/2026/12/ai-sixty-to-eighty/"
    ],
    "zh": {
      "title": "简历怎么改：看过三四千份简历后，从 HR 到面试官都在看什么",
      "seoTitle": "简历怎么改：看过三四千份简历后，从 HR 到面试官都在看什么",
      "description": "十年看过三四千份简历、帮同事和来访者改简历的综合整理：从 HR 和四类面试官的视角出发，拆解不同阶段该证明什么、项目怎么写结果，以及改简历的真实上限。",
      "primaryQuery": "简历怎么改",
      "relatedQueries": [
        "工程师简历怎么改",
        "HR和面试官看简历的区别",
        "不同阶段简历怎么写",
        "用AI改简历有什么问题"
      ],
      "publishedAt": "2026-12-13",
      "wordCount": 5691,
      "snippet": "本文根据我过去十年看简历、以及帮同事和来访者看简历的常见场景整理，不是某一次谈话的逐字稿。文中的项目和岗位场景均已抽象脱敏。 我前前后后看过的简历大概有三四千份，其中校园招聘就占了一两千份，校招确实看得更多一些。刚毕业一两年的时候我就在帮人改简历，算下来也有十年了，我觉得这还是件挺有意思的事。在公司里也经常有准备换岗位或者换公司的同事找我看简历，我一般跟他们说不用先自己大改一通，直接拿手头那版过来聊就行，看看哪儿有问题、哪儿是增量点、哪儿能讲得更好。 找我聊的人背景差别挺大的，有刚起步的新人，有没怎么当过面试官的工"
    },
    "en": {
      "title": "How to Revise Your Resume: What HR and Interviewers Actually Look For",
      "seoTitle": "How to Revise Your Resume: HR and Interviewer Views",
      "description": "Notes from a decade of reading three to four thousand resumes and reviewing them with colleagues and clients: what HR and four layers of interviewers look for, what each stage needs to prove, and where resume editing stops helping.",
      "primaryQuery": "how to revise your resume",
      "relatedQueries": [
        "how to revise a software engineer resume",
        "difference between HR and interviewer resume screening",
        "what to highlight on a resume at different career levels",
        "problems with using AI to rewrite a resume"
      ],
      "publishedAt": "2026-12-13",
      "wordCount": 3442,
      "snippet": "This piece draws on a decade of reading resumes and talking through them with colleagues and consulting clients, not a verbatim transcript of a single session. The project scenarios and job contexts have been abstracted and anonymized. I have read somewhere be"
    }
  },
  {
    "slug": "writing/2025/02/gifting-question-framework",
    "zhRoute": "/writing/2025/02/gifting-question-framework/",
    "enRoute": "/en/writing/2025/02/gifting-question-framework/",
    "linksTo": [
      "/consulting/2026/12/how-to-revise-your-resume/"
    ],
    "zh": {
      "title": "送礼不是选商品：一套理解关系的提问框架",
      "seoTitle": "送礼不是选商品：一套理解关系的提问框架",
      "description": "一份可直接使用的送礼操作指南：先确认人和场景，再从通用、定制、体验三类礼物里缩小选择。",
      "primaryQuery": "送礼怎样避免踩雷",
      "relatedQueries": [
        "根据人选礼物而不是商品",
        "送礼前如何确认对方真正需要什么",
        "怎样送一份有记忆点的定制礼物",
        "对方什么都不缺时送什么"
      ],
      "publishedAt": "2025-02-20",
      "wordCount": 1707,
      "snippet": "写在开始 盘点一下这些年送过的礼物，一年能送出去几十件。送多了慢慢发现，与其看见什么贵就买什么，不如先搞清楚对方喜欢什么、最近缺什么、这份礼物准备在什么场景送。 这篇是我自己踩坑踩出来的操作指南，就不推荐具体商品了。先记住三个原则： - 先看人，再看品类。 星座、生肖、喜欢的颜色、宠物、作品、城市、运动、职业和生活习惯，都是线索。 - 先确认需求，再制造惊喜。 衣服、彩妆、香水、数码这类个人偏好强的东西，最好先问；不要把\"猜错\"当作默契测试。 - 礼物分三类。 通用类解决日常送什么；定制类解决怎样送得有记忆；体验类"
    },
    "en": {
      "title": "Gifting Is Not About Picking a Product: A Question Framework for Understanding Relationships",
      "seoTitle": "Gift-Giving: A Question Framework for Relationships",
      "description": "A ready-to-use gifting guide: first confirm the person and the occasion, then narrow the choices across three categories — generic, custom, and experience.",
      "primaryQuery": "how to choose gifts that people actually want",
      "relatedQueries": [
        "personalized gift ideas for meaningful relationships",
        "when to ask before giving a gift",
        "experience gifts instead of physical items",
        "making custom gifts that feel personal"
      ],
      "publishedAt": "2025-02-20",
      "wordCount": 1155,
      "snippet": "Before We Start Taking stock of the gifts I've given over the years, I send out dozens in a single year. After giving so many, I gradually realized: gifting isn't about \"buying whatever looks expensive\" — it's about first figuring out what the other person lik"
    }
  },
  {
    "slug": "writing/2026/08/vless-reality-return-proxy-notes",
    "zhRoute": "/writing/2026/08/vless-reality-return-proxy-notes/",
    "enRoute": "/en/writing/2026/08/vless-reality-return-proxy-notes/",
    "linksTo": [
      "/writing/2026/08/seo-technical-system/"
    ],
    "zh": {
      "title": "从零搭建一个回国代理：VLESS + Reality 的踩坑记录",
      "seoTitle": "从零搭建一个回国代理：VLESS + Reality 的踩坑记录",
      "description": "从 SSH 临时直连，到要照顾手机和家人的使用体验，最后用 sing-box 收敛为一套可维护的回国网络方案。",
      "primaryQuery": "回国代理 搭建",
      "relatedQueries": [
        "VLESS Reality 教程",
        "sing-box 配置",
        "海外 访问 国内 网站"
      ],
      "publishedAt": "2026-08-14",
      "wordCount": 6304,
      "snippet": "场景：人在境外，偶尔需要访问仅对国内 IP 开放、或直连不稳定的服务。这是一次个人网络排障记录，不是通用教程。云厂商、当地法律与服务条款都有自己的边界；服务器地址、密钥、UUID 和订阅链接都不应出现在公开文章里。 这件事一开始没那么复杂：我只想临时打开一个国内网站。 后来才发现，网络方案很容易沿着一个熟悉的路径膨胀：先解决“我能不能用”，再解决“手机能不能用”，最后变成“家人能不能不用理解这些也能用”。回头看，真正花时间的是不断调整“使用者是谁”的假设，搭服务本身倒没费多少事。 先分清：这是“回国代理”，不是其他"
    },
    "en": {
      "title": "Building a Return-to-China Proxy from Scratch: VLESS + Reality Pitfall Notes",
      "seoTitle": "VLESS + Reality Return-to-China Proxy: Setup Notes",
      "description": "From a temporary SSH direct connection, to accommodating phones and family, and finally converging on sing-box as a maintainable return-to-China network setup.",
      "primaryQuery": "return to China proxy",
      "relatedQueries": [
        "VLESS Reality setup",
        "sing-box config",
        "access Chinese sites from abroad"
      ],
      "publishedAt": "2026-08-14",
      "wordCount": 3447,
      "snippet": "Scenario: you are overseas and occasionally need to access services that are only available to mainland China IPs, or whose direct connection is unstable. This is a personal network troubleshooting log, not a general-purpose tutorial. Cloud providers, local la"
    }
  },
  {
    "slug": "writing/2026/08/seo-technical-system",
    "zhRoute": "/writing/2026/08/seo-technical-system/",
    "enRoute": "/en/writing/2026/08/seo-technical-system/",
    "linksTo": [
      "/writing/2026/08/seo-indexing-recovery/",
      "/writing/2026/08/seo-to-geo-engineering/"
    ],
    "zh": {
      "title": "技术 SEO 底盘：URL、渲染、迁移与性能",
      "seoTitle": "技术 SEO 底盘：URL、渲染、迁移与性能",
      "description": "一篇内容如果有好几个能打开的地址，canonical、迁移和内链就会各说各话；页面合同先解决\"谁是这个页面\"。",
      "primaryQuery": "技术 SEO",
      "relatedQueries": [
        "canonical 标签",
        "网站迁移 SEO",
        "Core Web Vitals 优化",
        "SEO 渲染"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 2829,
      "snippet": "技术 SEO 的问题通常很具体：同一篇内容有带参数和不带参数的多个地址，canonical 指到了一个旧模板；迁移时只做了域名级跳转，旧文章没有对应的新页面；某个前端路由在浏览器里能打开，爬虫拿到的 HTML 却只有一个空壳。性能问题也常被简化成“加一个 preload 就好了”，但真正慢的可能是服务器、图片、长任务或第三方脚本。 我的做法是把这些问题收进页面合同，而不是逐个打标签。 页面合同 每种页面类型明确：主 URL、协议、主机名、大小写、尾斜杠、语言路径、canonical、robots、noindex、S"
    },
    "en": {
      "title": "The Technical SEO System: URLs, Rendering, Migrations, and Performance",
      "seoTitle": "Technical SEO: URLs, Rendering, Migrations, Performance",
      "description": "A page contract for identity, crawl boundaries, rendering, migrations, and Core Web Vitals.",
      "primaryQuery": "technical SEO checklist",
      "relatedQueries": [
        "canonical tags",
        "site migration SEO",
        "Core Web Vitals",
        "JavaScript rendering SEO"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 764,
      "snippet": "The failures were concrete: one piece of content had multiple URLs, canonical pointed to the wrong version, an old domain had incomplete mappings, and robots blocked paths that mattered. The server returned HTML, but not the same useful semantics to users and "
    }
  },
  {
    "slug": "writing/2026/08/seo-to-geo-engineering",
    "zhRoute": "/writing/2026/08/seo-to-geo-engineering/",
    "enRoute": "/en/writing/2026/08/seo-to-geo-engineering/",
    "linksTo": [
      "/writing/2026/08/seo-technical-system/",
      "/writing/2026/08/seo-experiments/"
    ],
    "zh": {
      "title": "SEO 到 GEO：从可发现页面到可复查的回答证据",
      "seoTitle": "SEO 到 GEO：从可发现页面到可复查的回答证据",
      "description": "被 AI 提到、被引用、引用内容真正支持答案，是三件不同的事；这里用一套证据状态机取代一个神秘的可见性分数。",
      "primaryQuery": "SEO 和 GEO 区别",
      "relatedQueries": [
        "GEO 优化",
        "AI 搜索优化",
        "AI 引用来源 评估"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 7756,
      "snippet": "GEO 很容易变成新的排名技巧：买一个可见性分数，跑几次问题，再根据分数改标题。对我来说更值得追的是几个朴素的问题：页面能不能被读到，事实有没有写清楚，回答里的引用是否真的支持这句话，用户能不能继续完成任务。 GEO 到底和 SEO 有什么不同 SEO 主要解决“页面能不能被发现、理解、展示和点击”；GEO 继续追问“页面被找到以后，能不能被正确选作来源、支持回答中的主张，并帮助用户完成下一步”。 两者共享同一块基础：页面可访问，正文对用户可见，定义和范围清楚，作者与来源可信，URL 和内链稳定，更新时间可判断。G"
    },
    "en": {
      "title": "SEO to GEO: From Discoverable Pages to Reviewable Answer Evidence",
      "seoTitle": "SEO to GEO: From Discoverable Pages to Answer Evidence",
      "description": "Connect SEO page engineering, AI-search observation, and claim–evidence evaluation into a replayable loop.",
      "primaryQuery": "SEO vs GEO",
      "relatedQueries": [
        "GEO optimization",
        "AI search visibility",
        "evaluating LLM citations"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 2481,
      "snippet": "GEO is easy to turn into a new ranking trick: buy a visibility score, run a few questions, and rewrite titles around the result. The more useful questions are simpler: can the page be read, are its facts clear, does the citation support the claim, and can the "
    }
  },
  {
    "slug": "writing/2026/08/seo-experiments",
    "zhRoute": "/writing/2026/08/seo-experiments/",
    "enRoute": "/en/writing/2026/08/seo-experiments/",
    "linksTo": [
      "/writing/2026/08/seo-indexing-recovery/",
      "/writing/2026/08/seo-technical-system/"
    ],
    "zh": {
      "title": "SEO 实验与异常排查：用时间线保护判断",
      "seoTitle": "SEO 实验与异常排查：用时间线保护判断",
      "description": "处理延迟、CUPED 和流量污染很容易被一起误读成\"算法更新\"；这里记录的是先冻结时间线、再谈显著性的排查协议。",
      "primaryQuery": "SEO 实验设计",
      "relatedQueries": [
        "SEO 流量异常排查",
        "CUPED",
        "搜索算法更新 误判"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 2257,
      "snippet": "一次推荐模块实验里，Web 点击当天就涨了，搜索曝光却没有变化。几天后，一个热点页面把实验组平均值推高，群里已经有人准备写“实验成功”。我们把分组、页面版本、抓取状态和历史流量放到同一条时间线上，才发现分流开始、搜索看到版本、用户行为变化根本不是同一个时刻。 先冻结协议 上线前固定实验单位、分流键、处理变量、主指标、保护性指标、前置协变量、最小观察窗口、污染排除、停止规则和回滚动作。页面版本、canonical、robots、Sitemap 更新时间、缓存和模板必须可追踪。先做 A/A 或样本比例检查，再看结果。 "
    },
    "en": {
      "title": "SEO Experiments and Incidents: Let the Timeline Protect Judgment",
      "seoTitle": "SEO Experiments and Incidents: Use the Timeline",
      "description": "A learning protocol for search delay, CUPED, page versions, and traffic incidents.",
      "primaryQuery": "SEO experiment design",
      "relatedQueries": [
        "SEO traffic anomaly",
        "CUPED variance reduction",
        "misreading algorithm updates"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 622,
      "snippet": "In one recommendation experiment, Web clicks rose the same day while search exposure had not redistributed. A hot page later lifted the experiment average. We checked assignment, versions, crawl state, and historical traffic and learned that assignment had sta"
    }
  },
  {
    "slug": "writing/2026/08/seo-indexing-recovery",
    "zhRoute": "/writing/2026/08/seo-indexing-recovery/",
    "enRoute": "/en/writing/2026/08/seo-indexing-recovery/",
    "linksTo": [
      "/writing/2026/08/seo-technical-system/"
    ],
    "zh": {
      "title": "提交、收录与流量恢复：把搜索运营做成可靠系统",
      "seoTitle": "提交、收录与流量恢复：把搜索运营做成可靠系统",
      "description": "提交成功、抓取成功、索引成功和排名回升是四件不同的事；把它们混成一句\"收录了\"，流量事故就没法排查。",
      "primaryQuery": "网站不被收录怎么办",
      "relatedQueries": [
        "Google 收录",
        "SEO 流量下降 排查",
        "抓取 索引 排名 区别"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 2560,
      "snippet": "提交接口很容易让人误以为事情已经完成。接口返回成功，只说明请求被接收；页面可能还没被抓取，抓取后也可能因为重复、质量或技术设置没有进入索引。流量突然下降时，先找算法更新也很诱人，但一次错误部署、一个 noindex，或者一批 canonical 改错，往往更值得先查。 一条可恢复的状态机 提交前规范化 URL、语言、参数和 canonical；用内容版本或 URL 哈希做幂等键；队列有租约、退避、限速和死信；发送成功不改变索引状态；巡检任务只负责观察，不假装替搜索系统做决定。Sitemap 是稳定的发现渠道，适用的"
    },
    "en": {
      "title": "Indexing, Submission, and Recovery: Reliable Search Operations",
      "seoTitle": "SEO Indexing, Submission, and Recovery",
      "description": "A recoverable URL state machine and an incident workflow for separating submission, crawling, indexing, and algorithm context.",
      "primaryQuery": "pages not indexed by Google",
      "relatedQueries": [
        "SEO traffic drop recovery",
        "crawling vs indexing vs ranking",
        "URL submission indexing"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 714,
      "snippet": "A successful submission creates a dangerous illusion: the task was sent, but the page may not be crawled; a crawl may not become an index record; a traffic decline may not be an algorithm update. A reliable system keeps these states separate. Normalize URL, lo"
    }
  },
  {
    "slug": "writing/2026/08/seo-search-fundamentals",
    "zhRoute": "/writing/2026/08/seo-search-fundamentals/",
    "enRoute": "/en/writing/2026/08/seo-search-fundamentals/",
    "linksTo": [
      "/writing/2026/08/seo-technical-system/"
    ],
    "zh": {
      "title": "SEO 搜索基础地图：从被发现到产生价值",
      "seoTitle": "SEO 搜索基础地图：从被发现到产生价值",
      "description": "很多人从标题和关键词开始学 SEO，这篇建议倒过来：先看一条从被发现到产生价值的完整链路，再动手写字。",
      "primaryQuery": "SEO 入门",
      "relatedQueries": [
        "SEO 是什么",
        "搜索引擎 抓取 索引",
        "SEO 基础知识"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 4088,
      "snippet": "刚开始做 SEO 的时候，很多人会从标题和关键词开始。这并没有错，只是经常开始得太早：页面可能根本没有被搜索引擎发现，或者被抓取了却因为 noindex 没进索引。标题写得再好，也解决不了这些问题。 我早期也把“页面能打开”当成“搜索链路已经成立”。后来把一条分享返回路径拆开，才发现访问、阅读、下载、首次打开和留存之间，每一步都可能丢失。SEO 不是一个按钮，而是一条需要被观测的系统。 先记住这条链 先把几个经常被混在一起的词分开。Sitemap 是一份“我希望你知道这些 URL”的清单，不是收录申请；robots"
    },
    "en": {
      "title": "The SEO Search Map: From Discovery to Value",
      "seoTitle": "The SEO Search Map: From Discovery to Value",
      "description": "A project-based introduction to discovery, crawling, indexing, clicks, and business conversion.",
      "primaryQuery": "SEO basics",
      "relatedQueries": [
        "how search engines work",
        "crawling and indexing",
        "SEO for beginners"
      ],
      "publishedAt": "2026-08-20",
      "wordCount": 1094,
      "snippet": "When I started working on SEO systems, I made the common mistake of treating “the page opens” as proof that the search path worked. Once we split a shared-content return path into visits, reading, downloads, first opens, and retention, every stage had a differ"
    }
  },
  {
    "slug": "writing/2026/09/what-ai-gateways-do",
    "zhRoute": "/writing/2026/09/what-ai-gateways-do/",
    "enRoute": "/en/writing/2026/09/what-ai-gateways-do/",
    "linksTo": [
      "/projects/2026/08/quota-router/"
    ],
    "zh": {
      "title": "AI Gateway 是什么：从后端调度到成本治理",
      "seoTitle": "AI Gateway 是什么：从后端调度到成本治理",
      "description": "AI Gateway（AI 网关）是什么？本文从多后端模型访问出发，解释模型资源调度、容量控制、故障切换、分布式状态、用量统计与成本治理。",
      "primaryQuery": "AI Gateway 是什么",
      "relatedQueries": [
        "AI 网关",
        "LLM 网关",
        "模型路由"
      ],
      "publishedAt": "2026-09-03",
      "wordCount": 12713,
      "snippet": "“这个模型挂了，换一个不就好了？” 在只有一个模型、一个凭证资源、一个调用方的时候，确实差不多就是这样。请求发出去，等响应回来；失败了，客户端再试一次。系统简单，问题也简单。 但一旦模型和资源变多，这句话就不够用了。 请求应该发给哪个 deployment？一个凭证资源被限流之后，能不能换另一个候选资源？备用模型是否支持原请求里的工具调用和上下文长度？响应已经开始流式输出以后，还能不能再发一次？如果上游已经执行了请求，只是响应在路上超时了，重试会不会把动作执行两遍？ 这些问题叠在一起，AI Gateway（AI 网"
    },
    "en": {
      "title": "What Is an AI Gateway? From Backend Scheduling to Cost Governance",
      "seoTitle": "What Is an AI Gateway? Scheduling and Cost Governance",
      "description": "What is an AI Gateway? This article explains model routing, capacity controls, failure switching, distributed state, usage accounting, and cost governance across multiple model backends.",
      "primaryQuery": "what is an AI gateway",
      "relatedQueries": [
        "LLM gateway",
        "model routing",
        "AI gateway rate limits"
      ],
      "publishedAt": "2026-09-03",
      "wordCount": 5845,
      "snippet": "“The model is down. Why not just switch to another one?” When there is only one model, one credential resource, and one caller, that is more or less the right answer. Send the request, wait for the response, and let the client try again if it fails. The system"
    }
  },
  {
    "slug": "writing/2026/10/blog-rag-retrieval-experiment",
    "zhRoute": "/writing/2026/10/blog-rag-retrieval-experiment/",
    "enRoute": "/en/writing/2026/10/blog-rag-retrieval-experiment/",
    "linksTo": [
      "/projects/2026/08/astro-fourfold/"
    ],
    "zh": {
      "title": "给博客加一个站内 AI 助手：有限资源下怎么选检索方案",
      "seoTitle": "给博客加一个站内 AI 助手：有限资源下怎么选检索方案",
      "description": "用同一批站内问题比较静态关键词、向量与混合召回，再结合质量、部署成本和零预算约束决定当前方案。",
      "primaryQuery": "博客 AI 助手",
      "relatedQueries": [
        "RAG 检索方案",
        "向量检索 关键词检索 对比",
        "混合检索",
        "个人网站 AI 问答"
      ],
      "publishedAt": "2026-10-11",
      "wordCount": 16944,
      "snippet": "这个博客积累了不少文章，但内容在站里，不等于读者容易用起来。之前有朋友把站点内容整理给模型，再和它对话，能从一堆文章里问出东西。这种用法有个前提：有人愿意先把网站抓下来、整理，再接到模型上。普通读者来博客时未必会做这一步。站点能不能自己提供一个入口，让人直接问“这里写过什么”，而不是先学会怎么搜索？ 因此，站点增加了面向全站内容的 AI 助手：只回答站内文章能支持的问题，并附上来源链接。站内搜索帮助读者找到具体内容；助手还要处理读者不熟悉文章标题、只知道自己遇到什么问题的情况，把几篇相关文章组织成一个回答。它和搜索"
    },
    "en": {
      "title": "Adding an AI assistant to a blog: choosing retrieval under resource constraints",
      "seoTitle": "Adding an AI Assistant to a Blog: Choosing RAG Retrieval",
      "description": "Compare static keywords, vectors, and hybrid retrieval on the same site questions, then weigh quality, deployment costs, and a zero budget.",
      "primaryQuery": "AI assistant for a blog",
      "relatedQueries": [
        "RAG retrieval comparison",
        "vector vs keyword search",
        "hybrid search RAG"
      ],
      "publishedAt": "2026-10-11",
      "wordCount": 7012,
      "snippet": "This blog has accumulated quite a few articles. Having them on the site does not necessarily make them easy to use. A friend once collected the content, organized it for a model, and asked it questions. That made information scattered across many articles easi"
    }
  },
  {
    "slug": "writing/2026/10/comment-101",
    "zhRoute": "/writing/2026/10/comment-101/",
    "enRoute": "/en/writing/2026/10/comment-101/",
    "linksTo": [
      "/writing/2026/10/comment-101-metrics/",
      "/writing/2026/10/comment-101-governance/"
    ],
    "zh": {
      "title": "评论101（1）：专栏导读",
      "seoTitle": "评论101（1）：专栏导读",
      "description": "评论101专栏导读：说明五篇文章的阅读顺序，以及指标、产品、治理和技术如何组成一套评论系统。",
      "primaryQuery": "评论系统设计",
      "relatedQueries": [
        "评论功能 产品设计",
        "评论区 运营",
        "评论系统 架构"
      ],
      "publishedAt": "2026-10-29",
      "wordCount": 1412,
      "snippet": "最近在改博客评论系统时，我想起过去做过的文章、视频、社区、地图、电商和生活服务业务。评论看起来只是内容下面的一层互动，实际会同时承担表达、讨论、经验记录、决策辅助和数据供给。 这组文章围绕四个问题展开： 该度量什么、产品要承载什么、声音如何被排序和治理、数据如何进入工程与算法链路 。贯穿全文的是一条餐饮 POI 评论：有人记录带孩子用餐时的排队和设施情况，后来另一位用户搜索“周末带娃、少排队”。本篇先给出全局地图，后四篇分别展开指标、产品、治理和工程算法；可以顺着读，也可以按问题跳读。 <figure class="
    },
    "en": {
      "title": "Comment Systems 101 (1): A Guide to the Series",
      "seoTitle": "Comment Systems 101 (1): A Guide to the Series",
      "description": "A guide to five articles on comment systems, and how metrics, product design, governance, and technology fit together.",
      "primaryQuery": "comment system design",
      "relatedQueries": [
        "designing a comments feature",
        "comment section product design"
      ],
      "publishedAt": "2026-10-29",
      "wordCount": 552,
      "snippet": "While revising the comment system on my blog, I found myself thinking about work I had done across publishing, video, communities, maps, e-commerce, and local services. A comment may look like a small interaction layer beneath a piece of content. In practice, "
    }
  },
  {
    "slug": "writing/2026/10/comment-101-metrics",
    "zhRoute": "/writing/2026/10/comment-101-metrics/",
    "enRoute": "/en/writing/2026/10/comment-101-metrics/",
    "linksTo": [
      "/writing/2026/10/comment-101/",
      "/writing/2026/10/comment-101-architecture/"
    ],
    "zh": {
      "title": "评论101（2）：指标、北极星与实验",
      "seoTitle": "评论101（2）：指标、北极星与实验",
      "description": "评论系统该度量什么？从北极星、指标树、LTV 到实验，讨论互动信号如何验证为真实用户价值。",
      "primaryQuery": "评论系统指标怎么设计",
      "relatedQueries": [
        "评论系统数据度量",
        "评论系统北极星指标"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 8791,
      "snippet": "评论数、点赞数和停留时长都能说明用户做了什么，却不一定说明用户完成了任务。先定义评论要帮用户做什么，再选北极星、拆指标树，并验证短期信号是否对应长期结果。 TL;DR 北极星描述用户任务结果；互动数和停留时长用于诊断过程。指标树同时观察决策价值、LTV、内容质量、社区健康与治理成本，实验则检验代理指标能否代表长期结果。按需跳读： 北极星与指标树 2-先定义北极星再按消费任务校准 · 曝光与停留 4-从曝光停留到实验评估 · 评论实验 5-实验要验证代理指标而不是堆方法名 。 贯穿案例：一条餐饮 POI 评论 假设有"
    },
    "en": {
      "title": "Comment Systems 101 (2): Metrics, North Stars, and Experiments",
      "seoTitle": "Comment Systems 101 (2): Metrics and Experiments",
      "description": "What should a comment system measure? From a North Star and metric tree to LTV and experiments, this article asks whether engagement signals translate into user value.",
      "primaryQuery": "data metrics for comment systems",
      "relatedQueries": [
        "comment system metrics",
        "metrics tree for comment systems"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 3814,
      "snippet": "Comment counts, likes, and time spent tell us what people did. They do not necessarily tell us whether people accomplished anything. Start by defining the task comments should help with. Then choose a North Star, break it into a metric tree, and test whether s"
    }
  },
  {
    "slug": "writing/2026/10/comment-101-governance",
    "zhRoute": "/writing/2026/10/comment-101-governance/",
    "enRoute": "/en/writing/2026/10/comment-101-governance/",
    "linksTo": [
      "/writing/2026/10/comment-101/",
      "/writing/2026/10/comment-101-architecture/"
    ],
    "zh": {
      "title": "评论101（4）：排序、审核与评论治理",
      "seoTitle": "评论101（4）：排序、审核与评论治理",
      "description": "评论如何获得可见性、接受审核、处理风控与申诉，并在编辑、删除和纠错后更新下游。",
      "primaryQuery": "评论审核",
      "relatedQueries": [
        "评论排序算法",
        "内容审核 申诉",
        "评论风控"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 12547,
      "snippet": "评论区同时决定哪些声音能被看见、哪些内容可以留下。排序和审核不是两套互不相干的功能：审核状态决定是否有展示资格，排序则分配有限的注意力。沿用系列中的餐饮 POI 评论，这一篇看它如何进入排序、接受举报与复核，以及过期或纠错后如何从下游撤回。 1. 评论呈现、排序与回复 评论排序首先要分开两个轴： 可见性 是评论能否被看到，可用性是看到之后能否帮助用户完成任务。一个评论质量分容易把“排得靠前”误当成“信息有用”，因此两轴应分别度量，再检查高可用评论是否获得匹配的可见机会。 | | 高可用性 | 低可用性 | | --"
    },
    "en": {
      "title": "Comment Systems 101 (4): Ranking, Moderation, and Governance",
      "seoTitle": "Comment Systems 101 (4): Ranking, Moderation, and Governance",
      "description": "How comments gain visibility, enter moderation, face abuse controls and appeals, and propagate through downstream systems after edits, removals, or corrections.",
      "primaryQuery": "comment moderation",
      "relatedQueries": [
        "comment ranking algorithm",
        "content moderation appeals",
        "comment spam control"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 5305,
      "snippet": "A comment section determines both which voices are seen and which content remains. Ranking and moderation are connected: moderation status determines eligibility to appear, while ranking allocates limited attention. The restaurant place listing point of intere"
    }
  },
  {
    "slug": "writing/2026/10/comment-101-architecture",
    "zhRoute": "/writing/2026/10/comment-101-architecture/",
    "enRoute": "/en/writing/2026/10/comment-101-architecture/",
    "linksTo": [
      "/writing/2026/10/comment-101-metrics/",
      "/writing/2026/10/comment-101-governance/"
    ],
    "zh": {
      "title": "评论101（5）：数据模型、清洗与算法接入",
      "seoTitle": "评论101（5）：数据模型、清洗与算法接入",
      "description": "从评论领域模型、审核生命周期和数据清洗，到推荐、搜索、AI 搜索与 GEO，梳理评论数据的工程链路。",
      "primaryQuery": "评论系统 数据模型",
      "relatedQueries": [
        "评论系统 架构设计",
        "评论数据清洗",
        "评论 推荐 搜索"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 15961,
      "snippet": "评论既是用户可见的内容，也是不断变化的数据对象。以系列中的餐饮 POI 为例，系统要能把一条具体经验和地点、体验时间、作者及曝光上下文关联起来；算法再区分消费兴趣、表达行为与内容证据，不能把互动计数直接当作偏好。 1. 评论模型先分清对象、关系和当前状态 不同业务的评论长得不一样，底层模型不必跟着每个业务复制一套。工程先要说清三件事：评论附着在哪个对象上，谁和哪些对象发生了互动关系，以及系统以哪份状态为准。一个餐饮 POI 的现场评价要关联稳定的 place_id 、作者和体验时间；视频下面的回复要关联视频与被回复"
    },
    "en": {
      "title": "Comment Systems 101 (5): Data Models, Cleaning, and Algorithms",
      "seoTitle": "Comment Systems 101 (5): Data Models and Algorithms",
      "description": "From comment-domain models, moderation lifecycles, and data cleaning to recommendations, search, AI search, and GEO, this article follows the engineering path of comment data.",
      "primaryQuery": "comment system data model",
      "relatedQueries": [
        "comment system architecture",
        "comment data cleaning",
        "comments in search and recommendations"
      ],
      "publishedAt": "2026-10-30",
      "wordCount": 6734,
      "snippet": "A comment is both user-facing content and a data object that keeps changing. Consider the restaurant place listing point of interest, or POI in this series. The system needs to connect a specific experience to a place, time, author, and exposure context. Algor"
    }
  },
  {
    "slug": "writing/2026/11/grok-bot-dispatch-and-autonomy",
    "zhRoute": "/writing/2026/11/grok-bot-dispatch-and-autonomy/",
    "enRoute": "/en/writing/2026/11/grok-bot-dispatch-and-autonomy/",
    "linksTo": [
      "/research/2026/08/agent-interface-feedback-architecture/"
    ],
    "zh": {
      "title": "Grok Bot 调度 Agent 团队：从长任务到多任务自循环",
      "seoTitle": "Grok Bot 调度 Agent 团队：从长任务到多任务自循环",
      "description": "从 OpenMausBot 的单项工作流到 30 个有依赖的任务，讨论 Grok Bot 如何调度外部 Harness，并用持久状态、并发控制和交付验收推动多任务自循环。",
      "primaryQuery": "多 Agent 调度",
      "relatedQueries": [
        "Agent 团队协作",
        "Grok Bot",
        "Agent 多任务 自循环",
        "Agent 并发控制"
      ],
      "publishedAt": "2026-11-05",
      "wordCount": 18737,
      "snippet": "我实际用下来：OpenMausBot 的定时任务适合固定工作，单项工作流也能调度得不错；难点出现在长期多任务队列。比如同时有 30 个 task：A 的结果先等人决策，B 等 A 的决定，C、D 可以并行，其他任务还要根据反馈重排。调度器此时要维护并发上限、优先级、依赖顺序和决策时点。OpenMausBot 把模型和执行环境接起来；持续调度这批跨依赖任务，需要队列管理和目标状态层继续补齐。 我想把一个目标交给机器人，只在关键处补信息或修正方向。它需要理解我要的结果，判断该找谁、拆成几步、怎样验收；一段完成后，下一段"
    },
    "en": {
      "title": "How Grok Bot Coordinates an Agent Team: From Long Tasks to Multi-Task Loops",
      "seoTitle": "How Grok Bot Coordinates an Agent Team",
      "description": "From OpenMausBot’s single workflows to a queue of 30 dependent tasks: how Grok Bot can coordinate external harnesses, persistent state, parallel work, and delivery checks.",
      "primaryQuery": "multi-agent orchestration",
      "relatedQueries": [
        "agent team coordination",
        "Grok Bot",
        "autonomous agent task loop"
      ],
      "publishedAt": "2026-11-05",
      "wordCount": 7419,
      "snippet": "In my actual use, OpenMausBot’s scheduled jobs work well for fixed routines, and it can coordinate an individual workflow. The difficulty starts with a long queue. Imagine 30 open tasks: A is waiting for a human decision, B depends on A, C and D can proceed in"
    }
  },
  {
    "slug": "writing/2026/12/ai-sixty-to-eighty",
    "zhRoute": "/writing/2026/12/ai-sixty-to-eighty/",
    "enRoute": "/en/writing/2026/12/ai-sixty-to-eighty/",
    "linksTo": [
      "/consulting/2026/12/how-to-revise-your-resume/"
    ],
    "zh": {
      "title": "AI 能把事情做到 60 分，剩下的 20 分从哪来",
      "seoTitle": "AI 时代的核心竞争力：60 分人人都有，80 分靠行业理解",
      "description": "AI 时代的核心竞争力在哪？AI 能把普通人带到\"伪专家\"的水平，但真实生产还要靠实践积累。具备行业、领域和组织架构深度理解的人，才能在供需关系、商业模式、组织人效和信息架构设计上把 AI 用好。",
      "primaryQuery": "AI 时代核心竞争力",
      "relatedQueries": [
        "用 AI 之后能力没有提升",
        "人人都用 AI 之后差距在哪里",
        "AI 时代行业经验还重要吗",
        "AI 时代如何提升判断力"
      ],
      "publishedAt": "2026-12-02",
      "wordCount": 4243,
      "snippet": "最近三个月，我几乎每天都在用 AI 写代码、搭工作流、推进各种事情。实现确实快了很多：以前要想很久的功能，几种设计方案怎么组合、几个节点怎么串起来，现在跟 AI 来回几轮就能落地；有些架构细节，以前我自己做不了，现在也能靠 AI 补上。 复盘下来，我的看法是：AI 能把一个普通人带到\"伪专家\"的水平，看起来什么都懂，方案也像模像样，但真实的生产依然需要真正的实践积累。具备行业深度理解、领域理解、组织架构理解的人，才能更好地发挥 AI 的效用，尤其是在供需关系、商业模式、组织人效和信息架构设计这些地方。 AI 能把普"
    },
    "en": {
      "title": "AI Gets Things to 60 out of 100. Where Do the Last 20 Points Come From?",
      "seoTitle": "Human Edge in the AI Era: AI Gets You 60, Expertise Gets 80",
      "description": "Once everyone uses AI to hit 60/100, real edge comes from industry, domain, and org depth—supply-demand, business models, efficiency, and info architecture.",
      "primaryQuery": "human edge in the AI era",
      "relatedQueries": [
        "using AI but not getting better",
        "what sets people apart when everyone uses AI",
        "does domain expertise still matter with AI",
        "how to improve judgment in the AI era"
      ],
      "publishedAt": "2026-12-02",
      "wordCount": 2501,
      "snippet": "For the past three months I have used AI almost every day: writing code, building workflows, pushing all kinds of things forward. I really can build things much faster. Features that used to take me a long time to think through, like how to combine several des"
    }
  }
];

export const STAGING_REGRESSION_FIXTURES: StagingRegressionFixturePair[] = [
  {
    slug: "staging-pr/hreflang-missing-en",
    zhRoute: "/staging-pr/hreflang-missing-en/",
    enRoute: "/en/staging-pr/hreflang-missing-en/",
    linksTo: ["/projects/2026/08/astro-fourfold/"],
    isFixture: true,
    fixtureKind: "missing-reciprocal-en-hreflang",
    fixtureLabel: "[Staging PR Fixture] Missing reciprocal zh-CN/en hreflang link",
    zh: {
      title: "[Staging PR] Fourfold 双语路由回归预览",
      seoTitle: "[Staging PR] Fourfold 双语路由回归预览",
      description: "模拟 Staging PR 预览页：中文页正确声明了 en 备选链接，但英文页模板漏掉了 zh-CN 回指。",
      primaryQuery: "Astro 四重奏 双语 hreflang 检查",
      relatedQueries: ["bilingual hreflang return link"],
      publishedAt: "2026-12-16",
      wordCount: 420,
      snippet: "模拟发布前预检：验证 zh-CN 页面与 en 页面的双向 hreflang 链接是否对称。",
    },
    en: {
      title: "[Staging PR] Fourfold Bilingual Route Preview",
      seoTitle: "[Staging PR] Fourfold Bilingual Route Preview",
      description: "Simulated staging PR fixture where the EN layout omitted the reciprocal zh-CN hreflang alternate tag.",
      primaryQuery: "astro fourfold bilingual hreflang check",
      relatedQueries: ["missing reciprocal hreflang"],
      publishedAt: "2026-12-16",
      wordCount: 185,
      snippet: "Simulated pre-merge PR check: this EN page intentionally omits hreflang=zh-CN so Site Audit flags HREFLANG_NOT_BIDIRECTIONAL.",
    },
  },
  {
    slug: "staging-pr/title-truncation-68col",
    zhRoute: "/staging-pr/title-truncation-68col/",
    enRoute: "/en/staging-pr/title-truncation-68col/",
    linksTo: ["/writing/2026/08/seo-technical-system/"],
    isFixture: true,
    fixtureKind: "title-truncation-68col",
    fixtureLabel: "[Staging PR Fixture] 68-column SEO title truncation",
    zh: {
      title: "[Staging PR] 标题截断边界测试页",
      seoTitle: "[Staging PR] 标题截断边界测试页",
      description: "模拟 Staging PR 中英文标题超长对比：中文页标题合规，英文页标题恰好为 68 视觉列触发截断门禁。",
      primaryQuery: "SEO title 长度 截断 检查",
      relatedQueries: ["seoTitle 60 column budget"],
      publishedAt: "2026-12-16",
      wordCount: 380,
      snippet: "中文页保持 36 列预算以内，对照英文 Staging PR 路由的 68 列超限标题。",
    },
    en: {
      title: "Astro Fourfold Static Blog Deployment & Complete SEO Setup Guide",
      // Exactly 68 visual columns (68 ASCII chars) -> caught by 60-col budget!
      seoTitle: "Staging PR: Astro Fourfold Static Blog Deployment & SEO Guide (2026)",
      description: "Simulated staging PR fixture testing the 60-column visual width title budget with an exact 68-column title.",
      primaryQuery: "astro fourfold seo title truncation test",
      relatedQueries: ["60 column title width check"],
      publishedAt: "2026-12-16",
      wordCount: 210,
      snippet: "Simulated pre-merge PR check: seoTitle is 68 ASCII columns (> 60-column SERP budget) while h1 stays clean.",
    },
  },
];

export const LIYUK_MIGRATIONS_CSV = [
  "old_url,new_url,action,reason,canonical_target,owner,test_case,rollback_note",
  "/blog/astro-fourfold,/projects/2026/08/astro-fourfold/,redirect_301,Moved starter docs to /projects/,/projects/2026/08/astro-fourfold/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/quota-router,/projects/2026/08/quota-router/,redirect_301,Moved tool entry to /projects/,/projects/2026/08/quota-router/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/comment-101,/writing/2026/10/comment-101/,redirect_301,Normalized series path,/writing/2026/10/comment-101/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/vless-reality,/writing/2026/08/vless-reality-return-proxy-notes/,redirect_301,Normalized dated writing slug,/writing/2026/08/vless-reality-return-proxy-notes/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/gifting,/writing/2025/02/gifting-question-framework/,redirect_301,Normalized dated writing slug,/writing/2025/02/gifting-question-framework/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/technical-seo,/writing/2026/08/seo-technical-system/,redirect_301,Normalized dated writing slug,/writing/2026/08/seo-technical-system/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/seo-to-geo,/writing/2026/08/seo-to-geo-engineering/,redirect_301,Normalized dated writing slug,/writing/2026/08/seo-to-geo-engineering/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/ai-60-to-80,/writing/2026/12/ai-sixty-to-eighty/,redirect_301,Normalized dated writing slug,/writing/2026/12/ai-sixty-to-eighty/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/openbars,/projects/2026/11/openbars/,redirect_301,Moved project page,/projects/2026/11/openbars/,liyuk,curl -I 301 -> 200,Restore legacy alias",
  "/blog/legacy-rss-v1,,gone_410,Retired pre-Astro RSS endpoint,,liyuk,curl -I returns 410,Re-enable static redirect",
  // Deliberate Regression Fixture 3a: Redirect loop in migrations.csv!
  "/blog/rag-assistant,/writing/2026/10/rag-experiment-old,redirect_301,[Staging PR Fixture] Redirect loop hop 1,/writing/2026/10/rag-experiment-old,liyuk,Loop detected by audit,Point directly to /writing/2026/10/blog-rag-retrieval-experiment/",
  "/writing/2026/10/rag-experiment-old,/blog/rag-assistant,redirect_301,[Staging PR Fixture] Redirect loop hop 2,/blog/rag-assistant,liyuk,Loop detected by audit,Point directly to /writing/2026/10/blog-rag-retrieval-experiment/",
  // Deliberate 2-hop chain
  "/v1/quota-router,/blog/quota-router,redirect_301,Leftover v1 alias chained via /blog/,/blog/quota-router,liyuk,Pending chain flatten,Flatten directly to /projects/2026/08/quota-router/",
  // Canonical conflict
  "/v1/seo-experiments,/writing/2026/08/seo-experiments/,redirect_301,Experiments route move,/writing/2026/08/seo-technical-system/,liyuk,Canonical mismatch caught,Fix canonical_target to /writing/2026/08/seo-experiments/",
].join("\n");

export const LIYUK_LLMS_TXT = [
  "# liyuk.com — Selected Bilingual Engineering & Research Index",
  "",
  "## Projects & Core Guides",
  "- [Astro Fourfold](https://liyuk.com/en/projects/2026/08/astro-fourfold/)",
  "- [DSH Quota Router](https://liyuk.com/en/projects/2026/08/quota-router/)",
  "- [Blog RAG Retrieval Experiment](https://liyuk.com/en/writing/2026/10/blog-rag-retrieval-experiment/)",
  "- [SEO to GEO Engineering](https://liyuk.com/en/writing/2026/08/seo-to-geo-engineering/)",
  "- [Technical SEO System](/writing/2026/08/seo-technical-system/)",
  "- [AI 时代的核心竞争力](/writing/2026/12/ai-sixty-to-eighty/)",
  "",
  "## Hygiene Mismatches Caught by Validator",
  "- [Comment 101 (missing trailing slash)](https://liyuk.com/en/writing/2026/10/comment-101)",
  "- [Retired Draft Index (missing in dist)](https://liyuk.com/en/writing/2026/08/retired-legacy-notes/)",
  "",
].join("\n");
