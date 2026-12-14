import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeBotLogs,
  auditRobotsPolicies,
  ByokOpenAiCompatibleAdapter,
  evaluateGeoLedger,
  evaluateRobotsForAgent,
  parseAccessLogJsonl,
  parseRobotsTxt,
  runFixedConditionProbe,
} from '../src/geo/index.ts';
import type { GeoObservationInput, GeoSourcePageRecord } from '../src/shared/types.ts';

test('RFC 9309 robots.txt distinguishes search, training, and user-triggered AI bots', () => {
  const robots = `
User-agent: Googlebot
Allow: /docs/

User-agent: Google-Extended
Disallow: /

User-agent: OAI-SearchBot
Allow: /docs/
Disallow: /private/

User-agent: GPTBot
Disallow: /

User-agent: Claude-SearchBot
Allow: /docs/
Disallow: /enterprise/

User-agent: ClaudeBot
Disallow: /
`;
  const groups = parseRobotsTxt(robots);
  assert.equal(evaluateRobotsForAgent(groups, 'OAI-SearchBot', '/docs/api/').allowed, true);
  assert.equal(evaluateRobotsForAgent(groups, 'GPTBot', '/docs/api/').allowed, false);
  assert.equal(evaluateRobotsForAgent(groups, 'Claude-SearchBot', '/enterprise/sla/').allowed, false);
  assert.equal(evaluateRobotsForAgent(groups, 'Claude-SearchBot', '/docs/api/').allowed, true);

  const policyAudit = auditRobotsPolicies(robots, '/docs/api/');
  assert.equal(policyAudit.length, 10);
  const gptBot = policyAudit.find((r) => r.userAgent === 'GPTBot');
  assert.equal(gptBot?.category, 'training');
  assert.equal(gptBot?.coverageState, 'Excluded');
  assert.match(gptBot?.verificationNote ?? '', /IP verification/);
});

