import { readFile } from 'node:fs/promises';
import type {
  GeoObservationInput,
  GeoSourcePageRecord,
  LocaleCode,
} from '../shared/types.ts';

export interface ProbePromptSpec {
  prompt_id: string;
  prompt_text: string;
  target_url: string;
  page_version_sha: string;
  expected_claim: string;
  locale: LocaleCode;
  region: string;
  fan_out_queries?: string[];
}

export interface ProbeManifest {
  query_set_version: string;
  engine: string;
  model_version: string;
  repeat_n: number;
  prompts: ProbePromptSpec[];
}

export interface GeoProbeAdapter {
  readonly engine: string;
  readonly mode: 'byok-api' | 'offline-replay';
  probe(
    prompt: ProbePromptSpec,
    manifest: ProbeManifest,
    runIdx: number,
  ): Promise<GeoObservationInput>;
}

export function parseAnswersPayload(raw: string): GeoObservationInput[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as
      | GeoObservationInput[]
      | { observations?: GeoObservationInput[]; answers?: GeoObservationInput[] };
    if (Array.isArray(parsed)) return parsed;
    return parsed.observations ?? parsed.answers ?? [];
  }
  return trimmed
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as GeoObservationInput);
}

export async function loadOfflineReplayInputs(options: {
  answersPath: string;
  pagesPath?: string;
  robotsPath?: string;
}): Promise<{
  answers: GeoObservationInput[];
  sourcePages: Record<string, GeoSourcePageRecord>;
  robotsTxt?: string;
}> {
  const answers = parseAnswersPayload(await readFile(options.answersPath, 'utf8'));
  let sourcePages: Record<string, GeoSourcePageRecord> = {};
  if (options.pagesPath) {
    const rawPages = JSON.parse(await readFile(options.pagesPath, 'utf8')) as
      | Record<string, GeoSourcePageRecord>
      | GeoSourcePageRecord[];
    if (Array.isArray(rawPages)) {
      sourcePages = Object.fromEntries(rawPages.map((p) => [p.url, p]));
    } else {
      sourcePages = rawPages;
    }
  }
  const robotsTxt = options.robotsPath
    ? await readFile(options.robotsPath, 'utf8')
    : undefined;
  return { answers, sourcePages, robotsTxt };
}

/**
 * BYOK HTTP adapter for OpenAI-compatible or Ollama chat/search APIs.
 * Enforces repeat_n >= 3 at manifest level and stamps provenance on every run.
 */
export class ByokOpenAiCompatibleAdapter implements GeoProbeAdapter {
  readonly engine: string;
  readonly mode = 'byok-api' as const;
  private readonly endpoint: string;
  private readonly apiKeyEnv: string;
  private readonly fetchImpl: typeof fetch;

  constructor(config: {
    engine: string;
    endpoint: string;
    apiKeyEnv: string;
    fetchImpl?: typeof fetch;
  }) {
    this.engine = config.engine;
    this.endpoint = config.endpoint;
    this.apiKeyEnv = config.apiKeyEnv;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async probe(
    prompt: ProbePromptSpec,
    manifest: ProbeManifest,
    runIdx: number,
  ): Promise<GeoObservationInput> {
    if (manifest.repeat_n < 3) {
      throw new Error(
        `Stochasticity guard: repeat_n=${manifest.repeat_n} is below minimum 3 runs per fixed condition.`,
      );
    }
    const apiKey = process.env[this.apiKeyEnv];
    if (!apiKey && !this.endpoint.includes('127.0.0.1') && !this.endpoint.includes('localhost')) {
      return {
        prompt_id: prompt.prompt_id,
        prompt_text: prompt.prompt_text,
        query_set_version: manifest.query_set_version,
        engine: this.engine,
        model_version: manifest.model_version,
        locale: prompt.locale,
        region: prompt.region,
        run_idx: runIdx,
        run_at: new Date().toISOString(),
        target_url: prompt.target_url,
        page_version_sha: prompt.page_version_sha,
        brand_mentioned: false,
        fan_out_queries: prompt.fan_out_queries ?? [],
        expected_claim: prompt.expected_claim,
        answer_excerpt: '',
        blocked_reason: `Missing ${this.apiKeyEnv} environment variable (Unknown/Unprobed)`,
        mode: 'byok-api',
      };
    }

    const res = await this.fetchImpl(this.endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: manifest.model_version,
        messages: [
          {
            role: 'user',
            content: prompt.prompt_text,
          },
        ],
      }),
    });

    if (!res.ok) {
      return {
        prompt_id: prompt.prompt_id,
        prompt_text: prompt.prompt_text,
        query_set_version: manifest.query_set_version,
        engine: this.engine,
        model_version: manifest.model_version,
        locale: prompt.locale,
        region: prompt.region,
        run_idx: runIdx,
        run_at: new Date().toISOString(),
        target_url: prompt.target_url,
        page_version_sha: prompt.page_version_sha,
        brand_mentioned: false,
        fan_out_queries: prompt.fan_out_queries ?? [],
        expected_claim: prompt.expected_claim,
        answer_excerpt: '',
        http_status: res.status,
        blocked_reason: `Provider HTTP ${res.status}`,
        mode: 'byok-api',
      };
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      citations?: string[];
      fan_out_queries?: string[];
      search_queries?: string[];
      retrieved_urls?: string[];
      grounding_urls?: string[];
    };
    const text = data.choices?.[0]?.message?.content ?? '';
    const urls = [
      ...(data.citations ?? []),
      ...(text.match(/https?:\/\/[^\s)>\]]+/gu) ?? []),
    ];
    const matchedUrl = urls.find((u) => u.includes(prompt.target_url)) ?? urls[0] ?? null;
    const fanOut = [
      ...(prompt.fan_out_queries ?? []),
      ...(data.fan_out_queries ?? data.search_queries ?? []),
    ];
    const retrievedUrls = [
      ...(data.retrieved_urls ?? data.grounding_urls ?? []),
    ];
    const foundInGrounding = retrievedUrls.some((u) => u.includes(prompt.target_url));

    return {
      prompt_id: prompt.prompt_id,
      prompt_text: prompt.prompt_text,
      query_set_version: manifest.query_set_version,
      engine: this.engine,
      model_version: manifest.model_version,
      locale: prompt.locale,
      region: prompt.region,
      run_idx: runIdx,
      run_at: new Date().toISOString(),
      target_url: prompt.target_url,
      page_version_sha: prompt.page_version_sha,
      brand_mentioned: text.toLowerCase().includes(prompt.target_url.toLowerCase()),
      citation_url: matchedUrl,
      fan_out_queries: fanOut,
      retrieved_urls: retrievedUrls,
      found_in_grounding: foundInGrounding,
      expected_claim: prompt.expected_claim,
      answer_excerpt: text.slice(0, 600),
      claim_verdict: 'Unverified', // BYOK text always waits for human/span verification
      mode: 'byok-api',
    };
  }
}

export async function runFixedConditionProbe(
  adapter: GeoProbeAdapter,
  manifest: ProbeManifest,
): Promise<GeoObservationInput[]> {
  if (manifest.repeat_n < 3) {
    throw new Error(
      `Fixed-condition probe rejected: repeat_n=${manifest.repeat_n} < 3.`,
    );
  }
  const results: GeoObservationInput[] = [];
  for (const prompt of manifest.prompts) {
    for (let runIdx = 1; runIdx <= manifest.repeat_n; runIdx += 1) {
      results.push(await adapter.probe(prompt, manifest, runIdx));
    }
  }
  return results;
}
