    /*
     * The coordinate window (Step 5.1). cpMin/cpMax/cpStep are the x window, and also the y window
     * unless cpSeparateY is on, so worksheets saved before Step 5.1 draw exactly as they did.
     */
    function getCoordWindow(d) {
      const fixStep = (s, fallback) => { const n = Number(s); return Number.isFinite(n) && n > 0 ? n : fallback; };
      const xPi = d.cpXPi === 2 || d.cpXPi === 4 ? d.cpXPi : 0;   // Step 5.3: x ticks every π/2 or π/4
      const xMin = numOr(d.cpMin, -5), xMax = numOr(d.cpMax, 5), xStep = xPi ? Math.PI / xPi : fixStep(d.cpStep, 1);
      // In π mode y keeps its own window even if "Separate y" is off (a ±2π y window would make no sense)
      if (!d.cpSeparateY) return xPi ? { xMin, xMax, xStep, xPi, yMin: -5, yMax: 5, yStep: 1 } : { xMin, xMax, xStep, xPi, yMin: xMin, yMax: xMax, yStep: xStep };
      return { xMin, xMax, xStep, xPi, yMin: numOr(d.cpYMin, xMin), yMax: numOr(d.cpYMax, xMax), yStep: fixStep(d.cpYStep, xPi ? 1 : xStep) };
    }

    /*
     * Scatterplot data (Step 6.6): x, y pairs pasted from a spreadsheet (tab between columns) or typed with commas
     * or spaces, one pair per line. A first line that isn't two numbers is a header and names the axes.
     * These dots are kept apart from the lettered, draggable points (cpPoints).
     */
    function parseXYData(raw) {
      const pairs = [];
      let header = null, skipped = 0;
      String(raw || '').replace(/−/g, '-').split(/\r?\n/).forEach((line) => {
        const clean = line.trim().replace(/^\(|\)$/g, '');
        if (!clean) return;
        // Tabs mean spreadsheet columns, where a comma can be part of a number (1,200); otherwise commas separate
        const cells = clean.includes('\t')
          ? clean.split('\t').map(c => c.trim().replace(/,/g, '')).filter(c => c !== '')
          : clean.split(/[\s,;]+/).filter(Boolean);
        const nums = cells.map(Number);
        if (cells.length >= 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1])) {
          pairs.push({ x: nums[0], y: nums[1] });   // extra columns are ignored: the first two are x and y
        } else if (!pairs.length && !header && cells.some(c => !Number.isFinite(Number(c)))) {
          header = clean.includes('\t') ? clean.split('\t').map(c => c.trim()) : cells;
        } else {
          skipped += 1;
        }
      });
      return { pairs, header, skipped };
    }

    // A window that fits the data with a little room, ticks at friendly steps, starting at 0 when the data is near 0
    function fitAxisToData(lo, hi) {
      if (lo === hi) { lo -= 1; hi += 1; }
      let step = niceAxisStep(hi - lo);
      if (step === 2.5 && Number.isInteger(lo) && Number.isInteger(hi)) step = 2;   // whole-number data: no 7.5 labels
      let min = Math.floor(lo / step + 1e-9) * step, max = Math.ceil(hi / step - 1e-9) * step;
      if (lo - min < step * 0.15) min -= step;          // keep dots off the edge
      if (max - hi < step * 0.15) max += step;
      if (lo >= 0 && min < 0) min = 0;
      if (lo >= 0 && min > 0 && min <= 2 * step) min = 0;   // close to 0: show the origin
      return { min: Number(min.toFixed(9)), max: Number(max.toFixed(9)), step };
    }

    /*
     * Step 7.3: slope fields. dy/dx is any expression in x and y (typed with or without "dy/dx ="). A segment is
     * drawn at each grid point (or each half step); an undefined slope (dividing by zero) is a vertical segment.
     * An optional solution curve runs through a typed starting point both ways (RK4), and can be key-only.
     */
    function compileSlopeExpr(raw) {
      const t = String(raw || '').trim().replace(/^(dy\s*\/\s*dx|y\s*['′]|f\s*['′]\s*\(\s*x\s*\))\s*=\s*/i, '');
      if (!t || /[=<>]/.test(t)) return null;
      const rel = compileMathRelation('0 = ' + t);
      if (!rel) return null;
      const raw2 = rel.mode === 'implicit' ? (x, y) => -rel.fnXY(x, y) : (x) => -rel.fnY(x);
      return (x, y) => { try { return raw2(x, y); } catch (e) { return NaN; } };
    }

    // The slope at (x, y), or Infinity when it is undefined there (vertical), or NaN when there is nothing to draw
    function slopeAt(f, x, y) {
      const m = f(x, y);
      if (Number.isFinite(m)) return Math.abs(m) > 1e6 ? Infinity : m;
      if (m === Infinity || m === -Infinity) return Infinity;
      // 0/0 or similar: look just beside the point; a huge slope nearby means the field is vertical here
      const near = [f(x + 1e-7, y), f(x, y + 1e-7), f(x - 1e-7, y), f(x, y - 1e-7)];
      return near.some(v => !Number.isFinite(v) ? v === Infinity || v === -Infinity : Math.abs(v) > 1e5) ? Infinity : NaN;
    }

    function slopeFieldSVG(d, W, toX, toY) {
      const f = compileSlopeExpr(d.cpSlopeField);
      if (!f) return { field: '', curve: '' };
      const half = d.cpSlopeDensity === 'half';
      const lattice = (lo, hi, step) => {
        let s = half ? step / 2 : step;
        let start = Math.ceil(lo / s - 1e-9), end = Math.floor(hi / s + 1e-9);
        while (end - start > 30) { s *= 2; start = Math.ceil(lo / s - 1e-9); end = Math.floor(hi / s + 1e-9); }
        const out = [];
        for (let k = start; k <= end; k++) out.push(Number((k * s).toFixed(9)));
        return { pts: out, px: Math.abs(toX(s) - toX(0)) || Math.abs(toY(s) - toY(0)) };
      };
      const gx = lattice(W.xMin, W.xMax, W.xStep), gy = lattice(W.yMin, W.yMax, W.yStep);
      const cellX = Math.abs(toX(W.xMin + (gx.pts[1] - gx.pts[0] || W.xStep)) - toX(W.xMin));
      const cellY = Math.abs(toY(W.yMin + (gy.pts[1] - gy.pts[0] || W.yStep)) - toY(W.yMin));
      const halfLen = Math.max(3, Math.min(11, 0.36 * Math.min(cellX, cellY)));
      const pxPerX = (toX(1) - toX(0)), pxPerY = (toY(0) - toY(1));
      let field = '';
      gx.pts.forEach((x) => gy.pts.forEach((y) => {
        const m = slopeAt(f, x, y);
        if (Number.isNaN(m)) return;
        let vx, vy;
        if (m === Infinity) { vx = 0; vy = 1; } else { vx = pxPerX; vy = m * pxPerY; }
        const len = Math.hypot(vx, vy) || 1;
        const ux = (vx / len) * halfLen, uy = (vy / len) * halfLen;
        const cx = toX(x), cy = toY(y);
        field += `<line x1="${(cx - ux).toFixed(2)}" y1="${(cy + uy).toFixed(2)}" x2="${(cx + ux).toFixed(2)}" y2="${(cy - uy).toFixed(2)}" stroke="#334155" stroke-width="1.3" stroke-linecap="round"/>`;
      }));
      // Solution curve through the starting point, integrated forward and backward until it leaves the window
      let curve = '';
      const start = parseXYData(d.cpSlopeStart).pairs[0];
      if (start) {
        const keyOnly = !!d.cpSlopeCurveKey;
        const sx = toX(start.x).toFixed(2), sy = toY(start.y).toFixed(2);
        if (keyOnly && !showAnswerKey) {
          curve = `<circle cx="${sx}" cy="${sy}" r="3.2" fill="#0f172a"/>`;
        } else {
          const color = keyOnly ? '#be123c' : '#0f172a';
          const h = (W.xMax - W.xMin) / 500;
          const yPad = (W.yMax - W.yMin) * 0.5;
          const run = (dir) => {
            const pts = [];
            let x = start.x, y = start.y;
            for (let i = 0; i < 1200; i++) {
              const s = dir * h;
              const k1 = f(x, y), k2 = f(x + s / 2, y + s * k1 / 2), k3 = f(x + s / 2, y + s * k2 / 2), k4 = f(x + s, y + s * k3);
              const ny = y + (s / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
              if (![k1, k2, k3, k4, ny].every(Number.isFinite)) break;
              x += s; y = ny;
              if (x < W.xMin - h || x > W.xMax + h || y < W.yMin - yPad || y > W.yMax + yPad) { pts.push([x, y]); break; }
              pts.push([x, y]);
            }
            return pts;
          };
          const all = run(-1).reverse().concat([[start.x, start.y]], run(1));
          if (all.length > 1) curve += `<polyline points="${all.map(([x, y]) => `${toX(x).toFixed(1)},${toY(y).toFixed(1)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
          curve += `<circle cx="${sx}" cy="${sy}" r="3.2" fill="${color}"/>`;
        }
      }
      return { field, curve };
    }

    // Step 6.7: line 1 as a function of x, or null when it isn't a y = ... equation
    function coordLine1Fn(d) {
      const c = (d.cpCurves || [])[0];
      const rel = c && compileMathRelation(c.expr);
      if (!rel || rel.mode !== 'explicitY') return null;
      return (x) => { try { const v = rel.fnY(x); return Number.isFinite(v) ? v : NaN; } catch (e) { return NaN; } };
    }

    function coordDataSummary(d) {
      const { pairs, header, skipped } = parseXYData(d.cpData);
      if (!pairs.length) return String(d.cpData || '').trim() ? '<span class="text-rose-600">No x, y pairs found. Put one pair per line, like 3, 12 or two columns from a spreadsheet.</span>' : '';
      const W = getCoordWindow(d);
      const out = pairs.filter(p => p.x < W.xMin || p.x > W.xMax || p.y < W.yMin || p.y > W.yMax).length;
      let s = `${pairs.length} point${pairs.length === 1 ? '' : 's'}`;
      if (header) s += ` · header skipped (${escapeXML(header.slice(0, 2).join(', '))})`;
      if (skipped) s += ` · <span class="text-amber-700">${skipped} line${skipped === 1 ? '' : 's'} that aren't x, y pairs skipped</span>`;
      if (out) s += ` · <span class="text-amber-700">${out} outside the window: click Fit window to data</span>`;
      if (d.cpResiduals && !coordLine1Fn(d)) s += ` · <span class="text-amber-700">residuals need line 1: click + Add Equation and type a line like y = 4.9x + 56</span>`;
      return s;
    }

    // How finely a dragged point snaps: whole numbers, or a tenth of a big step, or the step itself when it's under 1
    function coordSnapUnit(step) {
      if (step < 1) return step;
      if (step >= 10) return step / 10;
      return 1;
    }

    /*
     * Join the tiny marching-squares pieces ("M x y L x y" each) into long runs. A dash pattern restarts on
     * every "M", so unjoined pieces made dashed lines like x = 2 print solid (found in Step 5.2).
     */
    function chainContourSegments(segPaths) {
      const segs = segPaths.map(str => {
        const n = str.match(/-?\d+(\.\d+)?/g).map(Number);
        return [[n[0], n[1]], [n[2], n[3]]];
      });
      const key = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
      const ends = new Map();
      segs.forEach((sg, i) => sg.forEach((p, e) => {
        const k = key(p);
        if (!ends.has(k)) ends.set(k, []);
        ends.get(k).push([i, e]);
      }));
      const used = new Array(segs.length).fill(false);
      const nextFrom = (pt) => {
        const list = ends.get(key(pt)) || [];
        for (const [i, e] of list) if (!used[i]) { used[i] = true; return segs[i][1 - e]; }
        return null;
      };
      const runs = [];
      for (let i = 0; i < segs.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        const run = [segs[i][0], segs[i][1]];
        let p;
        while ((p = nextFrom(run[run.length - 1]))) run.push(p);
        while ((p = nextFrom(run[0]))) run.unshift(p);
        runs.push(run);
      }
      return runs.map(run => 'M ' + run.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L ')).join(' ');
    }

    // k·π/den in lowest terms: π/2, 3π/2, −π, 2π, −3π/4 (Step 5.3)
    function formatPiMultiple(k, den) {
      if (k === 0) return '0';
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const g = gcd(Math.abs(k), den);
      const n = k / g, dd = den / g;
      const sign = n < 0 ? '−' : '';
      const num = Math.abs(n) === 1 ? 'π' : `${Math.abs(n)}π`;
      return dd === 1 ? sign + num : `${sign}${num}/${dd}`;
    }

    // vec(u) in a vector's label becomes u⃗ (Step 4.1 notation). One letter gets a combining arrow; longer names
    // like vec(AB) get a drawn arrow over the whole name, placed with the browser's text measurement.
    let vecMeasureCtx = null;
    function vectorLabelSVG(label, cx, baseY) {
      const font = 'italic bold 12px "STIX Two Text", Georgia, serif';
      const parts = [];
      const re = /vec\(\s*([^()]*?)\s*\)/g;
      let last = 0, m;
      while ((m = re.exec(label))) {
        if (m.index > last) parts.push({ text: label.slice(last, m.index), vec: false });
        parts.push(m[1].length === 1 ? { text: m[1] + '\u20D7', vec: false } : { text: m[1], vec: true });
        last = re.lastIndex;
      }
      if (last < label.length) parts.push({ text: label.slice(last), vec: false });
      const plain = parts.map(q => q.text).join('');
      let arrows = '';
      if (parts.some(q => q.vec)) {
        if (!vecMeasureCtx && typeof document !== 'undefined') vecMeasureCtx = document.createElement('canvas').getContext('2d');
        const width = (t) => {
          if (!vecMeasureCtx) return t.length * 6.6;
          vecMeasureCtx.font = font;
          return vecMeasureCtx.measureText(t).width;
        };
        const start = cx - width(plain) / 2;
        let before = '';
        parts.forEach(q => {
          if (q.vec) {
            const x1 = start + width(before) + 1, x2 = start + width(before + q.text) - 0.5, y = baseY - 11;
            arrows += `<line x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x2 - 2).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1e293b" stroke-width="0.9"/><polygon points="${x2.toFixed(1)},${y.toFixed(1)} ${(x2 - 3.6).toFixed(1)},${(y - 1.9).toFixed(1)} ${(x2 - 3.6).toFixed(1)},${(y + 1.9).toFixed(1)}" fill="#1e293b"/>`;
          }
          before += q.text;
        });
      }
      return `<text x="${cx.toFixed(1)}" y="${baseY.toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-weight="bold" font-size="12" fill="#1e293b">${escapeXML(plain)}</text>${arrows}`;
    }

    // Distance from (px, py) to the segment (ax, ay)-(bx, by), in SVG px
    function distToSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
      return Math.hypot(px - ax - t * dx, py - ay - t * dy);
    }

    // Step 5.5: shade the area under a curve (down or up to the x-axis) or between two curves, from a to b.
    // Always light gray, whatever the curve colors, so it survives a black-and-white copier.
    // curve.shade: 'axis' or the index of the other curve; curve.shadeFrom / shadeTo: numbers or constants like pi/2.
    // Blank ends: the curve's domain (or the window); between two curves, blank ends are where they cross.
    const RIEMANN_METHODS = { left: 'left rectangles', right: 'right rectangles', mid: 'midpoint rectangles', trap: 'trapezoids' };
    const riemannN = (c) => Math.max(1, Math.min(50, Math.round(Number(c.riemannN) || 4)));

    function coordAreaShadeSVG(curves, W, toX, toY) {
      let out = '';
      const fnOf = (c) => {
        const rel = c && compileMathRelation(c.expr);
        if (!rel || rel.mode !== 'explicitY') return null;
        return (x) => { try { const v = rel.fnY(x); return Number.isFinite(v) ? v : NaN; } catch (e) { return NaN; } };
      };
      const domainOf = (c) => {
        const dom = parseDomain(c.domain);
        return dom && !dom.empty ? [Math.max(W.xMin, dom.lo), Math.min(W.xMax, dom.hi)] : [W.xMin, W.xMax];
      };
      const yCap = (W.yMax - W.yMin) * 3;
      const capY = (v) => Math.max(W.yMin - yCap, Math.min(W.yMax + yCap, v));
      curves.forEach((c) => {
        if (c.shade === undefined || c.shade === '' || c.shade === null) return;
        const f = fnOf(c);
        if (!f) return;
        const between = Number.isInteger(c.shade) && curves[c.shade] && curves[c.shade] !== c;
        const g = between ? fnOf(curves[c.shade]) : () => 0;
        if (!g) return;
        let [lo, hi] = domainOf(c);
        if (between) { const [l2, h2] = domainOf(curves[c.shade]); lo = Math.max(lo, l2); hi = Math.min(hi, h2); }
        const aTyped = String(c.shadeFrom || '').trim() ? evalConstant(c.shadeFrom) : NaN;
        const bTyped = String(c.shadeTo || '').trim() ? evalConstant(c.shadeTo) : NaN;
        if (between && (!Number.isFinite(aTyped) || !Number.isFinite(bTyped))) {
          // Find where the curves cross inside the window: the first and last crossings become the blank ends
          const crossings = [];
          const n = 400, step = (hi - lo) / n;
          let prevX = lo, prev = f(lo) - g(lo);
          if (Math.abs(prev) < 1e-12) crossings.push(lo);
          for (let i = 1; i <= n; i++) {
            const x = lo + i * step, v = f(x) - g(x);
            if (Number.isFinite(v) && Number.isFinite(prev)) {
              if (Math.abs(v) < 1e-12) crossings.push(x);
              else if (prev * v < 0) {
                let a = prevX, b = x, fa = prev;           // bisection for a clean edge
                for (let k = 0; k < 40; k++) { const m = (a + b) / 2, fm = f(m) - g(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
                crossings.push((a + b) / 2);
              }
            }
            prevX = x; prev = v;
          }
          if (crossings.length >= 2) {
            if (!Number.isFinite(aTyped)) lo = Math.max(lo, crossings[0]);
            if (!Number.isFinite(bTyped)) hi = Math.min(hi, crossings[crossings.length - 1]);
          }
        }
        if (Number.isFinite(aTyped)) lo = Math.max(lo, aTyped);
        if (Number.isFinite(bTyped)) hi = Math.min(hi, bTyped);
        if (!(hi > lo)) return;
        // Step 7.2: Riemann sums and trapezoids replace the smooth shading (to the x-axis only). Each shape runs from
        // y = 0 to the curve, so where the curve is below the axis the rectangle hangs down. The sample point is dotted.
        const method = !between && RIEMANN_METHODS[c.riemann] ? c.riemann : '';
        if (method) {
          const n = riemannN(c);
          const dx = (hi - lo) / n;
          const y0 = toY(0);
          for (let i = 0; i < n; i++) {
            const a = lo + i * dx, b = a + dx;
            if (method === 'trap') {
              const fa = f(a), fb = f(b);
              if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;
              out += `<polygon points="${toX(a).toFixed(1)},${y0.toFixed(1)} ${toX(a).toFixed(1)},${toY(capY(fa)).toFixed(1)} ${toX(b).toFixed(1)},${toY(capY(fb)).toFixed(1)} ${toX(b).toFixed(1)},${y0.toFixed(1)}" fill="#94a3b8" fill-opacity="0.35" stroke="#0f172a" stroke-width="1.1" stroke-linejoin="round"/>`;
              continue;
            }
            const xs = method === 'left' ? a : method === 'right' ? b : (a + b) / 2;
            const h = f(xs);
            if (!Number.isFinite(h)) continue;
            const yTop = toY(capY(h));
            out += `<rect x="${toX(a).toFixed(1)}" y="${Math.min(yTop, y0).toFixed(1)}" width="${(toX(b) - toX(a)).toFixed(1)}" height="${Math.abs(yTop - y0).toFixed(1)}" fill="#94a3b8" fill-opacity="0.35" stroke="#0f172a" stroke-width="1.1"/>`;
            out += `<circle cx="${toX(xs).toFixed(1)}" cy="${yTop.toFixed(1)}" r="2.3" fill="#0f172a"/>`;
          }
          return;
        }
        // Sample both edges; a gap where either is undefined splits the shading into separate pieces
        const samples = 240, runs = [];
        let run = [];
        for (let i = 0; i <= samples; i++) {
          const x = i === samples ? hi : lo + (hi - lo) * i / samples;
          const top = f(x), bot = g(x);
          if (Number.isFinite(top) && Number.isFinite(bot)) run.push([x, capY(top), capY(bot)]);
          else if (run.length) { if (run.length > 1) runs.push(run); run = []; }
        }
        if (run.length > 1) runs.push(run);
        runs.forEach((r) => {
          const pts = r.map(([x, t]) => `${toX(x).toFixed(1)},${toY(t).toFixed(1)}`)
            .concat(r.slice().reverse().map(([x, , b]) => `${toX(x).toFixed(1)},${toY(b).toFixed(1)}`));
          out += `<polygon points="${pts.join(' ')}" fill="#64748b" fill-opacity="0.28" stroke="none"/>`;
        });
      });
      return out;
    }

    /*
     * Step 7.4: polar grid. Concentric circles every r step out to r max, spokes every π/6 or π/4 labeled in
     * radians, curves r = f(θ) (θ from 0 to 2π unless a θ domain is typed), lines θ = c, and typed (r, θ) points.
     */
    const POLAR = { cx: 140, cy: 126, R: 94 };
    // "r = 3cos(2θ)" → a function of θ; "θ = π/3" → { theta }; null when it can't be read
    function compilePolarExpr(raw) {
      let t = String(raw || '').trim().replace(/theta/gi, 'θ');
      const line = t.match(/^θ\s*=\s*(.+)$/);
      if (line) { const v = evalConstant(line[1]); return Number.isFinite(v) ? { theta: v } : null; }
      t = t.replace(/^r\s*(\(\s*θ\s*\))?\s*=\s*/i, '');
      if (!t || /[=<>xy]/i.test(t.replace(/exp/gi, ''))) return null;
      const rel = compileMathRelation('y = ' + t.replace(/θ/g, 'x'));
      if (!rel || rel.mode !== 'explicitY') return null;
      return { fn: (th) => { try { return rel.fnY(th); } catch (e) { return NaN; } } };
    }
    function parsePolarDomain(raw) {
      const dom = parseDomain(String(raw || '').replace(/theta/gi, 'x').replace(/θ/g, 'x'));
      return dom && !dom.empty && Number.isFinite(dom.lo) && Number.isFinite(dom.hi) ? dom : { lo: 0, hi: 2 * Math.PI };
    }
    // "A(2, π/3)" lines (or separated by ;) → [{ label, r, th }]
    function parsePolarPoints(raw) {
      return String(raw || '').split(/[\n;]+/).map((line) => {
        const m = line.trim().match(/^([A-Za-z][A-Za-z0-9'′]*)?\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/);
        if (!m) return null;
        const r = evalConstant(m[2]), th = evalConstant(m[3]);
        return Number.isFinite(r) && Number.isFinite(th) ? { label: m[1] || '', r, th } : null;
      }).filter(Boolean);
    }
    function polarRMax(d) { const v = Number(d.cpPolarRMax); return Number.isFinite(v) && v > 0 ? v : 4; }
    function polarRStep(d) { const v = Number(d.cpPolarRStep); const m = polarRMax(d); return Number.isFinite(v) && v > 0 && m / v <= 20 ? v : m / 4; }

    function generatePolarSVG(d, probId) {
      const { cx, cy, R } = POLAR;
      const rMax = polarRMax(d), rStep = polarRStep(d);
      const den = Number(d.cpPolarSpokes) === 4 ? 4 : 6;
      const s = R / rMax;
      const P = (r, th) => [cx + r * Math.cos(th) * s, cy - r * Math.sin(th) * s];
      const clipId = `pg-clip-${probId || 'preview'}-${Math.random().toString(36).slice(2, 7)}`;
      const font = 'font-family="STIX Two Text, Georgia, serif"';
      let grid = '', labels = '';
      // r numbers sit just inside each circle below the polar axis; close circles get every other number
      const every = rStep * s < 17 ? 2 : 1;
      for (let k = 1; k * rStep <= rMax + 1e-9; k++) {
        const rr = k * rStep;
        const outer = Math.abs(rr - rMax) < 1e-9;
        grid += `<circle cx="${cx}" cy="${cy}" r="${(rr * s).toFixed(2)}" fill="none" stroke="${outer ? '#94a3b8' : '#e2e8f0'}" stroke-width="1"/>`;
        if (d.cpShowNumbers !== false && k % every === 0) labels += `<text x="${(cx + rr * s - 2).toFixed(1)}" y="${cy + 10}" text-anchor="end" ${font} font-size="8.5" fill="#475569">${String(Number(rr.toFixed(6)))}</text>`;
      }
      if (Math.abs(Math.round(rMax / rStep) * rStep - rMax) > 1e-9) grid += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#94a3b8" stroke-width="1"/>`;
      for (let k = 0; k < 2 * den; k++) {
        const th = (k * Math.PI) / den;
        const [x2, y2] = P(rMax, th);
        const axis = k % den === 0 || (2 * k) % den === 0;
        if (!axis) grid += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#e2e8f0" stroke-width="1"/>`;
        const lx = cx + (R + 12) * Math.cos(th), ly = cy - (R + 12) * Math.sin(th) + 3.5;
        const c = Math.cos(th);
        const anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
        labels += `<text x="${(lx + (anchor === 'start' ? -3 : anchor === 'end' ? 3 : 0)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" ${font} font-size="9.5" fill="#475569">${formatPiMultiple(k, den)}</text>`;
      }
      // The polar axis and the line θ = π/2, a little darker than the other spokes
      grid += `<line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="#64748b" stroke-width="1.2"/>`;
      grid += `<line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="#94a3b8" stroke-width="1"/>`;

      let curvesSVG = '', curveLabels = '';
      (d.cpCurves || []).forEach((curve) => {
        const color = curve.color || '#4f46e5';
        const c = compilePolarExpr(curve.expr);
        if (!c) return;
        const dash = curve.dashed ? 'stroke-dasharray="5,4"' : '';
        if (c.theta !== undefined) {
          const [a1, b1] = P(rMax * 1.05, c.theta), [a2, b2] = P(-rMax * 1.05, c.theta);
          curvesSVG += `<line x1="${a1.toFixed(2)}" y1="${b1.toFixed(2)}" x2="${a2.toFixed(2)}" y2="${b2.toFixed(2)}" stroke="${color}" stroke-width="2.2" ${dash}/>`;
          if (curve.label) curveLabels += `<text x="${(a1 + 4).toFixed(1)}" y="${(b1 - 4).toFixed(1)}" ${font} font-style="italic" font-size="11" fill="${color}">${escapeXML(curve.label)}</text>`;
          return;
        }
        const dom = parsePolarDomain(curve.domain);
        const n = Math.max(360, Math.min(2000, Math.round(((dom.hi - dom.lo) / (2 * Math.PI)) * 720)));
        const segs = [];
        let seg = [], best = null, far = null;
        for (let i = 0; i <= n; i++) {
          const th = dom.lo + ((dom.hi - dom.lo) * i) / n;
          const r = c.fn(th);
          if (Number.isFinite(r) && Math.abs(r) <= rMax * 3) {
            const [px, py] = P(r, th);
            seg.push(`${px.toFixed(1)},${py.toFixed(1)}`);
            // The label goes at the farthest point that stays well inside the grid (the rim is where the θ labels are)
            const ar = Math.abs(r);
            if (ar <= rMax * 0.8 && (!best || ar > best.r)) best = { r: ar, px, py };
            if (ar <= rMax && (!far || ar > far.r)) far = { r: ar, px, py };
          } else if (seg.length) { if (seg.length > 1) segs.push(seg); seg = []; }
        }
        if (seg.length > 1) segs.push(seg);
        segs.forEach((sg) => { curvesSVG += `<polyline points="${sg.join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" ${dash}/>`; });
        if (!best || (far && best.r < far.r * 0.4)) best = far;
        if (curve.label && best) {
          const ang = Math.atan2(cy - best.py, best.px - cx);
          curveLabels += `<text x="${(best.px + 9 * Math.cos(ang)).toFixed(1)}" y="${(best.py - 9 * Math.sin(ang) + 4).toFixed(1)}" text-anchor="${Math.cos(ang) < -0.3 ? 'end' : Math.cos(ang) > 0.3 ? 'start' : 'middle'}" ${font} font-style="italic" font-size="11" fill="${color}">${escapeXML(curve.label)}</text>`;
        }
      });
      const ptsSVG = parsePolarPoints(d.cpPolarPoints).map((p) => {
        const [px, py] = P(p.r, p.th);
        return `<circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="4" fill="#4f46e5"/>` +
          (p.label ? (() => {
            // The letter goes outward from the pole, so it clears the r numbers on the polar axis (stress test, Phase 7)
            const far = Math.hypot(px - cx, py - cy) > 2;
            const ang = far ? Math.atan2(cy - py, px - cx) : Math.PI / 4;
            const c = Math.cos(ang), anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
            return `<text x="${(px + 8 * c).toFixed(1)}" y="${(py - 8 * Math.sin(ang) + 4).toFixed(1)}" text-anchor="${anchor}" ${font} font-weight="bold" font-size="11" fill="#1e293b">${escapeXML(p.label)}</text>`;
          })() : '');
      }).join('');
      return `
        <svg viewBox="0 0 280 252" width="280" height="252" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <defs><clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${R + 1.5}"/></clipPath></defs>
          <circle cx="${cx}" cy="${cy}" r="${R}" fill="#ffffff"/>
          ${grid}
          ${labels}
          <g clip-path="url(#${clipId})">${curvesSVG}</g>
          ${curveLabels}
          ${ptsSVG}
        </svg>
      `;
    }


    /*
     * Step 8.4: the transformation image (A′B′C′) of the plane's lettered points. cpImage picks it:
     * 'translate' (cpImgDx, cpImgDy), 'reflect' (cpImgLine: x-axis, y-axis, y=x, y=-x, x=k, y=k with cpImgK),
     * 'rotate' (cpImgAngle degrees, counterclockwise unless cpImgDir is 'cw', about cpImgCenter) or
     * 'dilate' (cpImgScale about cpImgCenter). Returns { map, guide } or null when the settings can't be read.
     */
    function parseCoordPair(raw) {
      const t = String(raw || '').trim().replace(/^\(|\)$/g, '');
      if (!t) return { x: 0, y: 0 };
      const parts = t.split(/[,;]/);
      if (parts.length !== 2) return null;
      const x = evalConstant(parts[0]), y = evalConstant(parts[1]);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
    }

    function coordImageTransform(d) {
      const kind = d.cpImage;
      const num = (v, def) => { const t = String(v === undefined || v === null ? '' : v).trim(); if (!t) return def; const n = evalConstant(t); return Number.isFinite(n) ? n : NaN; };
      const clean = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : Math.round(v * 1e9) / 1e9);
      const wrap = (f, guide) => ({ map: (p) => { const q = f(p); return { x: clean(q.x), y: clean(q.y) }; }, guide });
      if (kind === 'translate') {
        const dx = num(d.cpImgDx, 0), dy = num(d.cpImgDy, 0);
        if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
        return wrap(p => ({ x: p.x + dx, y: p.y + dy }), { type: 'vector', dx, dy });
      }
      if (kind === 'reflect') {
        const line = d.cpImgLine || 'y=x';
        const k = num(d.cpImgK, 0);
        if ((line === 'x=k' || line === 'y=k') && !Number.isFinite(k)) return null;
        const f = {
          'x-axis': p => ({ x: p.x, y: -p.y }),
          'y-axis': p => ({ x: -p.x, y: p.y }),
          'y=x': p => ({ x: p.y, y: p.x }),
          'y=-x': p => ({ x: -p.y, y: -p.x }),
          'x=k': p => ({ x: 2 * k - p.x, y: p.y }),
          'y=k': p => ({ x: p.x, y: 2 * k - p.y })
        }[line];
        return f ? wrap(f, { type: 'line', line, k }) : null;
      }
      if (kind === 'rotate' || kind === 'dilate') {
        const c = parseCoordPair(d.cpImgCenter);
        if (!c) return null;
        if (kind === 'rotate') {
          const deg = num(d.cpImgAngle, 90);
          if (!Number.isFinite(deg)) return null;
          const a = ((d.cpImgDir === 'cw' ? -deg : deg) * Math.PI) / 180;
          // Quarter turns are exact, so (2, 1) turned 90° is (−1, 2), not (−0.9999…, 2)
          const q = Math.abs(deg % 90) < 1e-9;
          const cs = q ? Math.round(Math.cos(a)) : Math.cos(a), sn = q ? Math.round(Math.sin(a)) : Math.sin(a);
          return wrap(p => ({ x: c.x + (p.x - c.x) * cs - (p.y - c.y) * sn, y: c.y + (p.x - c.x) * sn + (p.y - c.y) * cs }), { type: 'center', c });
        }
        const k = num(d.cpImgScale, 2);
        if (!Number.isFinite(k) || k === 0) return null;
        return wrap(p => ({ x: c.x + k * (p.x - c.x), y: c.y + k * (p.y - c.y) }), { type: 'center', c });
      }
      return null;
    }

    // The points that get an image: lettered points that aren't vector arrows
    function coordImagePoints(d) {
      const pts = d.cpPoints || [];
      return pts.filter((p, i) => !(p.vecFrom === -1 || (Number.isInteger(p.vecFrom) && p.vecFrom !== i && pts[p.vecFrom])));
    }

    function primeLabel(label) {
      const t = String(label || '').trim();
      return t ? t + '′' : '';
    }

    function coordNumText(v) {
      const r = Math.round(v * 1000) / 1000;
      return (r < 0 ? '−' : '') + String(Math.abs(r));
    }

    function generateCoordPlaneSVG(d, probId) {
      if (d.cpGridType === 'polar') return generatePolarSVG(d, probId);
      const W = getCoordWindow(d);
      const xTitle = String(d.cpXTitle || '').trim();
      const yTitle = String(d.cpYTitle || '').trim();
      // Room for long y numbers (like 1000) and for the axis titles
      const fmtNum = (v) => String(Number(v.toFixed(6)));
      const yNumChars = d.cpShowNumbers ? Math.max(fmtNum(W.yMin).length, fmtNum(W.yMax).length) : 0;
      const xL = 32 + Math.max(0, yNumChars - 3) * 5 + (yTitle ? 16 : 0);
      const xR = 248, yT = 20, yB = 176;
      const viewH = 196 + (xTitle ? 16 : 0);
      const xSpan = W.xMax > W.xMin ? W.xMax - W.xMin : 1;
      const ySpan = W.yMax > W.yMin ? W.yMax - W.yMin : 1;
      const toX = (gx) => xL + ((gx - W.xMin) / xSpan) * (xR - xL);
      const toY = (gy) => yB - ((gy - W.yMin) / ySpan) * (yB - yT);
      const ox = Math.max(xL, Math.min(xR, toX(0)));
      const oy = Math.max(yT, Math.min(yB, toY(0)));
      const clipId = `cp-clip-${probId || 'preview'}-${Math.random().toString(36).slice(2, 7)}`;
      const ok = W.xMax > W.xMin && W.yMax > W.yMin;
      // Keep the old (square) names working for the curve code below
      const min = W.xMin, max = W.xMax;

      let gridSVG = '';
      let labelsSVG = '';
      const ticks = (lo, hi, step, aligned) => {
        const out = [];
        if (hi <= lo || (hi - lo) / step > 40) return out;
        // π ticks sit on multiples of the step (a −2π to 2π window starts on −2π, not on its own left edge)
        const start = aligned ? Math.ceil(lo / step - 1e-9) * step : lo;
        for (let i = 0; ; i++) {
          const v = Number((start + i * step).toFixed(9));
          if (v > hi + step * 1e-6) break;
          out.push(v);
        }
        return out;
      };
      if (ok) {
        const xTicks = ticks(W.xMin, W.xMax, W.xStep, !!W.xPi);
        // π labels are wide: when ticks are close together, label every other one (the π/2 multiples stay labeled)
        const tickGap = (xR - xL) * W.xStep / xSpan;
        const labelEvery = W.xPi && tickGap < 19 ? 2 : 1;
        xTicks.forEach((v) => {
          const px = toX(v);
          if (d.cpShowGrid !== false) gridSVG += `<line x1="${px.toFixed(1)}" y1="${yT}" x2="${px.toFixed(1)}" y2="${yB}" stroke="#e2e8f0" stroke-width="1"/>`;
          // 0 is left unlabeled only at a real origin (a scatterplot window like y 50–100 still needs its x = 0 label)
          if (!d.cpShowNumbers || (Math.abs(v) < 1e-9 && W.yMin <= 0 && W.yMax >= 0)) return;
          let text = fmtNum(v);
          if (W.xPi) {
            const k = Math.round(v / W.xStep);
            if (k % labelEvery !== 0) return;
            text = formatPiMultiple(k, W.xPi);
          }
          labelsSVG += `<text x="${px.toFixed(1)}" y="${Math.min(yB + 12, oy + 13).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="9.5" fill="#475569">${text}</text>`;
        });
        ticks(W.yMin, W.yMax, W.yStep).forEach((v) => {
          const py = toY(v);
          if (d.cpShowGrid !== false) gridSVG += `<line x1="${xL}" y1="${py.toFixed(1)}" x2="${xR}" y2="${py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`;
          if (d.cpShowNumbers && (v !== 0 || W.xMin > 0 || W.xMax < 0)) labelsSVG += `<text x="${Math.max(xL - 4, ox - 5).toFixed(1)}" y="${(py + 3).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="9.5" fill="#475569">${fmtNum(v)}</text>`;
        });
      }

      // Render Curves, Equations, Conics, and Inequalities inside clipped coordinate region
      const curves = d.cpCurves || [];
      const areaShadeSVG = ok ? coordAreaShadeSVG(curves, W, toX, toY) : '';
      let curvesSVG = '';
      let curveLabelsSVG = '';
      let curveDotsSVG = '';

      if (ok && curves.length > 0) {
        curves.forEach((curve) => {
          const color = curve.color || '#4f46e5';
          // Step 7.5: parametric (x(t), y(t)) for t in the curve's domain box (blank = 0 to 2π), with direction arrows
          const par = compileParametric(curve.expr);
          if (par) {
            const pd = parseDomain(curve.domain);
            const tLo = pd && !pd.empty && Number.isFinite(pd.lo) ? pd.lo : 0;
            const tHi = pd && !pd.empty && Number.isFinite(pd.hi) ? pd.hi : 2 * Math.PI;
            if (!(tHi > tLo)) return;
            const n = 800, far = Math.max(xSpan, ySpan) * 3;
            const segs = [];
            let seg = [];
            for (let i = 0; i <= n; i++) {
              const t = tLo + ((tHi - tLo) * i) / n;
              const gx = par.fx(t), gy = par.fy(t);
              if (Number.isFinite(gx) && Number.isFinite(gy) && Math.abs(gx - (W.xMin + W.xMax) / 2) < far && Math.abs(gy - (W.yMin + W.yMax) / 2) < far) {
                seg.push({ px: toX(gx), py: toY(gy), inside: gx >= W.xMin && gx <= W.xMax && gy >= W.yMin && gy <= W.yMax });
              } else if (seg.length) { if (seg.length > 1) segs.push(seg); seg = []; }
            }
            if (seg.length > 1) segs.push(seg);
            const dash = curve.dashed ? 'stroke-dasharray="5,4"' : '';
            segs.forEach((sg) => { curvesSVG += `<polyline points="${sg.map(p => `${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" ${dash}/>`; });
            // Arrows spaced evenly by length along the visible curve (pitfall: 2 or 3 is plenty)
            const nArrows = curve.arrows === undefined ? 2 : Math.max(0, Math.min(3, Number(curve.arrows) || 0));
            const visible = [];
            segs.forEach((sg) => { for (let i = 1; i < sg.length; i++) if (sg[i].inside && sg[i - 1].inside) visible.push([sg[i - 1], sg[i]]); });
            const total = visible.reduce((acc, [p, q]) => acc + Math.hypot(q.px - p.px, q.py - p.py), 0);
            if (nArrows && total > 20) {
              // 0.38 rather than 0.5: symmetric curves (circles, parabolas) would otherwise put arrows on the axes
              const marks = Array.from({ length: nArrows }, (_, k) => (total * (k + 0.38)) / nArrows);
              let run = 0, mi = 0;
              for (const [p, q] of visible) {
                const len = Math.hypot(q.px - p.px, q.py - p.py);
                while (mi < marks.length && run + len >= marks[mi]) {
                  const f = len ? (marks[mi] - run) / len : 0;
                  const ax = p.px + (q.px - p.px) * f, ay = p.py + (q.py - p.py) * f;
                  const ux = len ? (q.px - p.px) / len : 1, uy = len ? (q.py - p.py) / len : 0;
                  const L = 8, Wd = 4.2;   // head length and half-width in px
                  const tipX = ax + ux * L / 2, tipY = ay + uy * L / 2, bx = ax - ux * L / 2, by = ay - uy * L / 2;
                  curveDotsSVG += `<polygon points="${tipX.toFixed(2)},${tipY.toFixed(2)} ${(bx - uy * Wd).toFixed(2)},${(by + ux * Wd).toFixed(2)} ${(bx + uy * Wd).toFixed(2)},${(by - ux * Wd).toFixed(2)}" fill="${color}"/>`;
                  mi++;
                }
                run += len;
              }
            }
            if (curve.label) {
              const lastIn = [].concat(...segs).filter(p => p.inside).pop();
              if (lastIn) curveLabelsSVG += `<text x="${(lastIn.px + 6).toFixed(1)}" y="${(lastIn.py - 6).toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="11" fill="${color}">${escapeXML(curve.label)}</text>`;
            }
            return;
          }
          const rel = compileMathRelation(curve.expr);
          if (!rel) return;

          const op = rel.op;
          const isDashed = (op === '<' || op === '>') || !!curve.dashed;
          const dashAttr = isDashed ? 'stroke-dasharray="5,4"' : '';
          // Step 5.2: an optional domain like 1 <= x < 4 (blank or unreadable = all x)
          const dom = parseDomain(curve.domain);
          const hasDom = dom && !dom.empty;
          const dLo = hasDom ? Math.max(min, dom.lo) : min;
          const dHi = hasDom ? Math.min(max, dom.hi) : max;

          if (rel.mode === 'explicitY') {
            if (!(dHi > dLo)) return;
            const samples = 200;
            const dx = (dHi - dLo) / samples;
            const segments = [];
            let currentSeg = [];
            const yMargin = ySpan * 2.5;

            for (let i = 0; i <= samples; i++) {
              const gx = i === samples ? dHi : dLo + i * dx;   // end exactly on the domain's end, so the endpoint dot sits on the curve
              let gy;
              try {
                gy = rel.fnY(gx);
              } catch (e) {
                gy = NaN;
              }
              if (typeof gy === 'number' && Number.isFinite(gy) && Math.abs(gy) <= Math.max(Math.abs(W.yMin), Math.abs(W.yMax)) + yMargin) {
                currentSeg.push({ px: toX(gx), py: toY(gy) });
              } else if (currentSeg.length > 0) {
                if (currentSeg.length >= 2) segments.push(currentSeg);
                currentSeg = [];
              }
            }
            if (currentSeg.length >= 2) segments.push(currentSeg);

            segments.forEach((seg) => {
              const ptsStr = seg.map(p => `${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ');
              if (op === '>' || op === '>=') {
                const first = seg[0], last = seg[seg.length - 1];
                curvesSVG += `<polygon points="${first.px.toFixed(1)},${yT} ${ptsStr} ${last.px.toFixed(1)},${yT}" fill="${color}" fill-opacity="0.16" stroke="none"/>`;
              } else if (op === '<' || op === '<=') {
                const first = seg[0], last = seg[seg.length - 1];
                curvesSVG += `<polygon points="${first.px.toFixed(1)},${yB} ${ptsStr} ${last.px.toFixed(1)},${yB}" fill="${color}" fill-opacity="0.16" stroke="none"/>`;
              }
              curvesSVG += `<polyline points="${ptsStr}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${dashAttr}/>`;
            });

            // Endpoint dots: closed for <= / [ ], open for < / ( ). Only when the end is inside the window.
            if (hasDom) {
              [[dom.lo, dom.loIncl], [dom.hi, dom.hiIncl]].forEach(([ex, incl]) => {
                if (!Number.isFinite(ex) || ex < min - 1e-9 || ex > max + 1e-9) return;
                let ey;
                try { ey = rel.fnY(ex); } catch (e) { ey = NaN; }
                if (!Number.isFinite(ey) || ey < W.yMin - 1e-9 || ey > W.yMax + 1e-9) return;
                curveDotsSVG += `<circle cx="${toX(ex).toFixed(2)}" cy="${toY(ey).toFixed(2)}" r="3.6" fill="${incl ? color : '#ffffff'}" stroke="${color}" stroke-width="1.8"/>`;
              });
            }

            if (curve.label && segments.length > 0) {
              const midSeg = segments[0];
              const anchorPt = midSeg[Math.floor(midSeg.length * 0.72)] || midSeg[midSeg.length - 1];
              const lx = Math.max(xL + 6, Math.min(xR - 34, anchorPt.px + 5));
              const ly = Math.max(yT + 12, Math.min(yB - 6, anchorPt.py - 6));
              curveLabelsSVG += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="11" fill="${color}">${escapeXML(curve.label)}</text>`;
            }
          } else if (rel.mode === 'implicit') {
            // Marching Squares Contour + Inequality Shading on 2D Grid (handles circles, ellipses, hyperbolas, x = f(y), etc.)
            const cols = 64;
            const rows = 48;
            const cellW = (xR - xL) / cols;
            const cellH = (yB - yT) / rows;
            const grid = Array.from({ length: rows + 1 }, (_, r) => {
              const py = yT + r * cellH;
              const gy = W.yMax - (r / rows) * ySpan;
              return Array.from({ length: cols + 1 }, (_, c) => {
                const px = xL + c * cellW;
                const gx = W.xMin + (c / cols) * xSpan;
                let val;
                try {
                  // Outside the domain counts as "no curve here" (vertical lines like x = 2 have no domain to limit)
                  val = hasDom && (gx < dom.lo - 1e-9 || gx > dom.hi + 1e-9) ? NaN : rel.fnXY(gx, gy);
                } catch (e) {
                  val = NaN;
                }
                return { px, py, val };
              });
            });

            const isIneq = op !== '=';
            let shadeRects = '';
            let segPaths = [];
            let labelAnchor = null;

            const interp = (p1, p2) => {
              const v1 = p1.val, v2 = p2.val;
              if (Math.abs(v2 - v1) < 1e-12) return { x: (p1.px + p2.px) / 2, y: (p1.py + p2.py) / 2 };
              const t = Math.max(0, Math.min(1, -v1 / (v2 - v1)));
              return {
                x: p1.px + t * (p2.px - p1.px),
                y: p1.py + t * (p2.py - p1.py)
              };
            };

            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                const tl = grid[r][c];
                const tr = grid[r][c + 1];
                const br = grid[r + 1][c + 1];
                const bl = grid[r + 1][c];

                if (!Number.isFinite(tl.val) || !Number.isFinite(tr.val) || !Number.isFinite(br.val) || !Number.isFinite(bl.val)) {
                  continue;
                }

                // Inequality region shading at cell center
                if (isIneq) {
                  const midVal = (tl.val + tr.val + br.val + bl.val) / 4;
                  const satisfies = (op === '<' || op === '<=') ? (midVal < 0) : (midVal > 0);
                  if (satisfies) {
                    shadeRects += `<rect x="${tl.px.toFixed(1)}" y="${tl.py.toFixed(1)}" width="${(cellW + 0.4).toFixed(1)}" height="${(cellH + 0.4).toFixed(1)}" fill="${color}" fill-opacity="0.16"/>`;
                  }
                }

                // Marching Squares contour segments where F(x, y) = 0
                let mask = 0;
                if (tl.val > 0) mask |= 8;
                if (tr.val > 0) mask |= 4;
                if (br.val > 0) mask |= 2;
                if (bl.val > 0) mask |= 1;

                if (mask === 0 || mask === 15) continue;

                // Guard against asymptote sign-flip jumps (e.g. hyperbola or 1/x blowup)
                const maxDiff = Math.max(
                  Math.abs(tl.val - tr.val),
                  Math.abs(tr.val - br.val),
                  Math.abs(br.val - bl.val),
                  Math.abs(bl.val - tl.val)
                );
                if (maxDiff > 250) continue;

                const topPt = () => interp(tl, tr);
                const rightPt = () => interp(tr, br);
                const botPt = () => interp(bl, br);
                const leftPt = () => interp(tl, bl);

                const addSeg = (a, b) => {
                  segPaths.push(`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
                  if (!labelAnchor && a.x > xL + 20 && a.x < xR - 35 && a.y > yT + 18 && a.y < yB - 14) {
                    labelAnchor = a;
                  }
                };

                switch (mask) {
                  case 1: case 14: addSeg(leftPt(), botPt()); break;
                  case 2: case 13: addSeg(botPt(), rightPt()); break;
                  case 3: case 12: addSeg(leftPt(), rightPt()); break;
                  case 4: case 11: addSeg(topPt(), rightPt()); break;
                  case 5: addSeg(leftPt(), topPt()); addSeg(botPt(), rightPt()); break;
                  case 6: case 9: addSeg(topPt(), botPt()); break;
                  case 7: case 8: addSeg(leftPt(), topPt()); break;
                  case 10: addSeg(topPt(), rightPt()); addSeg(leftPt(), botPt()); break;
                }
              }
            }

            if (shadeRects) curvesSVG += shadeRects;
            if (segPaths.length > 0) {
              curvesSVG += `<path d="${chainContourSegments(segPaths)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${dashAttr}/>`;
            }
            if (curve.label && labelAnchor) {
              curveLabelsSVG += `<text x="${(labelAnchor.x + 6).toFixed(1)}" y="${(labelAnchor.y - 6).toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="11" fill="${color}">${escapeXML(curve.label)}</text>`;
            }
          }
        });
      }

      // Step 5.3: dashed midline (y = a constant), drawn under the curves
      let midlineSVG = '';
      const midY = String(d.cpMidline || '').trim() ? evalConstant(d.cpMidline) : NaN;
      if (ok && Number.isFinite(midY) && midY >= W.yMin && midY <= W.yMax) {
        const my = toY(midY).toFixed(1);
        midlineSVG = `<line x1="${xL}" y1="${my}" x2="${xR}" y2="${my}" stroke="#475569" stroke-width="1.4" stroke-dasharray="6,4"/>`;
      }

      // Step 6.6: pasted data dots, small and black, under the lettered points
      let dataSVG = '';
      if (ok && String(d.cpData || '').trim()) {
        const r = d.cpDataSize === 'large' ? 3.6 : 2.7;
        const pairs = parseXYData(d.cpData).pairs;
        // Step 6.7: residual segments (solid: short dashes vanish), straight up or down from each dot to line 1 (the teacher's typed line; nothing is fitted here)
        const line1 = d.cpResiduals ? coordLine1Fn(d) : null;
        if (line1) {
          dataSVG += pairs.map((p) => {
            const yHat = line1(p.x);
            if (!Number.isFinite(yHat)) return '';
            return `<line x1="${toX(p.x).toFixed(2)}" y1="${toY(p.y).toFixed(2)}" x2="${toX(p.x).toFixed(2)}" y2="${toY(yHat).toFixed(2)}" stroke="#334155" stroke-width="1.6"/>`;
          }).join('');
        }
        dataSVG += pairs.map(p => `<circle cx="${toX(p.x).toFixed(2)}" cy="${toY(p.y).toFixed(2)}" r="${r}" fill="#0f172a"/>`).join('');
      }

      // Step 7.3: slope field (outside the clip, so edge segments aren't cut in half) and its solution curve (inside)
      const slope = ok && String(d.cpSlopeField || '').trim() ? slopeFieldSVG(d, W, toX, toY) : { field: '', curve: '' };

      const pts = d.cpPoints || [];
      let polySVG = '';
      if (d.cpConnectPoly && pts.length >= 2) {
        const str = pts.map(p => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`).join(' ');
        polySVG = pts.length >= 3
          ? `<polygon points="${str}" fill="#4f46e5" fill-opacity="0.14" stroke="#4f46e5" stroke-width="1.8"/>`
          : `<polyline points="${str}" fill="none" stroke="#4f46e5" stroke-width="1.8"/>`;
      }

      // Step 5.4: a point can be a vector arrow. p.vecFrom: -1 = from the origin, n = from point n (missing = a plain point).
      // The arrowhead is a fixed 10 px, so it stays the same size whatever the window.
      const vecTail = (p, idx) => {
        if (p.vecFrom === -1) return { x: 0, y: 0 };
        if (Number.isInteger(p.vecFrom) && p.vecFrom !== idx && pts[p.vecFrom]) return pts[p.vecFrom];
        return null;
      };
      const ptsSVG = pts.map((p, idx) => {
        const px = toX(p.x), py = toY(p.y);
        const tail = vecTail(p, idx);
        if (tail) {
          const tx = toX(tail.x), ty = toY(tail.y);
          const dx = px - tx, dy = py - ty;
          const len = Math.hypot(dx, dy);
          const ux = len ? dx / len : 1, uy = len ? dy / len : 0;
          const head = Math.min(10, len), half = 4.2;
          const bx = px - ux * head, by = py - uy * head;   // where the shaft meets the head
          const color = '#4f46e5';
          const shaft = len > head ? `<line x1="${tx.toFixed(2)}" y1="${ty.toFixed(2)}" x2="${bx.toFixed(2)}" y2="${by.toFixed(2)}" stroke="${color}" stroke-width="2.2" ${p.vecDashed ? 'stroke-dasharray="5,3.5"' : ''}/>` : '';
          const arrow = len > 0.5 ? `<polygon points="${px.toFixed(2)},${py.toFixed(2)} ${(bx - uy * half).toFixed(2)},${(by + ux * half).toFixed(2)} ${(bx + uy * half).toFixed(2)},${(by - ux * half).toFixed(2)}" fill="${color}"/>` : '';
          // The label sits beside the middle of the arrow, on whichever side is farther from the other arrows,
          // the axes and the x-axis numbers (which sit just under the axis)
          const obstacles = [[xL, oy, xR, oy], [xL, oy + 9, xR, oy + 9], [ox, yT, ox, yB], [ox - 9, yT, ox - 9, yB]];
          pts.forEach((q, j) => {
            const t2 = j === idx ? null : vecTail(q, j);
            if (t2) obstacles.push([toX(t2.x), toY(t2.y), toX(q.x), toY(q.y)]);
          });
          const clearance = (cx, cy) => Math.min(...obstacles.map(o => distToSegment(cx, cy, o[0], o[1], o[2], o[3])));
          // Try both sides at the middle and a third of the way from each end; the middle wins ties
          let pick = null, best = -1;
          [0.5, 0.35, 0.65].forEach((t, k) => [1, -1].forEach(sgn => {
            const cx = tx + dx * t - uy * 11 * sgn, cy = ty + dy * t + ux * 11 * sgn;
            const score = Math.min(clearance(cx, cy), 14) - k * 0.5;
            if (score > best) { best = score; pick = { x: cx, y: cy }; }
          }));
          const lx = pick.x, ly = pick.y + 4;
          return `
            ${shaft}${arrow}
            ${p.label ? vectorLabelSVG(p.label, lx, ly) : ''}
            ${probId ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="transparent" class="cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'cp${idx}')" ontouchstart="startSVGDrag(event, '${probId}', 'cp${idx}')"/>` : ''}
          `;
        }
        return `
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${p.open ? 3.9 : 4.5}" fill="${p.open ? '#ffffff' : '#4f46e5'}" ${p.open ? 'stroke="#4f46e5" stroke-width="1.8"' : ''} class="${probId ? 'cursor-move' : ''}" ${probId ? `onmousedown="startSVGDrag(event, '${probId}', 'cp${idx}')" ontouchstart="startSVGDrag(event, '${probId}', 'cp${idx}')"` : ''}/>
          ${p.label ? `<text x="${(px + 6).toFixed(1)}" y="${(py - 6).toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="11" fill="#1e293b">${escapeXML(p.label)}</text>` : ''}
        `;
      }).join('');

      // Step 8.4: transformation image, dashed with open dots so it reads apart from the solid original in black and white.
      // The mirror line, translation arrow or center is drawn for students too; the image itself can be key-only.
      let imgPolySVG = '', imgPtsSVG = '', imgGuideSVG = '';
      const imgT = ok && d.cpImage ? coordImageTransform(d) : null;
      if (imgT) {
        const g = imgT.guide;
        const gray = 'stroke="#475569" stroke-width="1.3" stroke-dasharray="2,3"';
        if (d.cpImgGuide !== false) {
          if (g.type === 'line') {
            const ends = {
              'x-axis': [[W.xMin, 0], [W.xMax, 0]], 'y-axis': [[0, W.yMin], [0, W.yMax]],
              'y=x': [[Math.min(W.xMin, W.yMin), Math.min(W.xMin, W.yMin)], [Math.max(W.xMax, W.yMax), Math.max(W.xMax, W.yMax)]],
              'y=-x': [[Math.min(W.xMin, -W.yMax), -Math.min(W.xMin, -W.yMax)], [Math.max(W.xMax, -W.yMin), -Math.max(W.xMax, -W.yMin)]],
              'x=k': [[g.k, W.yMin], [g.k, W.yMax]], 'y=k': [[W.xMin, g.k], [W.xMax, g.k]]
            }[g.line];
            // An axis is already drawn; only the other lines need a dashed guide
            if (ends && g.line !== 'x-axis' && g.line !== 'y-axis') {
              imgGuideSVG += `<line x1="${toX(ends[0][0]).toFixed(1)}" y1="${toY(ends[0][1]).toFixed(1)}" x2="${toX(ends[1][0]).toFixed(1)}" y2="${toY(ends[1][1]).toFixed(1)}" stroke="#0f172a" stroke-width="1.4" stroke-dasharray="7,4"/>`;
            }
          } else if (g.type === 'center') {
            imgGuideSVG += `<circle cx="${toX(g.c.x).toFixed(1)}" cy="${toY(g.c.y).toFixed(1)}" r="3.2" fill="#0f172a"/>`;
          } else if (g.type === 'vector') {
            // One gray arrow from the first point to its image shows the slide
            const P0 = coordImagePoints(d)[0];
            if (P0 && (g.dx || g.dy)) {
              const x1 = toX(P0.x), y1 = toY(P0.y), x2 = toX(P0.x + g.dx), y2 = toY(P0.y + g.dy);
              const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
              const bx = x2 - ux * 9, by = y2 - uy * 9;
              if (!d.cpImgKeyOnly || showAnswerKey) imgGuideSVG += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" ${gray}/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx - uy * 3.5).toFixed(1)},${(by + ux * 3.5).toFixed(1)} ${(bx + uy * 3.5).toFixed(1)},${(by - ux * 3.5).toFixed(1)}" fill="#475569"/>`;
            }
          }
        }
        if (!d.cpImgKeyOnly || showAnswerKey) {
          const src = coordImagePoints(d);
          const imgs = src.map(p => ({ ...imgT.map(p), label: d.cpImgPrime === false ? '' : primeLabel(p.label) }));
          if (d.cpConnectPoly && imgs.length >= 2) {
            const str = imgs.map(p => `${toX(p.x).toFixed(1)},${toY(p.y).toFixed(1)}`).join(' ');
            imgPolySVG = imgs.length >= 3
              ? `<polygon points="${str}" fill="none" stroke="#0f172a" stroke-width="1.7" stroke-dasharray="6,4" stroke-linejoin="round"/>`
              : `<polyline points="${str}" fill="none" stroke="#0f172a" stroke-width="1.7" stroke-dasharray="6,4"/>`;
          }
          const origPx = src.map(p => ({ x: toX(p.x), y: toY(p.y) }));
          imgPtsSVG = imgs.map((p) => {
            const px = toX(p.x), py = toY(p.y);
            if (px < xL - 1 || px > xR + 1 || py < yT - 1 || py > yB + 1) return '';
            // A point that lands on an original point (on the mirror line, at the center) puts its label below
            const shared = origPx.some(o => Math.hypot(o.x - px, o.y - py) < 6);
            return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>` +
              (p.label ? `<text x="${(px + 6).toFixed(1)}" y="${(py + (shared ? 15 : -6)).toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="11" fill="#1e293b">${escapeXML(p.label)}</text>` : '');
          }).join('');
        }
      }

      return `
        <svg viewBox="0 0 280 ${viewH}" width="280" height="${viewH}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <defs>
            <clipPath id="${clipId}">
              <rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}"/>
            </clipPath>
          </defs>
          <rect x="${xL}" y="${yT}" width="${xR - xL}" height="${yB - yT}" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
          ${gridSVG}
          <line x1="${xL - 6}" y1="${oy}" x2="${xR + 6}" y2="${oy}" stroke="#0f172a" stroke-width="1.6"/>
          <line x1="${ox}" y1="${yT - 6}" x2="${ox}" y2="${yB + 6}" stroke="#0f172a" stroke-width="1.6"/>
          <text x="${xR + 10}" y="${oy + 4}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-weight="bold" font-size="12" fill="#0f172a">x</text>
          <text x="${ox + 5}" y="${yT - 8}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-weight="bold" font-size="12" fill="#0f172a">y</text>
          ${xTitle ? `<text x="${((xL + xR) / 2).toFixed(1)}" y="${viewH - 4}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(xTitle)}</text>` : ''}
          ${yTitle ? `<text transform="translate(11 ${((yT + yB) / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(yTitle)}</text>` : ''}
          ${labelsSVG}
          <g clip-path="url(#${clipId})">
            ${areaShadeSVG}
            ${midlineSVG}
            ${curvesSVG}
            ${imgGuideSVG}
            ${polySVG}
            ${imgPolySVG}
            ${dataSVG}
            ${slope.curve}
          </g>
          ${slope.field}
          ${curveDotsSVG}
          ${curveLabelsSVG}
          ${imgPtsSVG}
          ${ptsSVG}
        </svg>
      `;
    }

