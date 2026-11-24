const fs = require('fs');
const sharp = require('sharp');

const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none">
  <defs>
    <linearGradient id="untata-amber" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <circle cx="16" cy="16" r="12.2" stroke="url(#untata-amber)" stroke-width="2.5"/>
  <path d="M11 12v4.8a5 5 0 0 0 10 0V12" stroke="url(#untata-amber)" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

const appleTouchSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180">
  <rect width="180" height="180" fill="#070a12"/>
  <defs>
    <linearGradient id="apple-amber" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <circle cx="90" cy="90" r="54" fill="none" stroke="url(#apple-amber)" stroke-width="8.5"/>
  <path d="M68 72v22a22 22 0 0 0 44 0V72" fill="none" stroke="url(#apple-amber)" stroke-width="8.5" stroke-linecap="round"/>
</svg>`;

async function main() {
  // 1. Write public/favicon.svg
  fs.writeFileSync('/Users/arc/Desktop/Project-2026/untata/public/favicon.svg', svgIcon.trim());

  // 2. Generate public/favicon-32.png
  await sharp(Buffer.from(svgIcon))
    .resize(32, 32)
    .png()
    .toFile('/Users/arc/Desktop/Project-2026/untata/public/favicon-32.png');

  // 3. Generate public/icon-192.png (transparent)
  const svg192 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="192" height="192" fill="none">
    <defs>
      <linearGradient id="untata-amber-192" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
    </defs>
    <circle cx="96" cy="96" r="74" stroke="url(#untata-amber-192)" stroke-width="15"/>
    <path d="M66 72v30a30 30 0 0 0 60 0V72" stroke="url(#untata-amber-192)" stroke-width="15" stroke-linecap="round"/>
  </svg>`;
  await sharp(Buffer.from(svg192))
    .resize(192, 192)
    .png()
    .toFile('/Users/arc/Desktop/Project-2026/untata/public/icon-192.png');

  // 4. Generate public/apple-touch-icon.png (180x180)
  await sharp(Buffer.from(appleTouchSvg))
    .resize(180, 180)
    .png()
    .toFile('/Users/arc/Desktop/Project-2026/untata/public/apple-touch-icon.png');

  console.log('All icons generated successfully!');
}

main().catch(console.error);
