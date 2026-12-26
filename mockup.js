'use strict';

// Pure Canvas 2D studio mockup engine. Zero external assets or uploads.
(() => {
  const RATIOS = {
    '16:10': { w: 1600, h: 1000 },
    '4:3':   { w: 1600, h: 1200 },
    '1:1':   { w: 1400, h: 1400 },
    '16:9':  { w: 1600, h: 900 },
    '9:16':  { w: 1080, h: 1920 }
  };

  const BACKDROPS = {
    linen:       { a: '#f4efe4', b: '#ded5c3', angle: 135, dark: false },
    sage:        { a: '#dce6de', b: '#9db4a5', angle: 135, dark: false },
    slate:       { a: '#d9e1e8', b: '#94a5b5', angle: 140, dark: false },
    dusk:        { a: '#f0dfd4', b: '#c7a49a', angle: 130, dark: false },
    obsidian:    { a: '#2e3431', b: '#171b19', angle: 145, dark: true },
    glacier:     { a: '#f4f7f9', b: '#cddbe4', angle: 135, dark: false },
    amber:       { a: '#f3e3c9', b: '#cfab82', angle: 135, dark: false },
    transparent: { a: '', b: '', angle: 135, dark: false, alpha: true }
  };

  const FINISHES = {
    graphite: {
      bodyLight: '#4e5450', bodyMid: '#242926', bodyDark: '#121513',
      rim: '#79827c', bezel: '#101311', deckTop: '#3a403c', deckBottom: '#1c201e',
      chromeBg: '#1e2220', chromeLine: '#343b37', chromeText: '#b8c0ba',
      dot1: '#c87368', dot2: '#c9a65d', dot3: '#6ea384'
    },
    silver: {
      bodyLight: '#f4f5f2', bodyMid: '#cfd3ce', bodyDark: '#9fa69f',
      rim: '#ffffff', bezel: '#181c1a', deckTop: '#e7eae6', deckBottom: '#b1b7b0',
      chromeBg: '#f6f5f0', chromeLine: '#dcd9cf', chromeText: '#5c645f',
      dot1: '#d98a80', dot2: '#d9be78', dot3: '#85b396'
    },
    sand: {
      bodyLight: '#efe6d8', bodyMid: '#cfc0aa', bodyDark: '#9d8d76',
      rim: '#fbf6ed', bezel: '#1c1916', deckTop: '#e7dcc9', deckBottom: '#ae9d85',
      chromeBg: '#f4efe6', chromeLine: '#dbd1c0', chromeText: '#62594d',
      dot1: '#cf8c7e', dot2: '#d1b57b', dot3: '#8da98c'
    }
  };

  const MAX_CANVAS_AREA = 14000000; // Safe ceiling for iOS Safari Canvas memory.

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(h)) return [220, 230, 222];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function isDarkHex(hex) {
    const [r, g, b] = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 120;
  }

  function drawCoverOrContain(ctx, img, x, y, w, h, fit, matteColor) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    if (fit === 'contain') {
      ctx.fillStyle = matteColor || '#151816';
      ctx.fillRect(x, y, w, h);
      const scale = Math.min(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      const scale = Math.max(w / iw, h / ih);
      const sw = w / scale;
      const sh = h / scale;
      const sx = (iw - sw) / 2;
      const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * 0.25));
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    }
  }

  // Procedural crisp sample UI screens so the studio opens ready to explore.
  function createSampleCanvas(variant, portrait) {
    const w = portrait ? 680 : 1280;
    const h = portrait ? 1472 : 800;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    const palettes = [
      { bg: '#faf8f2', card: '#ffffff', ink: '#1e2822', muted: '#69746d', accent: '#2f5546', soft: '#e3ebe5', line: '#e4e1d7', bar: '#4f7a67' },
      { bg: '#161b18', card: '#202723', ink: '#eef1ed', muted: '#99a49c', accent: '#7fb096', soft: '#29352e', line: '#2f3833', bar: '#8dc1a5' },
      { bg: '#f3f6f8', card: '#ffffff', ink: '#1d2730', muted: '#667582', accent: '#355c7d', soft: '#e4edf4', line: '#dde4ea', bar: '#4f7ca3' }
    ];
    const p = palettes[variant % palettes.length];
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    if (portrait) {
      // Minimal mobile status bar
      ctx.fillStyle = p.ink;
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('09:41', 54, 72);
      ctx.fillStyle = p.muted;
      rr(ctx, w - 110, 52, 46, 20, 6);
      ctx.fill();
      ctx.fillStyle = p.bg;
      rr(ctx, w - 106, 56, 32, 12, 3);
      ctx.fill();

      // Header
      ctx.fillStyle = p.muted;
      ctx.font = '500 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('STUDIO JOURNAL', 54, 156);
      ctx.fillStyle = p.ink;
      ctx.font = '700 58px system-ui, -apple-system, sans-serif';
      ctx.fillText('Morning Light', 54, 224);

      // Hero metric card
      rr(ctx, 48, 286, w - 96, 320, 34);
      ctx.fillStyle = p.accent;
      ctx.fill();
      ctx.fillStyle = variant === 1 ? '#111613' : '#f4f7f5';
      ctx.globalAlpha = 0.78;
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('Weekly Focus', 92, 356);
      ctx.globalAlpha = 1;
      ctx.font = '700 104px system-ui, -apple-system, sans-serif';
      ctx.fillText('18.5h', 92, 476);
      // Mini sparkline
      const bars = [0.38, 0.56, 0.44, 0.82, 0.68, 0.94, 0.75];
      for (let i = 0; i < bars.length; i++) {
        const bx = 92 + i * 74;
        const bh = Math.round(bars[i] * 70);
        ctx.globalAlpha = i === 5 ? 0.95 : 0.36;
        rr(ctx, bx, 564 - bh, 40, bh, 10);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Secondary list cards
      const items = [
        ['Design System', '42% complete', '09:30'],
        ['Field Notes', '12 photos saved', '11:15'],
        ['Release Draft', 'Ready for review', '14:00'],
        ['Evening Walk', '5.2 km route', '17:45']
      ];
      items.forEach(([title, sub, time], idx) => {
        const y = 656 + idx * 176;
        rr(ctx, 48, y, w - 96, 148, 28);
        ctx.fillStyle = p.card;
        ctx.fill();
        ctx.strokeStyle = p.line;
        ctx.lineWidth = 2;
        ctx.stroke();

        rr(ctx, 80, y + 36, 76, 76, 20);
        ctx.fillStyle = p.soft;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(118, y + 74, 15, 0, Math.PI * 2);
        ctx.fillStyle = p.accent;
        ctx.fill();

        ctx.fillStyle = p.ink;
        ctx.font = '600 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(title, 184, y + 68);
        ctx.fillStyle = p.muted;
        ctx.font = '400 25px system-ui, -apple-system, sans-serif';
        ctx.fillText(sub, 184, y + 108);
        ctx.fillText(time, w - 150, y + 68);
      });

      // Bottom pill indicator
      rr(ctx, w / 2 - 110, h - 42, 220, 10, 5);
      ctx.fillStyle = p.muted;
      ctx.globalAlpha = 0.4;
      ctx.fill();
      ctx.globalAlpha = 1;
      return c;
    }

    // Landscape editorial workspace
    // Left sidebar
    ctx.fillStyle = p.card;
    ctx.fillRect(0, 0, 260, h);
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 0);
    ctx.lineTo(260, h);
    ctx.stroke();

    ctx.fillStyle = p.accent;
    rr(ctx, 36, 44, 34, 34, 10);
    ctx.fill();
    ctx.fillStyle = p.ink;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('Kanso', 86, 70);

    const nav = ['Overview', 'Projects', 'Calendar', 'Library', 'Notes'];
    nav.forEach((label, i) => {
      const ny = 148 + i * 62;
      if (i === 0) {
        rr(ctx, 24, ny - 32, 212, 48, 12);
        ctx.fillStyle = p.soft;
        ctx.fill();
      }
      ctx.fillStyle = i === 0 ? p.accent : p.muted;
      ctx.font = (i === 0 ? '600' : '500') + ' 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(label, 52, ny);
    });

    // Main header
    ctx.fillStyle = p.muted;
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('OCTOBER OVERVIEW', 320, 82);
    ctx.fillStyle = p.ink;
    ctx.font = '700 44px system-ui, -apple-system, sans-serif';
    ctx.fillText('Quiet Studio Metrics', 320, 134);

    // 3 KPI cards
    const kpis = [
      ['Active Sessions', '248', '+14%'],
      ['Avg. Focus', '52 min', '+8%'],
      ['Drafts Ready', '12', 'Today']
    ];
    kpis.forEach(([label, val, delta], i) => {
      const kx = 320 + i * 308;
      rr(ctx, kx, 180, 284, 152, 22);
      ctx.fillStyle = p.card;
      ctx.fill();
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '500 19px system-ui, -apple-system, sans-serif';
      ctx.fillText(label, kx + 28, 226);
      ctx.fillStyle = p.ink;
      ctx.font = '700 46px system-ui, -apple-system, sans-serif';
      ctx.fillText(val, kx + 28, 294);
      ctx.fillStyle = p.accent;
      ctx.font = '600 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(delta, kx + 206, 226);
    });

    // Chart card
    rr(ctx, 320, 368, 592, 364, 24);
    ctx.fillStyle = p.card;
    ctx.fill();
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Weekly Rhythm', 356, 420);
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 4; g++) {
      const gy = 472 + g * 58;
      ctx.beginPath();
      ctx.moveTo(356, gy);
      ctx.lineTo(876, gy);
      ctx.stroke();
    }
    const vals = [0.42, 0.68, 0.54, 0.88, 0.72, 0.96, 0.62, 0.81, 0.58, 0.77];
    vals.forEach((v, i) => {
      const bx = 368 + i * 50;
      const bh = Math.round(v * 184);
      rr(ctx, bx, 650 - bh, 28, bh, 8);
      ctx.fillStyle = i === 5 ? p.accent : p.bar;
      ctx.globalAlpha = i === 5 ? 1 : 0.42;
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Right accent panel
    rr(ctx, 936, 368, 284, 364, 24);
    ctx.fillStyle = p.accent;
    ctx.fill();
    ctx.fillStyle = variant === 1 ? '#111613' : '#f7f8f6';
    ctx.globalAlpha = 0.78;
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('RELEASE NOTE', 968, 420);
    ctx.globalAlpha = 1;
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('Autumn', 968, 474);
    ctx.fillText('Edition', 968, 514);
    ctx.globalAlpha = 0.8;
    ctx.font = '400 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('Clean margins,', 968, 574);
    ctx.fillText('natural shadows,', 968, 602);
    ctx.fillText('zero distractions.', 968, 630);
    ctx.globalAlpha = 1;
    rr(ctx, 968, 664, 152, 38, 19);
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;

    return c;
  }

  // Draw layered directional shadow based on light angle.
  function drawDirectionalShadow(ctx, x, y, w, h, r, angleDeg, strength, unit) {
    if (strength <= 0.005) return;
    const rad = (angleDeg * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const s = Math.max(0, Math.min(1, strength));

    // Layer 1: tight contact ambient occlusion
    ctx.save();
    ctx.shadowColor = `rgba(14, 20, 17, ${(0.24 * s).toFixed(3)})`;
    ctx.shadowBlur = 10 * unit * (0.5 + 0.6 * s);
    ctx.shadowOffsetX = dx * 5 * unit * s;
    ctx.shadowOffsetY = (dy * 6 + 3) * unit * s;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();

    // Layer 2: mid directional drop shadow
    ctx.save();
    ctx.shadowColor = `rgba(14, 22, 18, ${(0.22 * s).toFixed(3)})`;
    ctx.shadowBlur = 32 * unit * (0.45 + 0.75 * s);
    ctx.shadowOffsetX = dx * 26 * unit * s;
    ctx.shadowOffsetY = dy * 28 * unit * s;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();

    // Layer 3: wide soft bounce shadow
    ctx.save();
    ctx.shadowColor = `rgba(10, 16, 13, ${(0.16 * s).toFixed(3)})`;
    ctx.shadowBlur = 72 * unit * (0.5 + 0.75 * s);
    ctx.shadowOffsetX = dx * 52 * unit * s;
    ctx.shadowOffsetY = dy * 56 * unit * s;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.restore();
  }

  function frameGradient(ctx, x, y, w, h, f, angleDeg) {
    const rad = ((angleDeg + 180) * Math.PI) / 180;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const len = Math.max(w, h) * 0.65;
    const gx = ctx.createLinearGradient(
      cx + Math.cos(rad) * len, cy + Math.sin(rad) * len,
      cx - Math.cos(rad) * len, cy - Math.sin(rad) * len
    );
    gx.addColorStop(0, f.bodyLight);
    gx.addColorStop(0.55, f.bodyMid);
    gx.addColorStop(1, f.bodyDark);
    return gx;
  }

  function drawGlassSheen(ctx, x, y, w, h, r, angleDeg) {
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.clip();
    const rad = ((angleDeg + 180) * Math.PI) / 180;
    const lx = Math.cos(rad);
    const ly = Math.sin(rad);
    const gx = ctx.createLinearGradient(
      x + w * (0.5 + lx * 0.6), y + h * (0.5 + ly * 0.6),
      x + w * (0.5 - lx * 0.6), y + h * (0.5 - ly * 0.6)
    );
    gx.addColorStop(0, 'rgba(255,255,255,0.085)');
    gx.addColorStop(0.45, 'rgba(255,255,255,0.015)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gx;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function drawPhone(ctx, cx, cy, h, img, state, f, unit, tiltRad = 0) {
    const w = h * 0.486;
    const outerR = w * 0.175;
    const bezelT = w * 0.042;
    const innerR = outerR - bezelT * 0.85;
    const x = -w / 2;
    const y = -h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    if (tiltRad) ctx.rotate(tiltRad);

    // Side buttons
    ctx.fillStyle = f.bodyMid;
    rr(ctx, x - w * 0.014, y + h * 0.21, w * 0.022, h * 0.06, w * 0.01);
    ctx.fill();
    rr(ctx, x - w * 0.014, y + h * 0.29, w * 0.022, h * 0.06, w * 0.01);
    ctx.fill();
    rr(ctx, x + w - w * 0.008, y + h * 0.24, w * 0.022, h * 0.085, w * 0.01);
    ctx.fill();

    drawDirectionalShadow(ctx, x, y, w, h, outerR, state.shadowAngle - (tiltRad * 180) / Math.PI, state.shadowStrength / 100, unit);

    // Outer metallic chassis
    rr(ctx, x, y, w, h, outerR);
    ctx.fillStyle = frameGradient(ctx, x, y, w, h, f, state.shadowAngle);
    ctx.fill();
    ctx.strokeStyle = f.rim;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1.2, w * 0.009);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner dark glass bezel
    const bx = x + w * 0.016;
    const by = y + w * 0.016;
    const bw = w - w * 0.032;
    const bh = h - w * 0.032;
    rr(ctx, bx, by, bw, bh, outerR - w * 0.014);
    ctx.fillStyle = f.bezel;
    ctx.fill();

    // Screen area
    const sx = x + bezelT;
    const sy = y + bezelT;
    const sw = w - bezelT * 2;
    const sh = h - bezelT * 2;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, innerR);
    ctx.clip();
    drawCoverOrContain(ctx, img, sx, sy, sw, sh, state.fit, '#111513');
    ctx.restore();

    drawGlassSheen(ctx, sx, sy, sw, sh, innerR, state.shadowAngle);

    // Subtle Dynamic pill camera cutout
    const pw = sw * 0.27;
    const ph = pw * 0.285;
    rr(ctx, -pw / 2, sy + ph * 0.48, pw, ph, ph / 2);
    ctx.fillStyle = '#090b0a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pw * 0.28, sy + ph * 0.98, ph * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#1b2733';
    ctx.fill();

    ctx.restore();
  }

  function drawTablet(ctx, cx, cy, w, img, state, f, unit) {
    const h = w * 0.72;
    const outerR = w * 0.044;
    const bezelT = w * 0.032;
    const innerR = outerR - bezelT * 0.6;
    const x = -w / 2;
    const y = -h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    drawDirectionalShadow(ctx, x, y, w, h, outerR, state.shadowAngle, state.shadowStrength / 100, unit);

    rr(ctx, x, y, w, h, outerR);
    ctx.fillStyle = frameGradient(ctx, x, y, w, h, f, state.shadowAngle);
    ctx.fill();
    ctx.strokeStyle = f.rim;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1.2, w * 0.004);
    ctx.stroke();
    ctx.globalAlpha = 1;

    rr(ctx, x + w * 0.008, y + w * 0.008, w - w * 0.016, h - w * 0.016, outerR - w * 0.006);
    ctx.fillStyle = f.bezel;
    ctx.fill();

    const sx = x + bezelT;
    const sy = y + bezelT;
    const sw = w - bezelT * 2;
    const sh = h - bezelT * 2;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, innerR);
    ctx.clip();
    drawCoverOrContain(ctx, img, sx, sy, sw, sh, state.fit, '#111513');
    ctx.restore();

    drawGlassSheen(ctx, sx, sy, sw, sh, innerR, state.shadowAngle);

    // Front camera lens on top bezel
    ctx.beginPath();
    ctx.arc(0, y + bezelT * 0.54, Math.max(2, w * 0.0045), 0, Math.PI * 2);
    ctx.fillStyle = '#263038';
    ctx.fill();
    ctx.restore();
  }

  function drawLaptop(ctx, cx, cy, totalW, img, state, f, unit) {
    const lidW = totalW * 0.84;
    const lidH = lidW * 0.63;
    const deckH = lidW * 0.045;
    const totalH = lidH + deckH;
    const lidR = lidW * 0.032;
    const bezelT = lidW * 0.025;
    const bezelTop = lidW * 0.031;
    const bezelBot = lidW * 0.038;
    const lx = -lidW / 2;
    const ly = -totalH / 2;

    ctx.save();
    ctx.translate(cx, cy);

    // Ground shadow cast beneath whole laptop base
    const dx = Math.cos((state.shadowAngle * Math.PI) / 180);
    const dy = Math.sin((state.shadowAngle * Math.PI) / 180);
    const s = state.shadowStrength / 100;
    if (s > 0.005) {
      drawDirectionalShadow(ctx, -totalW / 2 + totalW * 0.02, ly + lidH - deckH * 0.3, totalW * 0.96, deckH * 1.4, deckH * 0.7, state.shadowAngle, s, unit);
      // Tall soft lid backdrop shadow
      ctx.save();
      ctx.shadowColor = `rgba(12, 18, 15, ${(0.20 * s).toFixed(3)})`;
      ctx.shadowBlur = 48 * unit * (0.45 + 0.7 * s);
      ctx.shadowOffsetX = dx * 30 * unit * s;
      ctx.shadowOffsetY = dy * 28 * unit * s;
      ctx.fillStyle = 'rgba(0,0,0,1)';
      rr(ctx, lx, ly, lidW, lidH, lidR);
      ctx.fill();
      ctx.restore();
    }

    // Lid chassis outer
    rr(ctx, lx, ly, lidW, lidH, lidR);
    ctx.fillStyle = frameGradient(ctx, lx, ly, lidW, lidH, f, state.shadowAngle);
    ctx.fill();
    ctx.strokeStyle = f.rim;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = Math.max(1.2, lidW * 0.003);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Dark display glass bezel
    const gx = lx + lidW * 0.006;
    const gy = ly + lidW * 0.006;
    const gw = lidW - lidW * 0.012;
    const gh = lidH - lidW * 0.008;
    rr(ctx, gx, gy, gw, gh, lidR - lidW * 0.005);
    ctx.fillStyle = f.bezel;
    ctx.fill();

    // Display screen
    const sx = lx + bezelT;
    const sy = ly + bezelTop;
    const sw = lidW - bezelT * 2;
    const sh = lidH - bezelTop - bezelBot;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, lidW * 0.01);
    ctx.clip();
    drawCoverOrContain(ctx, img, sx, sy, sw, sh, state.fit, '#111513');
    ctx.restore();

    drawGlassSheen(ctx, sx, sy, sw, sh, lidW * 0.01, state.shadowAngle);

    // Webcam notch dot
    ctx.beginPath();
    ctx.arc(0, ly + bezelTop * 0.56, Math.max(2, lidW * 0.004), 0, Math.PI * 2);
    ctx.fillStyle = '#2c3942';
    ctx.fill();

    // Aluminum base deck
    const dyBase = ly + lidH - lidW * 0.003;
    const deckGrad = ctx.createLinearGradient(0, dyBase, 0, dyBase + deckH);
    deckGrad.addColorStop(0, f.deckTop);
    deckGrad.addColorStop(0.55, f.bodyMid);
    deckGrad.addColorStop(1, f.deckBottom);
    ctx.beginPath();
    ctx.moveTo(-totalW / 2 + totalW * 0.01, dyBase);
    ctx.lineTo(totalW / 2 - totalW * 0.01, dyBase);
    ctx.quadraticCurveTo(totalW / 2, dyBase, totalW / 2, dyBase + deckH * 0.45);
    ctx.quadraticCurveTo(totalW / 2, dyBase + deckH, totalW / 2 - deckH * 1.4, dyBase + deckH);
    ctx.lineTo(-totalW / 2 + deckH * 1.4, dyBase + deckH);
    ctx.quadraticCurveTo(-totalW / 2, dyBase + deckH, -totalW / 2, dyBase + deckH * 0.45);
    ctx.quadraticCurveTo(-totalW / 2, dyBase, -totalW / 2 + totalW * 0.01, dyBase);
    ctx.closePath();
    ctx.fillStyle = deckGrad;
    ctx.fill();

    // Deck top edge gleam
    ctx.strokeStyle = f.rim;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1, deckH * 0.06);
    ctx.beginPath();
    ctx.moveTo(-totalW / 2 + totalW * 0.02, dyBase + deckH * 0.08);
    ctx.lineTo(totalW / 2 - totalW * 0.02, dyBase + deckH * 0.08);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Thumb notch recess
    const nw = totalW * 0.14;
    const nh = deckH * 0.34;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    rr(ctx, -nw / 2, dyBase, nw, nh, nh * 0.6);
    ctx.fill();

    ctx.restore();
  }

  function drawBrowser(ctx, cx, cy, w, img, state, f, unit) {
    const barH = Math.max(28, w * 0.052);
    const bodyH = w * 0.625;
    const h = barH + bodyH;
    const r = w * 0.022;
    const x = -w / 2;
    const y = -h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    drawDirectionalShadow(ctx, x, y, w, h, r, state.shadowAngle, state.shadowStrength / 100, unit);

    // Clip entire window
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = f.chromeBg;
    ctx.fill();
    ctx.clip();

    // Window header chrome
    ctx.fillStyle = f.chromeBg;
    ctx.fillRect(x, y, w, barH);
    const dotR = barH * 0.135;
    const dotY = y + barH / 2;
    const dotStart = x + barH * 0.56;
    [f.dot1, f.dot2, f.dot3].forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(dotStart + i * dotR * 3.1, dotY, dotR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    // Subtle address pill
    const pillW = w * 0.44;
    const pillH = barH * 0.56;
    rr(ctx, -pillW / 2, y + (barH - pillH) / 2, pillW, pillH, pillH * 0.45);
    ctx.fillStyle = f.chromeLine;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = f.chromeText;
    ctx.font = `500 ${Math.round(barH * 0.29)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('preview.local', 0, dotY + 0.5);

    // Hairline separator
    ctx.fillStyle = f.chromeLine;
    ctx.fillRect(x, y + barH - 1, w, 1.5);

    // Viewport content
    drawCoverOrContain(ctx, img, x, y + barH, w, bodyH, state.fit, f.chromeBg);
    ctx.restore();

    // Outer 1px rim
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = f.chromeLine;
    ctx.lineWidth = Math.max(1.2, w * 0.002);
    ctx.stroke();

    ctx.restore();
  }

  function drawBackdrop(ctx, w, h, state) {
    ctx.clearRect(0, 0, w, h);
    const preset = BACKDROPS[state.bg] || BACKDROPS.sage;
    if (state.bg === 'transparent') return;
    const useCustom = state.bg === 'custom';
    const colA = useCustom ? state.colorA : preset.a;
    const colB = useCustom ? state.colorB : preset.b;
    const angle = useCustom ? state.gradAngle : preset.angle;

    const rad = (angle * Math.PI) / 180;
    const half = Math.hypot(w, h) * 0.5;
    const gx = ctx.createLinearGradient(
      w / 2 - Math.cos(rad) * half, h / 2 - Math.sin(rad) * half,
      w / 2 + Math.cos(rad) * half, h / 2 + Math.sin(rad) * half
    );
    gx.addColorStop(0, colA);
    gx.addColorStop(1, colB);
    ctx.fillStyle = gx;
    ctx.fillRect(0, 0, w, h);

    // Subtle soft key-light glow matching shadow opposite angle
    const lrad = ((angle + 180) * Math.PI) / 180;
    const lx = w * (0.5 + Math.cos(lrad) * 0.28);
    const ly = h * (0.5 + Math.sin(lrad) * 0.28);
    const rg = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(w, h) * 0.72);
    const dark = useCustom ? isDarkHex(colA) && isDarkHex(colB) : Boolean(preset.dark);
    rg.addColorStop(0, dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  function getOutputDimensions(ratioKey, scaleMult = 1) {
    const base = RATIOS[ratioKey] || RATIOS['16:10'];
    let mult = scaleMult === 2 ? 2 : 1;
    let w = Math.round(base.w * mult);
    let h = Math.round(base.h * mult);
    if (w * h > MAX_CANVAS_AREA) {
      const clamp = Math.sqrt(MAX_CANVAS_AREA / (w * h));
      w = Math.round(w * clamp);
      h = Math.round(h * clamp);
    }
    return { w, h };
  }

  function renderMockup(canvas, state, assets, scaleMult = 1) {
    const { w, h } = getOutputDimensions(state.ratio, scaleMult);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { w, h };

    drawBackdrop(ctx, w, h, state);

    const f = FINISHES[state.finish] || FINISHES.graphite;
    const scaleFactor = Math.max(0.55, Math.min(1, Number(state.scale) / 100 || 0.84));
    const minSide = Math.min(w, h);
    const unit = minSide / 1000;
    const safeW = w * 0.84 * scaleFactor;
    const safeH = h * 0.84 * scaleFactor;
    const cx = w / 2;
    const cy = h / 2;

    const imgLandscape = assets.imageA || assets.sampleLandscape;
    const imgPortrait = assets.imageB || assets.imageA || assets.samplePortrait;

    switch (state.device) {
      case 'phone': {
        const ph = Math.min(safeH, safeW / 0.486);
        drawPhone(ctx, cx, cy, ph, imgPortrait, state, f, unit, 0);
        break;
      }
      case 'tablet': {
        const tw = Math.min(safeW, safeH / 0.72);
        drawTablet(ctx, cx, cy, tw, imgLandscape, state, f, unit);
        break;
      }
      case 'browser': {
        const bw = Math.min(safeW, safeH / 0.677);
        drawBrowser(ctx, cx, cy, bw, imgLandscape, state, f, unit);
        break;
      }
      case 'laptop': {
        const lw = Math.min(safeW, safeH / 0.568);
        drawLaptop(ctx, cx, cy + lw * 0.01, lw, imgLandscape, state, f, unit);
        break;
      }
      case 'dual': {
        const ph = Math.min(safeH * 0.94, safeW * 0.86);
        const gap = ph * 0.255;
        drawPhone(ctx, cx - gap * 0.92, cy - ph * 0.035, ph * 0.94, assets.imageA || assets.samplePortrait, state, f, unit, -0.055);
        drawPhone(ctx, cx + gap * 0.92, cy + ph * 0.045, ph * 0.98, assets.imageB || assets.samplePortraitAlt, state, f, unit, 0.045);
        break;
      }
      case 'pair':
      default: {
        // Hero Laptop + overlapping Phone composition
        const maxCompW = safeW * 0.98;
        const maxCompH = safeH * 0.96;
        const lw = Math.min(maxCompW * 0.86, maxCompH / 0.62);
        const ph = lw * 0.56;
        const lapX = cx - lw * 0.10;
        const lapY = cy - lw * 0.01;
        drawLaptop(ctx, lapX, lapY, lw, imgLandscape, state, f, unit);
        const phoneX = lapX + lw * 0.44;
        const phoneY = lapY + lw * 0.095;
        drawPhone(ctx, phoneX, phoneY, ph, imgPortrait, state, f, unit * 0.88, 0.03);
        break;
      }
    }

    return { w, h };
  }

  function decodeAndClampImage(file, maxEdge = 2400) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(Error('Not an image'));
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const nw = img.naturalWidth || img.width;
          const nh = img.naturalHeight || img.height;
          if (!nw || !nh) throw Error('Invalid image');
          const ratio = Math.min(1, maxEdge / Math.max(nw, nh));
          if (ratio < 1) {
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(nw * ratio));
            c.height = Math.max(1, Math.round(nh * ratio));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            resolve(c);
          } else {
            const c = document.createElement('canvas');
            c.width = nw;
            c.height = nh;
            c.getContext('2d').drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            resolve(c);
          }
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(Error('Decode failed'));
      };
      img.src = url;
    });
  }

  window.MockupEngine = {
    RATIOS,
    BACKDROPS,
    FINISHES,
    createSampleCanvas,
    getOutputDimensions,
    renderMockup,
    decodeAndClampImage
  };
})();
