    /*
     * BUBBLE SHEET READER (roadmap Step 11.3)
     * Reads one scanned page of a bubble sheet made by core/bubble-sheet.js. Everything runs on this device.
     *   1. Find the four corner squares (solid 0.25 in squares, 0.5 in from each edge), and the small tab beside the
     *      top-left one, which tells which way up the page is (a sheet fed upside down or sideways still reads).
     *   2. From the corners, work out where every point of the printed page landed in the picture (a perspective
     *      map, so a slightly tilted, shrunk or skewed scan still lines up).
     *   3. Read the sheet code (which form, and whether the sheet matches the quiz as it is now), then the student
     *      ID and every answer bubble, by how dark the inside of each bubble is compared with this sheet's empty ones.
     * Doubtful reads (a light mark, two marks, a gap in a grid-in) are flagged for the teacher, never guessed.
     * The page is given as { width, height, gray } with gray a Uint8Array, 0 = black, 255 = white.
     */
    const SCAN_FILL = 0.24;     // darker than an empty bubble by this much (0 to 1): filled
    const SCAN_FAINT = 0.11;    // this much: a light mark (erased, or filled too lightly): flagged
    const SCAN_PAGE_CORNERS = [[45, 45], [567, 45], [567, 747], [45, 747]];   // corner square centers: TL, TR, BR, BL (points)

    // Grayscale from canvas RGBA pixels
    function scanGrayFromRGBA(data, width, height) {
      const gray = new Uint8Array(width * height);
      for (let i = 0, j = 0; j < gray.length; i += 4, j++) gray[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
      return { width, height, gray };
    }

    // Otsu's threshold: the gray level that best splits ink from paper
    function scanThreshold(img) {
      const hist = new Float64Array(256);
      const step = Math.max(1, Math.floor(img.gray.length / 400000));
      let n = 0;
      for (let i = 0; i < img.gray.length; i += step) { hist[img.gray[i]]++; n++; }
      let sum = 0;
      for (let t = 0; t < 256; t++) sum += t * hist[t];
      let sumB = 0, wB = 0, best = 0, level = 128;
      for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (!wB) continue;
        const wF = n - wB;
        if (!wF) break;
        sumB += t * hist[t];
        const mB = sumB / wB, mF = (sum - sumB) / wF;
        const between = wB * wF * (mB - mF) * (mB - mF);
        if (between > best) { best = between; level = t; }
      }
      return Math.min(level, 170);   // never call light gray paper "ink"
    }

    // Solid dark squares in one part of the page: [{ cx, cy, size }]
    function scanFindSquares(img, x0, y0, x1, y1, level, minSide, maxSide) {
      const w = x1 - x0, h = y1 - y0;
      const seen = new Uint8Array(w * h);
      const out = [];
      const stack = [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const k = y * w + x;
          if (seen[k] || img.gray[(y + y0) * img.width + x + x0] > level) continue;
          let minX = x, maxX = x, minY = y, maxY = y, count = 0, sx = 0, sy = 0;
          seen[k] = 1;
          stack.push(k);
          while (stack.length) {
            const q = stack.pop();
            const qx = q % w, qy = (q - qx) / w;
            count++; sx += qx; sy += qy;
            if (qx < minX) minX = qx; if (qx > maxX) maxX = qx; if (qy < minY) minY = qy; if (qy > maxY) maxY = qy;
            if (count > maxSide * maxSide * 4) continue;   // far too big to be a corner square: stop growing it
            const nb = [q - 1, q + 1, q - w, q + w];
            for (let t = 0; t < 4; t++) {
              const r = nb[t];
              if (r < 0 || r >= w * h) continue;
              if ((t === 0 && qx === 0) || (t === 1 && qx === w - 1)) continue;
              if (seen[r]) continue;
              const rx = r % w, ry = (r - rx) / w;
              if (img.gray[(ry + y0) * img.width + rx + x0] > level) continue;
              seen[r] = 1;
              stack.push(r);
            }
          }
          const bw = maxX - minX + 1, bh = maxY - minY + 1;
          if (bw < minSide || bh < minSide || bw > maxSide || bh > maxSide) continue;
          if (bw / bh > 1.45 || bh / bw > 1.45) continue;
          if (count / (bw * bh) < 0.84) continue;   // a square is solid; letters, boxes and filled (round) bubbles are not
          out.push({ cx: x0 + sx / count, cy: y0 + sy / count, size: Math.sqrt(count) });
        }
      }
      return out;
    }

    // Perspective map from 4 page points to 4 picture points: returns (x, y) → [px, py]
    function scanHomography(from, to) {
      const A = [], b = [];
      for (let i = 0; i < 4; i++) {
        const [x, y] = from[i], [u, v] = to[i];
        A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
        A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
      }
      // Gaussian elimination with partial pivoting
      for (let c = 0; c < 8; c++) {
        let p = c;
        for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
        [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
        if (Math.abs(A[c][c]) < 1e-12) return null;
        for (let r = 0; r < 8; r++) {
          if (r === c) continue;
          const f = A[r][c] / A[c][c];
          if (!f) continue;
          for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
          b[r] -= f * b[c];
        }
      }
      const h = b.map((v, i) => v / A[i][i]);
      return (x, y) => {
        const d = h[6] * x + h[7] * y + 1;
        return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d];
      };
    }

    function scanPixel(img, x, y) {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= img.width || yi >= img.height) return 255;
      return img.gray[yi * img.width + xi];
    }

    // How dark (0 white … 1 black) a disk of the page is, radius in points
    function scanDarkness(img, map, cx, cy, radius) {
      let sum = 0, n = 0;
      const step = Math.max(0.5, radius / 6);
      for (let dy = -radius; dy <= radius + 1e-9; dy += step) {
        for (let dx = -radius; dx <= radius + 1e-9; dx += step) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const [px, py] = map(cx + dx, cy + dy);
          sum += scanPixel(img, px, py);
          n++;
        }
      }
      return n ? 1 - sum / n / 255 : 0;
    }

    // Find the page in the picture: { map, rotation, corners } or { error }
    function scanLocatePage(img) {
      const level = scanThreshold(img);
      const W = img.width, H = img.height;
      // A corner square is 18 pt on a 612 × 792 pt page; allow for margins around the page and for photos
      const minSide = Math.max(5, Math.floor(18 * Math.min(W, H) / 792 * 0.45));
      const maxSide = Math.ceil(18 * Math.max(W, H) / 612 * 1.5);
      const fx = 0.34, fy = 0.3;
      const regions = [
        [0, 0, Math.floor(W * fx), Math.floor(H * fy), 0, 0],
        [Math.ceil(W * (1 - fx)), 0, W, Math.floor(H * fy), W, 0],
        [Math.ceil(W * (1 - fx)), Math.ceil(H * (1 - fy)), W, H, W, H],
        [0, Math.ceil(H * (1 - fy)), Math.floor(W * fx), H, 0, H]
      ];
      const found = regions.map(([x0, y0, x1, y1, ex, ey]) => {
        const squares = scanFindSquares(img, x0, y0, x1, y1, level, minSide, maxSide);
        squares.sort((a, b) => Math.hypot(a.cx - ex, a.cy - ey) - Math.hypot(b.cx - ex, b.cy - ey));
        return squares;
      });
      if (found.some(s => !s.length)) return { error: 'Couldn’t find all four corner squares. Is the whole sheet in the scan?' };
      // Try the nearest square in each corner, then the next nearest (a stray mark can sit closer to the edge)
      let best = null;
      const tries = [];
      for (let a = 0; a < Math.min(2, found[0].length); a++) for (let b = 0; b < Math.min(2, found[1].length); b++)
        for (let c = 0; c < Math.min(2, found[2].length); c++) for (let d = 0; d < Math.min(2, found[3].length); d++) tries.push([found[0][a], found[1][b], found[2][c], found[3][d]]);
      for (const pick of tries.slice(0, 16)) {
        const pts = pick.map(s => [s.cx, s.cy]);   // picture corners, clockwise from top-left
        for (let rot = 0; rot < 4; rot++) {
          // rot = how many quarter turns the page is turned (clockwise) in the picture
          const to = [0, 1, 2, 3].map(i => pts[(i + rot) % 4]);
          const map = scanHomography(SCAN_PAGE_CORNERS, to);
          if (!map) continue;
          const tab = scanDarkness(img, map, 64.5, 40.5, 3);
          const gap = scanDarkness(img, map, 58, 40.5, 1.2);       // the white gap between the corner square and the tab
          const notTab = scanDarkness(img, map, 547.5, 40.5, 3);   // the same spot beside the top-right square: blank
          const score = tab - Math.max(gap, notTab);
          if (!best || score > best.score) best = { score, map, rotation: rot, corners: to };
        }
      }
      if (!best || best.score < 0.35) return { error: 'Found the corner squares but not the small tab beside the top-left one. Is this one of our bubble sheets?' };
      return best;
    }

    // Read the sheet code: { version, check } or { error }
    function scanReadCode(img, map) {
      const G = BUBBLE_GEOM;
      const bits = [];
      for (let i = 0; i < G.codeBits; i++) {
        const d = scanDarkness(img, map, G.codeLeft + i * G.codePitch + G.codeCell / 2, G.codeTop + G.codeCell / 2, G.codeCell * 0.32);
        bits.push(d > 0.45 ? 1 : 0);
      }
      if (bits[0] !== 1 || bits[23] !== 1) return { error: 'Couldn’t read the sheet code', bits };
      if (bits.slice(1, 22).reduce((a, b) => a + b, 0) % 2 !== bits[22]) return { error: 'The sheet code doesn’t add up (a mark on it?)', bits };
      let v = 0;
      for (let i = 1; i <= 5; i++) v = v * 2 + bits[i];
      let check = 0;
      for (let i = 6; i <= 21; i++) check = check * 2 + bits[i];
      return { version: v >= 1 && v <= 26 ? String.fromCharCode(64 + v) : '', check, bits };
    }

    // One choice from a set of bubbles: { value, doubt } (value null = blank or unreadable)
    function scanPickOne(cands) {
      const s = cands.slice().sort((a, b) => b.score - a.score);
      const a = s[0], b = s[1] || { score: 0 };
      if (!a || a.score < SCAN_FAINT) return { value: null, doubt: null, score: 0 };
      if (a.score >= SCAN_FILL && b.score < SCAN_FAINT) return { value: a.value, doubt: null, score: a.score };
      if (a.score >= SCAN_FILL && b.score >= SCAN_FILL && a.score - b.score < 0.25) return { value: null, doubt: 'two marks', score: a.score };
      if (a.score >= SCAN_FILL) return { value: a.value, doubt: 'a second, lighter mark', score: a.score };
      return { value: a.value, doubt: 'a light mark', score: a.score };
    }

    // Read the whole sheet against a layout (bubbleSheetLayout for the form the code named)
    function scanReadAnswers(img, map, layout) {
      const G = BUBBLE_GEOM;
      const all = [];
      const measure = (x, y, r) => { const d = scanDarkness(img, map, x, y, r * 0.62); all.push(d); return d; };
      const idCols = layout.idColumns.map(col => col.bubbles.map(b => ({ value: String(b.digit), d: measure(b.x, b.y, G.r) })));
      const rows = layout.rows.map(row => row.kind === 'grid'
        ? { row, cols: row.columns.map(col => col.bubbles.map(b => ({ value: b.symbol, d: measure(b.x, b.y, G.gridR) }))) }
        : { row, bubbles: row.bubbles.map(b => ({ value: b.letter, d: measure(b.x, b.y, G.r) })) });
      // Empty bubbles set this sheet's "paper" level (most bubbles are empty)
      const sorted = all.slice().sort((a, b) => a - b);
      const base = sorted[Math.floor(sorted.length * 0.25)] || 0;
      const score = c => ({ ...c, score: Math.max(0, c.d - base) });

      const idPicks = idCols.map(col => scanPickOne(col.map(score)));
      const idDoubt = idPicks.some(p => p.value === null || p.doubt);
      const studentId = idPicks.map(p => p.value ?? '?').join('');

      const answers = rows.map(({ row, bubbles, cols }) => {
        if (row.kind === 'grid') {
          const picks = cols.map(col => scanPickOne(col.map(score)));
          let doubt = picks.find(p => p.doubt)?.doubt || null;
          const chars = picks.map(p => p.value);
          const sign = chars[0] ? '-' : '';
          const body = chars.slice(1);
          const first = body.findIndex(c => c), last = body.length - 1 - [...body].reverse().findIndex(c => c);
          let text = '';
          if (first !== -1) {
            const inner = body.slice(first, last + 1);
            if (inner.some(c => !c)) doubt = doubt || 'a gap between characters';
            text = sign + inner.map(c => c || '').join('');
          } else if (sign) doubt = doubt || 'a minus sign with no number';
          return { label: row.label, kind: 'grid', value: text || null, doubt };
        }
        const cands = bubbles.map(score);
        if (row.kind === 'selectall') {
          const picked = cands.filter(c => c.score >= (SCAN_FILL + SCAN_FAINT) / 2);
          const faint = cands.some(c => c.score >= SCAN_FAINT && c.score < SCAN_FILL);
          return { label: row.label, kind: row.kind, value: picked.length ? picked.map(c => c.value).join('') : null,
            doubt: faint ? 'a light mark' : null, score: picked.length ? Math.min(...picked.map(c => c.score)) : 0 };
        }
        const p = scanPickOne(cands);
        return { label: row.label, kind: row.kind, value: p.value, doubt: p.doubt, score: p.score };
      });
      // A mark much lighter than this student's usual marks (a half-erased answer, or one barely filled) is
      // flagged even when it is dark enough to count: "light" is judged against the student's own pencil.
      const marks = answers.filter(a => a.value !== null && !a.doubt && a.kind !== 'grid').map(a => a.score).sort((x, y) => x - y);
      const usual = marks.length >= 3 ? marks[Math.floor(marks.length / 2)] : 0;
      if (usual) for (const a of answers) if (a.value !== null && !a.doubt && a.kind !== 'grid' && a.score < usual * 0.6) a.doubt = 'a light mark';
      for (const a of answers) delete a.score;
      return { studentId, idDoubt, answers, base };
    }

    // The whole read of one page. forms: [{ letter, layout }] for the quiz (layout from bubbleSheetLayout).
    function scanReadSheet(img, forms) {
      const page = scanLocatePage(img);
      if (page.error) return { status: 'unread', error: page.error };
      const code = scanReadCode(img, page.map);
      if (code.error) return { status: 'unread', error: code.error, page };
      const form = forms.find(f => f.layout.check === code.check && (f.layout.testVersion || '') === code.version)
        || forms.find(f => f.layout.check === code.check);
      if (!form) {
        const sameLetter = forms.find(f => (f.layout.testVersion || '') === code.version);
        return {
          status: 'mismatch', page, code,
          error: sameLetter
            ? `This sheet was printed for an earlier version of Form ${code.version || 'A'} (the quiz was changed after it was printed), or for another quiz.`
            : 'This sheet is for a different quiz (its sheet code matches no form of this one).'
        };
      }
      const read = scanReadAnswers(img, page.map, form.layout);
      return { status: 'read', page, code, form: form.letter, ...read };
    }
