import React from 'react';

function seededRandom(index, salt) {
  const n = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildSeeds(width, height, cols, rows, extraCount) {
  const seeds = [];
  const cellW = width / cols;
  const cellH = height / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      const x = (c + 0.5 + (seededRandom(idx, 1) - 0.5) * 0.92) * cellW;
      const y = (r + 0.5 + (seededRandom(idx, 2) - 0.5) * 0.92) * cellH;
      seeds.push([
        Math.max(8, Math.min(width - 8, x)),
        Math.max(8, Math.min(height - 8, y)),
      ]);
    }
  }

  for (let i = 0; i < extraCount; i += 1) {
    seeds.push([
      seededRandom(i + 500, 3) * width,
      seededRandom(i + 500, 4) * height,
    ]);
  }

  return seeds;
}

function clipPolygonByBisector(poly, px, py, qx, qy) {
  const nx = qx - px;
  const ny = qy - py;
  const mx = (px + qx) * 0.5;
  const my = (py + qy) * 0.5;
  const out = [];

  for (let i = 0; i < poly.length; i += 1) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    const da = (ax - mx) * nx + (ay - my) * ny;
    const db = (bx - mx) * nx + (by - my) * ny;
    const aIn = da <= 0;
    const bIn = db <= 0;

    if (aIn && bIn) {
      out.push([bx, by]);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push([ax + t * (bx - ax), ay + t * (by - ay)]);
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push([ax + t * (bx - ax), ay + t * (by - ay)]);
      out.push([bx, by]);
    }
  }

  return out;
}

const COOL_NAMES = ['cool-a', 'cool-b', 'cool-c', 'cool-d'];
const WARM_NAMES = ['warm-a', 'warm-b', 'warm-c'];

/**
 * 生成 Voronoi 暗玻璃镜面切面，供主舞台碎镜与分享卡片共用。
 */
export function buildMirrorShards({
  width = 1440,
  height = 900,
  cols = 16,
  rows = 10,
  extraCount = 120,
  maxNeighborDist = 340,
  shardScale = 1,
} = {}) {
  const seeds = buildSeeds(width, height, cols, rows, extraCount);
  const bounds = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];

  const far = [];
  const mid = [];
  const near = [];

  for (let i = 0; i < seeds.length; i += 1) {
    const [px, py] = seeds[i];
    let poly = bounds;

    for (let j = 0; j < seeds.length; j += 1) {
      if (i === j) continue;
      const [qx, qy] = seeds[j];
      if (Math.hypot(qx - px, qy - py) > maxNeighborDist) continue;
      poly = clipPolygonByBisector(poly, px, py, qx, qy);
      if (poly.length < 3) break;
    }

    if (poly.length < 3) continue;

    const cx = poly.reduce((sum, [x]) => sum + x, 0) / poly.length;
    const cy = poly.reduce((sum, [, y]) => sum + y, 0) / poly.length;
    const scaledPoly =
      shardScale === 1
        ? poly
        : poly.map(([x, y]) => [
            cx + (x - cx) * shardScale,
            cy + (y - cy) * shardScale,
          ]);
    const pointsAttr = scaledPoly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const distFromCenter = Math.hypot(
      (cx - width / 2) / (width * 0.36),
      (cy - height / 2) / (height * 0.4)
    );
    const isNearGlow = distFromCenter < 0.88;
    const depthPick = seededRandom(i, 9);
    const layer = depthPick > 0.78 && distFromCenter > 0.32 ? 2 : depthPick < 0.35 ? 0 : 1;

    const gradientName = isNearGlow
      ? WARM_NAMES[i % WARM_NAMES.length]
      : COOL_NAMES[i % COOL_NAMES.length];

    const stroke =
      layer === 2
        ? isNearGlow
          ? 'rgba(244, 206, 148, 0.26)'
          : 'rgba(244, 239, 230, 0.17)'
        : layer === 1
          ? isNearGlow
            ? 'rgba(224, 162, 86, 0.15)'
            : 'rgba(244, 239, 230, 0.09)'
          : 'rgba(244, 239, 230, 0.05)';

    const item = { pointsAttr, gradientName, stroke };
    if (layer === 2) near.push(item);
    else if (layer === 1) mid.push(item);
    else far.push(item);
  }

  return { far, mid, near };
}

export function MirrorShardDefs({ idPrefix }) {
  return (
    <defs>
      <linearGradient id={`${idPrefix}-cool-a`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f4efe6" stopOpacity="0.045" />
        <stop offset="55%" stopColor="#f4efe6" stopOpacity="0.01" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-cool-b`} x1="100%" y1="0%" x2="10%" y2="100%">
        <stop offset="0%" stopColor="#f4efe6" stopOpacity="0.035" />
        <stop offset="65%" stopColor="#f4efe6" stopOpacity="0.006" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-cool-c`} x1="20%" y1="100%" x2="90%" y2="0%">
        <stop offset="0%" stopColor="#f4efe6" stopOpacity="0.03" />
        <stop offset="100%" stopColor="#f4efe6" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-cool-d`} x1="85%" y1="90%" x2="15%" y2="10%">
        <stop offset="0%" stopColor="#d9e3f0" stopOpacity="0.032" />
        <stop offset="65%" stopColor="#f4efe6" stopOpacity="0.005" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-warm-a`} x1="100%" y1="50%" x2="0%" y2="20%">
        <stop offset="0%" stopColor="#e0a256" stopOpacity="0.056" />
        <stop offset="60%" stopColor="#f4efe6" stopOpacity="0.014" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-warm-b`} x1="0%" y1="50%" x2="100%" y2="80%">
        <stop offset="0%" stopColor="#e0a256" stopOpacity="0.048" />
        <stop offset="60%" stopColor="#f4efe6" stopOpacity="0.01" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-warm-c`} x1="30%" y1="0%" x2="70%" y2="100%">
        <stop offset="0%" stopColor="#f5c98a" stopOpacity="0.052" />
        <stop offset="55%" stopColor="#e0a256" stopOpacity="0.012" />
        <stop offset="100%" stopColor="#090c10" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}
