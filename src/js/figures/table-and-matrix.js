    function generateTableSVG(d) {
      const rows = Math.max(1, Math.min(6, Number(d.tblRows) || 4));
      const cols = Math.max(1, Math.min(6, Number(d.tblCols) || 2));
      const cellW = Math.min(62, Math.floor(252 / cols));
      const cellH = 26;
      const totalW = cellW * cols;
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
          const x = startX + c * cellW;
          const y = startY + r * cellH;
          const isHeader = (d.tblHeaderRow && r === 0) || (d.tblHeaderCol && c === 0);
          const isTotal = (totalRow && r === rows - 1) || (totalCol && c === cols - 1);
          const val = (d.tblCells && d.tblCells[r] && d.tblCells[r][c]) || '';
          const isBlank = blanks.has(`${r},${c}`);
          const shown = isBlank && !showAnswerKey ? '' : val;
          const color = isBlank ? '#be123c' : '#0f172a';
          cellsSVG += `
            <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${isHeader ? '#f1f5f9' : '#ffffff'}" stroke="#0f172a" stroke-width="1.3"/>
            <text x="${x + cellW / 2}" y="${y + cellH / 2 + 4.5}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="${isHeader || isTotal ? 'bold' : 'normal'}" font-size="13" fill="${color}">${escapeXML(shown)}</text>
          `;
        }
      }
      if (totalRow) {
        const y = startY + (rows - 1) * cellH;
        cellsSVG += `<line x1="${startX}" y1="${y}" x2="${startX + totalW}" y2="${y}" stroke="#0f172a" stroke-width="2.6"/>`;
      }
      if (totalCol) {
        const x = startX + (cols - 1) * cellW;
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