test('Audit Integrity Guard prevents Blocked, Excluded, and Unknown from coercing to Pass', () => {
  const pages: Record<string, GeoSourcePageRecord> = {
    '/docs/guide/': {
      url: '/docs/guide/',
      versionSha: 'sha-v2',
      lastUpdated: '2026-12-10',
      passages: ['Use strict HMAC-SHA256 verification within 300 seconds.'],
    },
    '/enterprise/pricing/': {
      url: '/enterprise/pricing/',
      versionSha: 'sha-p1',
      lastUpdated: '2026-12-01',
      passages: ['Dedicated VPC offers 99.99% SLA.'],
    },
  };

  const robots = `
User-agent: Claude-SearchBot
Disallow: /enterprise/
`;

  const inputs: GeoObservationInput[] = [
    // Valid supported
    {
      prompt_id: 'P1',
      prompt_text: 'How to verify webhook?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 1,
      run_at: '2026-12-12T10:00:00Z',
      target_url: '/docs/guide/',
      page_version_sha: 'sha-v2',
      brand_mentioned: true,
      citation_url: 'https://example.com/docs/guide/',
      expected_claim: 'Use HMAC-SHA256',
      source_span: 'Use strict HMAC-SHA256 verification within 300 seconds',
      answer_excerpt: 'Use strict HMAC-SHA256 verification.',
      claim_verdict: 'ClaimSupported',
    },
    // Ghost citation (link without brand mention)
    {
      prompt_id: 'P1',
      prompt_text: 'How to verify webhook?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 2,
      run_at: '2026-12-12T10:01:00Z',
      target_url: '/docs/guide/',
      page_version_sha: 'sha-v2',
      brand_mentioned: false,
      citation_url: 'https://example.com/docs/guide/',
      expected_claim: 'Use HMAC-SHA256',
      source_span: 'Use strict HMAC-SHA256 verification within 300 seconds',
      answer_excerpt: 'Verify webhook payloads.',
      claim_verdict: 'Unverified',
    },
    // Stale page_version_sha!
    {
      prompt_id: 'P1',
      prompt_text: 'How to verify webhook?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 3,
      run_at: '2026-12-12T10:02:00Z',
      target_url: '/docs/guide/',
      page_version_sha: 'sha-v1-old',
      brand_mentioned: true,
      citation_url: 'https://example.com/docs/guide/',
      expected_claim: 'Use HMAC-SHA256',
      source_span: 'Use strict HMAC-SHA256 verification',
      answer_excerpt: 'Use HMAC-SHA1.',
      claim_verdict: 'ClaimSupported',
    },
    // WAF 403 Blocked — even if input claims supported/mentioned, guard must block it!
    {
      prompt_id: 'P2',
      prompt_text: 'SLA uptime?',
      query_set_version: 'v1',
      engine: 'Perplexity',
      model_version: 'sonar',
      locale: 'en',
      region: 'US',
      run_idx: 1,
      run_at: '2026-12-12T10:05:00Z',
      target_url: '/enterprise/pricing/',
      page_version_sha: 'sha-p1',
      brand_mentioned: true,
      citation_url: 'https://example.com/enterprise/pricing/',
      expected_claim: '99.99% SLA',
      answer_excerpt: 'Hallucinated pass attempt',
      claim_verdict: 'ClaimSupported',
      http_status: 403,
    },
    // Excluded by robots.txt for Claude-SearchBot
    {
      prompt_id: 'P2',
      prompt_text: 'SLA uptime?',
      query_set_version: 'v1',
      engine: 'Claude Search',
      model_version: 'claude-4.5',
      locale: 'en',
      region: 'US',
      run_idx: 1,
      run_at: '2026-12-12T10:06:00Z',
      target_url: '/enterprise/pricing/',
      page_version_sha: 'sha-p1',
      brand_mentioned: true,
      expected_claim: '99.99% SLA',
      answer_excerpt: 'Should be excluded',
      claim_verdict: 'ClaimSupported',
    },
    // Origin 503 timeout -> Unknown
    {
      prompt_id: 'P2',
      prompt_text: 'SLA uptime?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 1,
      run_at: '2026-12-12T10:07:00Z',
      target_url: '/enterprise/pricing/',
      page_version_sha: 'sha-p1',
      brand_mentioned: false,
      expected_claim: '99.99% SLA',
      answer_excerpt: '',
      http_status: 503,
    },
  ];

  const report = evaluateGeoLedger(inputs, {
    sourcePages: pages,
    robotsTxt: robots,
    minRepeats: 3,
  });

  assert.equal(report.compositeScoreDisabled, true);
  assert.equal(report.overallCoverageVerdict, 'INCOMPLETE_OR_BLOCKED');
  assert.equal(report.checkedRuns, 3);
  assert.equal(report.blockedRuns, 1);
  assert.equal(report.excludedRuns, 1);
  assert.equal(report.unknownRuns, 1);

  assert.equal(report.metrics.claimSupportRate.numerator, 1);
  assert.equal(report.metrics.claimSupportRate.denominator, 3);
  assert.equal(report.metrics.ghostCitationRate.numerator, 2); // GhostCited + Stale cited without ClaimSupported

  const staleRun = report.observations.find((o) => o.run_idx === 3 && o.prompt_id === 'P1');
  assert.equal(staleRun?.claimSupport, 'Stale');
  assert.equal(staleRun?.error_type, 'freshness');

  const wafRun = report.observations.find((o) => o.engine === 'Perplexity' && o.prompt_id === 'P2');
  assert.equal(wafRun?.coverageState, 'Blocked');
  assert.equal(wafRun?.claimSupport, 'NotApplicable');
  assert.equal(wafRun?.lifecycleState, 'Blocked');
  assert.equal(wafRun?.foundInGrounding, false);

  assert.ok(report.insufficientRepeatConditions >= 1);
  assert.ok(report.revisionQueue.length >= 4);
});

