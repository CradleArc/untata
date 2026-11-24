export const CROWD_TARGET = 222;

export const NEUTRAL_COUNTS = { o1: 50, o2: 50, o3: 50, o4: 50, custom: 50 };

export function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 根据选项票数计算 222 颗粒子在暗房流场中的位置与几何分布
 */
export function buildCrowd(caseItem, counts = {}) {
  const optionIds = caseItem.locales.en.options.map((option) => option.id);
  const buckets = optionIds.map((id) => ({ id, votes: counts[id] || 0 }));
  buckets.push({ id: 'custom', votes: counts.custom || 0 });

  const totalVotes = buckets.reduce((sum, bucket) => sum + bucket.votes, 0);

  if (totalVotes === 0) {
    const equalWidth = 100 / buckets.length;
    buckets.forEach((bucket, i) => {
      bucket.start = i * equalWidth;
      bucket.width = equalWidth;
    });
  } else {
    let cursor = 0;
    for (const bucket of buckets) {
      bucket.start = (cursor / totalVotes) * 100;
      bucket.width = (bucket.votes / totalVotes) * 100;
      cursor += bucket.votes;
    }
  }

  const marks = [];
  let index = 0;

  buckets.forEach((bucket, bucketIndex) => {
    const count =
      totalVotes === 0
        ? Math.round(CROWD_TARGET / buckets.length)
        : Math.max(1, Math.round((bucket.votes / totalVotes) * CROWD_TARGET));

    for (let i = 0; i < count; i += 1) {
      const random = mulberry32(hashString(`${caseItem.id}:${index}`));
      const x0 = ((index % 16) + 0.5) / 16 * 100 + (random() - 0.5) * 7;
      const y0 = 5 + ((Math.floor(index / 16) % 14) + 0.5) / 14 * 90 + (random() - 0.5) * 7;
      const center = bucket.start + bucket.width / 2;
      const spread = Math.max(1, bucket.width * 0.3);
      const clustered = random() + random() + random() - 1.5;
      const x1 = center + clustered * spread;
      const y1 = 9 + random() * 78;
      const edge = Math.max(0, 1 - Math.abs(x1 - center) / Math.max(1, bucket.width / 2));
      const height = (9 + random() * 13) * (0.68 + 0.5 * edge);
      const delay = Math.round(random() * 120);
      const alpha = 0.07 + random() * 0.07;

      marks.push({
        key: `${bucket.id}-${i}`,
        bucket: bucketIndex,
        x0,
        y0,
        x1,
        y1,
        height,
        delay,
        alpha,
        edge,
      });
      index += 1;
    }
  });

  return { buckets, marks };
}
