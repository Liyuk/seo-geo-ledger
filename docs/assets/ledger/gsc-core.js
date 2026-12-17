const T2S = Object.fromEntries('麼么,這这,個个,點点,據据,網网,關关,際际,開开,發发,說说,問问,題题,業业,許许,務务,響响,體体,優优,術术,維维,構构,經经,產产,導导,應应,資资,庫库,時时,實实,現现,錄录,環环,認认,證证,評评,論论,語语,請请,讀读,寫写,護护,選选,過过,運运,進进,達达,連连,頁页,類类,檢检,測测,試试,見见,學学,對对,會会,長长,間间,頭头,從从,來来,後后,與与,數数,將将,為为,無无,場场,動动,針针'
    .split(',')
    .map((pair) => [pair[0], pair[1]]));
const INTENT_PATTERNS = [
    ['definition', /(是什么|是什麼|什么是|什麼是|定义|概念|\bwhat is\b|\bwhat are\b|\bdefinition\b|\bmeaning\b)/giu],
    ['howto', /(怎么|怎樣|如何|教程|步骤|\bhow to\b|\bhow do\b|\bguide\b|\btutorial\b)/giu],
    ['troubleshoot', /(报错|失败|错误|不生效|无法|\berror\b|\bfix\b|\bfailed\b|\bnot working\b|\b429\b|\b403\b)/giu],
    ['compare', /(区别|对比|比较|哪个好|\bvs\b|\bversus\b|\bcompare\b|\bdifference\b)/giu],
    ['data', /(数据|指数|统计|\bdataset\b|\bdata\b|\bstatistics\b)/giu],
    ['service', /(咨询|辅导|服务|\bconsulting\b|\bcoaching\b|\bhire\b)/giu],
];
export function normalizeQuery(query) {
    return Array.from(String(query).normalize('NFKC').toLowerCase())
        .map((char) => T2S[char] ?? char)
        .join('')
        .replace(/\s+/gu, ' ')
        .trim();
}
export function queryCore(query) {
    const normalized = normalizeQuery(query);
    let core = normalized;
    let intent = 'navigational';
    for (const [name, pattern] of INTENT_PATTERNS) {
        pattern.lastIndex = 0;
        if (pattern.test(core)) {
            if (intent === 'navigational')
                intent = name;
            pattern.lastIndex = 0;
            core = core.replace(pattern, ' ');
        }
    }
    core = core.replace(/[?？!！,，.。:：]/gu, ' ').replace(/\s+/gu, ' ').trim();
    return { core: core || normalized, intent, normalized };
}
export function tokens(text) {
    const normalized = normalizeQuery(text);
    const result = [];
    for (const word of normalized.match(/[a-z0-9][a-z0-9.+_-]*/gu) ?? []) {
        result.push(word);
    }
    for (const run of normalized.match(/[㐀-鿿]+/gu) ?? []) {
        if (run.length === 1)
            result.push(run);
        for (let i = 0; i < run.length - 1; i += 1) {
            result.push(run.slice(i, i + 2));
        }
    }
    return result;
}
export function coverage(core, text) {
    const wanted = [...new Set(tokens(core))];
    if (!wanted.length)
        return 0;
    const have = new Set(tokens(text));
    return wanted.filter((token) => have.has(token)).length / wanted.length;
}
export function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    const source = text.replace(/^\uFEFF/u, '');
    for (let i = 0; i < source.length; i += 1) {
        const char = source[i];
        if (quoted) {
            if (char === '"' && source[i + 1] === '"') {
                cell += '"';
                i += 1;
            }
            else if (char === '"') {
                quoted = false;
            }
            else {
                cell += char;
            }
        }
        else if (char === '"') {
            quoted = true;
        }
        else if (char === ',') {
            row.push(cell);
            cell = '';
        }
        else if (char === '\n' || char === '\r') {
            if (char === '\r' && source[i + 1] === '\n')
                i += 1;
            row.push(cell);
            cell = '';
            if (row.some((value) => value !== ''))
                rows.push(row);
            row = [];
        }
        else {
            cell += char;
        }
    }
    row.push(cell);
    if (row.some((value) => value !== ''))
        rows.push(row);
    return rows;
}
const HEADER_ALIASES = {
    query: ['query', 'queries', 'top queries', '热门查询', '查询', '查询词'],
    page: ['page', 'pages', 'top pages', '网页', '页面', '热门网页'],
    clicks: ['clicks', '点击次数', '点击'],
    impressions: ['impressions', '展示', '展示次数', '曝光'],
    ctr: ['ctr', '点击率'],
    position: ['position', 'average position', '排名', '平均排名'],
    date: ['date', '日期'],
    country: ['country', '国家/地区', '国家'],
};
function parseNumber(value) {
    const parsed = Number(String(value ?? '').replace(/[,%\s]/gu, ''));
    return Number.isFinite(parsed) ? parsed : 0;
}
function parseCtrRatio(value) {
    const raw = String(value ?? '').trim();
    if (!raw)
        return 0;
    const num = parseNumber(raw);
    if (raw.includes('%') || num > 1)
        return num / 100;
    return num;
}
export function parseGscCsv(text, defaults = {}) {
    const [header, ...body] = parseCsv(text);
    if (!header)
        return [];
    const index = {};
    header.forEach((name, i) => {
        const key = name.trim().toLowerCase();
        for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
            if (aliases.includes(key))
                index[field] = i;
        }
    });
    if (index.query === undefined) {
        throw new Error('CSV has no query column; export the Search Console Queries tab.');
    }
    const fallbackDate = defaults.date ?? new Date().toISOString().slice(0, 10);
    return body
        .map((cells) => {
        const impressions = parseNumber(index.impressions !== undefined ? cells[index.impressions] : undefined);
        const clicks = index.clicks !== undefined
            ? parseNumber(cells[index.clicks])
            : index.ctr !== undefined
                ? Math.round(impressions * parseCtrRatio(cells[index.ctr]))
                : 0;
        return {
            date: (index.date !== undefined ? cells[index.date]?.trim() : undefined) || fallbackDate,
            page: (index.page !== undefined ? cells[index.page]?.trim() : undefined) || defaults.page || '',
            query: (cells[index.query] ?? '').trim(),
            country: (index.country !== undefined ? cells[index.country]?.trim() : undefined) || defaults.country || '',
            clicks,
            impressions,
            position: parseNumber(index.position !== undefined ? cells[index.position] : undefined),
            searchType: 'web',
        };
    })
        .filter((row) => row.query.length > 0);
}
export function rowsFromSearchAnalyticsApi(response) {
    return (response.rows ?? []).map((row) => ({
        date: row.keys[0] ?? '',
        page: row.keys[1] ?? '',
        query: row.keys[2] ?? '',
        clicks: row.clicks,
        impressions: row.impressions,
        position: row.position,
        searchType: 'web',
    }));
}
export function parseGenAiAggregateJson(input) {
    const list = Array.isArray(input)
        ? input
        : (input?.rows ?? []);
    return list.map((raw) => {
        const item = raw;
        const clicks = Number(item.clicks ?? 0);
        const impressions = Number(item.impressions ?? 0);
        return {
            date: String(item.date ?? ''),
            surface: item.surface ?? 'ai-overviews',
            locale: item.locale === 'zh-CN' ? 'zh-CN' : 'en',
            clicks,
            impressions,
            ctr: impressions > 0 ? clicks / impressions : 0,
            positionAvailable: false,
            queryBreakdownAvailable: false,
            groundingQuerySample: item.groundingQuerySample
                ? String(item.groundingQuerySample)
                : undefined,
            citationSharePct: item.citationSharePct !== undefined ? Number(item.citationSharePct) : undefined,
            note: String(item.note ??
                'GSC GenAI aggregate slice omits average position and query-level prompt breakdowns.'),
        };
    });
}
export function isoWeek(dateString) {
    const date = new Date(`${dateString.slice(0, 10)}T00:00:00Z`);
    const day = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - day + 3);
    const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
    const week = 1 +
        Math.round(((date.getTime() - firstThursday.getTime()) / 86_400_000 -
            3 +
            ((firstThursday.getUTCDay() + 6) % 7)) /
            7);
    return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
