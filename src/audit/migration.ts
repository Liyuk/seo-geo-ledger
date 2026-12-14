import type {
  MigrationAction,
  MigrationAuditReport,
  MigrationAuditRow,
  MigrationRule,
  PageContractReport,
} from '../shared/types.ts';

export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/u, '');
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]!;
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i += 1;
      row.push(cell);
      cell = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

const VALID_ACTIONS = new Set<MigrationAction>([
  'redirect_301',
  'redirect_308',
  'merge',
  'gone_410',
  'not_found_404',
  'keep',
]);

export function parseMigrationCsv(csvText: string): MigrationRule[] {
  const [header, ...body] = parseCsvMatrix(csvText);
  if (!header) return [];
  const idx: Record<string, number> = {};
  header.forEach((col, i) => {
    idx[col.trim().toLowerCase()] = i;
  });

  const requiredCols = ['old_url', 'action'];
  for (const col of requiredCols) {
    if (idx[col] === undefined) {
      throw new Error(`Migration CSV missing required column "${col}".`);
    }
  }

  const pick = (cells: string[], name: string) =>
    idx[name] !== undefined ? (cells[idx[name]!] ?? '').trim() : '';

  return body.map((cells) => ({
    old_url: pick(cells, 'old_url'),
    new_url: pick(cells, 'new_url'),
    action: (pick(cells, 'action') || 'keep') as MigrationAction,
    reason: pick(cells, 'reason'),
    canonical_target: pick(cells, 'canonical_target'),
    owner: pick(cells, 'owner'),
    test_case: pick(cells, 'test_case'),
    rollback_note: pick(cells, 'rollback_note'),
  }));
}

function normPath(urlOrPath: string): string {
  if (!urlOrPath) return '';
  if (/^https?:\/\//iu.test(urlOrPath)) {
    return new URL(urlOrPath).pathname;
  }
  return urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
}

export function auditMigrationRules(
  rules: MigrationRule[],
  contractReport?: PageContractReport,
): MigrationAuditReport {
  const redirectMap = new Map<string, MigrationRule>();
  for (const rule of rules) {
    const oldP = normPath(rule.old_url);
    if (['redirect_301', 'redirect_308', 'merge'].includes(rule.action)) {
      redirectMap.set(oldP, rule);
    }
  }

  const indexableRoutes = contractReport
    ? new Set(contractReport.pages.filter((p) => !p.noindex).map((p) => p.route))
    : null;

  const chains: string[][] = [];
  const cycles: string[][] = [];
  const canonicalConflicts: string[] = [];
  const homepageDumps: string[] = [];

  const rows: MigrationAuditRow[] = rules.map((rule) => {
    const issues: string[] = [];
    const oldPath = normPath(rule.old_url);
    const newPath = normPath(rule.new_url);
    const canonicalPath = normPath(rule.canonical_target);

    if (!oldPath) issues.push('Missing old_url.');
    if (!VALID_ACTIONS.has(rule.action)) {
      issues.push(`Unsupported migration action "${rule.action}".`);
    }
    if (!rule.reason) issues.push('Missing migration reason.');
    if (!rule.owner) issues.push('Missing owner.');
    if (!rule.rollback_note) issues.push('Missing rollback_note.');

    const isRedirect = ['redirect_301', 'redirect_308', 'merge'].includes(rule.action);
    let hops = 0;

    if (isRedirect) {
      if (!newPath) {
        issues.push(`Action ${rule.action} requires non-empty new_url.`);
      } else {
        // Trace chain / cycle
        const visited = [oldPath];
        let cursor = newPath;
        hops = 1;
        while (redirectMap.has(cursor)) {
          visited.push(cursor);
          if (visited.slice(0, -1).includes(cursor) || cursor === oldPath) {
            cycles.push([...visited]);
            issues.push(`Redirect cycle detected: ${visited.join(' -> ')}`);
            break;
          }
          const next = redirectMap.get(cursor)!;
          cursor = normPath(next.new_url);
          hops += 1;
          if (visited.length > 10) {
            issues.push(`Redirect chain exceeded 10 hops: ${visited.join(' -> ')}`);
            break;
          }
        }
        if (hops > 1 && !cycles.some((c) => c[0] === oldPath)) {
          chains.push([oldPath, ...visited.slice(1), cursor]);
          issues.push(`Multi-hop redirect chain (${hops} hops) -> ${cursor}; flatten to 1 hop.`);
        }
        if (oldPath === newPath) {
          cycles.push([oldPath, newPath]);
          issues.push(`Self-redirect loop on ${oldPath}.`);
        }

        // Canonical check
        if (!canonicalPath) {
          canonicalConflicts.push(oldPath);
          issues.push('Missing canonical_target for redirect/merge rule.');
        } else if (canonicalPath !== newPath) {
          canonicalConflicts.push(oldPath);
          issues.push(`canonical_target (${canonicalPath}) !== new_url (${newPath}).`);
        }

        // Check destination exists as indexable built page when dist report is available
        if (indexableRoutes && !indexableRoutes.has(newPath)) {
          issues.push(`Target ${newPath} is not an indexable route in dist/.`);
        }

        // Home-page dump guard
        if (oldPath !== '/' && newPath === '/' && rule.action !== 'merge') {
          homepageDumps.push(oldPath);
          issues.push(`Antipattern: redirecting ${oldPath} to homepage "/"; use 404/410 or 1:1 target.`);
        }
      }
    }

    const tested = Boolean(rule.test_case && rule.test_case.trim().length > 0);
    if (!tested) {
      issues.push('No test_case recorded; unverified mapping does not count toward coverage.');
    }

    return {
      ...rule,
      status: issues.length === 0 ? 'Pass' : 'Fail',
      hops,
      tested,
      issues,
    };
  });

  const testedActions = rows.filter((r) => r.tested && r.status === 'Pass').length;
  const totalOldUrls = rows.length;

  return {
    totalOldUrls,
    testedActions,
    passedActions: rows.filter((r) => r.status === 'Pass').length,
    failedActions: rows.filter((r) => r.status === 'Fail').length,
    mappingCoverage: totalOldUrls > 0 ? testedActions / totalOldUrls : 0,
    chains,
    cycles,
    canonicalConflicts,
    homepageDumps,
    rows,
  };
}

export async function verifyLiveMigrationHops(
  rules: MigrationRule[],
  origin: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ url: string; expectedTarget: string; actualStatus: number; location: string | null; passed: boolean }[]> {
  const base = origin.replace(/\/+$/u, '');
  const results = [];
  for (const rule of rules) {
    if (!['redirect_301', 'redirect_308'].includes(rule.action)) continue;
    const oldUrl = /^https?:\/\//iu.test(rule.old_url)
      ? rule.old_url
      : `${base}${normPath(rule.old_url)}`;
    const expectedTarget = /^https?:\/\//iu.test(rule.new_url)
      ? rule.new_url
      : `${base}${normPath(rule.new_url)}`;

    const res = await fetchImpl(oldUrl, { redirect: 'manual' });
    const location = res.headers.get('location');
    const resolvedLocation = location ? new URL(location, oldUrl).toString() : null;
    const expectedStatus = rule.action === 'redirect_308' ? 308 : 301;
    results.push({
      url: oldUrl,
      expectedTarget,
      actualStatus: res.status,
      location: resolvedLocation,
      passed: res.status === expectedStatus && resolvedLocation === expectedTarget,
    });
  }
  return results;
}
