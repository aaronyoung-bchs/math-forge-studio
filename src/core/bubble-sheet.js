    /*
     * BUBBLE SHEETS (Assay lite, roadmap Step 11.1)
     * One printed answer sheet per worksheet. Its layout is worked out from the worksheet alone (its questions, their
     * types and the test details), so the scan reader (Step 11.3) can rebuild the exact same layout from the .mathforge
     * file and know where every bubble is. Sheets already printed must stay readable: never change a number or rule
     * below without raising BUBBLE_LAYOUT_VERSION and keeping the old layout for the reader.
     *
     * Units are points (72 per inch) on a US Letter page (612 × 792), measured from the top-left corner. The sheet has:
     *   - four solid corner squares, for finding and straightening the page, and a small tab right of the top-left
     *     square, so a scan that went through upside down can be turned the right way;
     *   - a sheet code: a row of 24 squares (filled = 1) holding the test version and a check number made from the
     *     test ID and the sheet's rows. The reader uses it to tell an A sheet from a B sheet and to catch a sheet printed
     *     before the test was edited. It never holds answers. (The roadmap first planned a QR code; a row of squares is
     *     read by the same code that reads bubbles, so the reader needs no QR library.)
     *   - a student ID grid for the last 4 digits of the school ID (Aaron, 2026-12-19: other school programs use the
     *     same 4), digits 0–9 down each column;
     *   - one row of lettered bubbles per answer the reader can grade: multiple choice (round, one answer), select all
     *     that apply (square boxes, any number), and matching (one row per item: 4a, 4b, ...).
     * Questions graded by the teacher are left off and listed in the header.
     */
    const BUBBLE_LAYOUT_VERSION = 1;
    const BUBBLE_ID_DIGITS = 4;
    const BUBBLE_GEOM = {
      pageW: 612, pageH: 792,
      margin: 36,            // corner squares sit 0.5 in from each edge (most printers can't print closer)
      corner: 18,            // corner square size (0.25 in)
      tab: 9,                // orientation tab, 6 pt right of the top-left square
      left: 66, right: 546, bottom: 726,   // the area inside the corner squares that holds everything else
      r: 6.5,                // bubble radius (0.18 in across)
      pitch: 18,             // between bubble centers in a row, and between answer rows (0.25 in)
      labelW: 34,            // room for the row label (12, 4a) before the first bubble
      colGap: 14,            // extra space between answer columns
      maxCols: 5,
      answersTop: 300,       // center of the first answer row
      idPitchX: 20, idPitchY: 16, idTop: 112, idRight: 538,   // ID grid: center of the 0 row, center of the last column
      codeBits: 24, codeCell: 10, codePitch: 13, codeLeft: 66, codeTop: 178,
      // Grid-in blocks (Step 11.2): a box per character, then a column of bubbles under each box. The first column is
      // only for a minus sign, so a negative answer still gets 5 characters (as on the digital SAT). Two blocks stack
      // in one column of the page; grid-in columns sit to the right of the lettered rows. (Revised 2026-12-19 in
      // Build 19d, before any sheet with grid-ins was used, so the layout stays version 1.)
      gridR: 5.5, gridPitchX: 14, gridPitchY: 14, gridBlockH: 216, gridColW: 123, gridTop: 293
    };
    // The bubbles down each grid-in column, top to bottom. The first column holds only the minus sign; the fraction bar
    // isn't in the first character column either (an answer can't start with it).
    const GRID_IN_SYMBOLS = ['−', '/', '.', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    // The answer rows: which questions go on the sheet, in worksheet order, numbered as printed (sections skipped)
    function bubbleSheetRows(list) {
      const rows = [], teacherGraded = [];
      const letters = k => Array.from({ length: k }, (_, i) => String.fromCharCode(65 + i));
      let n = 0;
      for (const p of list || []) {
        if (isSection(p)) continue;
        n++;
        const auto = problemGrading(p) === 'auto';
        const choices = Array.isArray(p.mcChoices) ? p.mcChoices.length : 0;
        const pairs = Array.isArray(p.matchPairs) ? p.matchPairs.length : 0;
        if (auto && p.qType === 'mc' && choices >= 2) {
          rows.push({ q: n, label: String(n), probId: p.id, kind: p.mcSelectAll ? 'selectall' : 'mc', letters: letters(choices) });
        } else if (auto && p.qType === 'open' && p.gridIn) {
          rows.push({ q: n, label: String(n), probId: p.id, kind: 'grid', letters: [], cols: GRID_IN_COLUMNS + 1 });
        } else if (auto && p.qType === 'matching' && pairs) {
          for (let i = 0; i < pairs; i++) {
            rows.push({ q: n, label: n + String.fromCharCode(97 + i), probId: p.id, item: i, kind: 'match', letters: letters(pairs) });
          }
        } else {
          teacherGraded.push(n);
        }
      }
      return { rows, teacherGraded };
    }

    // A 16-bit check number for a test ID and its rows (FNV-1a, folded), so a sheet from an older edit is caught
    function bubbleSheetCheck(testId, rows) {
      const sig = BUBBLE_LAYOUT_VERSION + '|' + BUBBLE_ID_DIGITS + '|' + (testId || '') + '|' +
        rows.map(r => r.label + ':' + (r.kind === 'grid' ? 'g' + r.cols : r.letters.length + (r.kind === 'selectall' ? '+' : ''))).join(',');
      let h = 0x811c9dc5;
      for (let i = 0; i < sig.length; i++) {
        h ^= sig.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return (h ^ (h >>> 16)) & 0xffff;
    }

    // Sheet code bits, left to right: 1 (start), version letter as 5 bits (A = 1 ... Z = 26, none = 0),
    // the 16-bit check number, an even-parity bit over the 21 bits before it, 1 (end)
    function bubbleSheetCodeBits(version, check) {
      const v = /^[A-Z]$/.test(version || '') ? version.charCodeAt(0) - 64 : 0;
      const bits = [1];
      for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1);
      for (let i = 15; i >= 0; i--) bits.push((check >> i) & 1);
      bits.push(bits.slice(1).reduce((a, b) => a + b, 0) % 2);
      bits.push(1);
      return bits;
    }

    // The whole sheet: where every mark goes. test = { id, version } (either may be missing).
    function bubbleSheetLayout(list, test) {
      const G = BUBBLE_GEOM;
      const testId = (test && test.id) || '';
      const testVersion = (test && test.version) || '';
      const { rows, teacherGraded } = bubbleSheetRows(list);

      const corners = [
        { x: G.margin, y: G.margin },
        { x: G.pageW - G.margin - G.corner, y: G.margin },
        { x: G.margin, y: G.pageH - G.margin - G.corner },
        { x: G.pageW - G.margin - G.corner, y: G.pageH - G.margin - G.corner }
      ].map(c => ({ ...c, size: G.corner }));
      const tab = { x: G.margin + G.corner + 6, y: G.margin, size: G.tab };

      const idColumns = [];
      for (let c = 0; c < BUBBLE_ID_DIGITS; c++) {
        const x = G.idRight - (BUBBLE_ID_DIGITS - 1 - c) * G.idPitchX;
        idColumns.push({ x, bubbles: Array.from({ length: 10 }, (_, d) => ({ digit: d, x, y: G.idTop + d * G.idPitchY })) });
      }

      const check = bubbleSheetCheck(testId, rows);
      const bits = bubbleSheetCodeBits(testVersion, check);
      const codeCells = bits.map((bit, i) => ({ bit, x: G.codeLeft + i * G.codePitch, y: G.codeTop, size: G.codeCell }));

      // Grid-in blocks take the right-hand columns, two blocks to a column. Lettered rows share what's left: their
      // columns all have the widest row's width, and rows fill down a column, then the next. (With no grid-ins this
      // is exactly the first bubble sheet layout.)
      const letterRows = rows.filter(r => r.kind !== 'grid');
      const gridRows = rows.filter(r => r.kind === 'grid');
      const span = G.right - G.left + G.colGap;
      const gridCols = Math.ceil(gridRows.length / 2);
      const letterSpan = span - gridCols * G.gridColW;
      const maxLetters = Math.max(2, ...letterRows.map(r => r.letters.length));
      const cols = letterRows.length || !gridCols
        ? Math.max(0, Math.min(G.maxCols, Math.floor(letterSpan / (G.labelW + maxLetters * G.pitch + G.colGap))))
        : 0;
      const perCol = Math.floor((G.bottom - G.r - G.answersTop) / G.pitch) + 1;
      const stride = cols ? letterSpan / cols : 0;
      letterRows.forEach((row, i) => {
        const x0 = G.left + Math.floor(i / perCol) * stride;
        const y = G.answersTop + (i % perCol) * G.pitch;
        row.labelX = x0 + G.labelW - 8;
        row.y = y;
        row.bubbles = row.letters.map((letter, j) => ({ letter, x: x0 + G.labelW + G.r + j * G.pitch, y }));
      });
      gridRows.forEach((row, i) => {
        const x0 = G.left + (cols ? letterSpan : 0) + Math.floor(i / 2) * G.gridColW;
        const top = G.gridTop + (i % 2) * G.gridBlockH;
        row.labelX = x0 + G.labelW - 8;
        row.y = top + 11;
        row.top = top;
        row.columns = Array.from({ length: row.cols }, (_, c) => {
          const x = x0 + G.labelW + G.gridR + c * G.gridPitchX;
          return {
            x, boxY: top,
            bubbles: GRID_IN_SYMBOLS.map((symbol, k) => ({ symbol, x, y: top + 25 + k * G.gridPitchY }))
              .filter(b => (c === 0 ? b.symbol === '−' : b.symbol !== '−') && !(b.symbol === '/' && c === 1))
          };
        });
      });

      const capacity = cols * perCol;
      const fits = (!letterRows.length || (cols >= 1 && letterRows.length <= capacity)) && gridCols * G.gridColW <= span;
      return {
        layoutVersion: BUBBLE_LAYOUT_VERSION, testId, testVersion, check, bits,
        corners, tab, idColumns, codeCells, rows, teacherGraded,
        cols, perCol, capacity, gridCols, gridCapacity: Math.floor(span / G.gridColW) * 2, fits
      };
    }

    // "1, 2, 4a–4d, 7": the row labels, with each matching question's items joined
    function bubbleSheetRowSummary(rows) {
      const out = [];
      for (const r of rows) {
        const last = out[out.length - 1];
        if (r.kind === 'match' && last && last.q === r.q) last.to = r.label;
        else out.push({ q: r.q, from: r.label, to: null });
      }
      return out.map(g => g.to ? g.from + '–' + g.to : g.from).join(', ');
    }

    // The sheet as an SVG, drawn from a layout. It never shows answers: the answer key isn't read at all.
    function bubbleSheetSVG(layout, title) {
      const G = BUBBLE_GEOM;
      const o = [];
      const text = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-size="${size}"${extra ? ' ' + extra : ''}>${escapeXML(s)}</text>`;
      const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

      o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G.pageW} ${G.pageH}" width="8.5in" height="11in" font-family="Arial, Helvetica, sans-serif" fill="#000">`);
      o.push(`<rect width="${G.pageW}" height="${G.pageH}" fill="#fff"/>`);
      for (const c of layout.corners) o.push(`<rect x="${c.x}" y="${c.y}" width="${c.size}" height="${c.size}"/>`);
      o.push(`<rect x="${layout.tab.x}" y="${layout.tab.y}" width="${layout.tab.size}" height="${layout.tab.size}"/>`);

      // Header (left): title, test, name, period, sheet code, directions
      o.push(text(G.left, 84, clip(String(title || 'Untitled Worksheet'), 40), 15, 'font-weight="700"'));
      const testLine = 'Test: ' + (layout.testId || '(no ID)') + (layout.testVersion ? ' · Version ' + layout.testVersion : '');
      o.push(text(G.left, 104, clip(testLine, 60), 10));
      o.push(text(G.left, 134, 'Name', 11));
      o.push(`<line x1="${G.left + 34}" y1="136" x2="380" y2="136" stroke="#000" stroke-width="0.8"/>`);
      o.push(text(G.left, 160, 'Period', 11));
      o.push(`<line x1="${G.left + 40}" y1="162" x2="${G.left + 120}" y2="162" stroke="#000" stroke-width="0.8"/>`);
      const codeEnd = G.codeLeft + (G.codeBits - 1) * G.codePitch + G.codeCell;
      o.push(`<rect x="${G.codeLeft - 3}" y="${G.codeTop - 3}" width="${codeEnd - G.codeLeft + 6}" height="${G.codeCell + 6}" fill="none" stroke="#bbb" stroke-width="0.5"/>`);
      for (const c of layout.codeCells) if (c.bit) o.push(`<rect x="${c.x}" y="${c.y}" width="${c.size}" height="${c.size}"/>`);
      o.push(text(G.codeLeft, G.codeTop + G.codeCell + 13, 'Sheet code: do not write here', 7, 'fill="#777"'));
      o.push(text(G.left, 222, 'Use a pencil. Fill each bubble completely. Erase changes cleanly.', 9));
      let y = 234;
      if (layout.rows.some(r => r.kind === 'selectall')) {
        o.push(text(G.left, y, 'Square boxes: fill every correct answer.', 8.5));
        y += 12;
      }
      if (layout.rows.some(r => r.kind === 'grid')) {
        o.push(text(G.left, y, 'Grid-in: one character per box, minus sign in the first box. No mixed numbers.', 8.5));
        o.push(text(G.left, y + 12, 'Long decimals: fill every box (.6666 or .6667 for 2/3), or grid the fraction.', 8.5));
        y += 24;
      }
      if (layout.teacherGraded.length) {
        o.push(text(G.left, y, clip('Answer on the test, not here: ' + layout.teacherGraded.join(', '), 70), 8.5, 'fill="#444"'));
      }

      // Student ID (right): a box to write each digit, then bubbles 0–9 below it
      const idMid = (layout.idColumns[0].x + layout.idColumns[layout.idColumns.length - 1].x) / 2;
      o.push(text(idMid, 69, 'Student ID', 10, 'font-weight="700" text-anchor="middle"'));
      o.push(text(idMid, 79, 'last ' + BUBBLE_ID_DIGITS + ' digits', 7, 'fill="#555" text-anchor="middle"'));
      for (const col of layout.idColumns) {
        o.push(`<rect x="${col.x - 8}" y="84" width="16" height="16" fill="none" stroke="#000" stroke-width="0.8"/>`);
        for (const b of col.bubbles) {
          o.push(`<circle cx="${b.x}" cy="${b.y}" r="${G.r}" fill="none" stroke="#000" stroke-width="0.8"/>`);
          o.push(text(b.x, b.y + 2.4, String(b.digit), 6.5, 'fill="#999" text-anchor="middle"'));
        }
      }

      // Answers
      o.push(`<line x1="${G.left}" y1="279" x2="${G.right}" y2="279" stroke="#000" stroke-width="0.8"/>`);
      for (const row of layout.rows) {
        if (row.kind !== 'grid' || !row.columns || row.columns[0].x > G.right) continue;
        o.push(text(row.labelX, row.y + 3.5, row.label, 10, 'font-weight="700" text-anchor="end"'));
        for (const col of row.columns) {
          o.push(`<rect x="${col.x - 7}" y="${col.boxY}" width="14" height="14" fill="none" stroke="#000" stroke-width="0.8"/>`);
          for (const b of col.bubbles) {
            o.push(`<circle cx="${b.x}" cy="${b.y}" r="${G.gridR}" fill="none" stroke="#000" stroke-width="0.7"/>`);
            o.push(text(b.x, b.y + (b.symbol === '.' ? 1.2 : 2.2), b.symbol, b.symbol === '.' ? 9 : 6.2, 'fill="#888" text-anchor="middle"'));
          }
        }
      }
      for (const row of layout.rows) {
        if (!row.bubbles || row.y > G.bottom || row.bubbles.some(b => b.x > G.right)) continue;   // off the page: the dialog refuses to print these
        o.push(text(row.labelX, row.y + 3.5, row.label, 10, 'font-weight="700" text-anchor="end"'));
        for (const b of row.bubbles) {
          if (row.kind === 'selectall') {
            o.push(`<rect x="${b.x - G.r}" y="${b.y - G.r}" width="${2 * G.r}" height="${2 * G.r}" fill="none" stroke="#000" stroke-width="0.8"/>`);
          } else {
            o.push(`<circle cx="${b.x}" cy="${b.y}" r="${G.r}" fill="none" stroke="#000" stroke-width="0.8"/>`);
          }
          o.push(text(b.x, b.y + 2.5, b.letter, 7, 'fill="#888" text-anchor="middle"'));
        }
      }

      o.push(text(G.pageW / 2, G.pageH - G.margin - 5, 'Math Forge Studio · bubble sheet v' + layout.layoutVersion, 6.5, 'fill="#999" text-anchor="middle"'));
      o.push('</svg>');
      return o.join('');
    }