function weightedPosition(items) {
    const impressions = items.reduce((sum, item) => sum + item.impressions, 0);
    if (!impressions)
        return 0;
    return items.reduce((sum, item) => sum + item.position * item.impressions, 0) / impressions;
}
export function localeOf(query) {
    return /[㐀-鿿]/u.test(query) ? 'zh-CN' : 'en';
}
export function aggregateKeywords(rows) {
    const map = new Map();
    for (const row of rows) {
        const { normalized, core, intent } = queryCore(row.query);
        if (!normalized)
            continue;
        const key = `${localeOf(row.query)}::${core}`;
        const record = map.get(key) ?? {
            id: key,
            query: row.query,
            normalized,
            core,
            intent,
            locale: localeOf(row.query),
            variants: new Set(),
            pages: new Map(),
            weeks: new Map(),
        };
        record.variants.add(row.query);
        const pageStat = record.pages.get(row.page) ?? { impressions: 0, clicks: 0, weighted: 0 };
        pageStat.impressions += row.impressions;
        pageStat.clicks += row.clicks;
        pageStat.weighted += row.position * row.impressions;
        record.pages.set(row.page, pageStat);
        const week = row.date ? isoWeek(row.date) : 'undated';
        const bucket = record.weeks.get(week) ?? [];
        bucket.push(row);
        record.weeks.set(week, bucket);
        map.set(key, record);
    }
    return [...map.values()].map((record) => ({
        id: record.id,
        query: record.query,
        normalized: record.normalized,
        core: record.core,
        intent: record.intent,
        locale: record.locale,
        variants: [...record.variants],
        pages: [...record.pages.entries()]
            .map(([page, stat]) => ({
            page,
            impressions: stat.impressions,
            clicks: stat.clicks,
            position: stat.impressions ? stat.weighted / stat.impressions : 0,
        }))
            .sort((a, b) => b.impressions - a.impressions),
        weekly: [...record.weeks.entries()]
            .map(([week, items]) => ({
            week,
            impressions: items.reduce((sum, item) => sum + item.impressions, 0),
            clicks: items.reduce((sum, item) => sum + item.clicks, 0),
            position: weightedPosition(items),
        }))
            .sort((a, b) => a.week.localeCompare(b.week)),
    }));
}
export function keywordTotals(keyword) {
    const impressions = keyword.weekly.reduce((sum, w) => sum + w.impressions, 0);
    const clicks = keyword.weekly.reduce((sum, w) => sum + w.clicks, 0);
    return {
        impressions,
        clicks,
        ctr: impressions ? clicks / impressions : 0,
        position: weightedPosition(keyword.weekly),
    };
}
function median(values) {
    if (!values.length)
        return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
const POSITION_BUCKETS = [
    ['Pos 1-3', 1, 3.99],
    ['Pos 4-7', 4, 7.99],
    ['Pos 8-12', 8, 12.99],
    ['Pos 13-20', 13, 20.99],
    ['Pos 21-50', 21, 50.99],
    ['Pos 51+', 51, 1000],
];
function bucketIndex(position) {
    return POSITION_BUCKETS.findIndex(([, low, high]) => position >= low && position <= high);
}
export function computeCtrBaselines(keywords) {
    const buckets = POSITION_BUCKETS.map(() => []);
    for (const kw of keywords) {
        const { impressions, ctr, position } = keywordTotals(kw);
        const idx = bucketIndex(position);
        if (impressions >= 5 && idx >= 0)
            buckets[idx].push(ctr);
    }
    return POSITION_BUCKETS.map(([bucketLabel, minPos, maxPos], i) => ({
        bucketLabel,
        minPos,
        maxPos: Math.floor(maxPos),
        medianCtr: median(buckets[i]),
        sampleCount: buckets[i].length,
    }));
}
export function classifyKeywords(keywords, { weeksBack = 4 } = {}) {
    const baselines = computeCtrBaselines(keywords);
    return keywords.map((kw) => {
        const { impressions, clicks, ctr, position } = keywordTotals(kw);
        const flags = [];
        if (position >= 8 && position <= 20 && impressions >= 10)
            flags.push('sprint');
        const bIdx = bucketIndex(position);
        const bucketMedian = bIdx >= 0 ? baselines[bIdx].medianCtr : 0;
        if (bIdx >= 0 && impressions >= 10 && bucketMedian > 0 && ctr < bucketMedian / 2) {
            flags.push('low-ctr');
        }
        const weeks = kw.weekly.filter((w) => w.week !== 'undated');
        if (weeks.length >= 2) {
            const recent = weeks.slice(-weeksBack);
            const earlier = weeks.slice(-weeksBack * 2, -weeksBack);
            const recentImp = recent.reduce((sum, w) => sum + w.impressions, 0);
            const earlierImp = earlier.reduce((sum, w) => sum + w.impressions, 0);
            if (!earlier.length && recentImp >= 5)
                flags.push('new');
            if (earlier.length && earlierImp >= 10 && recentImp < earlierImp * 0.7) {
                flags.push('declining');
            }
        }
        const rankedPages = kw.pages.filter((p) => p.impressions >= 3 && p.page.trim().length > 0);
        if (rankedPages.length >= 2)
            flags.push('cannibalization');
        return { ...kw, impressions, clicks, ctr, position, flags };
    });
}
const WEIGHTS = { evidence: 0.4, relevance: 0.3, lexical: 0.2, opportunity: 0.1 };
function opportunityScore(position) {
    if (!position)
        return 0.2;
    if (position >= 8 && position <= 20)
        return 1;
    if (position >= 4 && position < 8)
        return 0.6;
    if (position > 20 && position <= 50)
        return 0.5;
    return 0.2;
}
function bestExcerpt(core, doc) {
    let best = { text: '', score: 0 };
    for (const excerpt of doc.excerpts) {
        for (const paragraph of excerpt.split(/\n{2,}/u)) {
            const score = coverage(core, paragraph.slice(0, 400));
            if (score > best.score)
                best = { text: paragraph.slice(0, 140), score };
        }
    }
    return best;
}
function lexicalScore(core, doc) {
    const headings = doc.excerpts.flatMap((excerpt) => excerpt.split('\n').filter((line) => /^#{1,3}\s/u.test(line)));
    const lead = (doc.excerpts[0] ?? '').slice(0, 200);
    const body = doc.excerpts.join('\n');
    const fields = [
        [1, doc.title],
        [0.8, headings.join(' ')],
        [0.6, `${doc.description} ${lead}`],
        [0.7, doc.keywords.join(' ')],
        [0.3, body],
    ];
    return Math.max(...fields.map(([weight, text]) => weight * coverage(core, text)));
}
export function evaluateThreeQuestionGate(options) {
    const { keyword, primary, maxCoverage, nearestUrl, governance } = options;
    const q1Passed = keyword.impressions >= 5;
    const q1Detail = q1Passed
        ? `Observed ${keyword.impressions} GSC impressions across ${keyword.weekly.length} week(s) (${keyword.intent} intent).`
        : `Only ${keyword.impressions} impressions (< 5 threshold); insufficient demand evidence.`;
    if (governance?.explicitRejectionReason) {
        return {
            query: keyword.query,
            impressions: keyword.impressions,
            proposedAction: 'RETIRE_OR_REJECT',
            q1_demandEvidence: { passed: q1Passed, detail: q1Detail },
            q2_existingCoverage: {
                passed: false,
                maxCoverage,
                nearestUrl,
                detail: `Explicitly retired/rejected: ${governance.explicitRejectionReason}`,
            },
            q3_ownershipAndExit: {
                passed: false,
                owner: governance.owner ?? null,
                reviewWindowDays: governance.reviewWindowDays ?? null,
                retirementRule: governance.retirementRule ?? null,
                detail: 'Candidate retired with documented reason.',
            },
            gatePassed: false,
            rejectionReason: governance.explicitRejectionReason,
        };
    }
    if (primary) {
        const action = keyword.flags.includes('cannibalization')
            ? 'MERGE_EXISTING'
            : 'UPDATE_EXISTING';
        return {
            query: keyword.query,
            impressions: keyword.impressions,
            proposedAction: action,
            q1_demandEvidence: { passed: q1Passed, detail: q1Detail },
            q2_existingCoverage: {
                passed: false,
                maxCoverage: Math.max(maxCoverage, primary.relevance),
                nearestUrl: primary.url,
                detail: `Existing page ${primary.url} already covers this task (score ${primary.score.toFixed(2)}); ${action === 'MERGE_EXISTING' ? 'consolidate competing pages' : 'update existing page instead of creating a duplicate'}.`,
            },
            q3_ownershipAndExit: {
                passed: true,
                owner: governance?.owner ?? 'assigned-page-owner',
                reviewWindowDays: governance?.reviewWindowDays ?? 90,
                retirementRule: governance?.retirementRule ?? 'Merge/301 if 90d impressions < 10 and zero downstream completions',
                detail: 'Existing owner tracks update & freshness review.',
            },
            gatePassed: true,
            rejectionReason: null,
        };
    }
    const q2Passed = maxCoverage < 0.8;
    const q2Detail = q2Passed
        ? `Max existing passage/title coverage is ${(maxCoverage * 100).toFixed(0)}% (< 80% threshold); no current page answers this task.`
        : `Nearest page ${nearestUrl ?? 'unknown'} already reaches ${(maxCoverage * 100).toFixed(0)}% coverage.`;
    const hasOwner = Boolean(governance?.owner);
    const hasWindow = Boolean(governance?.reviewWindowDays && governance.reviewWindowDays > 0);
    const hasExit = Boolean(governance?.retirementRule);
    const q3Passed = hasOwner && hasWindow && hasExit;
    const q3Detail = q3Passed
        ? `Owner=${governance.owner}, review=${governance.reviewWindowDays}d, exit="${governance.retirementRule}".`
        : 'Missing owner, freshness review window, or retirement exit condition — held in research queue.';
    const gatePassed = q1Passed && q2Passed && q3Passed;
    return {
        query: keyword.query,
        impressions: keyword.impressions,
        proposedAction: gatePassed ? 'CREATE_NEW_PAGE' : 'RESEARCH_QUEUE',
        q1_demandEvidence: { passed: q1Passed, detail: q1Detail },
        q2_existingCoverage: {
            passed: q2Passed,
            maxCoverage,
            nearestUrl,
            detail: q2Detail,
        },
        q3_ownershipAndExit: {
            passed: q3Passed,
            owner: governance?.owner ?? null,
            reviewWindowDays: governance?.reviewWindowDays ?? null,
            retirementRule: governance?.retirementRule ?? null,
            detail: q3Detail,
        },
        gatePassed,
        rejectionReason: gatePassed ? null : q3Detail,
    };
}
export function linkOpportunitiesForMatch(core, locale, primaryUrl, documents) {
    if (!primaryUrl)
        return [];
    return documents
        .filter((doc) => doc.locale === locale && doc.url !== primaryUrl)
        .filter((doc) => coverage(core, doc.excerpts.join('\n')) >= 1)
        .filter((doc) => !doc.links.includes(primaryUrl))
        .map((doc) => doc.url);
}
export function matchKeywords(keywords, documents, governanceByQuery = {}) {
    const maxImpressions = Math.max(1, ...keywords.map((kw) => kw.impressions));
    const results = [];
    for (const keyword of keywords) {
        const candidates = [];
        let maxObservedCoverage = 0;
        let nearestUrl = null;
        for (const doc of documents) {
            if (doc.locale !== keyword.locale)
                continue;
            if (keyword.intent === 'service' && !/\/(consulting|about|services|pricing)\//u.test(doc.url)) {
                continue;
            }
            const stripOrigin = (page) => page.replace(/^https?:\/\/[^/]+/u, '');
            const observed = keyword.pages.find((p) => p.page.trim() !== '' && stripOrigin(p.page) === doc.url);
            const evidence = observed
                ? Math.log1p(observed.impressions) / Math.log1p(maxImpressions)
                : 0;
            const excerpt = bestExcerpt(keyword.core, doc);
            const lexical = lexicalScore(keyword.core, doc);
            const titleHit = coverage(keyword.core, doc.title) >= 0.8;
            const keywordHit = coverage(keyword.core, doc.keywords.join(' ')) >= 0.8;
            const headings = doc.excerpts
                .flatMap((ex) => ex.split('\n').filter((line) => /^#{1,3}\s/u.test(line)))
                .join(' ');
            const headingHit = coverage(keyword.core, headings) >= 0.8;
            const visibleCoverage = Math.max(coverage(keyword.core, doc.title), coverage(keyword.core, headings), excerpt.score);
            if (visibleCoverage > maxObservedCoverage) {
                maxObservedCoverage = visibleCoverage;
                nearestUrl = doc.url;
            }
            // Hard answerability gate: metadata keywords NEVER qualify a page on their own.
            const answerable = evidence > 0 ||
                titleHit ||
                headingHit ||
                (!doc.isStaticPage && excerpt.score >= 0.8);
            if (!answerable)
                continue;
            const relevance = Math.max(titleHit ? 1 : 0, headingHit ? 0.85 : 0, excerpt.score);
            const score = WEIGHTS.evidence * evidence +
                WEIGHTS.relevance * relevance +
                WEIGHTS.lexical * lexical +
                WEIGHTS.opportunity * opportunityScore(keyword.position);
            candidates.push({
                url: doc.url,
                title: doc.title,
                score,
                evidence,
                relevance,
                lexical,
                passage: excerpt.text,
                titleHit,
                keywordHit,
            });
        }
        candidates.sort((a, b) => b.score - a.score);
        const [primary, second] = candidates;
        const gap = !primary && keyword.impressions >= 5;
        const cannibalRisk = Boolean((primary && second && primary.score - second.score < 0.1) ||
            keyword.flags.includes('cannibalization'));
        const linkOpportunities = linkOpportunitiesForMatch(keyword.core, keyword.locale, primary?.url ?? null, documents);
        const governance = governanceByQuery[keyword.query] ?? governanceByQuery[keyword.core];
        const answerabilityGate = evaluateThreeQuestionGate({
            keyword,
            primary: primary ?? null,
            maxCoverage: maxObservedCoverage,
            nearestUrl,
            governance,
        });
        results.push({
            keyword: keyword.query,
            core: keyword.core,
            intent: keyword.intent,
            locale: keyword.locale,
            impressions: keyword.impressions,
            clicks: keyword.clicks,
            ctr: keyword.ctr,
            position: keyword.position,
            flags: keyword.flags,
            weekly: keyword.weekly,
            pages: keyword.pages,
            primary: primary ?? null,
            cannibalRisk,
            alternates: candidates.slice(1, 3),
            gap,
            linkOpportunities,
            answerabilityGate,
        });
    }
    return results;
}
export function buildLedgerReport(options) {
    const aggregated = aggregateKeywords(options.webRows);
    const classified = classifyKeywords(aggregated);
    const baselines = computeCtrBaselines(aggregated);
    const matches = matchKeywords(classified, options.documents, options.governanceByQuery);
    const flagCounts = {
        sprint: 0,
        'low-ctr': 0,
        new: 0,
        declining: 0,
        cannibalization: 0,
        gap: 0,
        linkOpp: 0,
    };
    for (const m of matches) {
        for (const flag of m.flags)
            flagCounts[flag] += 1;
        if (m.gap)
            flagCounts.gap += 1;
        if (m.linkOpportunities.length > 0)
            flagCounts.linkOpp += 1;
    }
    const matchedUrls = new Set(matches.map((m) => m.primary?.url).filter(Boolean));
    const usefulPages = options.documents.filter((doc) => (doc.recentUseCount ?? 0) > 0 || matchedUrls.has(doc.url)).length;
    const totalPublishedPages = options.documents.length;
    const genRows = options.genAiRows ?? [];
    return {
        builtAt: options.builtAt ?? new Date().toISOString(),
        totalQueries: matches.length,
        totalImpressions: matches.reduce((sum, m) => sum + m.impressions, 0),
        totalClicks: options.webRows.reduce((sum, r) => sum + r.clicks, 0),
        bucketBaselines: baselines,
        flagCounts,
        matches,
        usefulPageRate: {
            usefulPages,
            totalPublishedPages,
            rate: totalPublishedPages > 0 ? usefulPages / totalPublishedPages : 0,
        },
        genAiSummary: {
            totalImpressions: genRows.reduce((sum, r) => sum + r.impressions, 0),
            totalClicks: genRows.reduce((sum, r) => sum + r.clicks, 0),
            rows: genRows,
            apiLimitsNotice: options.apiLimitsNotice ??
                'Google Search Console GenAI API surfaces aggregate clicks/impressions/CTR only; average position and query-level prompt breakdowns are explicitly omitted (never coerced to 0).',
        },
    };
}
function decodeEntities(value) {
    return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|#39|lt|gt|nbsp);/giu, (entity, code) => {
        if (code[0] === '#') {
            const number = code[1]?.toLowerCase() === 'x'
                ? Number.parseInt(code.slice(2), 16)
                : Number.parseInt(code.slice(1), 10);
            return Number.isFinite(number) ? String.fromCodePoint(number) : entity;
        }
        return ({ amp: '&', quot: '"', apos: "'", '#39': "'", lt: '<', gt: '>', nbsp: ' ' }[code.toLowerCase()] ?? entity);
    });
}
function stripTags(value = '') {
    return decodeEntities(value.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim());
}
function attr(tag, name) {
    const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, 'iu'));
    return match ? decodeEntities(match[2] ?? '') : undefined;
}
function htmlMeta(html, key, value) {
    const metas = html.match(/<meta\b[^>]*>/giu) ?? [];
    const tag = metas.find((item) => attr(item, key)?.toLowerCase() === value.toLowerCase());
    return tag ? attr(tag, 'content') : undefined;
}
export function parseStaticDocument(html, route, origin) {
    const cleanOrigin = origin.replace(/\/+$/u, '');
    if (/\bnoindex\b/iu.test(htmlMeta(html, 'name', 'robots') ?? ''))
        return null;
    const links = html.match(/<link\b[^>]*>/giu) ?? [];
    const canonicalTag = links.find((item) => (attr(item, 'rel') ?? '').toLowerCase().split(/\s+/u).includes('canonical'));
    const canonicalHref = canonicalTag ? attr(canonicalTag, 'href') : undefined;
    if (!canonicalHref)
        return null;
    let canonicalPath;
    try {
        const parsed = new URL(canonicalHref, cleanOrigin);
        if (parsed.origin !== cleanOrigin)
            return null;
        canonicalPath = parsed.pathname;
    }
    catch {
        return null;
    }
    if (canonicalPath !== route)
        return null;
    const title = stripTags(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu)?.[1] ?? '');
    const description = htmlMeta(html, 'name', 'description') ?? '';
    const lang = attr(html.match(/<html\b[^>]*>/iu)?.[0] ?? '', 'lang') ?? '';
    if (!title || !description || !lang)
        return null;
    const keywords = (htmlMeta(html, 'name', 'keywords') ?? '')
        .split(',')
        .map((item) => stripTags(item))
        .filter(Boolean);
    const internalLinks = new Set();
    for (const [tag] of html.matchAll(/<a\b[^>]*>/giu)) {
        const href = attr(tag, 'href');
        if (!href)
            continue;
        try {
            const parsed = new URL(href, cleanOrigin);
            if (parsed.origin === cleanOrigin)
                internalLinks.add(parsed.pathname);
        }
        catch {
            // Ignore malformed anchors
        }
    }
    const blocks = [...html.matchAll(/<(h1|h2|h3|p|li|dt|dd)\b[^>]*>([\s\S]*?)<\/\1>/giu)]
        .map(([, tag, value]) => {
        const content = stripTags(value);
        if (!content)
            return '';
        const prefix = { h1: '# ', h2: '## ', h3: '### ' }[tag.toLowerCase()] ?? '';
        return `${prefix}${content}`;
    })
        .filter(Boolean);
    return {
        url: canonicalPath,
        locale: lang.toLowerCase().startsWith('en') ? 'en' : 'zh-CN',
        title,
        description,
        keywords,
        links: [...internalLinks],
        excerpts: blocks.length ? [blocks.join('\n\n')] : [],
        isStaticPage: true,
    };
}
export function renderWeeklyMarkdownReport(report, week) {
    const pct = (v) => `${(v * 100).toFixed(1)}%`;
    const fmt = (m) => `- **${m.keyword}** (${m.locale} · ${m.intent}) — ${m.impressions} imp · ${pct(m.ctr)} CTR · pos ${m.position.toFixed(1)}`;
    const topFlag = (flag, n = 10) => report.matches
        .filter((m) => m.flags.includes(flag))
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, n);
    const section = (title, items, extra = () => '') => [
        `## ${title}`,
        items.length ? items.map((m) => `${fmt(m)}${extra(m)}`).join('\n') : '_None_',
        '',
    ].join('\n');
    const gaps = report.matches
        .filter((m) => m.gap)
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, 10);
    const linkOpps = report.matches
        .filter((m) => m.linkOpportunities.length > 0)
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, 10);
    return [
        `# SEO & GenAI Opportunity Ledger Report (${week})`,
        '',
        `- Total queries: ${report.totalQueries} | Total impressions: ${report.totalImpressions} | Useful Page Rate: ${(report.usefulPageRate.rate * 100).toFixed(1)}% (${report.usefulPageRate.usefulPages}/${report.usefulPageRate.totalPublishedPages})`,
        `- Segregated GenAI surfaces: ${report.genAiSummary.totalImpressions} impressions, ${report.genAiSummary.totalClicks} clicks (${report.genAiSummary.apiLimitsNotice})`,
        '',
        section('Sprint Opportunities (Position 8-20)', topFlag('sprint'), (m) => (m.primary ? `\n  - Primary: ${m.primary.url} (score ${m.primary.score.toFixed(2)})` : '')),
        section('Low CTR (< 0.5x Site Bucket Median)', topFlag('low-ctr'), (m) => (m.primary ? `\n  - Primary: ${m.primary.url}` : '')),
        section('Cannibalization Risks', topFlag('cannibalization'), (m) => `\n  - Pages: ${m.pages.map((p) => `${p.page} (${p.impressions})`).join(', ')}`),
        section('Declining Queries', topFlag('declining')),
        section('Content Gaps & 3-Question Answerability Gate', gaps, (m) => `\n  - Action: ${m.answerabilityGate.proposedAction} | Q1: ${m.answerabilityGate.q1_demandEvidence.passed} | Q2: ${m.answerabilityGate.q2_existingCoverage.passed} | Q3: ${m.answerabilityGate.q3_ownershipAndExit.passed}`),
        section('Internal Link Opportunities', linkOpps, (m) => `\n  - Link from ${m.linkOpportunities.slice(0, 3).join(', ')} -> ${m.primary?.url ?? ''}`),
    ].join('\n');
}
