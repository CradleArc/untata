import React, { useEffect, useRef, useState } from 'react';
import { t } from '../../i18n/index.js';
import { getCategoryName } from '../categories.js';

function stripQuotes(str) {
  return String(str || '').replace(/[“”"'‘’「」『』]/g, '').trim();
}

function wrapCanvasText(ctx, text, maxWidth, maxLines = 3) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const lines = [];
  let current = '';

  const tokens = clean.includes(' ') ? clean.split(/(\s+)/) : Array.from(clean);
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const testLine = current + token;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else if (!current && token.trim()) {
      // 单个超长词按字符拆分
      for (const ch of Array.from(token)) {
        if (ctx.measureText(current + ch).width <= maxWidth) {
          current += ch;
        } else {
          lines.push(current.trim());
          current = ch;
        }
      }
    } else {
      if (current.trim()) lines.push(current.trim());
      current = token.trimStart();
    }
  }
  if (current.trim()) lines.push(current.trim());

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    trimmed[maxLines - 1] = `${last}…`;
    return trimmed;
  }
  return lines;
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

  // 纯前端原生高分辨率 4:5 竖屏镜像海报生成 (1620 x 2025，1.5x Retina 清晰度)
  const handleSaveImage = async () => {
    setGenerating(true);
    try {
      const canvas = document.createElement('canvas');
      const width = 1080;
      const height = 1350;
      const scale = 1.5;
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(scale, scale);

      // 1. 底色与清透暮蓝光场（与主站统一亮度与色温）
      const bgGrad = ctx.createRadialGradient(width / 2, 160, 60, width / 2, height / 2, 920);
      bgGrad.addColorStop(0, '#1c2f52');
      bgGrad.addColorStop(0.52, '#10192d');
      bgGrad.addColorStop(1, '#090f1d');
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

      // 5. 核心问题情境 (Question：第一视觉，按像素宽度自动换行)
      ctx.fillStyle = '#ffffff';
      ctx.font = '400 34px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.16)';
      ctx.shadowBlur = 16;

      const questionLines = wrapCanvasText(ctx, questionText, width - 176, 3);
      let questionY = questionLines.length > 1 ? 196 : 210;
      questionLines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, questionY + idx * 44);
      });
      const questionEndY = questionY + Math.max(0, questionLines.length - 1) * 44;
      ctx.shadowBlur = 0;

      // 问题下方微细琥珀金流光线
      const dividerY = questionEndY + 26;
      const qGrad = ctx.createLinearGradient(width / 2 - 30, 0, width / 2 + 30, 0);
      qGrad.addColorStop(0, 'transparent');
      qGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.6)');
      qGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = qGrad;
      ctx.fillRect(width / 2 - 30, dividerY, 60, 1.5);

      // 6. Hero Quote 回答原话（第二视觉，按像素宽度自动换行）
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.font = '400 28px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';

      let quoteY = dividerY + 62;
      const rawQuote = stripQuotes(quote);
      const quoteLines = wrapCanvasText(ctx, rawQuote, width - 176, 3);
      quoteLines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, quoteY + idx * 38);
      });
      quoteY += Math.max(0, quoteLines.length - 1) * 38;

      // 8. Hero 百分比大字（仅在命中预设共识桶时展示，custom 不显示误导性 0%）
      let sublineY = quoteY + 58;
      if (!isCustom) {
        const pctY = quoteY + 115;
        ctx.fillStyle = '#ffffff';
        ctx.font = '400 108px "Songti SC", "Source Han Serif SC", Georgia, serif';
        ctx.textAlign = 'center';

        const pctNumStr = String(pct);
        const numWidth = ctx.measureText(pctNumStr).width;
        const startX = width / 2 - 16;
        ctx.fillText(pctNumStr, startX, pctY);

        ctx.fillStyle = '#f59e0b';
        ctx.font = '400 46px "Songti SC", "Source Han Serif SC", Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText('%', startX + numWidth / 2 + 6, pctY - 36);
        sublineY = pctY + 52;
      }

      // 9. 副标（与 Web 结果页保持完全一致，自动换行防溢出）
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '400 20px "Songti SC", "Source Han Serif SC", Georgia, serif';
      ctx.textAlign = 'center';
      const statementLines = wrapCanvasText(ctx, statement, width - 176, 2);
      statementLines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, sublineY + idx * 28);
      });
      const statementEndY = sublineY + Math.max(0, statementLines.length - 1) * 28;

      // 10. 手机/Reddit 友好型极简细线共识行（Top 3，去框线留足呼吸感）
      const cardX = 96;
      const cardW = width - 192;
      const rowH = 96;
      const startY = Math.min(Math.max(statementEndY + 64, 720), height - 140 - rowH * 3);

      topRows.slice(0, 3).forEach((row, index) => {
        const y = startY + index * rowH;
        const isUserChoice = row.id === bucketId;
        const rowPct = Math.round(row.pct || 0);

        if (index > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cardX, y);
          ctx.lineTo(cardX + cardW, y);
          ctx.stroke();
        }

        // 左侧百分比
        ctx.fillStyle = isUserChoice ? '#f59e0b' : '#fbbf24';
        ctx.font = '500 30px "Songti SC", "Source Han Serif SC", Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${rowPct}%`, cardX, y + 58);

        // 右侧完整原话（按实际宽度省略，不硬截短英文）
        ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.font = '400 22px "Songti SC", "Source Han Serif SC", Georgia, serif';
        ctx.textAlign = 'right';
        const rawText = stripQuotes(row.text || row.tag || '');
        const fitted = wrapCanvasText(ctx, rawText, cardW - 110, 1)[0] || '';
        ctx.fillText(fitted, cardX + cardW, y + 56);
      });

      // 11. 底部分割线与品牌域名
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(88, height - 115);
      ctx.lineTo(width - 88, height - 115);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = '400 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`UNTATA · ${t(lang, 'share.title')}`, 88, height - 66);

      ctx.textAlign = 'right';
      ctx.fillText('untata.reheart.fun', width - 88, height - 66);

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
