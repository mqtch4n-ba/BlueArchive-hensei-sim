// High-DPI HTML5 Canvas 2D renderer for Blue Archive ranking formation cards
(function () {
  const imageCache = new Map();
  let onImageLoadedCb = null;

  function setOnImageLoaded(cb) {
    onImageLoadedCb = cb;
  }

  function loadImage(url, fallbackUrl = null) {
    if (!url) return null;
    const cached = imageCache.get(url);
    if (cached) {
      if (cached.status === 'loaded') return cached.img;
      if (cached.status === 'error' && fallbackUrl) return loadImage(fallbackUrl, null);
      return null;
    }

    const entry = { status: 'loading', img: new Image() };
    entry.img.crossOrigin = 'anonymous';
    imageCache.set(url, entry);

    entry.img.onload = () => {
      entry.status = 'loaded';
      if (onImageLoadedCb) onImageLoadedCb();
    };
    entry.img.onerror = () => {
      entry.status = 'error';
      if (fallbackUrl && !imageCache.has(fallbackUrl)) {
        loadImage(fallbackUrl, null);
      }
      if (onImageLoadedCb) onImageLoadedCb();
    };
    entry.img.src = url;
    return null;
  }

  function getTheme(themeId) {
    switch (themeId) {
      case 'light-ba':
        return {
          id: 'light-ba',
          transparent: false,
          bgTop: '#f5f9fe',
          bgBottom: '#dfeefb',
          headerTop: '#1d3257',
          headerBottom: '#132440',
          headerText: '#ffffff',
          headerMuted: '#9fd7ff',
          panelBg: 'rgba(255, 255, 255, 0.88)',
          panelBorder: 'rgba(0, 148, 224, 0.28)',
          cardBg: '#e4eef8',
          cardBorder: '#ffffff',
          cardShadow: 'rgba(20, 48, 84, 0.18)',
          text: '#16243d',
          muted: '#526582',
          accent: '#00a8f3',
          accent2: '#128afa',
          stripeColor: 'rgba(0, 168, 243, 0.06)',
          footerBg: 'rgba(22, 42, 74, 0.06)',
          emptyBg: 'rgba(218, 232, 246, 0.72)',
          emptyBorder: 'rgba(100, 130, 170, 0.45)',
          memoBg: 'rgba(224, 238, 252, 0.8)',
          ribbonBg: '#1c2f50',
          ribbonText: '#ffffff',
          startBg: 'rgba(255, 255, 255, 0.9)',
          startBorder: 'rgba(0, 148, 224, 0.3)',
          subPillBg: 'rgba(22, 42, 74, 0.82)',
          subPillText: '#f8fafc',
        };
      case 'black-x':
        return {
          id: 'black-x',
          transparent: false,
          bgTop: '#0d1117',
          bgBottom: '#141a24',
          headerTop: '#121822',
          headerBottom: '#0a0e14',
          headerText: '#f8fafc',
          headerMuted: '#7dd3fc',
          panelBg: 'rgba(24, 31, 44, 0.92)',
          panelBorder: 'rgba(56, 189, 248, 0.28)',
          cardBg: '#1e2636',
          cardBorder: 'rgba(255, 255, 255, 0.18)',
          cardShadow: 'rgba(0, 0, 0, 0.45)',
          text: '#f1f5f9',
          muted: '#94a3b8',
          accent: '#38bdf8',
          accent2: '#0ea5e9',
          stripeColor: 'rgba(56, 189, 248, 0.04)',
          footerBg: 'rgba(255, 255, 255, 0.03)',
          emptyBg: 'rgba(30, 38, 54, 0.55)',
          emptyBorder: 'rgba(148, 163, 184, 0.32)',
          memoBg: 'rgba(15, 23, 42, 0.72)',
          ribbonBg: '#0ea5e9',
          ribbonText: '#08121f',
          startBg: 'rgba(15, 23, 42, 0.78)',
          startBorder: 'rgba(56, 189, 248, 0.25)',
          subPillBg: 'rgba(2, 6, 23, 0.88)',
          subPillText: '#e2e8f0',
        };
      case 'transparent':
        return {
          id: 'transparent',
          transparent: true,
          bgTop: 'transparent',
          bgBottom: 'transparent',
          headerTop: 'rgba(20, 32, 56, 0.92)',
          headerBottom: 'rgba(16, 26, 46, 0.92)',
          headerText: '#ffffff',
          headerMuted: '#8dd6ff',
          panelBg: 'rgba(18, 30, 52, 0.84)',
          panelBorder: 'rgba(0, 184, 255, 0.42)',
          cardBg: 'rgba(30, 46, 74, 0.9)',
          cardBorder: 'rgba(255, 255, 255, 0.32)',
          cardShadow: 'rgba(0, 0, 0, 0.35)',
          text: '#ffffff',
          muted: '#cbd5e1',
          accent: '#00b8ff',
          accent2: '#38bdf8',
          stripeColor: 'rgba(255, 255, 255, 0.035)',
          footerBg: 'rgba(14, 24, 42, 0.75)',
          emptyBg: 'rgba(30, 41, 59, 0.5)',
          emptyBorder: 'rgba(148, 163, 184, 0.45)',
          memoBg: 'rgba(15, 23, 42, 0.65)',
          ribbonBg: '#00a8f3',
          ribbonText: '#ffffff',
          startBg: 'rgba(15, 23, 42, 0.72)',
          startBorder: 'rgba(56, 189, 248, 0.35)',
          subPillBg: 'rgba(15, 23, 42, 0.88)',
          subPillText: '#f8fafc',
        };
      case 'dark-ba':
      default:
        return {
          id: 'dark-ba',
          transparent: false,
          bgTop: '#1a2742',
          bgBottom: '#131d33',
          headerTop: '#243a63',
          headerBottom: '#192948',
          headerText: '#ffffff',
          headerMuted: '#8dd6ff',
          panelBg: 'rgba(31, 47, 77, 0.92)',
          panelBorder: 'rgba(0, 184, 255, 0.32)',
          cardBg: '#273a5e',
          cardBorder: 'rgba(255, 255, 255, 0.28)',
          cardShadow: 'rgba(8, 14, 28, 0.42)',
          text: '#f8fafc',
          muted: '#a6bad6',
          accent: '#00b8ff',
          accent2: '#22a6f2',
          stripeColor: 'rgba(255, 255, 255, 0.035)',
          footerBg: 'rgba(10, 18, 34, 0.35)',
          emptyBg: 'rgba(23, 36, 62, 0.6)',
          emptyBorder: 'rgba(141, 214, 255, 0.32)',
          memoBg: 'rgba(16, 26, 46, 0.65)',
          ribbonBg: '#00a8f3',
          ribbonText: '#ffffff',
          startBg: 'rgba(16, 26, 46, 0.68)',
          startBorder: 'rgba(0, 184, 255, 0.28)',
          subPillBg: 'rgba(11, 18, 32, 0.86)',
          subPillText: '#f1f5f9',
        };
    }
  }

  const FONT_MAIN = '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
  const FONT_DISPLAY = '"M PLUS 1p", "Noto Sans JP", "Hiragino Kaku Gothic ProN", sans-serif';

  // Helper: rounded rect path
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // Helper: skewed parallelogram path
  function skewRectPath(ctx, x, y, w, h, skewPx) {
    ctx.beginPath();
    ctx.moveTo(x + skewPx, y);
    ctx.lineTo(x + w + skewPx, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }

  // Helper: crisp 5-point star
  function drawStar(ctx, cx, cy, outerR, innerR, fill, stroke = null, strokeW = 1) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeW;
      ctx.stroke();
    }
  }

  // Helper: cover-fit image inside current clip rect with upward face bias
  function drawImageCover(ctx, img, x, y, w, h, yBias = 0.14) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const ir = iw / ih;
    const br = w / h;
    let sw, sh, sx, sy;
    if (ir > br) {
      sh = ih;
      sw = ih * br;
      sx = (iw - sw) / 2;
      sy = 0;
    } else {
      sw = iw;
      sh = iw / br;
      sx = 0;
      sy = (ih - sh) * yBias;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function truncateText(ctx, text, maxW) {
    if (!text) return '';
    if (ctx.measureText(text).width <= maxW) return text;
    let s = text;
    while (s.length > 0 && ctx.measureText(s + '…').width > maxW) {
      s = s.slice(0, -1);
    }
    return s + '…';
  }

  function formatSkillsText(skills) {
    if (!Array.isArray(skills)) return 'MMMM';
    const ex = Number(skills[0]) >= 5 ? 'M' : String(skills[0] || 1);
    const rest = [1, 2, 3].map((i) => (Number(skills[i]) >= 10 ? 'M' : String(skills[i] || 1)));
    return ex + rest.join('');
  }

  function getRankPalette(rankStr) {
    const n = parseInt(String(rankStr || '').replace(/[^\d]/g, ''), 10);
    if (n === 1) return { bg1: '#f59e0b', bg2: '#fde047', text: '#3a2200', border: '#fef08a' };
    if (n === 2) return { bg1: '#94a3b8', bg2: '#e2e8f0', text: '#1e293b', border: '#f8fafc' };
    if (n === 3) return { bg1: '#b45309', bg2: '#f59e0b', text: '#fffbeb', border: '#fde68a' };
    if (!Number.isNaN(n) && n > 0 && n <= 20000) {
      return { bg1: '#0284c7', bg2: '#67e8f9', text: '#082f49', border: '#cffafe' };
    }
    return { bg1: '#334155', bg2: '#64748b', text: '#ffffff', border: '#94a3b8' };
  }

  // Compute exact layout dimensions and slot rects
  function computeLayout(state) {
    const opts = state.options;
    const isMF = !!state.multiFloor;
    const sCount = isMF ? 6 : 4;
    const pCount = isMF ? 4 : 2;

    const padX = 24;
    const padTop = 20;
    const padBottom = opts.showFooter ? 12 : 20;

    const headerH = 112;
    const headerGap = 16;

    const cardW = isMF ? 92 : 114;
    const cardH = isMF ? 114 : 138;
    const cardGap = isMF ? 8 : 11;
    const skewPx = 12;

    const extraBottom =
      (opts.showSkills ? 19 : 0) +
      (opts.showEquip ? 19 : 0) +
      (opts.showPotential ? 16 : 0);

    const ribbonW = 66;
    const groupLabelH = 22;
    const sectionGap = isMF ? 18 : 24;
    const startBoxW = opts.showStartSkillBox ? (isMF ? 122 : 116) : 0;
    const startBoxGap = opts.showStartSkillBox ? 16 : 0;

    const strikersW = sCount * cardW + (sCount - 1) * cardGap;
    const specialsW = pCount * cardW + (pCount - 1) * cardGap;

    const innerContentW = ribbonW + 16 + strikersW + sectionGap + specialsW + startBoxGap + startBoxW + skewPx + 18;
    const logicalW = Math.max(isMF ? 1180 : 1020, innerContentW + padX * 2);

    const partyInnerTop = 12;
    const partyCardsH = groupLabelH + 7 + cardH + extraBottom;
    const partyGap = 14;
    const memoH = 28;

    const parties = state.parties;
    let curY = padTop + headerH + headerGap;
    const partyRects = [];
    const slotRects = [];

    parties.forEach((party, pIdx) => {
      const hasMemo = opts.showPartyMemo && !!party.memo?.trim();
      const rowH = partyInnerTop + partyCardsH + (hasMemo ? memoH + 8 : 0) + 12;

      const x0 = padX;
      const cardsX0 = x0 + ribbonW + 16;
      const cardsY0 = curY + partyInnerTop + groupLabelH + 7;

      const pRect = {
        pIdx,
        x: x0,
        y: curY,
        w: logicalW - padX * 2,
        h: rowH,
        ribbonX: x0 + 10,
        ribbonY: curY + 12,
        ribbonW: ribbonW - 6,
        ribbonH: rowH - 24,
        cardsX0,
        cardsY0,
        strikersW,
        specialsX0: cardsX0 + strikersW + sectionGap,
        specialsW,
        startBoxX: cardsX0 + strikersW + sectionGap + specialsW + startBoxGap + skewPx * 0.5,
        startBoxW,
        hasMemo,
        memoY: curY + partyInnerTop + partyCardsH + 8,
      };
      partyRects.push(pRect);

      for (let i = 0; i < party.strikers.length; i++) {
        const sx = cardsX0 + i * (cardW + cardGap);
        slotRects.push({
          pIdx,
          group: 'strikers',
          sIdx: i,
          x: sx,
          y: cardsY0,
          w: cardW,
          h: cardH,
          skewPx,
        });
      }

      for (let i = 0; i < party.specials.length; i++) {
        const sx = pRect.specialsX0 + i * (cardW + cardGap);
        slotRects.push({
          pIdx,
          group: 'specials',
          sIdx: i,
          x: sx,
          y: cardsY0,
          w: cardW,
          h: cardH,
          skewPx,
        });
      }

      curY += rowH + partyGap;
    });

    const footerH = opts.showFooter ? 30 : 0;
    const logicalH = curY - partyGap + padBottom + footerH;

    return {
      logicalW,
      logicalH,
      padX,
      padTop,
      headerH,
      cardW,
      cardH,
      cardGap,
      skewPx,
      groupLabelH,
      extraBottom,
      footerH,
      partyRects,
      slotRects,
    };
  }

  function render(canvas, state, options = {}) {
    const BA = window.BAState;
    const opts = state.options;
    const header = state.header;
    const theme = getTheme(opts.theme);
    const scale = options.scale ?? 1;
    const forExport = !!options.forExport;

    const layout = computeLayout(state);
    const { logicalW, logicalH } = layout;

    canvas.width = Math.round(logicalW * scale);
    canvas.height = Math.round(logicalH * scale);
    canvas.style.width = `${logicalW}px`;
    canvas.style.height = `${logicalH}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);

    // 1. Background
    if (!theme.transparent) {
      const bgGrad = ctx.createLinearGradient(0, 0, logicalW, logicalH);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(1, theme.bgBottom);
      roundRectPath(ctx, 0, 0, logicalW, logicalH, forExport ? 0 : 10);
      ctx.fillStyle = bgGrad;
      ctx.fill();

      // Subtle diagonal decorative lines
      ctx.save();
      roundRectPath(ctx, 0, 0, logicalW, logicalH, forExport ? 0 : 10);
      ctx.clip();
      ctx.strokeStyle = theme.stripeColor;
      ctx.lineWidth = 14;
      for (let x = -logicalH; x < logicalW + logicalH; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + logicalH * 0.55, logicalH);
        ctx.stroke();
      }
      // Top cyan glow bar
      const glow = ctx.createLinearGradient(0, 0, logicalW, 0);
      glow.addColorStop(0, '#00c8ff');
      glow.addColorStop(0.55, '#0094e8');
      glow.addColorStop(1, '#ffd54f');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, logicalW, 4);
      ctx.restore();
    }

    // 2. Header Banner
    const hx = layout.padX;
    const hy = layout.padTop;
    const hw = logicalW - layout.padX * 2;
    const hh = layout.headerH;

    const raid = BA.getRaid(header.raidKey);
    const diff = BA.DIFFICULTIES.find((d) => d.id === header.difficulty) || BA.DIFFICULTIES[1];
    const isRaidMode = header.mode === 'total_assault' || header.mode === 'grand_assault' || header.mode === 'multifloor';

    ctx.save();
    roundRectPath(ctx, hx, hy, hw, hh, 10);
    ctx.clip();

    const hGrad = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
    hGrad.addColorStop(0, theme.headerTop);
    hGrad.addColorStop(1, theme.headerBottom);
    ctx.fillStyle = hGrad;
    ctx.fillRect(hx, hy, hw, hh);

    // Subtle geometric slanted sheen in header
    ctx.fillStyle = 'rgba(0, 184, 255, 0.12)';
    skewRectPath(ctx, hx + hw * 0.48, hy - 4, 150, hh + 8, 42);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    skewRectPath(ctx, hx + hw * 0.62, hy - 4, 70, hh + 8, 42);
    ctx.fill();

    // Boss Lobby Portrait background
    if (opts.showBossArt && opts.showHeaderBoss && isRaidMode && raid?.devName) {
      const bossImg = loadImage(BA.SCHALE_IMG.raidLobby(raid.devName));
      if (bossImg) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        const bw = Math.min(340, hw * 0.36);
        const bx = hx + hw - bw - (opts.showHeaderRank || opts.showHeaderScore ? 150 : 0);
        drawImageCover(ctx, bossImg, bx, hy, bw, hh, 0.32);
        ctx.restore();

        // Smooth fade masks so boss art blends seamlessly
        const maskL = ctx.createLinearGradient(bx, 0, bx + 95, 0);
        maskL.addColorStop(0, theme.headerTop);
        maskL.addColorStop(1, 'rgba(25, 41, 72, 0)');
        ctx.fillStyle = maskL;
        ctx.fillRect(bx, hy, 95, hh);

        const maskR = ctx.createLinearGradient(bx + bw - 95, 0, bx + bw, 0);
        maskR.addColorStop(0, 'rgba(25, 41, 72, 0)');
        maskR.addColorStop(1, theme.headerBottom);
        ctx.fillStyle = maskR;
        ctx.fillRect(bx + bw - 95, hy, 95, hh);
      }
    }

    // Bottom accent stripe on header
    ctx.fillStyle = diff.accent || theme.accent;
    ctx.fillRect(hx, hy + hh - 3, hw, 3);
    ctx.restore();

    // Header border
    roundRectPath(ctx, hx, hy, hw, hh, 10);
    ctx.strokeStyle = 'rgba(0, 184, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left Header Info: Mode + Difficulty + Title + Terrain/Armor + Subtitle
    let curHX = hx + 22;
    const badgeY = hy + 16;

    // Mode pill
    const modeLabel = BA.MODE_LABELS[header.mode] || '総力戦';
    ctx.font = `900 12px ${FONT_DISPLAY}`;
    const modeW = Math.max(68, ctx.measureText(modeLabel).width + 24);
    ctx.save();
    skewRectPath(ctx, curHX, badgeY, modeW, 24, 7);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.fillStyle = theme.id === 'black-x' ? '#08121f' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(modeLabel, curHX + modeW / 2 + 3.5, badgeY + 12.5);
    ctx.restore();
    curHX += modeW + 10;

    // Difficulty or Floor pill
    if (isRaidMode) {
      const dLabel = header.mode === 'multifloor' ? (header.floorLabel || '100段階') : diff.label.toUpperCase();
      ctx.font = `900 12px ${FONT_DISPLAY}`;
      const dW = Math.max(76, ctx.measureText(dLabel).width + 24);
      ctx.save();
      skewRectPath(ctx, curHX, badgeY, dW, 24, 7);
      ctx.fillStyle = diff.color;
      ctx.fill();
      ctx.strokeStyle = diff.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dLabel, curHX + dW / 2 + 3.5, badgeY + 12.5);
      ctx.restore();
      curHX += dW + 12;

      // Terrain pill
      if (header.terrain) {
        const tText = BA.TERRAIN_LABELS[header.terrain] || header.terrain;
        ctx.font = `700 11.5px ${FONT_MAIN}`;
        const tW = ctx.measureText(tText).width + 18;
        roundRectPath(ctx, curHX, badgeY + 1, tW, 22, 5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
        ctx.fillStyle = '#e2f1ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tText, curHX + tW / 2, badgeY + 12);
        curHX += tW + 7;
      }

      // Armor pill
      if (header.armor) {
        const aText = BA.ATTR_LABELS[header.armor] || header.armor;
        const aCol = BA.ATTR_COLORS[header.armor] || '#64748b';
        ctx.font = `800 11.5px ${FONT_MAIN}`;
        const aW = ctx.measureText(aText).width + 18;
        roundRectPath(ctx, curHX, badgeY + 1, aW, 22, 5);
        ctx.fillStyle = aCol;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(aText, curHX + aW / 2, badgeY + 12);
        curHX += aW + 7;
      }
    }

    // Main title
    const mainTitle = isRaidMode && header.showHeaderBoss !== false && raid
      ? (header.mode === 'custom' ? header.customTitle : raid.name)
      : (header.customTitle || modeLabel);
    ctx.font = `900 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = theme.headerText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(truncateText(ctx, mainTitle, hw * 0.56), hx + 22, hy + 78);

    // Subtitle
    if (header.subtitle?.trim()) {
      ctx.font = `700 12.5px ${FONT_MAIN}`;
      ctx.fillStyle = theme.headerMuted;
      ctx.fillText(truncateText(ctx, header.subtitle, hw * 0.56), hx + 24, hy + 99);
    }

    // Right Header Stats: Rank, Score, Time, Player
    let rightEdge = hx + hw - 20;

    if (opts.showHeaderRank && header.rank?.trim()) {
      const rp = getRankPalette(header.rank);
      const rW = Math.max(92, header.rank.length * 16 + 34);
      const rH = 54;
      const rX = rightEdge - rW;
      const rY = hy + 18;
      ctx.save();
      skewRectPath(ctx, rX, rY, rW, rH, 9);
      const rg = ctx.createLinearGradient(rX, rY, rX + rW, rY + rH);
      rg.addColorStop(0, rp.bg1);
      rg.addColorStop(1, rp.bg2);
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = rp.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = rp.text;
      ctx.font = `900 10px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.fillText('RANK', rX + rW / 2 + 5, rY + 14);
      ctx.font = `900 24px ${FONT_DISPLAY}`;
      ctx.fillText(truncateText(ctx, header.rank, rW - 14), rX + rW / 2 + 3, rY + 41);
      ctx.restore();
      rightEdge = rX - 16;
    }

    // Score & Time stacked cleanly
    const hasScore = opts.showHeaderScore && !!header.score?.trim();
    const hasTime = opts.showHeaderTime && !!header.time?.trim();
    const hasPlayer = opts.showHeaderPlayer && (!!header.playerName?.trim() || !!header.playerLevel?.trim());

    if (hasScore || hasTime) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      if (hasScore) {
        ctx.font = `800 10.5px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.headerMuted;
        ctx.fillText('SCORE', rightEdge, hy + 30);
        ctx.font = `900 26px ${FONT_DISPLAY}`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(header.score, rightEdge, hy + 56);
      }
      if (hasTime) {
        const ty = hasScore ? hy + 76 : hy + 48;
        ctx.font = `700 12.5px ${FONT_DISPLAY}`;
        ctx.fillStyle = '#ffd54f';
        ctx.fillText(`TIME  ${header.time}`, rightEdge, ty);
      }
      rightEdge -= 20;
    }

    // Player chip along bottom right
    if (hasPlayer) {
      const pText = [
        header.playerLevel?.trim() ? `Lv.${header.playerLevel.trim()}` : '',
        header.playerName?.trim() || '',
      ].filter(Boolean).join('  ');
      ctx.font = `700 11.5px ${FONT_MAIN}`;
      const pW = ctx.measureText(pText).width + 20;
      const pX = hx + hw - 20 - pW;
      const pY = hy + hh - 28;
      roundRectPath(ctx, pX, pY, pW, 20, 4);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e2f1ff';
      ctx.fillText(pText, pX + pW / 2, pY + 10.5);
    }

    // Duplicate detection (preview hint only)
    const occurrences = BA.getUsedStudentOccurrences(state);
    const dupSet = new Set();
    if (!forExport && state.parties.length > 1) {
      occurrences.forEach((list, stuId) => {
        const nonAssist = list.filter((x) => !x.assist);
        if (nonAssist.length > 1) dupSet.add(stuId);
      });
    }

    // 3. Party Rows
    layout.partyRects.forEach((pRect) => {
      const party = state.parties[pRect.pIdx];

      // Party panel background
      roundRectPath(ctx, pRect.x, pRect.y, pRect.w, pRect.h, 10);
      ctx.fillStyle = theme.panelBg;
      ctx.fill();
      ctx.strokeStyle = theme.panelBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Left vertical ribbon (1部隊 / 1凸)
      ctx.save();
      roundRectPath(ctx, pRect.ribbonX, pRect.ribbonY, pRect.ribbonW, pRect.ribbonH, 7);
      const ribGrad = ctx.createLinearGradient(pRect.ribbonX, pRect.ribbonY, pRect.ribbonX, pRect.ribbonY + pRect.ribbonH);
      ribGrad.addColorStop(0, theme.ribbonBg);
      ribGrad.addColorStop(1, theme.id === 'light-ba' ? '#12203a' : '#0284c7');
      ctx.fillStyle = ribGrad;
      ctx.fill();

      ctx.fillStyle = theme.ribbonText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const centerRX = pRect.ribbonX + pRect.ribbonW / 2;
      const centerRY = pRect.ribbonY + pRect.ribbonH / 2;

      const labelTxt = party.label || `${pRect.pIdx + 1}`;
      ctx.font = `900 ${labelTxt.length > 4 ? 12 : 16}px ${FONT_DISPLAY}`;
      const hasSub = !!(party.hpLeft?.trim() || party.time?.trim());
      ctx.fillText(truncateText(ctx, labelTxt, pRect.ribbonW - 8), centerRX, hasSub ? centerRY - 18 : centerRY);

      if (party.hpLeft?.trim()) {
        ctx.font = `800 10px ${FONT_MAIN}`;
        ctx.fillStyle = theme.id === 'black-x' ? '#08121f' : '#fef08a';
        ctx.fillText(truncateText(ctx, party.hpLeft, pRect.ribbonW - 6), centerRX, centerRY + 6);
      }
      if (party.time?.trim()) {
        ctx.font = `700 9.5px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.id === 'black-x' ? 'rgba(8,18,31,0.8)' : 'rgba(255,255,255,0.85)';
        ctx.fillText(truncateText(ctx, party.time, pRect.ribbonW - 6), centerRX, centerRY + (party.hpLeft?.trim() ? 22 : 10));
      }
      ctx.restore();

      // STRIKER & SPECIAL Section Labels
      const labelY = pRect.y + 12;
      drawGroupHeader(ctx, pRect.cardsX0 + layout.skewPx * 0.6, labelY, pRect.strikersW, 'STRIKER', '#e03e4b', theme);
      drawGroupHeader(ctx, pRect.specialsX0 + layout.skewPx * 0.6, labelY, pRect.specialsW, 'SPECIAL', '#0ea5e9', theme);

      // Divider between STRIKER and SPECIAL
      const divX = pRect.specialsX0 - (state.multiFloor ? 9 : 12) + layout.skewPx * 0.5;
      ctx.strokeStyle = theme.panelBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(divX + 8, pRect.cardsY0 + 2);
      ctx.lineTo(divX - 4, pRect.cardsY0 + layout.cardH - 2);
      ctx.stroke();

      // Draw student cards
      party.strikers.forEach((slot, i) => {
        const sRect = layout.slotRects.find((r) => r.pIdx === pRect.pIdx && r.group === 'strikers' && r.sIdx === i);
        drawStudentSlot(ctx, slot, sRect, theme, opts, forExport, dupSet, 'Main');
      });
      party.specials.forEach((slot, i) => {
        const sRect = layout.slotRects.find((r) => r.pIdx === pRect.pIdx && r.group === 'specials' && r.sIdx === i);
        drawStudentSlot(ctx, slot, sRect, theme, opts, forExport, dupSet, 'Support');
      });

      // Starting Skills (開始スキル / 初期手札) box
      if (opts.showStartSkillBox) {
        drawStartingSkillsBox(ctx, party, pRect, layout, theme);
      }

      // Party Memo bar
      if (pRect.hasMemo) {
        const mx = pRect.cardsX0;
        const mw = pRect.x + pRect.w - mx - 14;
        roundRectPath(ctx, mx, pRect.memoY, mw, 26, 6);
        ctx.fillStyle = theme.memoBg;
        ctx.fill();
        ctx.fillStyle = theme.accent;
        ctx.fillRect(mx, pRect.memoY + 5, 3, 16);
        ctx.font = `700 11.5px ${FONT_MAIN}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(truncateText(ctx, party.memo, mw - 20), mx + 12, pRect.memoY + 13.5);
      }
    });

    // 4. Footer Watermark
    if (opts.showFooter) {
      const fy = logicalH - layout.footerH;
      ctx.fillStyle = theme.footerBg;
      ctx.fillRect(0, fy, logicalW, layout.footerH);
      ctx.font = `700 11px ${FONT_MAIN}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(header.footerText || 'ブルーアーカイブ 編成シミュレーター', layout.padX, fy + layout.footerH / 2);

      ctx.textAlign = 'right';
      ctx.fillText('画像・データ: SchaleDB (schaledb.com)', logicalW - layout.padX, fy + layout.footerH / 2);
    }

    return layout;
  }

  function drawGroupHeader(ctx, x, y, w, label, color, theme) {
    ctx.save();
    skewRectPath(ctx, x, y, 86, 20, 6);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 11px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 46, y + 10.5);

    ctx.strokeStyle = color;
    ctx.globalAlpha = theme.id === 'light-ba' ? 0.4 : 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 92, y + 17);
    ctx.lineTo(x + w, y + 17);
    ctx.stroke();
    ctx.restore();
  }

  function drawStudentSlot(ctx, slot, rect, theme, opts, forExport, dupSet, expectedSquad) {
    const BA = window.BAState;
    const { x, y, w, h, skewPx } = rect;
    const student = BA.getStudent(slot.studentId);

    if (!student) {
      if (forExport && !opts.showEmptySlots) return;
      ctx.save();
      skewRectPath(ctx, x, y, w, h, skewPx);
      ctx.fillStyle = theme.emptyBg;
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = theme.emptyBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      if (!forExport) {
        ctx.fillStyle = theme.muted;
        ctx.font = `700 22px ${FONT_MAIN}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('＋', x + w / 2 + skewPx / 2, y + h / 2);
      }
      ctx.restore();
      return;
    }

    const bulletCol = BA.ATTR_COLORS[student.bullet] || '#64748b';
    const isDuplicate = dupSet.has(student.id) && !slot.assist;

    // Drop shadow
    ctx.save();
    ctx.shadowColor = theme.cardShadow;
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    skewRectPath(ctx, x, y, w, h, skewPx);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.restore();

    // Clipped Card Content
    ctx.save();
    skewRectPath(ctx, x, y, w, h, skewPx);
    ctx.clip();

    // Portrait background
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, '#dae6f4');
    bgGrad.addColorStop(1, '#9fb5cf');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w + skewPx, h);

    // Student image from SchaleDB
    const img = loadImage(BA.SCHALE_IMG.collection(student.id), BA.SCHALE_IMG.icon(student.id));
    if (img) {
      drawImageCover(ctx, img, x - 2, y, w + skewPx + 4, h, 0.1);
    } else {
      ctx.fillStyle = 'rgba(20, 32, 56, 0.35)';
      ctx.font = `700 11px ${FONT_MAIN}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('読込中...', x + w / 2 + skewPx / 2, y + h / 2);
    }

    // Bottom contrast fade for overlaid badges
    const fadeH = opts.showName ? 54 : 34;
    const fadeGrad = ctx.createLinearGradient(0, y + h - fadeH, 0, y + h);
    fadeGrad.addColorStop(0, 'rgba(10, 18, 34, 0)');
    fadeGrad.addColorStop(0.55, 'rgba(10, 18, 34, 0.62)');
    fadeGrad.addColorStop(1, 'rgba(10, 18, 34, 0.92)');
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(x, y + h - fadeH, w + skewPx, fadeH);

    // Attribute color bar on bottom edge
    if (opts.showAttrStripe) {
      ctx.fillStyle = bulletCol;
      ctx.fillRect(x, y + h - 4, w + skewPx, 4);
    }

    // Level tag (top-left)
    if (opts.showLevel && slot.level) {
      const lvText = `Lv.${slot.level}`;
      ctx.font = `800 10.5px ${FONT_DISPLAY}`;
      const lvW = ctx.measureText(lvText).width + 10;
      ctx.fillStyle = 'rgba(12, 22, 42, 0.84)';
      ctx.fillRect(x + skewPx - 2, y + 4, lvW + 2, 16);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lvText, x + skewPx + 3, y + 12.5);
    }

    // Bond & Gear compact badge (top-left below level)
    let subTagY = y + (opts.showLevel ? 22 : 5);
    if (opts.showBond && slot.bond > 0) {
      const bText = `絆${slot.bond}`;
      ctx.font = `800 9.5px ${FONT_MAIN}`;
      const bW = ctx.measureText(bText).width + 8;
      ctx.fillStyle = 'rgba(236, 72, 153, 0.88)';
      ctx.fillRect(x + skewPx - 3, subTagY, bW + 2, 14);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(bText, x + skewPx + 1, subTagY + 7.5);
      subTagY += 16;
    }

    if (opts.showGear && student.hasGear && slot.gear > 0) {
      const gText = `愛T${slot.gear}`;
      ctx.font = `800 9px ${FONT_MAIN}`;
      const gW = ctx.measureText(gText).width + 8;
      ctx.fillStyle = 'rgba(217, 119, 6, 0.9)';
      ctx.fillRect(x + skewPx - 4, subTagY, gW + 2, 14);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(gText, x + skewPx, subTagY + 7.5);
    }

    // Assist (助っ人) ribbon (top-right)
    if (slot.assist) {
      ctx.save();
      ctx.fillStyle = '#ec4899';
      skewRectPath(ctx, x + w - 34 + skewPx, y + 4, 38, 17, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 9.5px ${FONT_MAIN}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('助っ人', x + w - 15 + skewPx, y + 13);
      ctx.restore();
    } else if (opts.showRoleBadge) {
      const rMap = { Tanker: 'TANK', DamageDealer: 'ATK', Healer: 'HEAL', Supporter: 'SUP', Vehicle: 'T.S' };
      const rText = rMap[student.role] || '';
      if (rText) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(x + w - 32 + skewPx, y + 4, 32, 15);
        ctx.fillStyle = '#93c5fd';
        ctx.font = `800 9px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rText, x + w - 16 + skewPx, y + 12);
      }
    }

    // Starting skill order badge (right middle)
    if (slot.startSkill > 0) {
      const cx = x + w - 12 + skewPx * 0.4;
      const cy = y + 36;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd54f';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.font = `900 11px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(slot.startSkill), cx, cy + 0.5);
    }

    // Star / Unique Weapon (固有) badge inside bottom of card
    if (opts.showStar) {
      const starY = y + h - (opts.showName ? 29 : 14);
      const ue = Number(slot.ue) || 0;
      const star = Number(slot.star) || 3;

      if (ue > 0) {
        if (opts.ueStyle === 'text') {
          drawCompactPill(ctx, x + 6, starY - 8, w - 12, 15, '#0284c7', `固有${ue}`);
        } else if (opts.ueStyle === 'star') {
          const step = w < 100 ? 11.5 : 13;
          const totalW = (ue - 1) * step;
          const startX = x + w / 2 + 2 - totalW / 2;
          for (let i = 0; i < ue; i++) {
            drawStar(ctx, startX + i * step, starY, 6, 2.8, '#53d9ff', '#0b2545', 1.2);
          }
        } else {
          // 'both': crisp blue stars + "固X"
          const step = w < 100 ? 10 : 11.5;
          const count = Math.min(ue, 4);
          const groupW = count * step + 28;
          const sx = x + w / 2 + 2 - groupW / 2;
          for (let i = 0; i < count; i++) {
            drawStar(ctx, sx + 5 + i * step, starY, 5.2, 2.4, '#53d9ff', '#082f49', 1);
          }
          ctx.font = `900 10px ${FONT_DISPLAY}`;
          ctx.fillStyle = '#bae6fd';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`固${ue}`, sx + 4 + count * step, starY + 0.5);
        }
      } else {
        const count = Math.min(Math.max(star, 1), 5);
        const step = w < 100 ? 11 : 12.5;
        const totalW = (count - 1) * step;
        const startX = x + w / 2 + 2 - totalW / 2;
        for (let i = 0; i < count; i++) {
          drawStar(ctx, startX + i * step, starY, 5.6, 2.6, '#ffd54f', '#5c3c00', 1);
        }
      }
    }

    // Student Name
    if (opts.showName) {
      ctx.font = `800 ${w < 100 ? 10.5 : 12}px ${FONT_MAIN}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(truncateText(ctx, student.name, w - 10), x + w / 2 + 1, y + h - 13);
    }

    ctx.restore();

    // Card frame border
    skewRectPath(ctx, x, y, w, h, skewPx);
    ctx.strokeStyle = isDuplicate ? '#ef4444' : (slot.assist ? '#f472b6' : theme.cardBorder);
    ctx.lineWidth = isDuplicate ? 3 : 2;
    ctx.stroke();

    // Duplicate warning pill (preview only)
    if (isDuplicate) {
      roundRectPath(ctx, x + 6, y - 8, 42, 16, 4);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `900 9.5px ${FONT_MAIN}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('重複', x + 27, y + 0.5);
    }

    // Optional info bars below the card (Skills / Equipment / Potential)
    let belowY = y + h + 4;
    if (opts.showSkills) {
      const skText = formatSkillsText(slot.skills);
      drawSubBar(ctx, x, belowY, w, 15, theme.subPillBg, theme.subPillText, skText);
      belowY += 18;
    }
    if (opts.showEquip) {
      const eq = Array.isArray(slot.equip) ? slot.equip : [9, 9, 9];
      const eqText = `T${eq[0]}/${eq[1]}/${eq[2]}`;
      drawSubBar(ctx, x, belowY, w, 15, 'rgba(30, 58, 95, 0.85)', '#bae6fd', eqText);
      belowY += 18;
    }
    if (opts.showPotential) {
      const pot = Array.isArray(slot.potential) ? slot.potential : [0, 0, 0];
      const hasAny = pot.some((v) => Number(v) > 0);
      if (hasAny) {
        drawSubBar(ctx, x, belowY, w, 13, 'rgba(88, 28, 135, 0.85)', '#f3e8ff', `解${pot[0]}/${pot[1]}/${pot[2]}`, 9);
      }
    }
  }

  function drawCompactPill(ctx, x, y, w, h, bg, text) {
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 10px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }

  function drawSubBar(ctx, x, y, w, h, bg, fg, text, fontSize = 10.5) {
    roundRectPath(ctx, x + 2, y, w - 4, h, 4);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  }

  function drawStartingSkillsBox(ctx, party, pRect, layout, theme) {
    const BA = window.BAState;
    const bx = pRect.startBoxX;
    const by = pRect.cardsY0 - 2;
    const bw = pRect.startBoxW;
    const bh = layout.cardH + 2;

    roundRectPath(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = theme.startBg;
    ctx.fill();
    ctx.strokeStyle = theme.startBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = `800 10px ${FONT_MAIN}`;
    ctx.fillStyle = theme.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('開始スキル', bx + bw / 2, by + 13);

    const picked = [...party.strikers, ...party.specials]
      .filter((s) => s.studentId && s.startSkill > 0)
      .sort((a, b) => a.startSkill - b.startSkill);

    if (picked.length === 0) {
      ctx.font = `600 10px ${FONT_MAIN}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText('未設定', bx + bw / 2, by + bh / 2 + 4);
      return;
    }

    const cols = picked.length > 3 ? 2 : 1;
    const iconSize = cols === 2 ? 32 : 31;
    const startY = by + 26;
    const rowGap = cols === 2 ? 36 : 36;

    picked.slice(0, cols === 2 ? 6 : 3).forEach((slot, idx) => {
      const stu = BA.getStudent(slot.studentId);
      if (!stu) return;
      const col = cols === 2 ? idx % 2 : 0;
      const row = cols === 2 ? Math.floor(idx / 2) : idx;
      const ix = cols === 2 ? bx + 16 + col * 52 : bx + bw / 2 - iconSize / 2;
      const iy = startY + row * rowGap;

      // Circular icon
      ctx.save();
      ctx.beginPath();
      ctx.arc(ix + iconSize / 2, iy + iconSize / 2, iconSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ix, iy, iconSize, iconSize);
      const img = loadImage(BA.SCHALE_IMG.icon(stu.id), BA.SCHALE_IMG.collection(stu.id));
      if (img) drawImageCover(ctx, img, ix, iy, iconSize, iconSize, 0.15);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(ix + iconSize / 2, iy + iconSize / 2, iconSize / 2, 0, Math.PI * 2);
      ctx.strokeStyle = BA.ATTR_COLORS[stu.bullet] || '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Order badge
      ctx.beginPath();
      ctx.arc(ix + 2, iy + 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd54f';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.font = `900 9.5px ${FONT_DISPLAY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(slot.startSkill), ix + 2, iy + 2.5);
    });
  }

  // Export clean high-DPI PNG blob
  async function exportToBlob(state, scale = 2) {
    // Wait briefly for any still-loading images
    const start = Date.now();
    while (Date.now() - start < 4000) {
      let pending = false;
      for (const entry of imageCache.values()) {
        if (entry.status === 'loading') {
          pending = true;
          break;
        }
      }
      if (!pending) break;
      await new Promise((r) => setTimeout(r, 80));
    }

    const off = document.createElement('canvas');
    render(off, state, { scale, forExport: true });

    return new Promise((resolve, reject) => {
      try {
        off.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG生成に失敗しました'));
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    });
  }

  window.BARenderer = {
    setOnImageLoaded,
    computeLayout,
    render,
    exportToBlob,
  };
})();