test('Query Fan-Out and Retrieved (Found-in) distinguish retrieved-but-uncited from Mentioned, Cited, and Supported', () => {
  const pages: Record<string, GeoSourcePageRecord> = {
    '/docs/rate-limits/': {
      url: '/docs/rate-limits/',
      versionSha: 'sha-r1',
      lastUpdated: '2026-12-10',
      passages: ['Read Retry-After header in seconds.'],
    },
  };

  const inputs: GeoObservationInput[] = [
    // Run 1: Retrieved (Found-in) without brand mention or citation URL
    {
      prompt_id: 'F1',
      prompt_text: 'How to handle 429 retries?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 1,
      run_at: '2026-12-14T00:01:00Z',
      target_url: '/docs/rate-limits/',
      page_version_sha: 'sha-r1',
      brand_mentioned: false,
      citation_url: null,
      fan_out_queries: ['http 429 retry-after', 'token bucket backoff'],
      retrieved_urls: ['https://example.com/docs/rate-limits/'],
      expected_claim: 'Read Retry-After header in seconds.',
      answer_excerpt: 'Inspect the Retry-After header when HTTP 429 occurs.',
    },
    // Run 2: Mentioned only (not retrieved in grounding URLs, no citation)
    {
      prompt_id: 'F1',
      prompt_text: 'How to handle 429 retries?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 2,
      run_at: '2026-12-14T00:02:00Z',
      target_url: '/docs/rate-limits/',
      page_version_sha: 'sha-r1',
      brand_mentioned: true,
      citation_url: null,
      fan_out_queries: ['http 429 retry-after'],
      expected_claim: 'Read Retry-After header in seconds.',
      answer_excerpt: 'Acme enforces HTTP 429 rate limits.',
    },
    // Run 3: Cited + ClaimSupported
    {
      prompt_id: 'F1',
      prompt_text: 'How to handle 429 retries?',
      query_set_version: 'v1',
      engine: 'ChatGPT Search',
      model_version: 'gpt-5-search',
      locale: 'en',
      region: 'US',
      run_idx: 3,
      run_at: '2026-12-14T00:03:00Z',
      target_url: '/docs/rate-limits/',
      page_version_sha: 'sha-r1',
      brand_mentioned: true,
      citation_url: 'https://example.com/docs/rate-limits/',
      fan_out_queries: ['http 429 retry-after', 'acme rate limit window'],
      retrieved_urls: ['https://example.com/docs/rate-limits/'],
      expected_claim: 'Read Retry-After header in seconds.',
      source_span: 'Read Retry-After header in seconds',
      answer_excerpt: 'Acme specifies reading the Retry-After header in seconds.',
      claim_verdict: 'ClaimSupported',
    },
  ];

  const report = evaluateGeoLedger(inputs, { sourcePages: pages, minRepeats: 3 });
  assert.equal(report.checkedRuns, 3);
  assert.equal(report.observations[0]?.presence, 'Retrieved');
  assert.equal(report.observations[0]?.lifecycleState, 'Retrieved');
  assert.equal(report.observations[0]?.foundInUncited, true);
  assert.equal(report.observations[1]?.presence, 'Mentioned');
  assert.equal(report.observations[1]?.foundInUncited, false);
  assert.equal(report.observations[2]?.presence, 'Cited');
  assert.equal(report.observations[2]?.claimSupport, 'ClaimSupported');
  assert.equal(report.observations[2]?.foundInUncited, false);

  assert.equal(report.metrics.foundInRate.numerator, 1);
  assert.equal(report.metrics.foundInRate.denominator, 3);
  assert.equal(report.metrics.mentionRate.numerator, 2);
  assert.equal(report.metrics.citationRate.numerator, 1);
  assert.equal(report.metrics.claimSupportRate.numerator, 1);

  assert.equal(report.conditions[0]?.foundInRuns, 1);
  assert.deepEqual(report.conditions[0]?.fanOutQueries, [
    'http 429 retry-after',
    'token bucket backoff',
    'acme rate limit window',
  ]);
});

