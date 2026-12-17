    // ===== Dotplot and Histogram (Step 6.2) =====
    // Both come from pasted data (parseDataList and niceAxisStep are in boxplot.js).
    // Histogram bins are left-inclusive, [a, a + w): a value exactly on an edge goes in the bin to its right,
    // the same rule as the TI-84 and most textbooks.

    const STAT_FONT = 'font-family="STIX Two Text, Georgia, serif"';
    const statFmt = (v) => String(Number(Number(v).toFixed(6))).replace('-', '−');
    const typedNum = (v) => (String(v ?? '').trim() === '' ? NaN : Number(String(v).replace(/−/g, '-')));

    // A number axis from lo to hi along y = axisY, with ticks every step; labels thin out when crowded
    function statNumberAxisSVG(min, max, step, xL, xR, axisY, opts = {}) {
      const toX = (v) => xL + ((v - min) / (max - min)) * (xR - xL);
      let out = `<line x1="${xL}" y1="${axisY}" x2="${xR}" y2="${axisY}" stroke="#0f172a" stroke-width="1.4"/>`;
      const count = Math.round((max - min) / step);
      if (!(count > 0 && count <= 80)) return out;
      const gap = (xR - xL) / count;
      const widest = Math.max(...Array.from({ length: count + 1 }, (_, i) => statFmt(min + i * step).length));
      const need = widest * 5.6 + 5;
      const every = gap >= need ? 1 : gap * 2 >= need ? 2 : gap * 5 >= need ? 5 : 10;
      for (let i = 0; i <= count; i++) {
        const v = min + i * step;
        const x = toX(v).toFixed(1);
        out += `<line x1="${x}" y1="${axisY}" x2="${x}" y2="${axisY + (opts.tickDown ? 5 : 4)}" stroke="#0f172a" stroke-width="1.1"/>`;
        if (!opts.tickDown) out += `<line x1="${x}" y1="${axisY - 4}" x2="${x}" y2="${axisY}" stroke="#0f172a" stroke-width="1.1"/>`;
        if (i % every === 0) out += `<text x="${x}" y="${axisY + 16}" text-anchor="middle" ${STAT_FONT} font-size="10" fill="#334155">${statFmt(v)}</text>`;
      }
      return out;
    }

    // ---------- Dotplot ----------
    function dotplotLayout(d) {
      const { nums, skipped } = parseDataList(d.dpData);
      if (!nums.length) return { error: 'Paste or type some numbers.', skipped };
      const lo = Math.min(...nums), hi = Math.max(...nums);
      const tMin = typedNum(d.dpAxisMin), tMax = typedNum(d.dpAxisMax), tStep = typedNum(d.dpAxisStep);
      let step = tStep > 0 ? tStep : niceAxisStep(Math.max(1e-9, (Number.isFinite(tMax) ? tMax : hi) - (Number.isFinite(tMin) ? tMin : lo)));
      // Whole-number data with a small range gets a tick on every whole number
      if (!(tStep > 0) && nums.every(Number.isInteger) && hi - lo <= 20) step = 1;
      let min = Number.isFinite(tMin) ? tMin : Math.floor(lo / step + 1e-9) * step;
      let max = Number.isFinite(tMax) ? tMax : Math.ceil(hi / step - 1e-9) * step;
      if (!(max > min)) max = min + step;
      const counts = new Map();
      nums.forEach(v => counts.set(v, (counts.get(v) || 0) + 1));
      return { nums, skipped, counts, min, max, step, tallest: Math.max(...counts.values()) };
    }

    function generateDotplotSVG(d) {
      const L = dotplotLayout(d);
      const W = 300, xL = 16, xR = W - 16;
      const title = String(d.dpAxisTitle || '').trim();
      if (L.error) {
        return `<svg viewBox="0 0 ${W} 80" width="${W}" height="80" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none"><rect width="${W}" height="80" fill="#ffffff"/><text x="${W / 2}" y="40" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#94a3b8" class="no-print">(no dotplot yet)</text></svg>`;
      }
      // Dots shrink a little when a stack gets tall, so the figure stays a sensible height
      const r = L.tallest > 14 ? 2.6 : L.tallest > 9 ? 3.2 : 4;
      const gapY = r * 2 + 1.5;
      const top = 10;
      const axisY = top + L.tallest * gapY + 6;
      const H = axisY + 24 + (title ? 16 : 0);
      // The end ticks sit 10 px in from the axis ends, so an end dot never touches the edge (no made-up tick like −1 pets)
      const pad = 10, aL = xL + pad, aR = xR - pad;
      const toX = (v) => aL + ((v - L.min) / (L.max - L.min)) * (aR - aL);
      let dots = '';
      L.counts.forEach((c, v) => {
        if (v < L.min || v > L.max) return;
        for (let k = 0; k < c; k++) {
          dots += `<circle cx="${toX(v).toFixed(1)}" cy="${(axisY - 4 - r - k * gapY).toFixed(1)}" r="${r}" fill="#0f172a"/>`;
        }
      });
      const axis = `<line x1="${xL}" y1="${axisY}" x2="${xR}" y2="${axisY}" stroke="#0f172a" stroke-width="1.4"/>` + statNumberAxisSVG(L.min, L.max, L.step, aL, aR, axisY);
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${dots}
          ${axis}
          ${title ? `<text x="${W / 2}" y="${H - 4}" text-anchor="middle" ${STAT_FONT} font-size="11" fill="#0f172a">${escapeXML(title)}</text>` : ''}
        </svg>
      `;
    }

    function dotplotSummaryLine(d) {
      const L = dotplotLayout(d);
      if (L.error) return `<span class="text-rose-600">${escapeXML(L.error)}</span>`;
      const outside = L.nums.filter(v => v < L.min || v > L.max).length;
      let out = `n = ${L.nums.length} · Min ${statFmt(Math.min(...L.nums))} · Max ${statFmt(Math.max(...L.nums))} · tallest stack ${L.tallest}`;
      if (outside) out += ` · <span class="text-amber-700">${outside} value${outside === 1 ? ' is' : 's are'} outside the axis and not shown</span>`;
      if (L.skipped) out += ` · <span class="text-amber-700">${L.skipped} entr${L.skipped === 1 ? 'y' : 'ies'} that aren't numbers skipped</span>`;
      return out;
    }

    // ---------- Histogram ----------
    function histogramBins(d) {
      const { nums, skipped } = parseDataList(d.hgData);
      if (!nums.length) return { error: 'Paste or type some numbers.', skipped };
      const lo = Math.min(...nums), hi = Math.max(...nums);
      let width = typedNum(d.hgBinWidth);
      if (!(width > 0)) width = niceAxisStep(Math.max(1e-9, hi - lo) * 8 / 6);   // about 6 bins
      let start = typedNum(d.hgBinStart);
      if (!Number.isFinite(start)) start = Math.floor(lo / width + 1e-9) * width;
      if (start > lo) return { error: `Bin start ${statFmt(start)} is above the smallest value (${statFmt(lo)}). Lower it or leave it blank.`, skipped };
      const nBins = Math.floor((hi - start) / width + 1e-9) + 1;   // left-inclusive: the max always lands in the last bin
      if (nBins > 40) return { error: `That makes ${nBins} bins. Use a wider bin (40 at most).`, skipped };
      const counts = Array(nBins).fill(0);
      nums.forEach(v => {
        const k = Math.min(nBins - 1, Math.floor((v - start) / width + 1e-9));
        counts[k] += 1;
      });
      const edges = Array.from({ length: nBins + 1 }, (_, i) => Number((start + i * width).toFixed(9)));
      return { nums, skipped, width, start, counts, edges, n: nums.length };
    }

    function generateHistogramSVG(d) {
      const B = histogramBins(d);
      const W = 300;
      const title = String(d.hgAxisTitle || '').trim();
      const rel = d.hgScale === 'rel';
      if (B.error) {
        return `<svg viewBox="0 0 ${W} 80" width="${W}" height="80" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none"><rect width="${W}" height="80" fill="#ffffff"/><text x="${W / 2}" y="40" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#94a3b8" class="no-print">(no histogram yet)</text></svg>`;
      }
      const heights = B.counts.map(c => (rel ? c / B.n : c));
      const tallest = Math.max(...heights);
      // y axis: whole-number counts, or proportions on a tidy step
      // Proportions step by 0.01, 0.02, 0.05, 0.1, 0.2 or 0.25 (never 0.025, which would print as 0.03)
      let yStep = rel ? ([0.01, 0.02, 0.05, 0.1, 0.2, 0.25].find(st => tallest / st <= 6) || 0.25) : Math.max(1, Math.round(niceAxisStep(tallest)));
      if (!rel && tallest <= 10) yStep = tallest <= 5 ? 1 : 2;
      const yMax = Math.max(yStep, Math.ceil(tallest / yStep - 1e-9) * yStep);
      const yLabel = rel ? 'Relative frequency' : 'Frequency';
      const xL = 48, xR = W - 14, yT = 12, yB = 150;
      const H = yB + 24 + (title ? 16 : 0);
      const xMin = B.edges[0], xMax = B.edges[B.edges.length - 1];
      const toX = (v) => xL + 6 + ((v - xMin) / (xMax - xMin)) * (xR - xL - 6);
      const toY = (v) => yB - (v / yMax) * (yB - yT);
      const yDecimals = Math.max(1, (String(Number(yStep.toFixed(6))).split('.')[1] || '').length);
      const fmtY = (v) => (rel ? v.toFixed(yDecimals) : statFmt(v));
      let svg = '';
      // horizontal guide lines and y labels
      for (let v = 0; v <= yMax + 1e-9; v += yStep) {
        const y = toY(v).toFixed(1);
        if (v > 0) svg += `<line x1="${xL}" y1="${y}" x2="${xR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        svg += `<line x1="${xL - 4}" y1="${y}" x2="${xL}" y2="${y}" stroke="#0f172a" stroke-width="1.1"/>`;
        svg += `<text x="${xL - 7}" y="${(+y + 3.5).toFixed(1)}" text-anchor="end" ${STAT_FONT} font-size="10" fill="#334155">${fmtY(v)}</text>`;
      }
      // bars: light gray with a dark outline, so they copy well in black and white
      heights.forEach((h, i) => {
        if (h <= 0) return;
        const x0 = toX(B.edges[i]), x1 = toX(B.edges[i + 1]);
        svg += `<rect x="${x0.toFixed(1)}" y="${toY(h).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(yB - toY(h)).toFixed(1)}" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>`;
      });
      // axes
      svg += `<line x1="${xL}" y1="${yB}" x2="${xR}" y2="${yB}" stroke="#0f172a" stroke-width="1.4"/>`;
      svg += `<line x1="${xL}" y1="${yT - 4}" x2="${xL}" y2="${yB}" stroke="#0f172a" stroke-width="1.4"/>`;
      // x labels at bin edges (thinned when crowded)
      const gap = (xR - xL - 6) / (B.edges.length - 1);
      const widest = Math.max(...B.edges.map(e => statFmt(e).length));
      const need = widest * 5.6 + 5;
      const every = gap >= need ? 1 : gap * 2 >= need ? 2 : gap * 5 >= need ? 5 : 10;
      B.edges.forEach((e, i) => {
        const x = toX(e).toFixed(1);
        svg += `<line x1="${x}" y1="${yB}" x2="${x}" y2="${yB + 4}" stroke="#0f172a" stroke-width="1.1"/>`;
        if (i % every === 0) svg += `<text x="${x}" y="${yB + 16}" text-anchor="middle" ${STAT_FONT} font-size="10" fill="#334155">${statFmt(e)}</text>`;
      });
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${svg}
          <text transform="translate(11 ${((yT + yB) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" ${STAT_FONT} font-size="11" fill="#0f172a">${yLabel}</text>
          ${title ? `<text x="${((xL + xR) / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" ${STAT_FONT} font-size="11" fill="#0f172a">${escapeXML(title)}</text>` : ''}
        </svg>
      `;
    }

    function histogramSummaryLine(d) {
      const B = histogramBins(d);
      if (B.error) return `<span class="text-rose-600">${escapeXML(B.error)}</span>`;
      const rel = d.hgScale === 'rel';
      const bins = B.counts.map((c, i) => `[${statFmt(B.edges[i])}, ${statFmt(B.edges[i + 1])}): ${rel ? Number((c / B.n).toFixed(3)) : c}`).join(' · ');
      let out = `n = ${B.n} · width ${statFmt(B.width)} · ${B.counts.length} bins: ${bins}`;
      if (B.skipped) out += ` · <span class="text-amber-700">${B.skipped} entr${B.skipped === 1 ? 'y' : 'ies'} that aren't numbers skipped</span>`;
      return out;
    }

    // The editor's live summary line for any statistics figure that has one
    function statFigureSummaryLine(d) {
      if (d.shapeType === 'dotplot') return dotplotSummaryLine(d);
      if (d.shapeType === 'histogram') return histogramSummaryLine(d);
      if (d.shapeType === 'stemleaf') return stemLeafSummaryLine(d);
      if (d.shapeType === 'distcurve') return distCurveSummaryLine(d);
      if (d.shapeType === 'venn') return vennSummaryLine(d);
      if (d.shapeType === 'tree') return treeSummaryLine(d);
      return '';
    }
