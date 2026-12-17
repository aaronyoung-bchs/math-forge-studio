    /*
     * Step 7.1: sign chart mode. Critical values are typed labels (−2, √3, π/2 …) spaced evenly, like a chart drawn
     * by hand; it is not to scale. The teacher types each interval's sign: nothing is computed from a function, so
     * a chart can be wrong on purpose for error analysis. A blank interval is an empty box for students and the
     * sign in red on the key; its inc/dec or CU/CD word is hidden with it.
     */
    const SIGN_WORDS = { incdec: { '+': 'inc', '−': 'dec' }, concavity: { '+': 'CU', '−': 'CD' } };

    function signChartParts(d) {
      const points = (Array.isArray(d.nlSignPoints) ? d.nlSignPoints : []).slice(0, 6);
      const intervals = Array.from({ length: points.length + 1 }, (_, i) => Object.assign({ sign: '', blank: false }, (d.nlSignIntervals || [])[i] || {}));
      return { points, intervals };
    }

    function normalizeSign(s) {
      const t = String(s || '').trim();
      return t === '-' || t === '–' ? '−' : t;
    }

    function generateSignChartSVG(d) {
      const { points, intervals } = signChartParts(d);
      const label = String(d.nlSignLabel || '').trim();
      const words = SIGN_WORDS[d.nlSignWords] || null;
      const FONT = 'font-family="STIX Two Text, Georgia, serif"';
      // A short label (f′(x)) sits left of the line; a long one ((x + 2)(x − 1)(x − 4)²) gets its own row above it
      const labelW = label.length * 7.8;
      const labelAbove = labelW > 84;
      const y = labelAbove ? 72 : 52;
      const xL = label && !labelAbove ? 26 + labelW : 22;
      // Each interval is wide enough for its sign and the neighbouring tick labels, so a crowded chart grows wider
      const widest = Math.max(0, ...points.map(p => String(p.label || '').length * 7.2));
      const slot = Math.max(46, widest + 12);
      const xR = Math.max(262, xL + slot * (points.length + 1));
      const W = Math.ceil(Math.max(280, xR + 18, labelAbove ? labelW + 24 : 0));
      const H = (words ? 112 : 94) + (labelAbove ? 20 : 0);
      const xs = points.map((_, i) => xL + ((i + 1) * (xR - xL)) / (points.length + 1));
      const bounds = [xL, ...xs, xR];
      let out = '';
      if (label) out += `<text x="${labelAbove ? 14 : 10}" y="${labelAbove ? 20 : y + 5}" ${FONT} font-style="italic" font-size="15" fill="#0f172a">${escapeXML(label)}</text>`;
      out += `<line x1="${xL - 6}" y1="${y}" x2="${xR + 6}" y2="${y}" stroke="#0f172a" stroke-width="1.8"/>`;
      out += `<polyline points="${xR + 1},${y - 4.5} ${xR + 8},${y} ${xR + 1},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>`;
      out += `<polyline points="${xL - 1},${y - 4.5} ${xL - 8},${y} ${xL - 1},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>`;
      points.forEach((p, i) => {
        const x = xs[i].toFixed(1);
        out += `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}" stroke="#0f172a" stroke-width="1.6"/>`;
        out += `<text x="${x}" y="${y + 24}" text-anchor="middle" ${FONT} font-size="13" fill="#0f172a">${escapeXML(String(p.label || ''))}</text>`;
        const mark = p.mark === '0' ? '0' : p.mark === 'und' ? 'und' : '';
        if (mark) out += `<text x="${x}" y="${y - 13}" text-anchor="middle" ${FONT} font-size="${mark === 'und' ? 11 : 12}" fill="#0f172a">${mark}</text>`;
      });
      intervals.forEach((iv, i) => {
        const cx = ((bounds[i] + bounds[i + 1]) / 2).toFixed(1);
        const sign = normalizeSign(iv.sign);
        const word = words && words[sign] ? words[sign] : '';
        if (iv.blank && !showAnswerKey) {
          out += `<rect x="${(cx - 10).toFixed(1)}" y="${y - 32}" width="20" height="20" rx="3" fill="#ffffff" stroke="#475569" stroke-width="1.3"/>`;
          return;
        }
        const color = iv.blank ? '#be123c' : '#0f172a';
        if (iv.blank) out += `<rect x="${(cx - 10).toFixed(1)}" y="${y - 32}" width="20" height="20" rx="3" fill="none" stroke="#be123c" stroke-width="1" stroke-dasharray="3,2"/>`;
        if (sign) out += `<text x="${cx}" y="${y - 15.5}" text-anchor="middle" ${FONT} font-weight="bold" font-size="${sign.length === 1 ? 19 : 13}" fill="${color}">${escapeXML(sign)}</text>`;
        if (word) out += `<text x="${cx}" y="${y + 46}" text-anchor="middle" ${FONT} font-style="italic" font-size="12.5" fill="${color}">${word}</text>`;
      });
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${out}
        </svg>
      `;
    }

    function generateNumberLineSVG(d, probId) {
      if (d.nlMode === 'sign') return generateSignChartSVG(d);
      const min = numOr(d.nlMin, -5);
      const max = numOr(d.nlMax, 5);
      const step = Math.max(0.01, Number(d.nlStep) || 1);
      const y = 62, xL = 30, xR = 250;
      const toX = (val) => max > min ? xL + ((val - min) / (max - min)) * (xR - xL) : (xL + xR) / 2;

      let ticksSVG = '';
      if (max > min) {
        const count = Math.floor((max - min) / step);
        // Label every tick when steps are fractions and there's room (0 to 1 by 0.1); otherwise whole numbers only
        const labelAll = step < 1 && count <= 12;
        if (count <= 60) {
          for (let i = 0; i <= count; i++) {
            const val = Number((min + i * step).toFixed(2));
            const tx = toX(val);
            const isMajor = labelAll || Math.abs(val % 1) < 1e-6;
            ticksSVG += `<line x1="${tx.toFixed(1)}" y1="${y - (isMajor ? 6 : 4)}" x2="${tx.toFixed(1)}" y2="${y + (isMajor ? 6 : 4)}" stroke="#0f172a" stroke-width="${isMajor ? 1.5 : 1.1}"/>`;
            if (d.nlShowNumbers && isMajor) {
              ticksSVG += `<text x="${tx.toFixed(1)}" y="${y + 20}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${val}</text>`;
            }
          }
        }
      }

      let overlaySVG = '';
      const x1 = toX(numOr(d.nlVal1, -2));
      const x2 = toX(numOr(d.nlVal2, 3));

      if (d.nlMode === 'inequality') {
        if (d.nlConnectBetween) {
          overlaySVG += `<line x1="${Math.min(x1, x2).toFixed(1)}" y1="${y}" x2="${Math.max(x1, x2).toFixed(1)}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
        } else {
          if (d.nlDir1 === 'left') {
            overlaySVG += `<line x1="${xL - 8}" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
            overlaySVG += `<polyline points="${xL - 2},${y - 5} ${xL - 10},${y} ${xL - 2},${y + 5}" fill="none" stroke="#4f46e5" stroke-width="2.2" stroke-linecap="round"/>`;
          } else if (d.nlDir1 === 'right') {
            overlaySVG += `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${xR + 8}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
            overlaySVG += `<polyline points="${xR + 2},${y - 5} ${xR + 10},${y} ${xR + 2},${y + 5}" fill="none" stroke="#4f46e5" stroke-width="2.2" stroke-linecap="round"/>`;
          }
        }
      }

      // The endpoint circles are the answer (open or closed), not just drag handles, so they print and copy too
      if (d.nlMode === 'inequality' || d.nlMode === 'points') {
        const fill1 = d.nlType1 === 'open' ? '#ffffff' : '#4f46e5';
        overlaySVG += `<circle cx="${x1.toFixed(1)}" cy="${y}" r="5" fill="${fill1}" stroke="#4f46e5" stroke-width="2" class="${probId ? 'cursor-move' : ''}" ${probId ? `onmousedown="startSVGDrag(event, '${probId}', 'nl1')" ontouchstart="startSVGDrag(event, '${probId}', 'nl1')"` : ''}/>`;
        if (d.nlConnectBetween || d.nlMode === 'points') {
          const fill2 = d.nlType2 === 'open' ? '#ffffff' : '#4f46e5';
          overlaySVG += `<circle cx="${x2.toFixed(1)}" cy="${y}" r="5" fill="${fill2}" stroke="#4f46e5" stroke-width="2" class="${probId ? 'cursor-move' : ''}" ${probId ? `onmousedown="startSVGDrag(event, '${probId}', 'nl2')" ontouchstart="startSVGDrag(event, '${probId}', 'nl2')"` : ''}/>`;
        }
      }

      return `
        <svg viewBox="0 0 280 110" width="280" height="110" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <line x1="${xL - 10}" y1="${y}" x2="${xR + 10}" y2="${y}" stroke="#0f172a" stroke-width="1.8"/>
          <polyline points="${xL - 4},${y - 4.5} ${xL - 11},${y} ${xL - 4},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
          <polyline points="${xR + 4},${y - 4.5} ${xR + 11},${y} ${xR + 4},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
          ${ticksSVG}
          ${overlaySVG}
        </svg>
      `;
    }

