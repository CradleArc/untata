import React, { useEffect, useRef, useState } from 'react';
import { t } from '../../i18n/index.js';
import { getCategoryName } from '../categories.js';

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

  // 纯前端原生高分辨率 1:1 视界镜像海报生成 (1080 x 1440 2x Retina)
  const handleSaveImage = async () => {
    setGenerating(true);
    try {
      const canvas = document.createElement('canvas');
      const width = 1080;
      const height = 1440;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. 底色与深空穹顶径向渐变
      const bgGrad = ctx.createRadialGradient(width / 2, 280, 60, width / 2, height / 2, 850);
      bgGrad.addColorStop(0, '#121c33');
      bgGrad.addColorStop(0.5, '#070a13');
      bgGrad.addColorStop(1, '#030508');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. 边缘柔光框
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(48, 48, width - 96, height - 96, 24);
        ctx.stroke();
      } else {
        ctx.strokeRect(48, 48, width - 96, height - 96);
      }

      // 3. 散落微星点缀
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      const stars = [
        [120, 180, 2], [960, 210, 2.5], [160, 580, 1.5], [920, 720, 2],
        [110, 1120, 2], [950, 1280, 2.5], [540, 180, 1.8], [280, 940, 1.5]
      ];
      stars.forEach(([sx, sy, r]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 琥珀金微星
      ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
      ctx.beginPath();
      ctx.arc(820, 360, 2.5, 0, Math.PI * 2);
      ctx.arc(220, 1260, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // 4. 顶部标示：UNTATA | #018 · 前任
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.letterSpacing = '0.22em';
      ctx.textAlign = 'left';
      ctx.fillText('UNTATA', 88, 112);

      ctx.fillStyle = '#f59e0b';
      ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`#${caseItem.caseNumber} · ${displayCategory}`, width - 88, 112);

      // 顶部分割线
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(88, 142);
      ctx.lineTo(width - 88, 142);
      ctx.stroke();

      // 5. 核心问题情境 (Question)
      const questionText = locale.question || '';
      ctx.fillStyle = '#ffffff';
      ctx.font = '500 28px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.16)';
      ctx.shadowBlur = 16;

      let questionEndY = 205;
      if (questionText.length > 28) {
        ctx.fillText(questionText.slice(0, 28), width / 2, 192);
        ctx.fillText(questionText.slice(28), width / 2, 230);
        questionEndY = 230;
      } else {
        ctx.fillText(questionText, width / 2, 205);
        questionEndY = 205;
      }
      ctx.shadowBlur = 0;

      // 问题下方微细琥珀金流光线
      const dividerY = questionEndY + 22;
      const qGrad = ctx.createLinearGradient(width / 2 - 30, 0, width / 2 + 30, 0);
      qGrad.addColorStop(0, 'transparent');
      qGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.6)');
      qGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = qGrad;
      ctx.fillRect(width / 2 - 30, dividerY, 60, 1.5);

      // 6. Kicker: 你写下的 · 前任
      const kickerY = dividerY + 38;
      const kickerText = `${t(lang, 'result.yourLine')} · ${displayCategory}`;
      ctx.fillStyle = '#f59e0b';
      ctx.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.letterSpacing = '0.2em';
      ctx.textAlign = 'center';
      ctx.fillText(kickerText.toUpperCase(), width / 2, kickerY);

      // 7. Hero Quote 原话大字
      ctx.fillStyle = '#ffffff';
      ctx.font = '400 38px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
      ctx.shadowBlur = 24;

      let quoteY = kickerY + 50;
      let rawQuote = quote;
      if (rawQuote.length > 28) {
        ctx.fillText(rawQuote.slice(0, 28), width / 2, quoteY);
        ctx.fillText(rawQuote.slice(28), width / 2, quoteY + 44);
        quoteY += 44;
      } else {
        ctx.fillText(rawQuote, width / 2, quoteY);
      }
      ctx.shadowBlur = 0;

      // 8. Hero 百分比大字 (100%)
      const pctY = quoteY + 115;
      ctx.fillStyle = '#ffffff';
      ctx.font = '400 110px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      
      const pctNumStr = String(pct);
      const numWidth = ctx.measureText(pctNumStr).width;
      
      // 居中排布数字与 %
      const startX = width / 2 - 16;
      ctx.fillText(pctNumStr, startX, pctY);

      // % 符号使用琥珀金
      ctx.fillStyle = '#f59e0b';
      ctx.font = '400 48px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('%', startX + numWidth / 2 + 6, pctY - 38);

      // 9. 副标：100% 的人也听到过类似的话 · 今日已有 4 条回答
      const sublineY = pctY + 50;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.font = '400 19px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      const fullSubline = `${statement}  ·  ${countLabel}`;
      ctx.fillText(fullSubline, width / 2, sublineY);
      ctx.fillText(fullSubline, width / 2, sublineY);

      // 9. 4-3-2 星丛卫星群落
      // 预设 9 颗星丛在 1080 宽度下的三行居中坐标与适宜宽度
      const satelliteSlots = [
        // 第一行 4 颗
        { x: 190, y: 645, w: 180 },
        { x: 425, y: 645, w: 180 },
        { x: 655, y: 645, w: 180 },
        { x: 890, y: 645, w: 180 },
        // 第二行 3 颗
        { x: 275, y: 840, w: 220 },
        { x: 540, y: 840, w: 220 },
        { x: 805, y: 840, w: 220 },
        // 第三行 2 颗
        { x: 390, y: 1035, w: 260 },
        { x: 690, y: 1035, w: 260 },
      ];

      topRows.slice(0, 9).forEach((row, index) => {
        const slot = satelliteSlots[index];
        if (!slot) return;

        const isUserChoice = row.id === bucketId;
        const rowPct = Math.round(row.pct || 0);
        const tierLevel = isUserChoice || index === 0 ? 1 : index <= 2 ? 2 : index <= 5 ? 3 : 4;
        const opacity = tierLevel === 1 ? 1 : tierLevel === 2 ? 0.84 : tierLevel === 3 ? 0.68 : 0.52;

        // 百分比
        ctx.fillStyle = isUserChoice ? '#f59e0b' : `rgba(255, 255, 255, ${opacity})`;
        ctx.font = '500 26px "Songti SC", "Source Han Serif SC", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${rowPct}%`, slot.x, slot.y);

        // 原话引用
        ctx.fillStyle = `rgba(226, 232, 240, ${opacity * 0.95})`;
        ctx.font = '400 18px "Songti SC", "Source Han Serif SC", Georgia, serif';
        
        let text = row.text || row.tag || '';
        // 自动折行或截断以防溢出
        if (text.length > 14) {
          ctx.fillText(text.slice(0, 13), slot.x, slot.y + 30);
          const secondLine = text.length > 26 ? text.slice(13, 25) + '…' : text.slice(13);
          ctx.fillText(secondLine, slot.x, slot.y + 54);
        } else {
          ctx.fillText(text, slot.x, slot.y + 32);
        }
      });

      // 10. 底部分割线与品牌域名
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(88, 1270);
      ctx.lineTo(width - 88, 1270);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = '400 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('UNTATA · 记录关系中的真实原话', 88, 1320);

      ctx.textAlign = 'right';
      ctx.fillText('untata.reheart.fun', width - 88, 1320);

      // 导出并唤起系统原生分享或下载
      canvas.toBlob(async (blob) => {
        if (!blob) return;

        const file = new File([blob], `untata-card-${caseItem.caseNumber}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: `Untata · #${caseItem.caseNumber}`,
              text: `${quote} — ${statement}`,
            });
            setGenerating(false);
            return;
          } catch {
            // 用户取消分享或环境限制，优雅回退到直接保存
          }
        }

        const link = document.createElement('a');
        link.download = `untata-card-${caseItem.caseNumber}.png`;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);
        setGenerating(false);
      }, 'image/png');
    } catch (err) {
      console.error('Failed to export image:', err);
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

          {/* 主页结果 1:1 镜像视界 */}
          <div className="share-card-body">
            <span className="share-card-kicker">
              {t(lang, 'result.yourLine')} · {displayCategory}
            </span>
            <h2 className="share-card-hero-quote">{quote}</h2>

            <div className="share-card-hero-pct">
              <span className="pct-num">{pct}</span>
              <span className="pct-sign">%</span>
            </div>

            <div className="share-card-subline">
              <span>{statement}</span>
              <span aria-hidden="true">·</span>
              <span>{countLabel}</span>
            </div>

            {/* 星丛回响共识场 4-3-2 聚落 */}
            <div className="share-card-satellites">
              {topRows.map((row, index) => {
                const isUserChoice = row.id === bucketId;
                const rowPct = Math.round(row.pct || 0);
                const tierLevel = isUserChoice || index === 0 ? 1 : index <= 2 ? 2 : index <= 5 ? 3 : 4;
                return (
                  <div
                    key={row.id || index}
                    className={`share-satellite-node tier-${tierLevel} ${isUserChoice ? 'is-user-choice' : ''}`}
                  >
                    <span className="share-satellite-pct">{rowPct}%</span>
                    <span className="share-satellite-quote">{row.text || row.tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 底部印记 */}
          <div className="share-card-footer">
            <span>UNTATA 关系原话记录</span>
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
