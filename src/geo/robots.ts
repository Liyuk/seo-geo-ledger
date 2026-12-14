import type {
  CrawlerCategory,
  CoverageState,
  GeoCrawlerRuleResult,
} from '../shared/types.ts';

export interface RobotsRule {
  directive: 'allow' | 'disallow';
  pattern: string;
}

export interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

export const STANDARD_AI_AND_SEARCH_CRAWLERS: readonly {
  userAgent: string;
  category: CrawlerCategory;
  purpose: string;
}[] = [
  { userAgent: 'Googlebot', category: 'search', purpose: 'Google Search & AI Overviews / AI Mode eligibility' },
  { userAgent: 'Google-Extended', category: 'training', purpose: 'Google Gemini/Vertex training & grounding opt-out control' },
  { userAgent: 'OAI-SearchBot', category: 'search', purpose: 'ChatGPT Search discovery and citation indexing' },
  { userAgent: 'GPTBot', category: 'training', purpose: 'OpenAI foundation model training crawler' },
  { userAgent: 'ChatGPT-User', category: 'user-triggered', purpose: 'User-initiated browsing fetch inside ChatGPT' },
  { userAgent: 'PerplexityBot', category: 'search', purpose: 'Perplexity search index & citation discovery' },
  { userAgent: 'Perplexity-User', category: 'user-triggered', purpose: 'User-triggered Perplexity page fetch' },
  { userAgent: 'Claude-SearchBot', category: 'search', purpose: 'Claude search relevance & citation indexing' },
  { userAgent: 'ClaudeBot', category: 'training', purpose: 'Anthropic general / model training crawler' },
  { userAgent: 'Claude-User', category: 'user-triggered', purpose: 'User-triggered fetch inside Claude' },
] as const;

export function parseRobotsTxt(raw: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let currentAgents: string[] = [];
  let currentRules: RobotsRule[] = [];
  let sawRuleInCurrentGroup = false;

  const flush = () => {
    if (currentAgents.length > 0) {
      groups.push({ agents: currentAgents, rules: currentRules });
    }
    currentAgents = [];
    currentRules = [];
    sawRuleInCurrentGroup = false;
  };

  for (const rawLine of raw.split(/\r?\n/u)) {
    const noComment = rawLine.replace(/#.*$/u, '').trim();
    if (!noComment) continue;
    const colon = noComment.indexOf(':');
    if (colon === -1) continue;
    const field = noComment.slice(0, colon).trim().toLowerCase();
    const value = noComment.slice(colon + 1).trim();

    if (field === 'user-agent') {
      if (sawRuleInCurrentGroup) flush();
      if (value) currentAgents.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      if (currentAgents.length === 0) continue;
      sawRuleInCurrentGroup = true;
      currentRules.push({ directive: field, pattern: value });
    }
  }
  flush();
  return groups;
}

function robotsPatternToRegex(pattern: string): RegExp {
  const endAnchored = pattern.endsWith('$');
  const body = endAnchored ? pattern.slice(0, -1) : pattern;
  const escaped = body
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/gu, '\\$&'))
    .join('.*');
  return new RegExp(`^${escaped}${endAnchored ? '$' : ''}`, 'u');
}

function normalizePathInput(pathOrUrl: string): string {
  if (/^https?:\/\//iu.test(pathOrUrl)) {
    const parsed = new URL(pathOrUrl);
    return `${parsed.pathname}${parsed.search}`;
  }
  return pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
}

export function evaluateRobotsForAgent(
  groups: RobotsGroup[],
  userAgent: string,
  pathOrUrl: string,
): { allowed: boolean; matchedRule: string; coverageState: CoverageState } {
  const targetPath = normalizePathInput(pathOrUrl);
  const agentLower = userAgent.toLowerCase();

  // RFC 9309: match explicit user-agent groups first (longest matching product token), else `*`.
  const matchingGroups = groups.filter((g) =>
    g.agents.some((a) => a !== '*' && agentLower.includes(a)),
  );
  const effectiveGroups =
    matchingGroups.length > 0
      ? matchingGroups
      : groups.filter((g) => g.agents.includes('*'));

  if (effectiveGroups.length === 0) {
    return { allowed: true, matchedRule: 'no-matching-group (default allow)', coverageState: 'Checked' };
  }

  let bestRule: RobotsRule | null = null;
  let bestLen = -1;

  for (const group of effectiveGroups) {
    for (const rule of group.rules) {
      // Empty Disallow in RFC 9309 means "allow everything" (ignore as disallow pattern).
      if (rule.directive === 'disallow' && rule.pattern === '') continue;
      if (rule.directive === 'allow' && rule.pattern === '') continue;
      const re = robotsPatternToRegex(rule.pattern);
      if (!re.test(targetPath)) continue;
      const specLen = rule.pattern.length;
      if (
        specLen > bestLen ||
        (specLen === bestLen && rule.directive === 'allow' && bestRule?.directive === 'disallow')
      ) {
        bestLen = specLen;
        bestRule = rule;
      }
    }
  }

  if (!bestRule) {
    return { allowed: true, matchedRule: 'default allow (no disallow rule matched)', coverageState: 'Checked' };
  }

  const allowed = bestRule.directive === 'allow';
  return {
    allowed,
    matchedRule: `${bestRule.directive === 'allow' ? 'Allow' : 'Disallow'}: ${bestRule.pattern}`,
    coverageState: allowed ? 'Checked' : 'Excluded',
  };
}

export function auditRobotsPolicies(
  robotsTxt: string,
  targetPath = '/',
  crawlers = STANDARD_AI_AND_SEARCH_CRAWLERS,
): GeoCrawlerRuleResult[] {
  const groups = parseRobotsTxt(robotsTxt);
  return crawlers.map((crawler) => {
    const res = evaluateRobotsForAgent(groups, crawler.userAgent, targetPath);
    return {
      userAgent: crawler.userAgent,
      category: crawler.category,
      path: normalizePathInput(targetPath),
      allowed: res.allowed,
      matchedRule: res.matchedRule,
      coverageState: res.coverageState,
      verificationNote:
        'Policy smoke check only (RFC 9309 robots.txt); UA headers are spoofable and do not replace CDN/WAF IP verification.',
    };
  });
}

export function engineToSearchBot(engine: string): string {
  const lower = engine.toLowerCase();
  if (lower.includes('chatgpt') || lower.includes('openai')) return 'OAI-SearchBot';
  if (lower.includes('perplexity')) return 'PerplexityBot';
  if (lower.includes('claude') || lower.includes('anthropic')) return 'Claude-SearchBot';
  return 'Googlebot';
}
