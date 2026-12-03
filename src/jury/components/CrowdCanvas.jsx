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

/* 与标题同源的衬线字族：让耳语像同一本书里撕下来的句子 */
const WORD_FONT =
  '"Iowan Old Style", "Palatino Linotype", "Songti SC", "Songti TC", "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK SC", "Times New Roman", serif';

function cleanMatchText(str) {
  return String(str || '')
    .replace(/[“”"'‘’「」『』,.!?，。！？、…\s]/g, '')
    .toLowerCase();
}

function isTagResonating(tagText, rawQuery) {
  const q = cleanMatchText(rawQuery);
  if (!q) return false;
  const t = cleanMatchText(tagText);
  if (!t) return false;
  if (t.includes(q) || (t.length >= 2 && q.includes(t))) return true;

  // CJK 2-char bigram match for natural partial-phrase resonance
  if (/[\u4e00-\u9fff\u3040-\u30ff]/.test(q) && q.length >= 2) {
    for (let i = 0; i <= q.length - 2; i += 1) {
      if (t.includes(q.slice(i, i + 2))) return true;
    }
  }

  // Latin word match (>= 3 chars)
  const words = String(rawQuery || '').toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length >= 3);
  return words.some((w) => t.includes(w));
}

export default function CrowdCanvas({
  fieldResolved,
  bucketId,
  selectedPct = 0,
  lang = 'en',
  categoryId = 'conflict',
  tags = [],
  relevantTags = [],
  matchedTag = '',
  inputValue = '',
  liveMatchTag = '',
  onSelectTag = null,
}) {
  const canvasRef = useRef(null);
  const shockwaveRef = useRef({ radius: 0, maxRadius: 850, active: false, alpha: 0 });
  const particlesRef = useRef([]);
  const hoveredIndexRef = useRef(-1);
  const onSelectTagRef = useRef(onSelectTag);
  onSelectTagRef.current = onSelectTag;
  const fieldResolvedRef = useRef(fieldResolved);
  fieldResolvedRef.current = fieldResolved;
  const matchedTagRef = useRef(matchedTag);
  matchedTagRef.current = matchedTag;
  const inputValueRef = useRef(inputValue);
  inputValueRef.current = inputValue;
  const liveMatchTagRef = useRef(liveMatchTag);
  liveMatchTagRef.current = liveMatchTag;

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

    // 严格按当前分类物理隔离词库池（杜绝前任/暧昧/冷战跨大类混杂），并全局去重
    const categoryPool = getCategoryTags(categoryId, lang);
    const pool = Array.isArray(categoryPool) && categoryPool.length > 0 ? categoryPool : getAllTags(lang);
    const rawCategoryTags = Array.isArray(tags) && tags.length > 0 ? tags : pool.slice(0, 10);
    const uniqueCategoryTags = Array.from(new Set(rawCategoryTags.filter(Boolean)));
    // 只有前 10 条进入近景；其余同池词条作为远景补充，避免词场只剩孤零零几条
    const seenTexts = new Set(uniqueCategoryTags.slice(0, 10));
    const uniqueAmbientTags = [];
    for (let i = 0; i < pool.length; i += 1) {
      const item = pool[i];
      if (item && !seenTexts.has(item)) {
        seenTexts.add(item);
        uniqueAmbientTags.push(item);
      }
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let safeZone = { left: 0, right: 0, top: 0, bottom: 0 };

    function measureSafeZone() {
      const cRect = canvas.getBoundingClientRect();
      const stageEl = canvas.parentElement;
      const targets = stageEl?.querySelectorAll(
        '.stage-foreground .stage-top-meta, .stage-foreground .stage-heading-block, .stage-foreground .stage-interaction-block'
      );
      if (targets && targets.length > 0 && cRect.width > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        targets.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          minX = Math.min(minX, r.left - cRect.left);
          maxX = Math.max(maxX, r.right - cRect.left);
          minY = Math.min(minY, r.top - cRect.top);
          maxY = Math.max(maxY, r.bottom - cRect.top);
        });
        if (minX !== Infinity) {
          const padX = width < 600 ? 18 : 36;
          const padY = width < 600 ? 22 : 28;
          safeZone = {
            left: minX - padX,
            right: maxX + padX,
            top: minY - padY,
            bottom: maxY + padY,
          };
          return;
        }
      }
      const rx = width < 600 ? Math.min(width * 0.44, 240) : width * 0.3;
      const ry = width < 600 ? height * 0.24 : height * 0.25;
      safeZone = {
        left: width / 2 - rx,
        right: width / 2 + rx,
        top: height * 0.48 - ry,
        bottom: height * 0.48 + ry,
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
      measureSafeZone();
    }

    resize();
    window.addEventListener('resize', resize);

    // 仅在首次挂载或大类切换时重新初始化粒子
    const categoryChanged = lastCategoryRef.current !== categoryId;
    const langChanged = lastLangRef.current !== lang;
    if (categoryChanged || langChanged) {
      requestAnimationFrame(measureSafeZone);
    }
    if (particlesRef.current.length === 0 || categoryChanged) {
      lastCategoryRef.current = categoryId;
      lastLangRef.current = lang;

      const particles = [];
      const isMobile = width < 600;

      // 词场分带：把人群的耳语安排成一个环抱中央的框，而不是随机噪点
      // 上 / 下为主带，左右为副带；中央阅读区绝对留白
      const zoneCycle = isMobile
        ? ['top', 'bottom', 'top', 'bottom', 'top', 'bottom', 'top']
        : [
            'top', 'top', 'right', 'bottom', 'bottom', 'left', 'top',
            'right', 'bottom', 'left', 'top', 'right', 'bottom', 'left',
          ];

      function zoneBounds(zone) {
        if (isMobile) {
          return zone === 'top'
            ? { x0: width * 0.12, x1: width * 0.88, y0: height * 0.13, y1: height * 0.23 }
            : { x0: width * 0.12, x1: width * 0.88, y0: height * 0.74, y1: height * 0.88 };
        }
        if (zone === 'top') {
          return { x0: width * 0.08, x1: width * 0.92, y0: height * 0.1, y1: height * 0.185 };
        }
        if (zone === 'bottom') {
          return { x0: width * 0.08, x1: width * 0.92, y0: height * 0.795, y1: height * 0.905 };
        }
        if (zone === 'left') {
          return {
            x0: Math.max(70, width * 0.035),
            x1: width * 0.165,
            y0: height * 0.27,
            y1: height * 0.73,
          };
        }
        return {
          x0: width * 0.835,
          x1: Math.min(width - 70, width * 0.965),
          y0: height * 0.27,
          y1: height * 0.73,
        };
      }

      // 按字形估算词条宽度：CJK 按 1em，拉丁按 0.52em，供互斥排版使用
      function estimateWidth(text, fontSize) {
        const cjk = (text.match(/[\u3000-\u9fff\u3040-\u30ff]/g) || []).length;
        const latin = Math.max(0, text.length - cjk);
        return cjk * fontSize + latin * fontSize * 0.52;
      }

      // 合并去重后的词条：只保留能呼吸的数量，近景与远景分层
      const targetCount = zoneCycle.length;
      const relevantCount = isMobile ? 4 : 10;
      const items = [
        ...uniqueCategoryTags.slice(0, relevantCount).map((text) => ({
          text,
          isRelevant: true,
        })),
        ...uniqueAmbientTags.slice(0, Math.max(0, targetCount - relevantCount)).map((text) => ({
          text,
          isRelevant: false,
        })),
      ].map((item, i) => {
        const depth = item.isRelevant ? (i % 4 === 0 ? 1 : 2) : 0;
        const fontSize = isMobile
          ? item.isRelevant
            ? 13
            : 11.5
          : item.isRelevant
            ? depth === 1
              ? 16
              : 14.5
            : 12.5;
        return {
          ...item,
          depth,
          fontSize,
          w: estimateWidth(item.text, fontSize),
          h: fontSize * 1.2,
          zone: zoneCycle[i % zoneCycle.length],
        };
      });

      // 每个分区独立排版：按词宽分行，天然零叠字，也不超出视口
      function placeHorizontal(list, zone) {
        const margin = isMobile ? 24 : 84;
        const usable = width - margin * 2;
        const band = zoneBounds(zone);
        const bandY0 = band.y0 + 8;
        const bandY1 = band.y1 - 4;
        const gap = isMobile ? 22 : 36;
        const sorted = [...list].sort((a, b) => b.w - a.w);

        let rows = [];
        const desiredRows = list.length >= 4 ? 2 : 1;
        for (let r = 0; r < desiredRows; r += 1) rows.push({ items: [], width: 0 });

        sorted.forEach((item) => {
          let target = 0;
          for (let r = 1; r < rows.length; r += 1) {
            if (rows[r].width < rows[target].width) target = r;
          }
          rows[target].items.push(item);
          rows[target].width += item.w + (rows[target].items.length > 1 ? gap : 0);
        });

        // 任何一行超过可用宽度时，按容量重新分行，保证绝不横向溢出
        if (rows.some((row) => row.width > usable)) {
          rows = [];
          sorted.forEach((item) => {
            let row = rows.find((candidate) => candidate.width + gap + item.w <= usable);
            if (!row) {
              row = { items: [], width: 0 };
              rows.push(row);
            }
            row.width += (row.items.length ? gap : 0) + item.w;
            row.items.push(item);
          });
        }

        const bandH = bandY1 - bandY0;
        rows.forEach((row, rowIndex) => {
          if (!row.items.length) return;
          const totalW =
            row.items.reduce((sum, item) => sum + item.w, 0) + gap * (row.items.length - 1);
          let x = margin + Math.max(0, (usable - totalW) / 2);
          const y = bandY0 + (bandH * (rowIndex + 0.5)) / rows.length;

          row.items.forEach((item) => {
            item.x = x + item.w / 2 + (Math.random() - 0.5) * (isMobile ? 3 : 10);
            item.y = y + (Math.random() - 0.5) * (isMobile ? 3 : 9);
            x += item.w + gap;
          });
        });
      }

      function placeVertical(list, zone) {
        const band = zoneBounds(zone);
        const centerX = (band.x0 + band.x1) / 2;
        const step = (band.y1 - band.y0) / list.length;
        [...list]
          .sort((a, b) => b.w - a.w)
          .forEach((item, index) => {
            const drift = index % 2 === 0 ? 1 : -1;
            item.x = centerX + drift * (isMobile ? 8 : 22) + (Math.random() - 0.5) * 18;
            item.y = band.y0 + step * (index + 0.5) + (Math.random() - 0.5) * 14;
          });
      }

      const grouped = { top: [], right: [], bottom: [], left: [] };
      items.forEach((item) => {
        grouped[item.zone].push(item);
      });
      placeHorizontal(grouped.top, 'top');
      placeHorizontal(grouped.bottom, 'bottom');
      placeVertical(grouped.left, 'left');
      placeVertical(grouped.right, 'right');

      items.forEach((item, i) => {
        const { text, isRelevant, fontSize, depth } = item;
        const isMatched = text === matchedTag;
        const baseAlpha = isMatched
          ? 0.78
          : isRelevant
            ? depth === 1
              ? 0.68
              : 0.56
            : 0.34;
        const dirX = i % 2 === 0 ? 1 : -1;
        const vx = (0.006 + (depth + 1) * 0.003) * dirX;
        const vy = (Math.random() - 0.5) * 0.004;

        particles.push({
          text,
          w: item.w,
          h: item.h,
          x: item.x,
          y: item.y,
          homeX: item.x,
          homeY: item.y,
          startX: item.x,
          startY: item.y,
          targetX: item.x,
          targetY: item.y,
          vx,
          vy,
          fontSize,
          depth,
          baseAlpha,
          isRelevant,
          isMatched,
          isConverging: false,
          isDispersing: false,
          resonateLevel: 0,
          pulseOffset: Math.random() * Math.PI * 2,
          introAt: performance.now() + i * 55,
        });
      });

      particlesRef.current = particles;
    } else if (langChanged) {
      // 仅切换语言：保持所有粒子的物理坐标 (x, y)、漂浮速度与航向 100% 连贯！
      // 仅原地替换粒子的文字内容，深空粒子绝对不发生跳帧换位
      lastLangRef.current = lang;
      const mergedUnique = [...uniqueCategoryTags, ...uniqueAmbientTags];
      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const newWord = mergedUnique[i];
        if (newWord) p.text = newWord;
      }
    }

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    function findHoveredParticle(clientX, clientY) {
      if (fieldResolvedRef.current) return -1;
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const particles = particlesRef.current;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        if ((p.lastAlpha ?? 1) < 0.08) continue;
        const halfW = Math.max(46, p.text.length * p.fontSize * 0.42);
        const halfH = Math.max(16, p.fontSize * 1.15);
        if (Math.abs(mx - p.x) <= halfW && Math.abs(my - p.y) <= halfH) {
          return i;
        }
      }
      return -1;
    }

    const dragState = {
      index: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      offsetX: 0,
      offsetY: 0,
      vx: 0,
      vy: 0,
      moved: false,
    };
    let suppressNextClick = false;

    const onPointerDown = (e) => {
      if (fieldResolvedRef.current) return;
      const idx = findHoveredParticle(e.clientX, e.clientY);
      if (idx < 0) return;

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const p = particlesRef.current[idx];
      if (!p) return;

      dragState.index = idx;
      dragState.startX = mx;
      dragState.startY = my;
      dragState.lastX = mx;
      dragState.lastY = my;
      dragState.offsetX = p.x - mx;
      dragState.offsetY = p.y - my;
      dragState.vx = 0;
      dragState.vy = 0;
      dragState.moved = false;
      hoveredIndexRef.current = idx;
      canvas.style.cursor = 'grabbing';
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e) => {
      if (dragState.index >= 0) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const p = particlesRef.current[dragState.index];
        if (!p) return;

        if (!dragState.moved && Math.hypot(mx - dragState.startX, my - dragState.startY) >= 5) {
          dragState.moved = true;
        }
        dragState.vx = mx - dragState.lastX;
        dragState.vy = my - dragState.lastY;
        dragState.lastX = mx;
        dragState.lastY = my;
        p.x = mx + dragState.offsetX;
        p.y = my + dragState.offsetY;
        canvas.style.cursor = 'grabbing';
        return;
      }

      const idx = findHoveredParticle(e.clientX, e.clientY);
      hoveredIndexRef.current = idx;
      canvas.style.cursor = idx >= 0 ? 'grab' : '';
    };

    const finishDrag = (e) => {
      if (dragState.index < 0) return;
      const p = particlesRef.current[dragState.index];
      const wasMoved = dragState.moved;
      if (p && wasMoved) {
        p.vx = Math.max(-1.6, Math.min(1.6, dragState.vx * 0.35));
        p.vy = Math.max(-1.6, Math.min(1.6, dragState.vy * 0.35));
        suppressNextClick = true;
      }
      dragState.index = -1;
      dragState.moved = false;
      const idx = e ? findHoveredParticle(e.clientX, e.clientY) : -1;
      hoveredIndexRef.current = idx;
      canvas.style.cursor = idx >= 0 ? 'grab' : '';
      try {
        if (e && canvas.hasPointerCapture?.(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };

    const onPointerLeave = () => {
      if (dragState.index >= 0) return;
      hoveredIndexRef.current = -1;
      canvas.style.cursor = '';
    };

    const onCanvasClick = (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      const idx = findHoveredParticle(e.clientX, e.clientY);
      if (idx >= 0) {
        const p = particlesRef.current[idx];
        if (p?.text && onSelectTagRef.current) {
          onSelectTagRef.current(p.text);
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onCanvasClick);

    // 动画循环
    let lastTime = performance.now();

    function render(currentTime) {
      animationId = requestAnimationFrame(render);
      if (!isVisible || width <= 600) return;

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
          ctx.strokeStyle = `rgba(224, 162, 86, ${sw.alpha * 0.3})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      const safeCx = (safeZone.left + safeZone.right) * 0.5 || width / 2;
      const safeCy = (safeZone.top + safeZone.bottom) * 0.5 || height * 0.48;
      const safeRx = Math.max(1, (safeZone.right - safeZone.left) * 0.5);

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
                ctx.font = `500 ${p.fontSize}px ${WORD_FONT}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                if (p.isMatched) {
                  // 用户选中的核心 Tag：琥珀金微光单向收拢
                  ctx.fillStyle = `rgba(224, 162, 86, ${p.baseAlpha * 1.7 * alphaFactor})`;
                  ctx.shadowColor = 'rgba(224, 162, 86, 0.45)';
                  ctx.shadowBlur = 8;
                } else {
                  // 其余共识 Tag：柔和纯白微光单向滑入中心并淡出
                  ctx.fillStyle = `rgba(244, 239, 230, ${p.baseAlpha * 1.3 * alphaFactor})`;
                  ctx.shadowColor = 'rgba(244, 239, 230, 0.18)';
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

            const ambientAlpha = p.baseAlpha * 0.07;
            ctx.font = `400 ${p.fontSize}px ${WORD_FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(170, 196, 214, ${ambientAlpha})`;
            ctx.fillText(p.text, p.x, p.y);
          }
        } else {
          // 未作答状态：包含点击“重新写”时的平滑离心弥散阶段
          if (p.isDispersing) {
            if (disperseProgress < 1) {
              // 离心平滑滑回深空安全位置
              p.x = p.startX + (p.targetX - p.startX) * disperseEase;
              p.y = p.startY + (p.targetY - p.startY) * disperseEase;

              // 透明度柔和恢复至 baseAlpha（近景暖象牙白 / 远景冷雾蓝分层）
              const alphaFactor = Math.min(1, disperseProgress * 1.5);
              ctx.font = `400 ${p.fontSize}px ${WORD_FONT}`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = p.isRelevant
                ? `rgba(244, 239, 230, ${p.baseAlpha * alphaFactor})`
                : `rgba(170, 196, 214, ${p.baseAlpha * alphaFactor})`;
              ctx.fillText(p.text, p.x, p.y);
            } else {
              // 弥散到位，无缝转入自然漫游
              p.isDispersing = false;
              p.x = p.targetX;
              p.y = p.targetY;
            }
          } else {
            const isDragged = dragState.index === i;

            // 粒子间极柔和防叠微推（只微调速度而非硬改坐标，避免与边界碰撞产生抖动）
            const softLimit = width < 600 ? 48 : 68;
            for (let j = i + 1; j < particles.length; j += 1) {
              const p2 = particles[j];
              const pdx = p2.x - p.x;
              const pdy = p2.y - p.y;
              const distSq = (pdx * pdx) / 1.3 + pdy * pdy;
              if (distSq < softLimit * softLimit && distSq > 0.01) {
                const dist = Math.sqrt(distSq);
                const force = ((softLimit - dist) / softLimit) * 0.008 * dt;
                const nx = pdx / dist;
                const ny = pdy / dist;
                p.vx -= nx * force;
                p.vy -= ny * force;
                p2.vx += nx * force;
                p2.vy += ny * force;
              }
            }

            // 自由漫游：低速舒缓漂浮，不抢占前景阅读注意力
            const wanderAngle = currentTime * 0.00018 + (p.pulseOffset || 0);
            p.vx += Math.cos(wanderAngle) * 0.00035 * dt;
            p.vy += Math.sin(wanderAngle * 1.17) * 0.00035 * dt;

            const currentSpd = Math.hypot(p.vx, p.vy);
            if (currentSpd > 0.14) {
              // 拖拽甩出后的高速平滑衰减回低速巡航
              const damp = Math.pow(0.97, dt);
              p.vx *= damp;
              p.vy *= damp;
            } else if (currentSpd < 0.045 && currentSpd > 0.0001) {
              p.vx = (p.vx / currentSpd) * 0.045;
              p.vy = (p.vy / currentSpd) * 0.045;
            } else if (currentSpd <= 0.0001) {
              p.vx = 0.045 * Math.cos(wanderAngle);
              p.vy = 0.045 * Math.sin(wanderAngle);
            }

            const isHovered = hoveredIndexRef.current === i;
            const rawQuery = inputValueRef.current;
            const hasQuery = Boolean(cleanMatchText(rawQuery));
            const liveClean = cleanMatchText(liveMatchTagRef.current);
            const resonates =
              hasQuery &&
              (isTagResonating(p.text, rawQuery) ||
                (Boolean(liveClean) && cleanMatchText(p.text) === liveClean));
            p.resonateLevel = (p.resonateLevel || 0) + ((resonates ? 1 : 0) - (p.resonateLevel || 0)) * Math.min(1, 0.12 * dt);

            if (!isHovered && !isDragged) {
              if (resonates) {
                const toCenterX = cx - p.x;
                const toCenterY = cy - p.y;
                const distToCenter = Math.hypot(toCenterX, toCenterY);
                if (distToCenter > safeRx + 36) {
                  p.vx += (toCenterX / distToCenter) * 0.012 * dt;
                  p.vy += (toCenterY / distToCenter) * 0.012 * dt;
                }
              }
              p.x += p.vx * dt;
              p.y += p.vy * dt;
            }

            // 柔和边界回弹：避免任何词条被屏幕左右边缘截断
            const edgePadX = width < 600 ? 54 : 92;
            const edgePadYTop = width < 600 ? 70 : 68;
            const edgePadYBot = width < 600 ? 76 : 70;
            if (p.x < edgePadX) {
              p.x = edgePadX;
              p.vx = Math.abs(p.vx);
            } else if (p.x > width - edgePadX) {
              p.x = width - edgePadX;
              p.vx = -Math.abs(p.vx);
            }
            if (p.y < edgePadYTop) {
              p.y = edgePadYTop;
              p.vy = Math.abs(p.vy);
            } else if (p.y > height - edgePadYBot) {
              p.y = height - edgePadYBot;
              p.vy = -Math.abs(p.vy);
            }

            // 中央矩形安全区实测避让：标签外框一旦触及问题/导航/输入框安全区，可见度严格归 0，并施加柔和外推力
            const halfW = (p.w || 60) * 0.52;
            const halfH = (p.h || 16) * 0.65;
            const boxDx = Math.max(0, safeZone.left - (p.x + halfW), (p.x - halfW) - safeZone.right);
            const boxDy = Math.max(0, safeZone.top - (p.y + halfH), (p.y - halfH) - safeZone.bottom);
            const boxDist = Math.hypot(boxDx, boxDy);
            if (!isHovered && !isDragged && boxDist < 12) {
              const pushX = p.x - safeCx;
              const pushY = p.y - safeCy;
              const pushLen = Math.hypot(pushX, pushY) || 1;
              p.vx += (pushX / pushLen) * 0.015 * dt;
              p.vy += (pushY / pushLen) * 0.02 * dt;
            }
            const feather = width < 600 ? 26 : 38;
            const radialT = boxDist <= 0 ? 0 : Math.min(1, boxDist / feather);
            const smoothRadial = radialT * radialT * (3 - 2 * radialT);
            const distFactor = smoothRadial * 1.28;

            const ambientFade = disperseProgress < 1 ? 0.22 + 0.78 * disperseProgress : 1.0;
            const res = p.resonateLevel || 0;
            const queryDim = hasQuery && !resonates && !isHovered ? 0.48 : 1.0;
            const introT = Math.min(1, Math.max(0, (currentTime - (p.introAt || 0)) / 520));
            const intro = 1 - Math.pow(1 - introT, 3);
            const drawAlpha = isHovered
              ? 0.96
              : Math.min(0.94, (p.baseAlpha * distFactor * ambientFade * queryDim + res * 0.58 * radialT) * intro);
            p.lastAlpha = drawAlpha;
            if (drawAlpha < 0.015) continue;
            const scale = 1 + res * 0.06;

            ctx.save();
            ctx.translate(p.x, p.y);
            if (scale !== 1) ctx.scale(scale, scale);
            ctx.font = `${isHovered || res > 0.3 || p.depth === 1 ? 500 : 400} ${p.fontSize}px ${WORD_FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            if (isHovered || res > 0.15) {
              const metrics = ctx.measureText(p.text);
              const padX = 14;
              const pillW = metrics.width + padX * 2;
              const pillH = p.fontSize + 14;
              const rx = -pillW / 2;
              const ry = -pillH / 2;
              const r = pillH / 2;

              ctx.beginPath();
              ctx.roundRect(rx, ry, pillW, pillH, r);
              if (isHovered) {
                ctx.fillStyle = 'rgba(224, 162, 86, 0.14)';
                ctx.strokeStyle = 'rgba(224, 162, 86, 0.55)';
                ctx.shadowColor = 'rgba(224, 162, 86, 0.24)';
                ctx.shadowBlur = 16;
              } else {
                ctx.fillStyle = `rgba(224, 162, 86, ${0.09 * res})`;
                ctx.strokeStyle = `rgba(224, 162, 86, ${0.46 * res})`;
                ctx.shadowColor = `rgba(224, 162, 86, ${0.2 * res})`;
                ctx.shadowBlur = 12 * res;
              }
              ctx.lineWidth = 1;
              ctx.fill();
              ctx.stroke();
            }

            ctx.shadowBlur = 0;
            if (isHovered) {
              ctx.fillStyle = 'rgba(248, 224, 186, 0.98)';
            } else if (res > 0.35) {
              ctx.fillStyle = `rgba(245, 205, 144, ${0.74 + 0.26 * res})`;
            } else {
              ctx.fillStyle = p.isRelevant
                ? `rgba(244, 239, 230, ${drawAlpha})`
                : `rgba(170, 196, 214, ${drawAlpha})`;
            }
            ctx.fillText(p.text, 0, 0);
            ctx.restore();
          }
        }
      }
    }

    animationId = requestAnimationFrame(render);

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', finishDrag);
      canvas.removeEventListener('pointercancel', finishDrag);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onCanvasClick);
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