test('analyzeBotLogs detects disallowed bots getting 200 and allowed bots blocked by WAF 403/429', () => {
  const robots = `
User-agent: Googlebot
Allow: /docs/

User-agent: Google-Extended
Disallow: /

User-agent: OAI-SearchBot
Allow: /docs/

User-agent: GPTBot
Disallow: /

User-agent: PerplexityBot
Allow: /docs/

User-agent: ClaudeBot
Disallow: /
`;

  const jsonl = [
    JSON.stringify({ timestamp: '2026-12-14T01:00:00Z', userAgent: 'Googlebot/2.1', path: '/docs/a/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-14T01:01:00Z', userAgent: 'OAI-SearchBot/1.0', path: '/docs/a/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-14T01:02:00Z', userAgent: 'GPTBot/1.2', path: '/docs/a/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-14T01:03:00Z', userAgent: 'Google-Extended', path: '/docs/b/', status: 200 }),
    JSON.stringify({ timestamp: '2026-12-14T01:04:00Z', userAgent: 'PerplexityBot/1.0', path: '/docs/a/', status: 403 }),
    JSON.stringify({ timestamp: '2026-12-14T01:05:00Z', userAgent: 'PerplexityBot/1.0', path: '/docs/b/', status: 429 }),
    JSON.stringify({ timestamp: '2026-12-14T01:06:00Z', userAgent: 'ClaudeBot/1.0', path: '/docs/a/', status: 403 }),
  ].join('\n');

  const rows = parseAccessLogJsonl(jsonl);
  const report = analyzeBotLogs(robots, rows);

  assert.equal(report.matchedBotRows, 7);
  assert.equal(report.alignedCount, 3);
  assert.equal(report.disallowedServed200Count, 2);
  assert.equal(report.allowedWafBlockedCount, 2);
  assert.equal(report.mismatchCount, 4);

  const gpt = report.byBot.find((b) => b.userAgent === 'GPTBot');
  assert.equal(gpt?.verdict, 'DisallowedServed200');
  const pplx = report.byBot.find((b) => b.userAgent === 'PerplexityBot');
  assert.equal(pplx?.verdict, 'AllowedWafBlocked');
  const claude = report.byBot.find((b) => b.userAgent === 'ClaudeBot');
  assert.equal(claude?.verdict, 'Aligned');
});

test('BYOK adapter enforces repeat_n >= 3 and returns Unverified provenance on mocked fetch', async () => {
  const adapter = new ByokOpenAiCompatibleAdapter({
    engine: 'Ollama Local',
    endpoint: 'http://127.0.0.1:11434/v1/chat/completions',
    apiKeyEnv: 'OLLAMA_UNUSED',
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'See https://docs.example.dev/docs/guide/ for details.' } }],
          fan_out_queries: ['docs guide example'],
          retrieved_urls: ['https://docs.example.dev/docs/guide/'],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
  });

  await assert.rejects(
    () =>
      runFixedConditionProbe(adapter, {
        query_set_version: 'v1',
        engine: 'Ollama Local',
        model_version: 'llama3.3',
        repeat_n: 2,
        prompts: [
          {
            prompt_id: 'Q1',
            prompt_text: 'Explain guide',
            target_url: '/docs/guide/',
            page_version_sha: 'abc',
            expected_claim: 'Detail',
            locale: 'en',
            region: 'US',
          },
        ],
      }),
    /repeat_n=2/,
  );

  const runs = await runFixedConditionProbe(adapter, {
    query_set_version: 'v1',
    engine: 'Ollama Local',
    model_version: 'llama3.3',
    repeat_n: 3,
    prompts: [
      {
        prompt_id: 'Q1',
        prompt_text: 'Explain guide',
        target_url: '/docs/guide/',
        page_version_sha: 'abc',
        expected_claim: 'Detail',
        locale: 'en',
        region: 'US',
      },
    ],
  });

  assert.equal(runs.length, 3);
  assert.equal(runs[0]?.mode, 'byok-api');
  assert.equal(runs[0]?.claim_verdict, 'Unverified');
  assert.deepEqual(runs[0]?.fan_out_queries, ['docs guide example']);
  assert.equal(runs[0]?.found_in_grounding, true);
});
