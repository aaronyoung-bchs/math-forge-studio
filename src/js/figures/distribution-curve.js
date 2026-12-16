    // ===== Normal and t curves with shading (Step 6.4) =====
    // The curve is always drawn at the same height, so changing the SD relabels the axis instead of flattening the curve.
    // The figure draws the shading only. The shaded area is shown to the teacher in the editor; it prints on the
    // worksheet only when "Show area" is ticked, so the figure never gives the answer away by itself.

    // ---------- Distribution math ----------
    function normalPdf(z) { return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI); }

    // Complementary error function (Numerical Recipes erfcc, relative error under 1.2e-7)
    function erfcApprox(x) {
      const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
      const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
        t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
      return x >= 0 ? r : 2 - r;
    }
    function normalCdf(z) { return 0.5 * erfcApprox(-z / Math.SQRT2); }

    function logGamma(x) {   // Lanczos
      const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
      let y = x, tmp = x + 5.5;
      tmp -= (x + 0.5) * Math.log(tmp);
      let ser = 1.000000000190015;
      c.forEach(ci => { y += 1; ser += ci / y; });
      return -tmp + Math.log(2.5066282746310005 * ser / x);
    }
    function tPdf(t, df) {
      return Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2)) / Math.sqrt(df * Math.PI) * Math.pow(1 + t * t / df, -(df + 1) / 2);
    }
    // Regularized incomplete beta I_x(a, b) by continued fraction (Numerical Recipes betai/betacf)
    function incBeta(x, a, b) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
      const cf = (x, a, b) => {
        let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
        if (Math.abs(d) < 1e-30) d = 1e-30;
        d = 1 / d;
        let h = d;
        for (let m = 1; m <= 300; m++) {
          const m2 = 2 * m;
          let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
          d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
          c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
          d = 1 / d; h *= d * c;
          aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
          d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
          c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
          d = 1 / d;
          const del = d * c;
          h *= del;
          if (Math.abs(del - 1) < 3e-12) break;
        }
        return h;
      };
      return x < (a + 1) / (a + b + 2) ? bt * cf(x, a, b) / a : 1 - bt * cf(1 - x, b, a) / b;
    }
    function tCdf(t, df) {
      const p = 0.5 * incBeta(df / (df + t * t), df / 2, 0.5);
      return t > 0 ? 1 - p : p;
    }

    // ---------- Settings ----------
    function distCurveParams(d) {
      const isT = d.dcDist === 't';
      const mean = isT ? 0 : (Number.isFinite(typedNum(d.dcMean)) ? typedNum(d.dcMean) : 0);
      const sdRaw = typedNum(d.dcSD);
      const sd = isT ? 1 : (sdRaw > 0 ? sdRaw : 1);
      const dfRaw = Math.round(typedNum(d.dcDF));
      const df = dfRaw >= 1 ? Math.min(dfRaw, 1000) : 10;
      const half = isT ? (df < 3 ? 5 : df < 6 ? 4.2 : 3.6) : 3.6;    // heavy tails need a wider window
      const pdf = (x) => (isT ? tPdf((x - mean) / sd, df) : normalPdf((x - mean) / sd));
      const cdf = (x) => (x === -Infinity ? 0 : x === Infinity ? 1 : isT ? tCdf((x - mean) / sd, df) : normalCdf((x - mean) / sd));
      const shade = ['left', 'right', 'between', 'outside'].includes(d.dcShade) ? d.dcShade : 'none';
      let a = typedNum(d.dcA), b = typedNum(d.dcB);
      let warn = '';
      if (shade !== 'none' && !Number.isFinite(a)) warn = 'Type a cutoff to shade.';
      if ((shade === 'between' || shade === 'outside') && !Number.isFinite(b)) warn = 'Type both cutoffs to shade.';
      if ((shade === 'between' || shade === 'outside') && Number.isFinite(a) && Number.isFinite(b) && a > b) [a, b] = [b, a];
      // The shaded pieces, as [from, to] in data units (±Infinity for an open tail)
      let pieces = [];
      if (!warn) {
        if (shade === 'left') pieces = [[-Infinity, a]];
        else if (shade === 'right') pieces = [[a, Infinity]];
        else if (shade === 'between') pieces = [[a, b]];
        else if (shade === 'outside') pieces = [[-Infinity, a], [b, Infinity]];
      }
      const area = pieces.reduce((s, [p, q]) => s + Math.max(0, cdf(q) - cdf(p)), 0);
      // A cutoff far from the mean is usually a z-score typed for a curve with another mean and SD
      let note = '';
      if (!isT && pieces.length && !(mean === 0 && sd === 1)) {
        const far = [a, ...(shade === 'between' || shade === 'outside' ? [b] : [])].find(c => Math.abs((c - mean) / sd) > 5);
        if (far !== undefined) note = `The cutoff ${statFmt(far)} is more than 5 SD from the mean. If it's a z-score, type ${statFmt(mean)} + ${statFmt(far)} × ${statFmt(sd)} = ${statFmt(Number((mean + far * sd).toFixed(6)))} instead.`;
      }
      if (!note && pieces.length) {
        const off = [a, ...(shade === 'between' || shade === 'outside' ? [b] : [])].find(c => Math.abs((c - mean) / sd) > half);
        if (off !== undefined) note = `The cutoff ${statFmt(off)} is past the edge of the drawing, so its shading won't show.`;
      }
      return { isT, mean, sd, df, half, pdf, cdf, shade, a, b, pieces, area, warn, note };
    }

    const fmtArea = (v) => (v < 0.0001 && v > 0 ? '< 0.0001' : v.toFixed(4));

    function generateDistCurveSVG(d) {
      const P = distCurveParams(d);
      const W = 380, xL = 22, xR = W - 22;
      const showArea = !!d.dcShowArea && P.pieces.length > 0;
      const top = showArea ? 26 : 12;
      const plotH = 118;
      const axisY = top + plotH;
      const lo = P.mean - P.half * P.sd, hi = P.mean + P.half * P.sd;
      const toX = (x) => xL + ((x - lo) / (hi - lo)) * (xR - xL);
      // Peak height is fixed: the standard normal's peak (the t peak is a little lower, as it should be).
      // P.pdf works in standard units, so this holds for any SD.
      const peak = normalPdf(0);
      const toY = (x, f = P.pdf) => axisY - (f(x) / peak) * plotH * 0.92;
      const N = 240;
      const xs = Array.from({ length: N + 1 }, (_, i) => lo + (i / N) * (hi - lo));
      const path = (f) => xs.map((x, i) => `${i ? 'L' : 'M'}${toX(x).toFixed(2)},${toY(x, f).toFixed(2)}`).join(' ');
      let svg = '';

      // Shading: each piece clipped to the drawn window
      P.pieces.forEach(([p, q]) => {
        const from = Math.max(lo, p), to = Math.min(hi, q);
        if (!(to > from)) return;
        const n = Math.max(2, Math.ceil(((to - from) / (hi - lo)) * N));
        let dPath = `M${toX(from).toFixed(2)},${axisY}`;
        for (let i = 0; i <= n; i++) { const x = from + (i / n) * (to - from); dPath += ` L${toX(x).toFixed(2)},${toY(x).toFixed(2)}`; }
        dPath += ` L${toX(to).toFixed(2)},${axisY} Z`;
        svg += `<path d="${dPath}" fill="#64748b" fill-opacity="0.38" stroke="none"/>`;
      });
      // Cutoff lines from the axis up to the curve
      const cuts = [];
      if (P.pieces.length) { cuts.push(P.a); if (P.shade === 'between' || P.shade === 'outside') cuts.push(P.b); }
      cuts.filter(c => c > lo && c < hi).forEach(c => {
        svg += `<line x1="${toX(c).toFixed(2)}" y1="${axisY}" x2="${toX(c).toFixed(2)}" y2="${toY(c).toFixed(2)}" stroke="#0f172a" stroke-width="1.2"/>`;
      });

      // 68-95-99.7 marks: dashed lines at 1, 2 and 3 SD, and the percent in each region
      if (d.dcEmpirical && !P.isT) {
        for (let k = -3; k <= 3; k++) {
          if (!k) continue;
          const x = P.mean + k * P.sd;
          svg += `<line x1="${toX(x).toFixed(2)}" y1="${axisY}" x2="${toX(x).toFixed(2)}" y2="${toY(x).toFixed(2)}" stroke="#475569" stroke-width="0.9" stroke-dasharray="3 2.5"/>`;
        }
        svg += `<line x1="${toX(P.mean).toFixed(2)}" y1="${axisY}" x2="${toX(P.mean).toFixed(2)}" y2="${toY(P.mean).toFixed(2)}" stroke="#475569" stroke-width="0.9" stroke-dasharray="3 2.5"/>`;
        const pct = [['34%', 0.5, 0.42, 10], ['13.5%', 1.5, 0.22, 9], ['2.35%', 2.5, null, 8], ['0.15%', 3.3, null, 8]];
        pct.forEach(([t, k, frac, fs]) => {
          [-1, 1].forEach(sgn => {
            const x = P.mean + sgn * k * P.sd;
            // Inside the curve when there's room; just above the curve in the thin tails
            const y = frac ? axisY - (axisY - toY(x)) * frac : toY(x) - 5;
            svg += `<text x="${toX(x).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" ${STAT_FONT} font-size="${fs}" fill="#0f172a">${t}</text>`;
          });
        });
      }

      // Optional standard normal for comparison with a t curve
      if (P.isT && d.dcCompareNormal) {
        svg += `<path d="${path(x => normalPdf(x))}" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="5 3"/>`;
      }
      svg += `<path d="${path(P.pdf)}" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>`;

      // Axis with ticks at the mean and each SD (t: each whole number)
      svg += `<line x1="${xL}" y1="${axisY}" x2="${xR}" y2="${axisY}" stroke="#0f172a" stroke-width="1.4"/>`;
      const labels = P.isT ? 'values' : (['values', 'z', 'both', 'none'].includes(d.dcLabels) ? d.dcLabels : 'values');
      const kMax = Math.floor(P.half + 1e-9);
      // Labels on the cutoffs win over nearby tick labels
      const shownCuts = cuts.filter(c => c >= lo && c <= hi);
      const cutXs = shownCuts.map(toX);
      const labelW = (v) => statFmt(v).length * 5.8;
      const clash = (x, v) => cutXs.some((cx, i) => Math.abs(cx - x) < (labelW(shownCuts[i]) + labelW(v)) / 2 + 5);
      for (let k = -kMax; k <= kMax; k++) {
        const x = P.mean + k * P.sd, px = toX(x).toFixed(1);
        svg += `<line x1="${px}" y1="${axisY}" x2="${px}" y2="${axisY + 4}" stroke="#0f172a" stroke-width="1.1"/>`;
        if (clash(toX(x), labels === 'z' ? k : x)) continue;
        if (labels === 'values' || labels === 'both') svg += `<text x="${px}" y="${axisY + 16}" text-anchor="middle" ${STAT_FONT} font-size="10" fill="#334155">${statFmt(x)}</text>`;
        if (labels === 'z') svg += `<text x="${px}" y="${axisY + 16}" text-anchor="middle" ${STAT_FONT} font-size="10" fill="#334155">${statFmt(k)}</text>`;
        if (labels === 'both') svg += `<text x="${px}" y="${axisY + 29}" text-anchor="middle" ${STAT_FONT} font-style="italic" font-size="9.5" fill="#64748b">z = ${statFmt(k)}</text>`;
      }
      cutXs.forEach((cx, i) => {
        const c = shownCuts[i];
        svg += `<text x="${cx.toFixed(1)}" y="${axisY + 16}" text-anchor="middle" ${STAT_FONT} font-weight="bold" font-size="10.5" fill="#0f172a">${statFmt(c)}</text>`;
      });
      let bottom = axisY + (labels === 'both' ? 34 : labels === 'none' ? 8 : 22);
      const title = String(d.dcAxisTitle || '').trim() || (P.isT ? `t (df = ${P.df})` : '');
      if (title) {
        svg += `<text x="${(W / 2).toFixed(1)}" y="${bottom + 12}" text-anchor="middle" ${STAT_FONT} font-size="11" fill="#0f172a">${escapeXML(title)}</text>`;
        bottom += 18;
      }
      if (showArea) {
        svg += `<text x="${W - 12}" y="16" text-anchor="end" ${STAT_FONT} font-size="11.5" fill="#0f172a">Shaded area ≈ ${fmtArea(P.area)}</text>`;
      }
      const H = Math.ceil(bottom + 4);
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${svg}
        </svg>
      `;
    }

    // Teacher-only line under the settings (never printed)
    function distCurveSummaryLine(d) {
      const P = distCurveParams(d);
      if (P.warn) return `<span class="text-amber-700">${escapeXML(P.warn)}</span>`;
      const note = P.note ? `<br><span class="text-amber-700">${escapeXML(P.note)}</span>` : '';
      if (!P.pieces.length) return P.isT ? `t curve, df = ${P.df}` : `Normal curve, mean ${statFmt(P.mean)}, SD ${statFmt(P.sd)}`;
      return `Shaded area ≈ <b>${fmtArea(P.area)}</b> <span class="text-slate-400">(for your key; it prints only if "Show area" is ticked)</span>${note}`;
    }
