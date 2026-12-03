import React, { useEffect, useRef, useState } from 'react';
import { domToBlob } from 'modern-screenshot';
import { t } from '../../i18n/index.js';
import { getCategoryName } from '../categories.js';
import { buildMirrorShards, MirrorShardDefs } from '../modules/mirror-facets.jsx';

const CARD_W = 430;
const CARD_H = 573;
const CARD_SHARDS = buildMirrorShards({
  width: CARD_W,
  height: CARD_H,
  cols: 7,
  rows: 10,
  extraCount: 34,
  maxNeighborDist: 200,
  shardScale: 0.88,
});

function stripQuotes(str) {
  return String(str || '').replace(/^[“”"'‘’「」『』]+|[“”"'‘’「」『』]+$/g, '').trim();
}

export default function ShareModal({
  isOpen,
  onClose,
  caseItem,
  lang = 'en',
  quote = '',
  pct = 0,
  showHeroPct,
  statement = '',
  countLabel = '',
  category = '',
  topRows = [],
  bucketId = null,
}) {
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !caseItem) return null;

  const locale = caseItem.locales?.[lang] || caseItem.locales?.en || {};
  const questionText = locale.question || caseItem.question || '';
  const displayCategory = category || getCategoryName(caseItem.category, lang);
  const isCustom = bucketId === 'custom';
  const shouldShowHeroPct = (showHeroPct ?? !isCustom) && pct > 0;
  const [quoteOpen, quoteClose] = lang === 'ja' ? ['「', '」'] : ['“', '”'];
  const cleanHeroQuote = stripQuotes(quote);

  // 使用 modern-screenshot 直接导出预览卡片 DOM，保证 100% 所见即所得与极速导出
  const handleSaveImage = async () => {
    if (!cardRef.current) return;
    setGenerating(true);
    try {
      const blob = await domToBlob(cardRef.current, {
        scale: 3,
        type: 'image/jpeg',
        quality: 0.92,
        backgroundColor: '#080c11',
      });
      if (!blob) return;

      const fileName = `untata-card-${caseItem.id}.jpg`;
      const link = document.createElement('a');
      link.download = fileName;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Failed to export image:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = window.location.href;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="share-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'share.title')}
    >
      <div className="share-modal-container">
        {/* 关闭按钮 */}
        <button
          type="button"
          className="share-btn-close"
          onClick={onClose}
          aria-label={t(lang, 'result.close')}
        >
          ✕
        </button>

        {/* 1:1 视界镜像海报主体 */}
        <div ref={cardRef} className="share-card-frame">
          <svg
            className="share-card-facets"
            viewBox={`0 0 ${CARD_W} ${CARD_H}`}
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            aria-hidden="true"
          >
            <MirrorShardDefs idPrefix="share-shard" />
            <g strokeWidth="0.55" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.65">
              {CARD_SHARDS.far.map((shard, idx) => (
                <polygon
                  key={`far-${idx}`}
                  points={shard.pointsAttr}
                  fill={`url(#share-shard-${shard.gradientName})`}
                  stroke={shard.stroke}
                />
              ))}
            </g>
            <g strokeWidth="0.65" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
              {CARD_SHARDS.mid.map((shard, idx) => (
                <polygon
                  key={`mid-${idx}`}
                  points={shard.pointsAttr}
                  fill={`url(#share-shard-${shard.gradientName})`}
                  stroke={shard.stroke}
                />
              ))}
            </g>
            <g opacity="0.55" transform="translate(0, 6)">
              {CARD_SHARDS.near.map((shard, idx) => (
                <polygon
                  key={`near-shadow-${idx}`}
                  points={shard.pointsAttr}
                  fill="rgba(4, 6, 9, 0.72)"
                />
              ))}
            </g>
            <g strokeWidth="0.85" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
              {CARD_SHARDS.near.map((shard, idx) => (
                <polygon
                  key={`near-${idx}`}
                  points={shard.pointsAttr}
                  fill={`url(#share-shard-${shard.gradientName})`}
                  stroke={shard.stroke}
                />
              ))}
            </g>
          </svg>
          <div className="share-card-stardust" aria-hidden="true" />

          {/* 顶部标示 */}
          <div className="share-card-header">
            <span className="share-card-brand">UNTATA</span>
            <span className="share-card-issue">
              {displayCategory}
            </span>
          </div>

          {/* 核心问题情境 */}
          <div className="share-card-question-box">
            <h3 className="share-card-question">{questionText}</h3>
            <div className="share-card-question-divider" aria-hidden="true" />
          </div>

          {/* 主页结果 1:1 镜像视界：以台词原话为主角，无群体比例时留白 */}
          <div className="share-card-body">
            <h2 className="share-card-hero-quote">
              {cleanHeroQuote ? `${quoteOpen}${cleanHeroQuote}${quoteClose}` : ''}
            </h2>

            {shouldShowHeroPct && (
              <>
                <div className="share-card-hero-pct">
                  <span className="pct-num">{pct}</span>
                  <span className="pct-sign">%</span>
                </div>
                <div className="share-card-subline">
                  <span>{t(lang, 'share.consensusLine')}</span>
                </div>
              </>
            )}

            {/* 极简细线群体共识列表（Top 3，无 >0% 选项时不渲染空容器） */}
            {topRows.length > 0 && (
              <div className="share-card-satellites">
                {topRows.slice(0, 3).map((row, index) => {
                  const isUserChoice = row.id === bucketId;
                  const rowPct = Math.round(row.pct || 0);
                  const tierLevel = isUserChoice || index === 0 ? 1 : index <= 2 ? 2 : index <= 5 ? 3 : 4;
                  return (
                    <div
                      key={row.id || index}
                      className={`share-satellite-node tier-${tierLevel} ${isUserChoice ? 'is-user-choice' : ''}`}
                    >
                      <span className="share-satellite-pct">{rowPct}%</span>
                      <span className="share-satellite-quote">{stripQuotes(row.text || row.tag)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 底部印记 */}
          <div className="share-card-footer">
            <span>UNTATA · {t(lang, 'share.title')}</span>
            <span className="share-card-domain">untata.reheart.fun</span>
          </div>
        </div>

        {/* 底部操作胶囊 */}
        <div className="share-modal-actions">
          <button
            type="button"
            className="share-btn-primary"
            onClick={handleSaveImage}
            disabled={generating}
          >
            <span>
              {generating
                ? (lang === 'en' ? 'Saving…' : '生成中…')
                : t(lang, 'result.saveImage')}
            </span>
          </button>

          <button
            type="button"
            className="share-btn-secondary"
            onClick={handleCopyLink}
          >
            <span>{copied ? t(lang, 'result.copied') : t(lang, 'result.copyLink')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
