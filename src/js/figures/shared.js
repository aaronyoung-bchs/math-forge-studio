    /**
     * ============================================================================
     * INTERACTIVE SVG DIAGRAM GENERATORS
     * ============================================================================
     */

    // Keep labels inside the figure (Step 2.4). Widths are estimates: serif digits and letters run about half the font size.
    function estimateTextWidth(text, fontSize) {
      return String(text || '').replace(LABEL_MARK_RE_G, '').length * fontSize * 0.55;
    }

    /*
     * LABEL MARKS (Step 4.1). Labels store bars, hats and vector arrows as Unicode combining marks after a letter
     * (x + U+0304 = x̄, p + U+0302 = p̂, v + U+20D7 = v⃗). Fonts place those marks unreliably in SVG text (the math
     * font has no vector arrow at all), so the marks are taken out of the text and drawn as lines over the letters,
     * measured with the same font the label uses.
     */
    const LABEL_MARK_RE = /[\u0302\u0304\u0305\u20D7]/;
    const LABEL_MARK_RE_G = /[\u0302\u0304\u0305\u20D7]/g;
    let labelMeasureCtx = null;

    function measureLabelText(text, font) {
      if (!labelMeasureCtx) labelMeasureCtx = document.createElement('canvas').getContext('2d');
      labelMeasureCtx.font = font;
      return labelMeasureCtx.measureText(text).width;
    }

    // Marks are placed by measuring the math font, so redraw once the web font has loaded
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (typeof problems !== 'undefined' && typeof renderProblems === 'function' && LABEL_MARK_RE.test(JSON.stringify(problems))) renderProblems();
      });
    }

    function unescapeXML(str) {
      return String(str).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    }

    // The math font has no small superscript parentheses, so f⁽ⁿ⁾ in a label is drawn as raised small text instead
    const SUPERSCRIPT_RUN_RE = /⁽[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱᵏᵐ⁺⁻]+⁾/g;
    const FROM_SUPERSCRIPT = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', 'ⁿ': 'n', 'ⁱ': 'i', 'ᵏ': 'k', 'ᵐ': 'm', '⁺': '+', '⁻': '−' };

    function drawLabelSuperscripts(svg) {
      return svg.replace(/<text([^>]*)>([^<]*⁽[^<]*)<\/text>/g, (whole, attrs, inner) =>
        `<text${attrs}>${inner.replace(SUPERSCRIPT_RUN_RE, (run) => `<tspan font-size="70%" baseline-shift="super">(${Array.from(run.slice(1, -1)).map(ch => FROM_SUPERSCRIPT[ch]).join('')})</tspan>`)}</text>`);
    }

    function drawLabelMarks(svg) {
      if (svg && svg.includes('⁽')) svg = drawLabelSuperscripts(svg);
      if (!svg || !LABEL_MARK_RE.test(svg)) return svg;
      return svg.replace(/<text([^>]*)>([^<]*)<\/text>/g, (whole, attrs, inner) => {
        if (!LABEL_MARK_RE.test(inner) || /\btransform=/.test(attrs)) return whole;
        const attr = (name, fallback) => { const m = attrs.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"')); return m ? m[1] : fallback; };
        const x = parseFloat(attr('x', '0')), y = parseFloat(attr('y', '0'));
        const size = parseFloat(attr('font-size', '12')) || 12;
        const weight = attr('font-weight', 'normal'), style = attr('font-style', 'normal');
        const anchor = attr('text-anchor', 'start');
        const color = attr('fill', '#0f172a');

        // Split into plain letters, remembering which mark each letter carries
        const chars = [], marks = [];
        for (const ch of unescapeXML(inner)) {
          if (LABEL_MARK_RE.test(ch)) { if (chars.length) marks[chars.length - 1] = ch === '\u0305' ? '\u0304' : ch; }
          else chars.push(ch);
        }
        const clean = chars.join('');
        const font = `${style === 'italic' ? 'italic ' : ''}${weight === 'bold' ? 'bold ' : ''}${size}px "STIX Two Text", Georgia, serif`;
        const total = measureLabelText(clean, font);
        const x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;
        const slant = style === 'italic' ? 0.1 * size : 0;
        const sw = Math.max(0.8, size * 0.065).toFixed(2);

        let extra = '';
        for (let i = 0; i < chars.length; i++) {
          const mark = marks[i];
          if (!mark) continue;
          let j = i;
          while (j + 1 < chars.length && marks[j + 1] === mark) j++;   // neighbours with the same mark share one (AB⃗)
          const left = x0 + measureLabelText(chars.slice(0, i).join(''), font) + slant;
          const right = x0 + measureLabelText(chars.slice(0, j + 1).join(''), font) + slant;
          const group = chars.slice(i, j + 1).join('');
          const tall = /[A-Z0-9bdfhklt\u03b2\u03b4\u03b8\u03bb]/.test(group);
          const top = y - (tall ? 0.69 : 0.47) * size;      // top of the letters
          const cx = (left + right) / 2;
          if (mark === '\u0304') {
            const ly = (top - 0.13 * size).toFixed(1);
            extra += `<line x1="${(left + 0.06 * size).toFixed(1)}" y1="${ly}" x2="${(right - 0.03 * size).toFixed(1)}" y2="${ly}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
          } else if (mark === '\u0302') {
            const half = Math.min(0.2 * size, Math.max(0.14 * size, (right - left) * 0.32));
            const base = top - 0.08 * size, peak = top - 0.23 * size;
            extra += `<polyline points="${(cx - half).toFixed(1)},${base.toFixed(1)} ${cx.toFixed(1)},${peak.toFixed(1)} ${(cx + half).toFixed(1)},${base.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
          } else {
            const ay = top - 0.17 * size;
            const l = Math.min(left + 0.02 * size, cx - 0.25 * size), r = Math.max(right, cx + 0.25 * size);
            const h = 0.13 * size;
            extra += `<line x1="${l.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${r.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>` +
              `<polyline points="${(r - h * 1.3).toFixed(1)},${(ay - h).toFixed(1)} ${r.toFixed(1)},${ay.toFixed(1)} ${(r - h * 1.3).toFixed(1)},${(ay + h).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
          }
          i = j;
        }
        return `<text${attrs}>${escapeXML(clean)}</text>${extra}`;
      });
    }

    function clampLabelX(x, anchor, text, fontSize, maxX = 280, minX = 3) {
      const w = estimateTextWidth(text, fontSize);
      const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
      if (left < minX) return x + (minX - left);
      if (left + w > maxX - minX) return x - (left + w - (maxX - minX));
      return x;
    }

    // y is the text baseline
    function clampLabelY(y, fontSize, maxY = 185) {
      return Math.max(fontSize + 1, Math.min(maxY - 4, y));
    }
    function getTickSVG(x1, y1, x2, y2, count = 1, t = 0.5) {
      const mx = x1 + (x2 - x1) * t;
      const my = y1 + (y2 - y1) * t;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy * 5.5;
      const ny = ux * 5.5;
      const spacing = 4;
      let out = '';
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spacing;
        const cx = mx + ux * offset;
        const cy = my + uy * offset;
        out += `<line x1="${(cx - nx).toFixed(1)}" y1="${(cy - ny).toFixed(1)}" x2="${(cx + nx).toFixed(1)}" y2="${(cy + ny).toFixed(1)}" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round"/>`;
      }
      return out;
    }

    function getParallelArrowSVG(x1, y1, x2, y2, count = 1, t = 0.65) {
      const mx = x1 + (x2 - x1) * t;
      const my = y1 + (y2 - y1) * t;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const spacing = 5;
      let out = '';
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spacing;
        const tipX = mx + ux * (offset + 3);
        const tipY = my + uy * (offset + 3);
        const backX = mx + ux * (offset - 3);
        const backY = my + uy * (offset - 3);
        const p1x = backX + nx * 4.5, p1y = backY + ny * 4.5;
        const p2x = backX - nx * 4.5, p2y = backY - ny * 4.5;
        out += `<polyline points="${p1x.toFixed(1)},${p1y.toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="none" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      return out;
    }

    const coordPlaneSVGCache = new Map();   // probId → { key, svg }

    // Every figure is drawn through here, so label marks (x̄, p̂, v⃗) are added in one place
    // Step 8.5: a figure that can't be drawn shows a note instead of stopping the whole worksheet from drawing
    function generateGeometrySVG(d, probId = '') {
      try {
        return drawLabelMarks(generateFigureSVG(d, probId));
      } catch (err) {
        if (typeof recordError === 'function') recordError('figure', (err && err.message) || String(err), (d && d.shapeType) || '');
        return `<svg viewBox="0 0 280 80" width="280" height="80" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none"><rect width="280" height="80" fill="#ffffff" stroke="#e2e8f0"/><text x="140" y="36" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#be123c">This figure couldn't be drawn.</text><text x="140" y="52" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#64748b">Open its settings and click Reset figure.</text></svg>`;
      }
    }

    function generateFigureSVG(d, probId = '') {
      if (!d) return '';
      const t = d.shapeType || 'triangle';
      if (t === 'quadrilateral') return finishPolygonFigure(generateQuadrilateralSVG(d, probId), d, probId);
      if (t === 'circle') return generateCircleSVG(d, probId);
      if (t === 'ngon') return finishPolygonFigure(generateNgonSVG(d, probId), d, probId);
      if (t === 'irregular') return finishPolygonFigure(generateIrregularPolygonSVG(d, probId), d, probId);
      if (t === 'segaddition') return finishRotatableFigure(generateSegmentAdditionSVG(d, probId), d, probId);
      if (t === 'transversal') return finishRotatableFigure(generateTransversalSVG(d, probId), d, probId);
      if (t === 'angleaddition') return finishRotatableFigure(generateAngleAdditionSVG(d, probId), d, probId);
      if (t === 'linesrays') return finishRotatableFigure(generateLinesRaysSVG(d, probId), d, probId);
      if (t === 'numberline') return generateNumberLineSVG(d, probId);
      if (t === 'coordplane' && probId) {
        // Graphing equations is the slowest drawing in the app, so reuse the last picture when nothing in the graph changed
        // The answer key is part of the key: a key-only slope-field curve (Step 7.3) draws differently on each copy
        const key = (showAnswerKey ? 'K' : 'S') + JSON.stringify(d);
        const cached = coordPlaneSVGCache.get(probId);
        if (cached && cached.key === key) return cached.svg;
        const svg = generateCoordPlaneSVG(d, probId);
        coordPlaneSVGCache.set(probId, { key, svg });
        return svg;
      }
      if (t === 'coordplane') return generateCoordPlaneSVG(d, probId);
      if (t === 'table') return generateTableSVG(d);
      if (t === 'matrix') return generateMatrixSVG(d);
      if (t === 'boxplot') return generateBoxplotSVG(d);
      if (t === 'dotplot') return generateDotplotSVG(d);
      if (t === 'histogram') return generateHistogramSVG(d);
      if (t === 'stemleaf') return generateStemLeafSVG(d);
      if (t === 'distcurve') return generateDistCurveSVG(d);
      if (t === 'venn') return generateVennSVG(d);
      if (t === 'tree') return generateTreeSVG(d);
      if (t === 'simcong') return finishRotatableFigure(generateSimilarityCongruenceSVG(d, probId), d, probId);
      return finishPolygonFigure(generateTriangleSVG(d, probId), d, probId);
    }

