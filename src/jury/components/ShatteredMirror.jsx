import React, { useEffect, useRef } from 'react';
import { buildMirrorShards, MirrorShardDefs } from '../modules/mirror-facets.jsx';

const VIEW_W = 1440;
const VIEW_H = 900;

const { far: FAR_SHARDS, mid: MID_SHARDS, near: NEAR_SHARDS } = buildMirrorShards({
  width: VIEW_W,
  height: VIEW_H,
  cols: 16,
  rows: 10,
  extraCount: 120,
});

/**
 * 全局碎镜隔层（置于幕前输入与幕后结果之间）：
 * - ask：碎镜呈 3D 裂开态，隔开幕前与幕后并隐约透出底层结果
 * - healing：提交后的 Loading 过渡，所有碎片向接缝合拢拼合
 * - result：镜面合拢为完整暗玻璃切面，清晰显影幕后结果
 */
export default function ShatteredMirror({ stage = 'ask' }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia?.('(pointer: coarse)').matches) return undefined;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      el.style.setProperty('--mx', currentX.toFixed(4));
      el.style.setProperty('--my', currentY.toFixed(4));
      if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const handleMove = (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const stateClass =
    stage === 'healing'
      ? 'is-healing'
      : stage === 'result'
        ? 'is-result'
        : 'is-ask';

  return (
    <div
      ref={rootRef}
      className={`shattered-mirror ${stateClass}`}
      aria-hidden="true"
    >
      <div className="shattered-mirror-veil" />

      <svg
        className="mirror-layer mirror-layer-mid"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <MirrorShardDefs idPrefix="shard" />
        <g strokeWidth="0.55" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.65">
          {FAR_SHARDS.map((shard, idx) => (
            <polygon
              key={idx}
              className="mirror-shard"
              points={shard.pointsAttr}
              fill={`url(#shard-${shard.gradientName})`}
              stroke={shard.stroke}
            />
          ))}
        </g>
        <g strokeWidth="0.65" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
          {MID_SHARDS.map((shard, idx) => (
            <polygon
              key={idx}
              className="mirror-shard"
              points={shard.pointsAttr}
              fill={`url(#shard-${shard.gradientName})`}
              stroke={shard.stroke}
            />
          ))}
        </g>
      </svg>

      <svg
        className="mirror-layer mirror-layer-near"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <MirrorShardDefs idPrefix="shard-near" />
        <g className="mirror-near-shadow" transform="translate(0, 8)">
          {NEAR_SHARDS.map((shard, idx) => (
            <polygon
              key={idx}
              className="mirror-shard"
              points={shard.pointsAttr}
              fill="rgba(4, 6, 9, 0.72)"
            />
          ))}
        </g>
        <g strokeWidth="0.85" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
          {NEAR_SHARDS.map((shard, idx) => (
            <polygon
              key={idx}
              className="mirror-shard"
              points={shard.pointsAttr}
              fill={`url(#shard-near-${shard.gradientName})`}
              stroke={shard.stroke}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
