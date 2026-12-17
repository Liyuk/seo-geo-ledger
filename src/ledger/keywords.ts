import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { LedgerDocument } from '../shared/types.ts';
import { parseStaticDocument } from './gsc-core.ts';

export * from './gsc-core.ts';

export async function extractStaticDocuments(
  distDir: string,
  origin: string,
): Promise<LedgerDocument[]> {
  async function walkHtml(dir: string): Promise<string[]> {
    const out: string[] = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...(await walkHtml(full)));
      else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
    }
    return out;
  }

  const docs: LedgerDocument[] = [];
  for (const file of await walkHtml(distDir)) {
    const rel = path.relative(distDir, file).split(path.sep).join('/');
    if (rel === '404.html') continue;
    const route =
      rel === 'index.html'
        ? '/'
        : rel.endsWith('/index.html')
          ? `/${rel.slice(0, -'index.html'.length)}`
          : `/${rel.replace(/\.html$/u, '')}/`;
    const parsed = parseStaticDocument(await readFile(file, 'utf8'), route, origin);
    if (parsed) docs.push(parsed);
  }
  return docs;
}
