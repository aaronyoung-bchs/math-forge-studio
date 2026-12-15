    /**
     * ============================================================================
     * INTERACTIVE SVG DIAGRAM GENERATORS
     * ============================================================================
     */

    // Keep labels inside the figure (Step 2.4). Widths are estimates: serif digits and letters run about half the font size.
    function estimateTextWidth(text, fontSize) {
      return String(text || '').length * fontSize * 0.55;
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

    function generateGeometrySVG(d, probId = '') {
      if (!d) return '';
      const t = d.shapeType || 'triangle';
      if (t === 'quadrilateral') return generateQuadrilateralSVG(d, probId);
      if (t === 'circle') return generateCircleSVG(d, probId);
      if (t === 'ngon') return generateNgonSVG(d, probId);
      if (t === 'irregular') return generateIrregularPolygonSVG(d, probId);
      if (t === 'segaddition') return generateSegmentAdditionSVG(d, probId);
      if (t === 'transversal') return generateTransversalSVG(d, probId);
      if (t === 'angleaddition') return generateAngleAdditionSVG(d, probId);
      if (t === 'numberline') return generateNumberLineSVG(d, probId);
      if (t === 'coordplane' && probId) {
        // Graphing equations is the slowest drawing in the app, so reuse the last picture when nothing in the graph changed
        const key = JSON.stringify(d);
        const cached = coordPlaneSVGCache.get(probId);
        if (cached && cached.key === key) return cached.svg;
        const svg = generateCoordPlaneSVG(d, probId);
        coordPlaneSVGCache.set(probId, { key, svg });
        return svg;
      }
      if (t === 'coordplane') return generateCoordPlaneSVG(d, probId);
      if (t === 'table') return generateTableSVG(d);
      if (t === 'matrix') return generateMatrixSVG(d);
      if (t === 'simcong') return generateSimilarityCongruenceSVG(d, probId);
      return generateTriangleSVG(d, probId);
    }

