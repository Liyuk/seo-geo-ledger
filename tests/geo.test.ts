import assert from 'node:assert/strict';
import test from 'node:test';
import {
  auditRobotsPolicies,
  ByokOpenAiCompatibleAdapter,
  evaluateGeoLedger,
  evaluateRobotsForAgent,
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

  assert.ok(report.insufficientRepeatConditions >= 1);
  assert.ok(report.revisionQueue.length >= 4);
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
});
