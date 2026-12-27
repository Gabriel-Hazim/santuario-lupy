/* Exportador HD de Tarjetas Fractales para Estados de WhatsApp (9:16 y 1:1) */
(function (window) {
  'use strict';

  const TAU = Math.PI * 2;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const LUTFIA_CODES = [12, 21, 20, 6, 9, 1];

  function rgbCss(arr, a) {
    const r = Math.round(Math.max(0, Math.min(1, arr[0])) * 255);
    const g = Math.round(Math.max(0, Math.min(1, arr[1])) * 255);
    const b = Math.round(Math.max(0, Math.min(1, arr[2])) * 255);
    return `rgba(${r},${g},${b},${a})`;
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      if (!String(src).startsWith('data:') && !String(src).startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawCoverCrop(ctx, source, dstW, dstH) {
    if (!source) return false;
    const sw = source.width || source.naturalWidth || 0;
    const sh = source.height || source.naturalHeight || 0;
    if (!sw || !sh) return false;
    const scale = Math.max(dstW / sw, dstH / sh);
    const cw = sw * scale;
    const ch = sh * scale;
    ctx.drawImage(source, (dstW - cw) / 2, (dstH - ch) / 2, cw, ch);
    return true;
  }

  function drawDiamond(ctx, cx, cy, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  }

  /* Dibuja mandala sagrado nativo de alta definicion adaptado al tamano real 1080px */
  function drawCrispMandala(ctx, cx, cy, maxR, pal) {
    ctx.save();
    ctx.translate(cx, cy);

    // Resplandor radial armonico
    const glow = ctx.createRadialGradient(0, 0, maxR * 0.05, 0, 0, maxR * 1.15);
    glow.addColorStop(0, rgbCss(pal.rgbC, 0.24));
    glow.addColorStop(0.45, rgbCss(pal.rgbA, 0.16));
    glow.addColorStop(0.85, rgbCss(pal.rgbB, 0.08));
    glow.addColorStop(1, 'rgba(7,11,24,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 1.15, 0, TAU);
    ctx.fill();

    // Filotaxis aurea de fondo
    for (let n = 1; n <= 120; n++) {
      const f = n / 120;
      const rr = maxR * 0.96 * Math.sqrt(f);
      const a = n * GOLDEN_ANGLE;
      ctx.fillStyle = n % 3 === 0 ? rgbCss(pal.rgbC, 0.58) : rgbCss(pal.rgbA, 0.42);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 1.8 + (1 - f) * 2.2, 0, TAU);
      ctx.fill();
    }

    // Anillos concentricos dorados
    ctx.lineWidth = 2.0;
    [0.98, 0.80, 0.56].forEach((k, i) => {
      ctx.strokeStyle = i === 0 ? 'rgba(231,194,107,0.62)' : rgbCss(pal.rgbA, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, maxR * k, 0, TAU);
      ctx.stroke();
    });

    // Flor de la Vida interna (7 + 6 circulos)
    const fr = maxR * 0.26;
    ctx.strokeStyle = rgbCss(pal.rgbC, 0.46);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, fr, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * fr, Math.sin(a) * fr, fr, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgbCss(pal.rgbA, 0.32);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * fr * 1.9, Math.sin(a) * fr * 1.9, fr * 0.65, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgbCss(pal.rgbC, 0.46);
    }

    // Roseton de 12 petalos luminoso
    ctx.beginPath();
    for (let i = 0; i <= 360; i++) {
      const th = (i / 360) * TAU;
      const rad = maxR * (0.60 + 0.26 * Math.cos(12 * th));
      const x = Math.cos(th) * rad;
      const y = Math.sin(th) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(248,232,184,0.82)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Constelacion unica de LUTFIA
    const pts = LUTFIA_CODES.map((code, idx) => {
      const a = -Math.PI / 2 + idx * (TAU / 6);
      const rad = maxR * (0.34 + 0.42 * ((code % 13) / 13));
      return { x: Math.cos(a) * rad, y: Math.sin(a) * rad };
    });
    ctx.strokeStyle = rgbCss(pal.rgbC, 0.56);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.closePath();
    ctx.stroke();
    pts.forEach((pt) => {
      ctx.fillStyle = '#F8E8B8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.2, 0, TAU);
      ctx.fill();
    });

    // Estrella central de 8 puntas
    ctx.fillStyle = '#F8E8B8';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 8;
      const rr = i % 2 === 0 ? maxR * 0.14 : maxR * 0.05;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPhotoMedallion(ctx, photo, cx, cy, pr, frameStyle, accent) {
    ctx.save();
    if (frameStyle === 'lotus') {
      ctx.strokeStyle = 'rgba(248,232,184,0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, pr + 20, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        ctx.strokeStyle = 'rgba(231,194,107,0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * (pr + 14), cy + Math.sin(a) * (pr + 14), 14, 0, TAU);
        ctx.stroke();
      }
    } else if (frameStyle === 'star') {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, pr + 18, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        drawDiamond(ctx, cx + Math.cos(a) * (pr + 18), cy + Math.sin(a) * (pr + 18), 9, '#F8E8B8');
      }
    }

    ctx.beginPath();
    ctx.arc(cx, cy, pr + 8, 0, TAU);
    ctx.strokeStyle = '#E7C26B';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, pr, 0, TAU);
    ctx.closePath();
    ctx.clip();
    const iw = photo.naturalWidth || photo.width;
    const ih = photo.naturalHeight || photo.height;
    const sc = Math.max((pr * 2) / iw, (pr * 2) / ih);
    ctx.drawImage(photo, cx - (iw * sc) / 2, cy - (ih * sc) / 2, iw * sc, ih * sc);
    ctx.restore();
  }

  async function renderCard(options) {
    const format = (options && options.format) === '1:1' ? '1:1' : '9:16';
    const verse = (options && options.verse) || {
      ref: 'Salmo 121:8',
      text: 'Jehová guardará tu salida y tu entrada desde ahora y para siempre.'
    };
    const mood = (options && options.mood) || {
      label: 'Luz de Lupy',
      accent: '#E7C26B',
      rgbA: [0.91, 0.76, 0.42],
      rgbB: [0.24, 0.56, 0.78],
      rgbC: [0.97, 0.90, 0.69]
    };
    const photoSrc = (options && options.includePhoto && options.photoSrc) ? options.photoSrc : null;
    const frameStyle = (options && options.frameStyle) || 'gold';

    const W = 1080;
    const H = format === '1:1' ? 1080 : 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const pal = {
      rgbA: mood.rgbA || [0.91, 0.76, 0.42],
      rgbB: mood.rgbB || [0.24, 0.56, 0.78],
      rgbC: mood.rgbC || [0.97, 0.90, 0.69]
    };

    // Fondo zafiro-aurora editorial de alta calidad (sin estiramiento turbio)
    const bgGrad = ctx.createRadialGradient(W / 2, H * 0.34, 40, W / 2, H * 0.45, Math.max(W, H) * 0.78);
    bgGrad.addColorStop(0, rgbCss(pal.rgbB, 0.42));
    bgGrad.addColorStop(0.55, '#0B132B');
    bgGrad.addColorStop(1, '#060A16');
    ctx.fillStyle = '#060A16';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Textura sutil del fractal vivo detras del mandala vectorial
    const snap = window.LupyFractals ? window.LupyFractals.getExportSnapshot() : null;
    if (snap && snap.glCanvas) {
      try {
        ctx.save();
        ctx.globalAlpha = 0.24;
        drawCoverCrop(ctx, snap.glCanvas, W, H);
        ctx.restore();
      } catch (_err) {
        /* Fallback limpio */
      }
    }

    // Velo de legibilidad equilibrado
    const veil = ctx.createLinearGradient(0, 0, 0, H);
    veil.addColorStop(0, 'rgba(6,10,22,0.72)');
    veil.addColorStop(0.32, 'rgba(6,10,22,0.16)');
    veil.addColorStop(0.68, 'rgba(6,10,22,0.58)');
    veil.addColorStop(1, 'rgba(6,10,22,0.92)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, W, H);

    const accent = mood.accent || '#E7C26B';
    const centerRingY = format === '1:1' ? H * 0.33 : H * 0.34;
    const mandalaR = format === '1:1' ? 210 : 300;
    drawCrispMandala(ctx, W / 2, centerRingY, mandalaR, pal);

    // Marco doble dorado
    const pad = 40;
    const gap = 16;
    ctx.strokeStyle = 'rgba(231, 194, 107, 0.90)';
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.strokeStyle = 'rgba(231, 194, 107, 0.50)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(pad + gap, pad + gap, W - (pad + gap) * 2, H - (pad + gap) * 2);
    drawDiamond(ctx, pad, pad, 12, '#F8E8B8');
    drawDiamond(ctx, W - pad, pad, 12, '#F8E8B8');
    drawDiamond(ctx, pad, H - pad, 12, '#F8E8B8');
    drawDiamond(ctx, W - pad, H - pad, 12, '#F8E8B8');

    // Encabezado nitido y legible en miniatura
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#E7C26B';
    ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('LUTFIA  ·  SANTUARIO FRACTAL', W / 2, format === '1:1' ? 88 : 116);

    ctx.fillStyle = '#F8E8B8';
    ctx.font = 'italic 34px Georgia, serif';
    ctx.fillText(`${mood.label || 'Palabra del día'}  ·  RVR1960`, W / 2, format === '1:1' ? 132 : 164);

    // Foto opcional en medallon geometrico
    if (photoSrc) {
      const photo = await loadImage(photoSrc);
      if (photo) {
        const pr = format === '1:1' ? 124 : 178;
        drawPhotoMedallion(ctx, photo, W / 2, centerRingY, pr, frameStyle, accent);
      }
    }

    // Bloque de versiculo con padding simetrico y cota contra el pie
    const footY = H - (format === '1:1' ? 104 : 138);
    const maxPanelBottom = footY - 40;
    const panelTopMin = format === '1:1' ? H * 0.56 : H * 0.54;
    const maxPanelH = maxPanelBottom - panelTopMin;
    const textMaxW = W - 210;

    let fontSize = format === '1:1' ? 40 : 54;
    let lines = [];
    let lineH = 0;
    let refSize = format === '1:1' ? 36 : 42;
    let panelPadY = format === '1:1' ? 38 : 54;
    let refGap = 30;
    let totalTextH = 0;

    while (fontSize >= 28) {
      ctx.font = `italic ${fontSize}px Georgia, serif`;
      lines = wrapLines(ctx, `«${verse.text}»`, textMaxW);
      lineH = fontSize * 1.38;
      totalTextH = lines.length * lineH + refGap + refSize;
      if (totalTextH + panelPadY * 2 <= maxPanelH) break;
      fontSize -= 2;
    }

    const panelH = Math.min(maxPanelH, totalTextH + panelPadY * 2);
    const panelTop = panelTopMin + Math.max(0, (maxPanelH - panelH) / 2);

    ctx.fillStyle = 'rgba(7, 11, 24, 0.80)';
    ctx.strokeStyle = 'rgba(231, 194, 107, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(78, panelTop, W - 156, panelH, 28);
    else ctx.rect(78, panelTop, W - 156, panelH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8F4EA';
    ctx.font = `italic ${fontSize}px Georgia, serif`;
    let y = panelTop + panelPadY;
    lines.forEach((line) => {
      ctx.fillText(line, W / 2, y);
      y += lineH;
    });

    ctx.fillStyle = accent;
    ctx.font = `700 ${refSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(verse.ref, W / 2, y + refGap * 0.8);

    // Pie elegante
    ctx.fillStyle = '#E7C26B';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('Para mi Tía Lupy · Con cariño, tu sobrino Gabriel', W / 2, footY);

    return {
      canvas,
      dataUrl: canvas.toDataURL('image/png')
    };
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename || 'Tarjeta_Lupy.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function shareOrDownload(canvas, dataUrl, verse) {
    const filename = `Tarjeta_Lupy_${(verse.ref || 'Luz').replace(/[^a-zA-Z0-9]+/g, '_')}.png`;
    if (navigator.share && canvas.toBlob) {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: 'LUTFIA · Santuario Fractal',
              text: `${verse.text} — ${verse.ref}`,
              files: [file]
            });
            return 'shared';
          } catch (err) {
            if (err && err.name === 'AbortError') return 'cancelled';
          }
        }
      }
    }
    downloadDataUrl(dataUrl, filename);
    return 'downloaded';
  }

  window.LupyCardExport = {
    renderCard,
    downloadDataUrl,
    shareOrDownload
  };
})(window);
