import React, { useEffect, useRef, useState } from 'react';
import { domToBlob } from 'modern-screenshot';
import { t } from '../../i18n/index.js';
import { getCategoryName } from '../categories.js';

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

  // 使用 modern-screenshot 直接导出预览卡片 DOM，保证 100% 所见即所得与极速导出
  const handleSaveImage = async () => {
    if (!cardRef.current) return;
    setGenerating(true);
    try {
      const blob = await domToBlob(cardRef.current, {
        scale: 3,
        type: 'image/jpeg',
        quality: 0.92,
        backgroundColor: '#090f1d',
      });
      if (!blob) return;

      const fileName = `untata-card-${caseItem.caseNumber}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `Untata · #${caseItem.caseNumber}`,
            text: `${quote} — ${statement}`,
          });
          return;
        } catch {
          // 用户取消分享或环境限制，回退到直接下载
        }
      }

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
          <div className="share-card-stardust" aria-hidden="true" />

          {/* 顶部标示 */}
          <div className="share-card-header">
            <span className="share-card-brand">UNTATA</span>
            <span className="share-card-issue">
              #{caseItem.caseNumber} · {displayCategory}
            </span>
          </div>

          {/* 核心问题情境 */}
          <div className="share-card-question-box">
            <h3 className="share-card-question">{questionText}</h3>
            <div className="share-card-question-divider" aria-hidden="true" />
          </div>

          {/* 主页结果 1:1 镜像视界：问题直承回答，去掉冗余标签 */}
          <div className="share-card-body">
            <h2 className="share-card-hero-quote">{stripQuotes(quote)}</h2>

            {!isCustom && (
              <div className="share-card-hero-pct">
                <span className="pct-num">{pct}</span>
                <span className="pct-sign">%</span>
              </div>
            )}

            <div className="share-card-subline">
              <span>{statement}</span>
            </div>

            {/* 极简细线群体共识列表（Top 3，去框线留足呼吸感） */}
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
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{generating ? '生成中…' : t(lang, 'result.saveImage')}</span>
          </button>

          <button
            type="button"
            className="share-btn-secondary"
            onClick={handleCopyLink}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{copied ? t(lang, 'result.copied') : t(lang, 'result.copyLink')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
