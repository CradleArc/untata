import React, { useEffect, useRef } from 'react';
import { getCategoryTags, getAllTags } from '../categories.js';

/**
 * CrowdCanvas 语料暗流与平滑向心汇聚引擎 (Option B: 确定性缓动汇聚)
 * 1. 提问态：背后的 Tag 记忆粒子在深空中轻缓漫游，自然避让中央输入框，提供回忆线索；
 * 2. 提交瞬间（确定性平滑汇聚）：粒子从当前已知屏幕坐标，沿三次方贝塞尔曲线（Cubic Ease-Out）单向滑向中心，
 *    到达目标前平滑渐隐，无缝交接给前景已展开的 DOM 卡片；
 *    【严禁任何欠阻尼回弹、横跳、绕圈打转或无序乱飞】；
 * 3. 结果态：核心汇聚粒子淡出隐退，非核心 Tag 自然沉入深空底色（微光漫游），视觉焦点 100% 留给前景卡片。
 */

export default function CrowdCanvas({
  fieldResolved,
  bucketId,
  selectedPct = 0,
  lang = 'en',
  categoryId = 'conflict',
  tags = [],
  relevantTags = [],
  matchedTag = '',
}) {
  const canvasRef = useRef(null);
  const shockwaveRef = useRef({ radius: 0, maxRadius: 850, active: false, alpha: 0 });
  const particlesRef = useRef([]);
  const fieldResolvedRef = useRef(fieldResolved);
  fieldResolvedRef.current = fieldResolved;
  const matchedTagRef = useRef(matchedTag);
  matchedTagRef.current = matchedTag;

  const prevFieldResolvedRef = useRef(fieldResolved);
  const convergeStartTimeRef = useRef(fieldResolved ? 0 : null);
  const disperseStartTimeRef = useRef(null);
  const lastCategoryRef = useRef('');
  const lastLangRef = useRef('');

  // 监听 fieldResolved 变化，触发平滑汇聚或离心弥散时间轴
  useEffect(() => {
    const canvas = canvasRef.current;
    const w = canvas?.parentElement?.clientWidth || window.innerWidth;
    const h = canvas?.parentElement?.clientHeight || window.innerHeight;
    const particles = particlesRef.current;

    if (fieldResolved && !prevFieldResolvedRef.current) {
      // 提交瞬间：向心汇聚时间轴启动
      shockwaveRef.current = { radius: 10, maxRadius: 850, active: true, alpha: 0.35 };
      convergeStartTimeRef.current = performance.now();
      disperseStartTimeRef.current = null;

      let relevantIdx = 0;
      particles.forEach((p) => {
        p.startX = p.x;
        p.startY = p.y;
        p.isDispersing = false;
        if (p.isRelevant) {
          p.isConverging = true;
          if (p.text === matchedTag || p.isMatched) {
            p.isMatched = true;
            // 自身选中的核心词：平滑汇向中央核心 Hero 大字区域
            p.targetX = w / 2;
            p.targetY = h * 0.38;
          } else {
            // 其余共识选项：平滑向中央共识场收拢，并在中途渐隐
            p.targetX = w / 2 + (relevantIdx - 4.5) * 36;
            p.targetY = h * 0.58 + ((relevantIdx % 3) - 1) * 20;
            relevantIdx += 1;
          }
        } else {
          p.isConverging = false;
        }
      });
    } else if (!fieldResolved && prevFieldResolvedRef.current) {
      // 关闭结果 / 点击“重新写”：离心平缓弥散时间轴启动（向四周深空优雅回散）
      convergeStartTimeRef.current = null;
      disperseStartTimeRef.current = performance.now();

      particles.forEach((p) => {
        p.isConverging = false;
        p.isMatched = false;
        if (p.isRelevant) {
          p.startX = p.x;
          p.startY = p.y;
          // 目标点为最初生成的深空安全平衡坐标
          p.targetX = p.homeX || p.startX;
          p.targetY = p.homeY || p.startY;
          p.isDispersing = true;
        } else {
          p.isDispersing = false;
        }
      });
    }
    prevFieldResolvedRef.current = fieldResolved;
  }, [fieldResolved, matchedTag]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = null;
    let isVisible = true;

    // 严格按当前分类物理隔离词库池（杜绝前任/暧昧/冷战跨大类混杂）
    const categoryPool = getCategoryTags(categoryId, lang);
    const pool = Array.isArray(categoryPool) && categoryPool.length > 0 ? categoryPool : getAllTags(lang);
    const categoryTags = Array.isArray(tags) && tags.length > 0 ? tags : pool.slice(0, 10);

    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    }

    resize();
    window.addEventListener('resize', resize);

    // 仅在首次挂载或大类切换时重新初始化粒子
    const categoryChanged = lastCategoryRef.current !== categoryId;
    const langChanged = lastLangRef.current !== lang;
    if (particlesRef.current.length === 0 || categoryChanged) {
      lastCategoryRef.current = categoryId;
      lastLangRef.current = lang;

      const particles = [];
      const avoidCx = width / 2;
      const avoidCy = height * 0.45;
      const avoidRx = Math.min(width * 0.46, 520);
      const avoidRy = width < 600 ? 200 : 220;

      // 空间对称平衡生成函数：确保左右两侧与上下四周均匀展布，查重防重叠
      function generateBalancedPosition(index, total, existing) {
        const zone = index % 4; // 0: 左翼, 1: 右翼, 2: 顶部微光区, 3: 底部微光区
        const minDist = width < 600 ? 55 : 75;
        const minDistSq = minDist * minDist;

        for (let attempt = 0; attempt < 12; attempt += 1) {
          let sx, sy;
          if (zone === 0) {
            sx = Math.random() * (width * 0.34);
            sy = height * 0.12 + Math.random() * (height * 0.76);
          } else if (zone === 1) {
            sx = width * 0.66 + Math.random() * (width * 0.34);
            sy = height * 0.12 + Math.random() * (height * 0.76);
          } else if (zone === 2) {
            sx = width * 0.08 + Math.random() * (width * 0.84);
            sy = Math.random() * (height * 0.26);
          } else {
            sx = width * 0.08 + Math.random() * (width * 0.84);
            sy = height * 0.74 + Math.random() * (height * 0.24);
          }

          const edx = sx - avoidCx;
          const edy = sy - avoidCy;
          if ((edx * edx) / (avoidRx * avoidRx) + (edy * edy) / (avoidRy * avoidRy) < 1.0) {
            sx = edx >= 0 ? avoidCx + avoidRx * (1.05 + Math.random() * 0.2) : avoidCx - avoidRx * (1.05 + Math.random() * 0.2);
            sy = edy >= 0 ? avoidCy + avoidRy * (1.05 + Math.random() * 0.2) : avoidCy - avoidRy * (1.05 + Math.random() * 0.2);
          }

          let overlaps = false;
          if (existing && existing.length > 0) {
            for (let k = 0; k < existing.length; k += 1) {
              const dx = sx - existing[k].x;
              const dy = sy - existing[k].y;
              if ((dx * dx) / 1.4 + dy * dy < minDistSq) {
                overlaps = true;
                break;
              }
            }
          }

          if (!overlaps || attempt === 11) {
            return { x: sx, y: sy };
          }
        }
        return { x: 0, y: 0 };
      }

      // 1. 注入与当前选项 100% 对应的专属 Tag 粒子（当前大类共识词）
      for (let i = 0; i < categoryTags.length; i += 1) {
        const text = categoryTags[i];
        const isMatched = text === matchedTag;
        const depth = 2; // 近景
        const fontSize = width < 600 ? 12.5 : 14;
        const baseAlpha = isMatched ? 0.45 : 0.34;
        const dirX = i % 2 === 0 ? 1 : -1;
        const vx = (0.04 + (i % 3) * 0.015) * dirX;
        const vy = (Math.random() - 0.5) * 0.02;

        const pos = generateBalancedPosition(i, categoryTags.length, particles);

        particles.push({
          text,
          x: pos.x,
          y: pos.y,
          homeX: pos.x,
          homeY: pos.y,
          startX: pos.x,
          startY: pos.y,
          targetX: pos.x,
          targetY: pos.y,
          vx,
          vy,
          fontSize,
          depth,
          baseAlpha,
          isRelevant: true,
          isMatched,
          isConverging: false,
          isDispersing: false,
          pulseOffset: Math.random() * Math.PI * 2,
        });
      }

      // 2. 注入环境暗流漫游粒子（100% 局限于当前大类词库池）
      const AMBIENT_COUNT = width < 600 ? 24 : 36;
      for (let i = 0; i < AMBIENT_COUNT; i += 1) {
        const text = pool[(i + categoryTags.length) % pool.length];
        const depth = i % 2; // 远景深/中景
        const fontSize = depth === 0 ? 11 : 12;
        const baseAlpha = depth === 0 ? 0.16 : 0.24;
        const dirX = (i + categoryTags.length) % 2 === 0 ? 1 : -1;
        const vx = (0.03 + depth * 0.015) * dirX;
        const vy = (Math.random() - 0.5) * 0.018;

        const pos = generateBalancedPosition(i + categoryTags.length, AMBIENT_COUNT + categoryTags.length, particles);

        particles.push({
          text,
          x: pos.x,
          y: pos.y,
          homeX: pos.x,
          homeY: pos.y,
          startX: pos.x,
          startY: pos.y,
          targetX: pos.x,
          targetY: pos.y,
          vx,
          vy,
          fontSize,
          depth,
          baseAlpha,
          isRelevant: false,
          isMatched: false,
          isConverging: false,
          isDispersing: false,
          pulseOffset: Math.random() * Math.PI * 2,
        });
      }

      particlesRef.current = particles;
    } else if (langChanged) {
      // 仅切换语言：保持所有粒子的物理坐标 (x, y)、漂浮速度与航向 100% 连贯！
      // 仅原地替换粒子的文字内容，深空粒子绝对不发生跳帧换位
      lastLangRef.current = lang;
      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (p.isRelevant) {
          const newWord = categoryTags[i % categoryTags.length];
          if (newWord) p.text = newWord;
        } else {
          const newWord = pool[(i + categoryTags.length) % pool.length];
          if (newWord) p.text = newWord;
        }
      }
    }

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // 动画循环
    let lastTime = performance.now();

    function render(currentTime) {
      animationId = requestAnimationFrame(render);
      if (!isVisible) return;

      const dt = Math.min(currentTime - lastTime, 64) / 16.66;
      lastTime = currentTime;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.44;

      // 提交瞬间的琥珀微光共振波
      if (shockwaveRef.current.active) {
        const sw = shockwaveRef.current;
        sw.radius += 11 * dt;
        sw.alpha = Math.max(0, 0.35 * (1 - sw.radius / sw.maxRadius));
        if (sw.radius >= sw.maxRadius || sw.alpha <= 0) {
          sw.active = false;
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, sw.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(245, 158, 11, ${sw.alpha * 0.25})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      const safeCx = width / 2;
      const safeCy = height * 0.45;
      const safeRx = Math.min(width * 0.46, 520);
      const safeRy = width < 600 ? 200 : 220;

      const particles = particlesRef.current;
      const isResolved = fieldResolvedRef.current;

      // 计算平滑汇聚进度（550ms 确定性时间轴）
      const DURATION = 550;
      let progress = 1;
      let ease = 1;
      if (isResolved) {
        if (convergeStartTimeRef.current == null) {
          progress = 1;
        } else {
          const elapsed = currentTime - convergeStartTimeRef.current;
          progress = Math.min(1, Math.max(0, elapsed / DURATION));
          // 三次方贝塞尔单向缓动（Cubic Ease-Out: 0.16, 1, 0.3, 1）：由快到极慢，单向不回弹
          ease = 1 - Math.pow(1 - progress, 3);
        }
      }

      // 计算平滑离心弥散进度（点击“重新写”时 550ms 优雅回散至深空）
      let disperseProgress = 1;
      let disperseEase = 1;
      if (!isResolved && disperseStartTimeRef.current != null) {
        const elapsedDisperse = currentTime - disperseStartTimeRef.current;
        disperseProgress = Math.min(1, Math.max(0, elapsedDisperse / DURATION));
        disperseEase = 1 - Math.pow(1 - disperseProgress, 3);
        if (disperseProgress >= 1) {
          disperseStartTimeRef.current = null;
        }
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (isResolved) {
          if (p.isConverging) {
            // 1. 核心共识粒子：确定性平滑向心汇聚，严禁弹性振荡与横跳
            if (progress < 1) {
              p.x = p.startX + (p.targetX - p.startX) * ease;
              p.y = p.startY + (p.targetY - p.startY) * ease;

              // 到达中心前平滑渐隐（进度 35% 开始淡出，85% 完全透明）
              const fadeT = Math.max(0, (progress - 0.35) / 0.5);
              const alphaFactor = Math.max(0, 1 - Math.pow(fadeT, 1.5));

              if (alphaFactor > 0.01) {
                ctx.save();
                ctx.font = `600 ${p.fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                if (p.isMatched) {
                  // 用户选中的核心 Tag：琥珀金微光单向收拢
                  ctx.fillStyle = `rgba(245, 158, 11, ${p.baseAlpha * 1.8 * alphaFactor})`;
                  ctx.shadowColor = 'rgba(245, 158, 11, 0.5)';
                  ctx.shadowBlur = 8;
                } else {
                  // 其余共识 Tag：柔和纯白微光单向滑入中心并淡出
                  ctx.fillStyle = `rgba(248, 250, 252, ${p.baseAlpha * 1.3 * alphaFactor})`;
                  ctx.shadowColor = 'rgba(255, 255, 255, 0.2)';
                  ctx.shadowBlur = 4;
                }

                ctx.fillText(p.text, p.x, p.y);
                ctx.restore();
              }
            }
            // progress >= 1 时，粒子已到达中心并完全透明，零绘制调用，绝对无任何残余打转
          } else {
            // 2. 非核心暗流粒子：优雅降级为深空极淡底色（低透明度缓慢巡航），杜绝与前景 DOM 争抢
            p.vx *= Math.pow(0.97, dt);
            p.vy *= Math.pow(0.97, dt);
            p.x += p.vx * 0.3 * dt;
            p.y += p.vy * 0.3 * dt;

            if (p.x < -80) p.x = width + 40;
            if (p.x > width + 80) p.x = -40;
            if (p.y < -30) p.y = height + 20;
            if (p.y > height + 30) p.y = -20;

            const ambientAlpha = p.baseAlpha * 0.22;
            ctx.font = `500 ${p.fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(226, 232, 240, ${ambientAlpha})`;
            ctx.fillText(p.text, p.x, p.y);
          }
        } else {
          // 未作答状态：包含点击“重新写”时的平滑离心弥散阶段
          if (p.isDispersing) {
            if (disperseProgress < 1) {
              // 离心平滑滑回深空安全位置
              p.x = p.startX + (p.targetX - p.startX) * disperseEase;
              p.y = p.startY + (p.targetY - p.startY) * disperseEase;

              // 透明度柔和恢复至 baseAlpha
              const alphaFactor = Math.min(1, disperseProgress * 1.5);
              ctx.font = `500 ${p.fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = `rgba(226, 232, 240, ${p.baseAlpha * alphaFactor})`;
              ctx.fillText(p.text, p.x, p.y);
            } else {
              // 弥散到位，无缝转入自然漫游
              p.isDispersing = false;
              p.x = p.targetX;
              p.y = p.targetY;
            }
          } else {
            // 深空轻缓漫游，物理避让中央输入框，提供回忆线索
            const edx = p.x - safeCx;
            const edy = p.y - safeCy;
            const normDistSq = (edx * edx) / (safeRx * safeRx) + (edy * edy) / (safeRy * safeRy);
            if (normDistSq < 1.0) {
              const distNorm = Math.sqrt(normDistSq) || 0.001;
              const push = (1.0 - distNorm) * 0.08;
              p.vx += (edx / (safeRx * distNorm)) * push * dt;
              p.vy += (edy / (safeRy * distNorm)) * push * dt;
            }

            p.vx *= Math.pow(0.96, dt);
            p.vy *= Math.pow(0.96, dt);
            const currentSpd = Math.hypot(p.vx, p.vy);
            if (currentSpd > 0.24) {
              p.vx = (p.vx / currentSpd) * 0.24;
              p.vy = (p.vy / currentSpd) * 0.24;
            } else if (currentSpd < 0.035 && currentSpd > 0.0001) {
              p.vx = (p.vx / currentSpd) * 0.07;
              p.vy = (p.vy / currentSpd) * 0.07;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // 粒子间极柔和防叠微推（仅在近距离 < 68px 时轻柔化解，绝无弹跳）
            for (let j = i + 1; j < particles.length; j += 1) {
              const p2 = particles[j];
              const pdx = p2.x - p.x;
              const pdy = p2.y - p.y;
              const distSq = (pdx * pdx) / 1.3 + pdy * pdy;
              const softLimit = 68;
              if (distSq < softLimit * softLimit && distSq > 0.01) {
                const dist = Math.sqrt(distSq);
                const pushDist = (softLimit - dist) * 0.015 * dt;
                const nx = pdx / dist;
                const ny = pdy / dist;
                p.x -= nx * pushDist;
                p.y -= ny * pushDist;
                p2.x += nx * pushDist;
                p2.y += ny * pushDist;
              }
            }

            if (p.x < -80) p.x = width + 40;
            if (p.x > width + 80) p.x = -40;
            if (p.y < -30) p.y = height + 20;
            if (p.y > height + 30) p.y = -20;

            // 弥散期间，环境粒子透明度柔和升回 1.0
            const ambientFade = disperseProgress < 1 ? 0.22 + 0.78 * disperseProgress : 1.0;
            ctx.font = `500 ${p.fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(226, 232, 240, ${p.baseAlpha * ambientFade})`;
            ctx.fillText(p.text, p.x, p.y);
          }
        }
      }
    }

    animationId = requestAnimationFrame(render);

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [categoryId, lang]);

  const fallbackTags =
    Array.isArray(tags) && tags.length > 0
      ? tags
      : getCategoryTags(categoryId, lang) || getAllTags(lang);

  return (
    <div className={`crowd-field ${fieldResolved ? 'is-resolved' : ''}`}>
      <canvas ref={canvasRef} className="crowd-canvas">
        {/* W3C Canvas Accessible Fallback for Search Crawlers & Assistive Tech */}
        <ul className="sr-only">
          {fallbackTags.map((tagText, idx) => (
            <li key={idx}>{tagText}</li>
          ))}
        </ul>
      </canvas>
    </div>
  );
}
