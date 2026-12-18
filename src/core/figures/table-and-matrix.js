    /*
     * Step 6.7: computer regression output (the look on AP Statistics exams): fixed-width text, a rule under the
     * header, no cell borders, then a line with S, R-Sq and R-Sq(adj). Every value is typed by the teacher; the app
     * never computes a regression, so "what's wrong with this output?" questions stay possible.
     */
    function generateRegressionTableSVG(d) {
      const rows = Math.max(1, Math.min(6, Number(d.tblRows) || 3));
      const cols = Math.max(1, Math.min(6, Number(d.tblCols) || 5));
      const blanks = new Set(Array.isArray(d.tblBlanks) ? d.tblBlanks : []);
      const FS = 12, CW = FS * 0.55, PAD = 16, LH = 19;
      const cell = (r, c) => String((d.tblCells && d.tblCells[r] && d.tblCells[r][c]) || '');
      const widths = Array.from({ length: cols }, (_, c) => {
        let n = 4;
        for (let r = 0; r < rows; r++) n = Math.max(n, cell(r, c).length);
        return n * CW + (c === 0 ? 0 : PAD);
      });
      const summary = [['S', 'S', d.tblRegS], ['RSq', 'R-Sq', d.tblRegRSq], ['RSqAdj', 'R-Sq(adj)', d.tblRegRSqAdj]]
        .filter(([key, , v]) => String(v || '').trim() || blanks.has(key));
      // label = value, two spaces between items (wider spacing made the figure shrink when it shares a row)
      const sumChars = summary.reduce((n, [, label, v]) => n + label.length + 3 + Math.max(5, String(v || '').length) + 2, 0) - 2;
      const tableW = widths.reduce((a, b) => a + b, 0);
      const W = Math.max(280, Math.ceil(Math.max(tableW, sumChars * CW) + 20));
      const x0 = (W - Math.max(tableW, summary.length ? sumChars * CW : 0)) / 2;
      const font = `font-family="Consolas, 'Courier New', monospace" font-size="${FS}"`;
      // A blank: a dark write-on line for students, the typed value in red on the key
      const textOrBlank = (x, y, anchor, val, isBlank, width) => {
        if (!isBlank) return `<text x="${x.toFixed(1)}" y="${y}" text-anchor="${anchor}" ${font} fill="#0f172a">${escapeXML(val)}</text>`;
        if (showAnswerKey) return `<text x="${x.toFixed(1)}" y="${y}" text-anchor="${anchor}" ${font} font-weight="bold" fill="#be123c">${escapeXML(val)}</text>`;
        const w = Math.max(34, width);
        const lx = anchor === 'end' ? x - w : x;
        return `<line x1="${lx.toFixed(1)}" y1="${y + 2}" x2="${(lx + w).toFixed(1)}" y2="${y + 2}" stroke="#475569" stroke-width="1.2"/>`;
      };
      let out = '';
      let y = 22;
      for (let r = 0; r < rows; r++) {
        let x = x0;
        for (let c = 0; c < cols; c++) {
          const isBlank = blanks.has(`${r},${c}`) && r > 0;
          const val = cell(r, c);
          if (c === 0) out += textOrBlank(x, y, 'start', val, isBlank, widths[0]);
          else out += textOrBlank(x + widths[c], y, 'end', val, isBlank, widths[c] - PAD);
          x += widths[c];
        }
        if (r === 0) out += `<line x1="${x0.toFixed(1)}" y1="${y + 6}" x2="${(x0 + tableW).toFixed(1)}" y2="${y + 6}" stroke="#0f172a" stroke-width="1"/>`;
        y += r === 0 ? LH + 3 : LH;
      }
      if (summary.length) {
        y += 8;
        let x = x0;
        summary.forEach(([key, label, v]) => {
          const val = String(v || '');
          out += `<text x="${x.toFixed(1)}" y="${y}" ${font} fill="#0f172a">${label} = </text>`;
          x += (label.length + 3) * CW;
          const vw = Math.max(5, val.length) * CW;
          out += textOrBlank(x, y, 'start', val, blanks.has(key), vw);
          x += vw + 2 * CW;
        });
      }
      const H = y + 14;
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${out}
        </svg>
      `;
    }

    function generateTableSVG(d) {
      if (d.tblStyle === 'regression') return generateRegressionTableSVG(d);
      const rows = Math.max(1, Math.min(6, Number(d.tblRows) || 4));
      const cols = Math.max(1, Math.min(6, Number(d.tblCols) || 2));
      const cellW = Math.min(62, Math.floor(252 / cols));
      const cellH = 26;
      // Step 8.5: a column widens to fit its longest entry (a header like "Hours Studied" used to spill into the next
      // cell). If the table would be wider than the figure, the columns share the room and long entries get a smaller font.
      const cellText = (r, c) => String((d.tblCells && d.tblCells[r] && d.tblCells[r][c]) || '');
      const textW = (t, bold) => t.length * (bold ? 7.0 : 6.6);
      const colW = Array.from({ length: cols }, (_, c) => Math.max(cellW, ...Array.from({ length: rows }, (_, r) => textW(cellText(r, c), true) + 12)));
      const fitScale = Math.min(1, 268 / colW.reduce((a, b) => a + b, 0));
      for (let c = 0; c < cols; c++) colW[c] = Math.max(cellW * fitScale, colW[c] * fitScale);
      const colX = colW.reduce((xs, w) => (xs.push(xs[xs.length - 1] + w), xs), [0]);
      const totalW = colX[cols];
      const totalH = cellH * rows;
      const startX = (280 - totalW) / 2;
      const startY = 14;   // the figure grows to fit the rows, so start at the top (a centered start cut off the last row)

      // Step 4.3: Total row/column (bold, set off by a heavier line) and blank cells (empty for students, red in the key)
      const totalRow = !!d.tblTotalRow && rows > 1;
      const totalCol = !!d.tblTotalCol && cols > 1;
      const blanks = new Set(Array.isArray(d.tblBlanks) ? d.tblBlanks : []);

      let cellsSVG = '';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + colX[c], w = colW[c];
          const y = startY + r * cellH;
          const isHeader = (d.tblHeaderRow && r === 0) || (d.tblHeaderCol && c === 0);
          const isTotal = (totalRow && r === rows - 1) || (totalCol && c === cols - 1);
          const val = (d.tblCells && d.tblCells[r] && d.tblCells[r][c]) || '';
          const isBlank = blanks.has(`${r},${c}`);
          const shown = isBlank && !showAnswerKey ? '' : val;
          const color = isBlank ? '#be123c' : '#0f172a';
          const need = textW(val, isHeader || isTotal) + 8;
          const fs = need > w ? Math.max(8, Math.floor(13 * w / need * 10) / 10) : 13;
          cellsSVG += `
            <rect x="${x}" y="${y}" width="${w}" height="${cellH}" fill="${isHeader ? '#f1f5f9' : '#ffffff'}" stroke="#0f172a" stroke-width="1.3"/>
            <text x="${x + w / 2}" y="${y + cellH / 2 + 4.5}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="${isHeader || isTotal ? 'bold' : 'normal'}" font-size="${fs}" fill="${color}">${escapeXML(shown)}</text>
          `;
        }
      }
      if (totalRow) {
        const y = startY + (rows - 1) * cellH;
        cellsSVG += `<line x1="${startX}" y1="${y}" x2="${startX + totalW}" y2="${y}" stroke="#0f172a" stroke-width="2.6"/>`;
      }
      if (totalCol) {
        const x = startX + colX[cols - 1];
        cellsSVG += `<line x1="${x}" y1="${startY}" x2="${x}" y2="${startY + totalH}" stroke="#0f172a" stroke-width="2.6"/>`;
      }

      return `
        <svg viewBox="0 0 280 ${Math.max(120, totalH + 28)}" width="280" height="${Math.max(120, totalH + 28)}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${cellsSVG}
        </svg>
      `;
    }

    function generateMatrixSVG(d) {
      const rows = Math.max(1, Math.min(6, Number(d.matRows) || 2));
      const cols = Math.max(1, Math.min(6, Number(d.matCols) || 2));
      const cellW = Math.min(40, Math.floor(200 / cols));
      const cellH = 26;
      const matW = cellW * cols + 14;
      const matH = cellH * rows + 10;
      const nameStr = (d.matName || '').trim();
      const nameOffset = nameStr ? 26 : 0;
      const x0 = (280 - matW + nameOffset) / 2;
      const y0 = Math.max(14, (150 - matH) / 2);
      const x1 = x0 + matW;
      const y1 = y0 + matH;
      const hook = 7;

      let entriesSVG = '';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = x0 + 7 + c * cellW + cellW / 2;
          const cy = y0 + 5 + r * cellH + cellH / 2 + 4.5;
          const val = (d.matCells && d.matCells[r] && d.matCells[r][c]) || '';
          entriesSVG += `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="14" fill="#0f172a">${escapeXML(val)}</text>`;
        }
      }

      return `
        <svg viewBox="0 0 280 ${Math.max(115, matH + 28)}" width="280" height="${Math.max(115, matH + 28)}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${nameStr ? `<text x="${x0 - 10}" y="${(y0 + y1) / 2 + 5}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="15" fill="#0f172a">${escapeXML(nameStr)}</text>` : ''}
          ${d.matStyle === 'det'
            ? `<line x1="${x0 + 3}" y1="${y0}" x2="${x0 + 3}" y2="${y1}" stroke="#0f172a" stroke-width="1.6"/>
               <line x1="${x1 - 3}" y1="${y0}" x2="${x1 - 3}" y2="${y1}" stroke="#0f172a" stroke-width="1.6"/>`
            : `<polyline points="${x0 + hook},${y0} ${x0},${y0} ${x0},${y1} ${x0 + hook},${y1}" fill="none" stroke="#0f172a" stroke-width="2"/>
               <polyline points="${x1 - hook},${y0} ${x1},${y0} ${x1},${y1} ${x1 - hook},${y1}" fill="none" stroke="#0f172a" stroke-width="2"/>`}
          ${entriesSVG}
        </svg>
      `;
    }

