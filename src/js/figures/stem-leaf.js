    // ===== Stem-and-leaf plot (Step 6.3) =====
    // From pasted data (parseDataList is in boxplot.js). One plot, or back to back with a second data set on the left.
    // The leaf is one digit in the "leaf unit" place (1 means 74 → 7 | 4; 0.1 means 7.4 → 7 | 4). Extra digits are cut
    // off (truncated), the usual textbook rule, and the editor says how many values that touched.
    // Every leaf digit gets its own x position in a fixed-width font, so the columns line up on paper.

    const SL_MONO = 'font-family="Consolas, Menlo, \'Courier New\', monospace"';

    // Split numbers into stems and leaves. Stems are whole numbers; -0 is its own stem (for values from -9 to -1 leaf units).
    function stemLeafSplit(nums, unit) {
      let cut = 0;
      const rows = new Map();   // key "s|neg" -> { stem, neg, leaves: [] }
      nums.forEach((v) => {
        const scaled = Math.abs(v) / unit;
        const whole = Math.floor(scaled + 1e-9);
        if (Math.abs(scaled - whole) > 1e-6) cut += 1;
        const stem = Math.floor(whole / 10), leaf = whole % 10;
        const neg = v < 0;
        const key = `${neg ? '-' : ''}${stem}`;
        if (!rows.has(key)) rows.set(key, { stem, neg, leaves: [] });
        rows.get(key).leaves.push(leaf);
      });
      return { rows, cut };
    }

    // Position of a stem in display order: … −1 → -2, −0 → -1, 0 → 0, 1 → 1 …
    const stemOrder = (stem, neg) => (neg ? -stem - 1 : stem);
    const stemFromOrder = (o) => (o < 0 ? { stem: -o - 1, neg: true } : { stem: o, neg: false });

    function stemLeafLayout(d) {
      const unit = Number(d.slLeafUnit) > 0 ? Number(d.slLeafUnit) : 1;
      const back = !!d.slBackToBack;
      const right = parseDataList(d.slData);
      const left = back ? parseDataList(d.slData2) : { nums: [], skipped: 0 };
      if (!right.nums.length && !left.nums.length) return { error: 'Paste or type some numbers.' };
      const R = stemLeafSplit(right.nums, unit);
      const Lf = stemLeafSplit(left.nums, unit);
      // Every stem from the lowest to the highest, including empty ones in between
      const all = [...R.rows.values(), ...Lf.rows.values()].map(r => stemOrder(r.stem, r.neg));
      const lo = Math.min(...all), hi = Math.max(...all);
      // A typo like 1000000000 among two-digit data would need millions of empty stems (and freeze the page)
      if (hi - lo + 1 > 60) return { error: `These numbers need ${(hi - lo + 1).toLocaleString()} stems. Check for a typo, or use a bigger leaf unit (like 10).` };
      const wanted = [];
      for (let o = lo; o <= hi; o += 1) wanted.push(stemFromOrder(o));
      const leavesOf = (map, s) => {
        const r = map.rows.get(`${s.neg ? '-' : ''}${s.stem}`);
        return r ? r.leaves.slice().sort((a, b) => a - b) : [];
      };
      const lines = wanted.map(s => ({
        label: `${s.neg ? '−' : ''}${s.stem}`,
        right: leavesOf(R, s),
        left: leavesOf(Lf, s)
      }));
      return { unit, back, lines, cut: R.cut + Lf.cut, skipped: right.skipped + left.skipped, nRight: right.nums.length, nLeft: left.nums.length };
    }

    // "Key: 7 | 4 = 74" from the first stem that has a leaf (the teacher can type their own key instead)
    function stemLeafAutoKey(L) {
      const fmt = (v) => String(Number(v.toFixed(6))).replace('-', '−');
      const line = L.lines.find(l => l.right.length) || L.lines.find(l => l.left.length);
      if (!line) return '';
      const stemNum = Number(line.label.replace('−', '-'));
      const neg = line.label.startsWith('−');
      const val = (leaf) => (neg ? -1 : 1) * (Math.abs(stemNum) * 10 + leaf) * L.unit;
      if (L.back && line.left.length && line.right.length) {
        return `Key: ${line.left[0]} | ${line.label} | ${line.right[0]} means ${fmt(val(line.left[0]))} on the left and ${fmt(val(line.right[0]))} on the right`;
      }
      const leaf = (line.right.length ? line.right : line.left)[0];
      return L.back && !line.right.length
        ? `Key: ${leaf} | ${line.label} = ${fmt(val(leaf))}`
        : `Key: ${line.label} | ${leaf} = ${fmt(val(leaf))}`;
    }

    function generateStemLeafSVG(d) {
      const L = stemLeafLayout(d);
      if (L.error) {
        return `<svg viewBox="0 0 280 80" width="280" height="80" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none"><rect width="280" height="80" fill="#ffffff"/><text x="140" y="40" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#94a3b8" class="no-print">(no stem-and-leaf plot yet)</text></svg>`;
      }
      const maxR = Math.max(1, ...L.lines.map(l => l.right.length));
      const maxL = L.back ? Math.max(1, ...L.lines.map(l => l.left.length)) : 0;
      // Fixed character cell; shrinks a little when there are many leaves on a stem
      const most = Math.max(maxR, maxL);
      const fs = most > 26 ? 10 : 12.5;
      const cw = most > 26 ? 6.6 : 8.6;
      const rowH = fs + 6;
      const stemW = Math.max(...L.lines.map(l => l.label.length)) * cw;
      const pad = 14, gap = 12;
      const key = String(d.slKey || '').trim() || stemLeafAutoKey(L);
      const name1 = String(d.slName1 || '').trim(), name2 = String(d.slName2 || '').trim();
      const hasNames = (L.back && (name1 || name2)) || (!L.back && name1);
      const leftW = L.back ? maxL * cw : 0;
      const plotW = pad + leftW + (L.back ? gap : 0) + stemW + gap + maxR * cw + pad;
      // Wrap the key to the figure's width (a narrow figure widens a little for a long key, up to 340)
      const wrapAt = Math.max(30, Math.floor((Math.max(220, Math.ceil(plotW), Math.min(340, key.length * 5.6 + 20)) - 16) / 5.6));
      const keyWrapped = [];
      if (key) {
        let cur = '';
        key.split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > wrapAt && cur) { keyWrapped.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
        if (cur) keyWrapped.push(cur);
      }
      const keyLines = keyWrapped.length;
      const W = Math.max(220, Math.ceil(plotW), keyLines ? Math.min(340, Math.ceil(Math.max(...keyWrapped.map(t => t.length)) * 5.6 + 20)) : 0);
      const x0 = (W - plotW) / 2 + pad;                    // left edge of the left leaves (or the stems)
      const stemRight = x0 + leftW + (L.back ? gap : 0) + stemW;   // right edge of the stem column
      const barR = stemRight + gap / 2;                     // the line between stems and right leaves
      const barL = x0 + leftW + gap / 2;                    // the line between left leaves and stems
      const top = hasNames ? 30 : 12;
      const bodyH = L.lines.length * rowH;
      const H = top + bodyH + 10 + keyLines * 14 + 6;
      let svg = '';
      if (hasNames) {
        if (L.back && name2) svg += `<text x="${(barL - 4).toFixed(1)}" y="18" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(name2)}</text>`;
        if (name1) svg += `<text x="${(barR + 4).toFixed(1)}" y="18" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(name1)}</text>`;
      }
      L.lines.forEach((l, i) => {
        const y = top + i * rowH + fs;
        svg += `<text x="${stemRight.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="end" ${SL_MONO} font-size="${fs}" fill="#0f172a">${l.label}</text>`;
        l.right.forEach((leaf, k) => {
          svg += `<text x="${(barR + gap / 2 + k * cw + cw / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" ${SL_MONO} font-size="${fs}" fill="#0f172a">${leaf}</text>`;
        });
        if (L.back) {
          // Left leaves read outward from the stem: the smallest sits next to it
          l.left.forEach((leaf, k) => {
            svg += `<text x="${(barL - gap / 2 - k * cw - cw / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" ${SL_MONO} font-size="${fs}" fill="#0f172a">${leaf}</text>`;
          });
        }
      });
      const y0 = top - 3, y1 = top + bodyH + 2;
      svg += `<line x1="${barR.toFixed(1)}" y1="${y0}" x2="${barR.toFixed(1)}" y2="${y1}" stroke="#0f172a" stroke-width="1.3"/>`;
      if (L.back) svg += `<line x1="${barL.toFixed(1)}" y1="${y0}" x2="${barL.toFixed(1)}" y2="${y1}" stroke="#0f172a" stroke-width="1.3"/>`;
      keyWrapped.forEach((t, i) => {
        svg += `<text x="${(W / 2).toFixed(1)}" y="${(top + bodyH + 20 + i * 14).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="11" fill="#334155">${escapeXML(t)}</text>`;
      });
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${svg}
        </svg>
      `;
    }

    function stemLeafSummaryLine(d) {
      const L = stemLeafLayout(d);
      if (L.error) return `<span class="text-rose-600">${escapeXML(L.error)}</span>`;
      let out = L.back ? `Right: n = ${L.nRight} · Left: n = ${L.nLeft}` : `n = ${L.nRight}`;
      out += ` · ${L.lines.length} stem${L.lines.length === 1 ? '' : 's'}`;
      if (L.cut) out += ` · <span class="text-amber-700">${L.cut} value${L.cut === 1 ? ' has' : 's have'} more digits than the leaf unit; the extra digits were cut off</span>`;
      if (L.skipped) out += ` · <span class="text-amber-700">${L.skipped} entr${L.skipped === 1 ? 'y' : 'ies'} that aren't numbers skipped</span>`;
      return out;
    }
