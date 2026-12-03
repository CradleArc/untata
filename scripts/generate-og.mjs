import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { getAllCases } from '../src/jury/cases.js';
import { getCategoryName } from '../src/jury/categories.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.resolve(rootDir, 'public/og');

const LOCALES = ['en', 'zh', 'zh-TW', 'ja'];

const CTA_BY_LANG = {
  en: 'Drop the exact line you heard · untata.reheart.fun',
  zh: '写下你听过的那句原话 · untata.reheart.fun',
  'zh-TW': '寫下你聽過的那句原話 · untata.reheart.fun',
  ja: '実際に聞いた一言を残す · untata.reheart.fun',
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapText(text, lang) {
  const isCJK = lang !== 'en';
  const maxUnits = isCJK ? 18 : 34;
  const lines = [];

  if (isCJK) {
    let current = '';
    for (const ch of text) {
      current += ch;
      // 优先在标点处断行，避免把词拆开
      if (/[，。！？、」』”]/.test(ch) && current.length >= 12) {
        lines.push(current);
        current = '';
      } else if (current.length >= maxUnits) {
        lines.push(current);
        current = '';
      }
    }
    if (current) lines.push(current);
  } else {
    const words = text.split(/\s+/);
    let current = '';
    for (const w of words) {
      const next = current ? `${current} ${w}` : w;
      if (next.length > maxUnits && current) {
        lines.push(current);
        current = w;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }

  return lines.slice(0, 3);
}

function buildOgSvg({ question, categoryName, lang }) {
  const lines = wrapText(question, lang);
  const fontSize = lines.length >= 3 ? 44 : 50;
  const lineHeight = Math.round(fontSize * 1.42);
  const startY = 315 - ((lines.length - 1) * lineHeight) / 2;

  const fontFamily =
    lang === 'ja'
      ? '"Yu Mincho", "Hiragino Mincho ProN", "Hiragino Sans", serif'
      : lang === 'zh-TW'
        ? '"Songti TC", "PingFang TC", serif'
        : lang === 'zh'
          ? '"Songti SC", "PingFang SC", serif'
          : '"Iowan Old Style", "Palatino Linotype", Georgia, serif';

  const tspans = lines
    .map(
      (line, idx) =>
        `<text x="600" y="${Math.round(startY + idx * lineHeight)}" text-anchor="middle" fill="#f4efe6" font-family='${fontFamily}' font-size="${fontSize}" font-weight="400" letter-spacing="${lang === 'en' ? '-0.5' : '0'}">${escapeXml(line)}</text>`
    )
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="72%">
      <stop offset="0%" stop-color="#1a222d"/>
      <stop offset="62%" stop-color="#0f151d"/>
      <stop offset="100%" stop-color="#080c11"/>
    </radialGradient>
    <radialGradient id="lamp" cx="50%" cy="48%" r="52%">
      <stop offset="0%" stop-color="rgba(224,162,86,0.13)"/>
      <stop offset="100%" stop-color="rgba(224,162,86,0)"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#lamp)"/>
  <circle cx="600" cy="300" r="225" fill="none" stroke="rgba(244,239,230,0.05)" stroke-width="1"/>
  <circle cx="600" cy="300" r="380" fill="none" stroke="rgba(224,162,86,0.06)" stroke-width="1"/>
  <line x1="160" y1="300" x2="1040" y2="300" stroke="rgba(244,239,230,0.035)" stroke-width="1"/>

  <!-- Top meta -->
  <text x="600" y="103" text-anchor="middle" fill="rgba(244,239,230,0.62)" font-family='"PingFang SC", "Hiragino Sans", -apple-system, sans-serif' font-size="17" letter-spacing="5">${escapeXml(`UNTATA  ·  ${categoryName}`)}</text>

  <!-- Main Question -->
  ${tspans}

  <!-- Bottom CTA bar -->
  <rect x="330" y="512" width="540" height="46" rx="23" fill="#e0a256"/>
  <text x="600" y="541" text-anchor="middle" fill="#17120a" font-family='"PingFang SC", "Hiragino Sans", -apple-system, sans-serif' font-size="17" font-weight="600" letter-spacing="0.5">${escapeXml(CTA_BY_LANG[lang] || CTA_BY_LANG.en)}</text>
</svg>`;
}

async function main() {
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const cases = getAllCases();
  let count = 0;

  for (const c of cases) {
    for (const lang of LOCALES) {
      const loc = c.locales[lang] || c.locales.en;
      const categoryId = loc.category || c.category || 'conflict';
      const categoryName = getCategoryName(categoryId, lang);
      const svg = buildOgSvg({
        question: loc.question,
        categoryName,
        lang,
      });

      const filePath = path.resolve(outDir, `${c.id}-${lang}.png`);
      await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(filePath);
      count += 1;
    }
  }

  console.log(`[generate-og] generated ${count} OG PNGs in public/og/`);
}

main().catch((err) => {
  console.error('[generate-og] error:', err);
  process.exit(1);
});
