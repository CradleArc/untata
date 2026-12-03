import type { APIRoute } from 'astro';
import { SITE, homeAlternates, casesAlternates, linesAlternates } from '../lib/seo.js';
import { getAllCases } from '../jury/cases.js';
import { getAllLineEntries } from '../lib/lines-seo.js';

/** 站点地图在构建期生成，全量收录首页、往期索引、全部案件页与单句长尾页 */
export const GET: APIRoute = () => {
  const urls: string[] = homeAlternates()
    .filter((item) => item.hreflang !== 'x-default')
    .map((item) => item.href);

  // 往期索引列表页（4语言）
  for (const item of casesAlternates().filter((i) => i.hreflang !== 'x-default')) {
    urls.push(item.href);
  }

  // 全部具体案件页面
  const allCases = getAllCases();
  for (const c of allCases) {
    for (const item of casesAlternates(c.id).filter((i) => i.hreflang !== 'x-default')) {
      urls.push(item.href);
    }
  }

  // 全部单句原话长尾页（66句 * 4语言 = 264页）
  const allLines = getAllLineEntries();
  for (const line of allLines) {
    for (const item of linesAlternates(line.slug).filter((i) => i.hreflang !== 'x-default')) {
      urls.push(item.href);
    }
  }


  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
