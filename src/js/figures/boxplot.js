    // ===== Boxplot (Step 6.1) =====
    // Up to 3 boxplots on one shared number axis. Each comes from pasted raw data or a typed 5-number summary.
    // Quartiles use the TI-84 method: with an odd count, the median is left out of both halves.
    // With raw data, values past 1.5 × IQR from the box are outliers: drawn as dots, and the whisker stops
    // at the last value that is not an outlier. A typed summary has no data, so it can't show outliers.

    // Numbers out of pasted text: commas, spaces, tabs, semicolons or new lines between them.
    function parseDataList(raw) {
      const nums = [];
      let skipped = 0;
      String(raw || '').replace(/−/g, '-').split(/[\s,;]+/).forEach((tok) => {
        if (!tok) return;
        const v = Number(tok);
        if (Number.isFinite(v)) nums.push(v);
        else skipped += 1;
      });
      return { nums, skipped };
    }

    function medianOfSorted(a) {
      const n = a.length;
      if (!n) return NaN;
      return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
    }

    // TI-84 1-Var Stats quartiles
    function fiveNumberSummary(nums) {
      const a = nums.slice().sort((x, y) => x - y);
      const n = a.length;
      if (!n) return null;
      const half = Math.floor(n / 2);
      const lower = a.slice(0, half), upper = a.slice(n % 2 ? half + 1 : half);
      return {
        n,
        min: a[0],
        q1: n === 1 ? a[0] : medianOfSorted(lower),
        med: medianOfSorted(a),
        q3: n === 1 ? a[0] : medianOfSorted(upper),
        max: a[n - 1],
        sorted: a
      };
    }

    // Everything needed to draw one boxplot: its box, whisker ends and outliers (or why it can't be drawn)
    function boxplotStats(plot, showOutliers) {
      if (plot.mode === 'summary') {
        const s = plot.summary || {};
        const vals = ['min', 'q1', 'med', 'q3', 'max'].map(k => Number(String(s[k] ?? '').replace(/−/g, '-')));
        if (vals.some(v => !Number.isFinite(v)) || String(['min', 'q1', 'med', 'q3', 'max'].map(k => s[k] ?? '').join('')).trim() === '') {
          return { error: 'Fill in all five numbers.' };
        }
        const [min, q1, med, q3, max] = vals;
        if (!(min <= q1 && q1 <= med && med <= q3 && q3 <= max)) return { error: 'The five numbers must go up in order: Min ≤ Q1 ≤ Median ≤ Q3 ≤ Max.' };
        return { min, q1, med, q3, max, lowWhisker: min, highWhisker: max, outliers: [], fromData: false };
      }
      const { nums, skipped } = parseDataList(plot.data);
      if (!nums.length) return { error: 'Paste or type some numbers.', skipped };
      const f = fiveNumberSummary(nums);
      const iqr = f.q3 - f.q1;
      const loFence = f.q1 - 1.5 * iqr, hiFence = f.q3 + 1.5 * iqr;
      const inside = showOutliers ? f.sorted.filter(v => v >= loFence - 1e-9 && v <= hiFence + 1e-9) : f.sorted;
      const outliers = showOutliers ? f.sorted.filter(v => v < loFence - 1e-9 || v > hiFence + 1e-9) : [];
      return {
        n: f.n, min: f.min, q1: f.q1, med: f.med, q3: f.q3, max: f.max,
        lowWhisker: inside.length ? inside[0] : f.q1,
        highWhisker: inside.length ? inside[inside.length - 1] : f.q3,
        outliers, loFence, hiFence, iqr, skipped, fromData: true
      };
    }

    // A tidy tick step for a range: 1, 2, 2.5 or 5 times a power of ten, about 6–10 ticks
    function niceAxisStep(span) {
      if (!(span > 0)) return 1;
      const raw = span / 8;
      const p = Math.pow(10, Math.floor(Math.log10(raw)));
      const m = raw / p;
      return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    }

    function getBoxplotAxis(d, statsList) {
      const good = statsList.filter(s => !s.error);
      let lo = Math.min(...good.map(s => Math.min(s.min, ...s.outliers)));
      let hi = Math.max(...good.map(s => Math.max(s.max, ...s.outliers)));
      if (!good.length) { lo = 0; hi = 10; }
      if (hi === lo) { lo -= 1; hi += 1; }
      const typed = (v) => (String(v ?? '').trim() === '' ? NaN : Number(v));
      const tMin = typed(d.bpAxisMin), tMax = typed(d.bpAxisMax), tStep = typed(d.bpAxisStep);
      const step = tStep > 0 ? tStep : niceAxisStep((Number.isFinite(tMax) ? tMax : hi) - (Number.isFinite(tMin) ? tMin : lo));
      const min = Number.isFinite(tMin) ? tMin : Math.floor(lo / step - 1e-9) * step;
      const max = Number.isFinite(tMax) ? tMax : Math.ceil(hi / step + 1e-9) * step;
      return { min, max: max > min ? max : min + step, step };
    }

    function generateBoxplotSVG(d) {
      const plots = (d.bpPlots || []).slice(0, 3);
      const showOutliers = d.bpOutliers !== false;
      const stats = plots.map(p => boxplotStats(p, showOutliers));
      const axis = getBoxplotAxis(d, stats);
      const names = plots.map(p => String(p.name || '').trim());
      const anyName = names.some(Boolean);
      const longest = Math.max(0, ...names.map(n => n.length));
      const W = 300;
      const xL = anyName ? Math.min(110, 26 + longest * 6.2) : 16, xR = W - 16;
      const rowH = 42, top = 10;
      const axisY = top + Math.max(1, plots.length) * rowH + 4;
      const title = String(d.bpAxisTitle || '').trim();
      const H = axisY + 24 + (title ? 16 : 0);
      const span = axis.max - axis.min;
      const toX = (v) => xL + ((v - axis.min) / span) * (xR - xL);
      const fmt = (v) => String(Number(v.toFixed(6))).replace('-', '−');
      const font = 'font-family="STIX Two Text, Georgia, serif"';

      // Number axis: ticks and labels (every other label when they would crowd)
      let axisSVG = `<line x1="${xL}" y1="${axisY}" x2="${xR}" y2="${axisY}" stroke="#0f172a" stroke-width="1.4"/>`;
      const count = Math.round(span / axis.step);
      if (count > 0 && count <= 60) {
        const gap = (xR - xL) / count;
        const widest = Math.max(...Array.from({ length: count + 1 }, (_, i) => fmt(axis.min + i * axis.step).length));
        const every = gap < widest * 5.6 + 4 ? (gap * 2 < widest * 5.6 + 4 ? 5 : 2) : 1;
        for (let i = 0; i <= count; i++) {
          const v = axis.min + i * axis.step;
          const x = toX(v).toFixed(1);
          axisSVG += `<line x1="${x}" y1="${axisY - 4}" x2="${x}" y2="${axisY + 4}" stroke="#0f172a" stroke-width="1.1"/>`;
          if (i % every === 0) axisSVG += `<text x="${x}" y="${axisY + 16}" text-anchor="middle" ${font} font-size="10" fill="#334155">${fmt(v)}</text>`;
        }
      }
      if (title) axisSVG += `<text x="${((xL + xR) / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" ${font} font-size="11" fill="#0f172a">${escapeXML(title)}</text>`;

      let plotsSVG = '';
      stats.forEach((s, i) => {
        const cy = top + i * rowH + rowH / 2;
        if (names[i]) plotsSVG += `<text x="${xL - 18}" y="${cy + 4}" text-anchor="end" ${font} font-size="11" fill="#0f172a">${escapeXML(names[i])}</text>`;
        if (s.error) {
          plotsSVG += `<text x="${((xL + xR) / 2).toFixed(1)}" y="${cy + 4}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#94a3b8" class="no-print">(no boxplot yet)</text>`;
          return;
        }
        const bh = 20, y0 = cy - bh / 2, y1 = cy + bh / 2;
        const X = (v) => toX(v).toFixed(1);
        plotsSVG += `
          <line x1="${X(s.lowWhisker)}" y1="${cy}" x2="${X(s.q1)}" y2="${cy}" stroke="#0f172a" stroke-width="1.4"/>
          <line x1="${X(s.q3)}" y1="${cy}" x2="${X(s.highWhisker)}" y2="${cy}" stroke="#0f172a" stroke-width="1.4"/>
          <line x1="${X(s.lowWhisker)}" y1="${cy - 6}" x2="${X(s.lowWhisker)}" y2="${cy + 6}" stroke="#0f172a" stroke-width="1.4"/>
          <line x1="${X(s.highWhisker)}" y1="${cy - 6}" x2="${X(s.highWhisker)}" y2="${cy + 6}" stroke="#0f172a" stroke-width="1.4"/>
          <rect x="${X(s.q1)}" y="${y0}" width="${Math.max(0, toX(s.q3) - toX(s.q1)).toFixed(1)}" height="${bh}" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
          <line x1="${X(s.med)}" y1="${y0}" x2="${X(s.med)}" y2="${y1}" stroke="#0f172a" stroke-width="2"/>`;
        // Outliers: a small filled dot each; repeats stack upward so a count of 2 is visible
        const seen = {};
        s.outliers.forEach((v) => {
          const k = String(v);
          seen[k] = (seen[k] || 0) + 1;
          plotsSVG += `<circle cx="${X(v)}" cy="${(cy - (seen[k] - 1) * 6).toFixed(1)}" r="2.6" fill="#0f172a"/>`;
        });
      });

      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${plotsSVG}
          ${axisSVG}
        </svg>
      `;
    }

    // One line for the editor: what the app computed, so teachers can check it against a TI-84
    function boxplotSummaryLine(plot, showOutliers) {
      const s = boxplotStats(plot, showOutliers);
      if (s.error) return `<span class="text-rose-600">${escapeXML(s.error)}</span>`;
      const f = (v) => String(Number(v.toFixed(4))).replace('-', '−');
      let out = `${s.fromData ? `n = ${s.n} · ` : ''}Min ${f(s.min)} · Q1 ${f(s.q1)} · Med ${f(s.med)} · Q3 ${f(s.q3)} · Max ${f(s.max)}`;
      if (s.fromData && showOutliers) out += s.outliers.length ? ` · <b>Outliers: ${s.outliers.map(f).join(', ')}</b> (fences ${f(s.loFence)} and ${f(s.hiFence)})` : ' · no outliers';
      if (s.skipped) out += ` · <span class="text-amber-700">${s.skipped} entr${s.skipped === 1 ? 'y' : 'ies'} that aren't numbers skipped</span>`;
      return out;
    }
