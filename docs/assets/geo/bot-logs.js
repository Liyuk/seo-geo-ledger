import { evaluateRobotsForAgent, parseRobotsTxt, STANDARD_AI_AND_SEARCH_CRAWLERS, } from './robots.js';
const CORE_BOT_ORDER = [
    'OAI-SearchBot',
    'GPTBot',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'Googlebot',
];
export function parseAccessLogJsonl(raw) {
    const trimmed = raw.trim();
    if (!trimmed)
        return [];
    const rawObjects = [];
    if (trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
            for (const item of parsed) {
                if (item && typeof item === 'object')
                    rawObjects.push(item);
            }
        }
    }
    else {
        for (const line of trimmed.split(/\r?\n/u)) {
            const clean = line.trim();
            if (!clean)
                continue;
            const parsed = JSON.parse(clean);
            if (parsed && typeof parsed === 'object')
                rawObjects.push(parsed);
        }
    }
    return rawObjects.map((obj) => {
        const timestamp = String(obj.timestamp ?? obj.ts ?? obj.time ?? obj.date ?? new Date(0).toISOString());
        const userAgent = String(obj.userAgent ?? obj.user_agent ?? obj.ua ?? obj.ClientRequestUserAgent ?? '');
        const reqPath = String(obj.path ?? obj.url ?? obj.uri ?? obj.request_path ?? obj.ClientRequestURI ?? '/');
        const status = Number(obj.status ?? obj.http_status ?? obj.status_code ?? obj.EdgeResponseStatus ?? 0);
        const ip = obj.ip ?? obj.client_ip ?? obj.ClientIP;
        const asn = obj.asn ?? obj.client_asn;
        const ipVerified = typeof obj.ipVerified === 'boolean' ? obj.ipVerified : undefined;
        return {
            timestamp,
            userAgent,
            path: reqPath,
            status,
            ip: ip !== undefined ? String(ip) : undefined,
            asn: asn !== undefined ? String(asn) : undefined,
            ipVerified,
        };
    });
}
function matchKnownBot(userAgent) {
    const lower = userAgent.toLowerCase();
    // Sort by token length descending to avoid shorter prefixes shadowing specific tokens.
    const ordered = [...STANDARD_AI_AND_SEARCH_CRAWLERS].sort((a, b) => b.userAgent.length - a.userAgent.length);
    for (const bot of ordered) {
        if (lower.includes(bot.userAgent.toLowerCase())) {
            return { userAgent: bot.userAgent, category: bot.category };
        }
    }
    return null;
}
export function analyzeBotLogs(robotsTxt, logRows, options = {}) {
    const groups = parseRobotsTxt(robotsTxt);
    const analyzedAt = options.analyzedAt ?? new Date().toISOString();
    const statsMap = new Map();
    for (const botName of CORE_BOT_ORDER) {
        const spec = STANDARD_AI_AND_SEARCH_CRAWLERS.find((b) => b.userAgent === botName);
        statsMap.set(spec.userAgent, {
            userAgent: spec.userAgent,
            category: spec.category,
            totalHits: 0,
            alignedHits: 0,
            status2xx: 0,
            status403_429: 0,
            status5xx: 0,
            disallowedServed200: 0,
            allowedWafBlocked: 0,
            originErrors: 0,
        });
    }
    let matchedBotRows = 0;
    let alignedCount = 0;
    let disallowedServed200Count = 0;
    let allowedWafBlockedCount = 0;
    let originErrorCount = 0;
    const mismatches = [];
    for (const row of logRows) {
        const matched = matchKnownBot(row.userAgent);
        if (!matched)
            continue;
        matchedBotRows += 1;
        let entry = statsMap.get(matched.userAgent);
        if (!entry) {
            entry = {
                userAgent: matched.userAgent,
                category: matched.category,
                totalHits: 0,
                alignedHits: 0,
                status2xx: 0,
                status403_429: 0,
                status5xx: 0,
                disallowedServed200: 0,
                allowedWafBlocked: 0,
                originErrors: 0,
            };
            statsMap.set(matched.userAgent, entry);
        }
        entry.totalHits += 1;
        if (row.status >= 200 && row.status < 300)
            entry.status2xx += 1;
        if (row.status === 403 || row.status === 429)
            entry.status403_429 += 1;
        if (row.status >= 500)
            entry.status5xx += 1;
        const policy = evaluateRobotsForAgent(groups, matched.userAgent, row.path);
        if (!policy.allowed && row.status >= 200 && row.status < 300) {
            entry.disallowedServed200 += 1;
            disallowedServed200Count += 1;
            mismatches.push({
                timestamp: row.timestamp,
                userAgent: row.userAgent,
                matchedBot: matched.userAgent,
                category: matched.category,
                path: row.path,
                status: row.status,
                robotsAllowed: false,
                matchedRule: policy.matchedRule,
                mismatchType: 'DISALLOWED_BOT_SERVED_200',
                severity: 'error',
                ip: row.ip ?? null,
                asn: row.asn ?? null,
                ipVerified: Boolean(row.ipVerified),
                detail: `Disallowed bot ${matched.userAgent} still getting HTTP ${row.status} on ${row.path} despite ${policy.matchedRule}.`,
            });
        }
        else if (policy.allowed && (row.status === 403 || row.status === 429)) {
            entry.allowedWafBlocked += 1;
            allowedWafBlockedCount += 1;
            mismatches.push({
                timestamp: row.timestamp,
                userAgent: row.userAgent,
                matchedBot: matched.userAgent,
                category: matched.category,
                path: row.path,
                status: row.status,
                robotsAllowed: true,
                matchedRule: policy.matchedRule,
                mismatchType: 'ALLOWED_BOT_WAF_BLOCKED',
                severity: 'error',
                ip: row.ip ?? null,
                asn: row.asn ?? null,
                ipVerified: Boolean(row.ipVerified),
                detail: `Allowed bot ${matched.userAgent} blocked by WAF/rate-limit HTTP ${row.status} on ${row.path} (${policy.matchedRule}).`,
            });
        }
        else if (policy.allowed && row.status >= 500) {
            entry.originErrors += 1;
            originErrorCount += 1;
            mismatches.push({
                timestamp: row.timestamp,
                userAgent: row.userAgent,
                matchedBot: matched.userAgent,
                category: matched.category,
                path: row.path,
                status: row.status,
                robotsAllowed: true,
                matchedRule: policy.matchedRule,
                mismatchType: 'ALLOWED_BOT_ORIGIN_ERROR',
                severity: 'warning',
                ip: row.ip ?? null,
                asn: row.asn ?? null,
                ipVerified: Boolean(row.ipVerified),
                detail: `Allowed bot ${matched.userAgent} hit origin HTTP ${row.status} on ${row.path}.`,
            });
        }
        else {
            entry.alignedHits += 1;
            alignedCount += 1;
        }
    }
    const byBot = [...statsMap.values()].map((s) => {
        let verdict = 'Aligned';
        if (s.totalHits === 0) {
            verdict = 'NoTraffic';
        }
        else if (s.disallowedServed200 > 0 && s.allowedWafBlocked > 0) {
            verdict = 'MixedMismatch';
        }
        else if (s.disallowedServed200 > 0) {
            verdict = 'DisallowedServed200';
        }
        else if (s.allowedWafBlocked > 0) {
            verdict = 'AllowedWafBlocked';
        }
        else if (s.originErrors > 0) {
            verdict = 'OriginError';
        }
        return { ...s, verdict };
    });
    return {
        analyzedAt,
        totalLogRows: logRows.length,
        matchedBotRows,
        alignedCount,
        mismatchCount: mismatches.length,
        disallowedServed200Count,
        allowedWafBlockedCount,
        originErrorCount,
        disclaimer: 'Compares RFC 9309 robots.txt rules against HTTP access logs. Unverified User-Agent strings are spoofable; verify official IP/ASN ranges or reverse DNS before assuming authentic crawler traffic, and note that crawl logs alone do not prove AI citation.',
        byBot,
        mismatches,
    };
}
