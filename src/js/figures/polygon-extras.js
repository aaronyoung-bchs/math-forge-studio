    /*
     * Step 8.3: exterior angles and rotation for the polygon figures (triangle, quadrilateral, regular and irregular
     * polygons). Both are added after the figure is drawn, so each figure's own drawing and drag rules stay as they are.
     *
     * Rotation turns the drawing (shape, marks, handles) inside <g data-rot-frame> about the middle of the figure's
     * usual 280×185 box; a positive angle turns it counterclockwise. Labels are pulled out of the group, moved to where
     * the rotation takes them and redrawn upright; a label that would now overlap its side is pushed out until it
     * clears. Drags read the pointer in the group's own (unrotated) frame, so they work at any angle.
     *
     * Exterior angles: extModes[i] says which side is extended past vertex i: 'prev' extends the side from the
     * previous vertex, 'next' the side from the next vertex. extLabels[i] is its label. The regular polygon uses
     * nExt ('one' or 'all') and one label, nExtLabel.
     */
    const POLY_PIVOT = { x: 140, y: 92.5 };
    const POLY_EXT_LEN = 40;

    function polyRotate(p, deg, pivot = POLY_PIVOT) {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const dx = p.x - pivot.x, dy = p.y - pivot.y;
      return { x: pivot.x + dx * c + dy * s, y: pivot.y - dx * s + dy * c };
    }

    // The vertices of a polygon figure in drawing order, plus any other point that must stay in view
    function polygonFigureVertices(d) {
      const t = d.shapeType;
      if (t === 'triangle') {
        const p = d.triPts || getTrianglePresetCoords(d.preset || 'obtuse');
        return [p.A, p.B, p.C];
      }
      if (t === 'quadrilateral') return (d.quadPts || getQuadPresetCoords(d.quadPreset || 'parallelogram')).slice(0, 4);
      if (t === 'irregular') return (d.irrVertices || []).map(v => ({ x: v.x, y: v.y }));
      if (t === 'ngon') return ngonPoints(d).pts;
      return [];
    }

    function polygonVertexNames(d) {
      const t = d.shapeType;
      if (t === 'triangle') return [d.vA || 'A', d.vB || 'B', d.vC || 'C'];
      if (t === 'quadrilateral') return [d.qA, d.qB, d.qC, d.qD].map((v, i) => String(v || '').trim() || 'ABCD'[i]);
      if (t === 'irregular') return (d.irrVertices || []).map((v, i) => String(v.label || '').trim() || String(i + 1));
      return [];
    }

    // [{ i, mode, label }] for every exterior angle the figure shows
    function polygonExteriorList(d, n) {
      if (d.shapeType === 'ngon') {
        if (d.nExt === 'all') return Array.from({ length: n }, (_, i) => ({ i, mode: 'prev', label: d.nExtLabel || '' }));
        if (d.nExt === 'one') return [{ i: Math.floor(n / 2) + 1, mode: 'prev', label: d.nExtLabel || '' }];
        return [];
      }
      const modes = Array.isArray(d.extModes) ? d.extModes : [];
      const labels = Array.isArray(d.extLabels) ? d.extLabels : [];
      const out = [];
      for (let i = 0; i < n; i++) if (modes[i] === 'prev' || modes[i] === 'next') out.push({ i, mode: modes[i], label: labels[i] || '' });
      return out;
    }

    // Does segment pq cross (or lie in) the box? Slab clipping (Build 18f)
    function segmentHitsBox(p, q, b) {
      let t0 = 0, t1 = 1;
      const dx = q.x - p.x, dy = q.y - p.y;
      const edges = [[-dx, p.x - b.x0], [dx, b.x1 - p.x], [-dy, p.y - b.y0], [dy, b.y1 - p.y]];
      for (const [pp, qq] of edges) {
        if (pp === 0) { if (qq < 0) return false; continue; }
        const t = qq / pp;
        if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return true;
    }

    function polygonTextBox(text, size) {
      const plain = String(text).replace(/<[^>]*>/g, '').replace(/&[#a-z0-9]+;/gi, 'x');
      return { w: Math.max(4, plain.length * size * 0.52), h: size * 0.75 };
    }

    function finishPolygonFigure(svg, d, probId) {
      const verts = polygonFigureVertices(d);
      const n = verts.length;
      if (n < 3 || !svg) return svg;
      const rot = (((Number(d.figRotate) || 0) % 360) + 360) % 360;
      const exts = polygonExteriorList(d, n);
      // Feedback 2026-12-18: a ↻ knob for turning the figure by dragging, shown while its settings are open
      const figRef = probId ? findFigure(probId) : null;
      const showKnob = !!(figRef && figRef.fig.open);
      if (!rot && !exts.length && !showKnob) return svg;
      const font = 'font-family="STIX Two Text, Georgia, serif"';
      const unit = (p, q) => { const L = Math.hypot(q.x - p.x, q.y - p.y) || 1; return { x: (q.x - p.x) / L, y: (q.y - p.y) / L }; };

      // Exterior angles, drawn in the figure's own frame just above its fill
      const segs = verts.map((v, i) => [v, verts[(i + 1) % n]]);
      const keepInView = verts.slice();
      let extSVG = '';
      exts.forEach(({ i, mode, label }) => {
        const V = verts[i];
        const P = verts[(i + (mode === 'prev' ? n - 1 : 1)) % n];
        const Q = verts[(i + (mode === 'prev' ? 1 : n - 1)) % n];
        const e = unit(P, V), o = unit(V, Q);
        const end = { x: V.x + e.x * POLY_EXT_LEN, y: V.y + e.y * POLY_EXT_LEN };
        segs.push([V, end]);
        keepInView.push(end);
        const r = 13, cross = e.x * o.y - e.y * o.x;
        extSVG += `<line x1="${V.x.toFixed(1)}" y1="${V.y.toFixed(1)}" x2="${end.x.toFixed(1)}" y2="${end.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.6"/>`;
        extSVG += `<path d="M ${(V.x + e.x * r).toFixed(1)} ${(V.y + e.y * r).toFixed(1)} A ${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${(V.x + o.x * r).toFixed(1)} ${(V.y + o.y * r).toFixed(1)}" fill="none" stroke="#334155" stroke-width="1.2"/>`;
        const text = String(label || '').trim();
        if (text) {
          let bx = e.x + o.x, by = e.y + o.y, bl = Math.hypot(bx, by);
          if (bl < 0.05) { bx = -e.y; by = e.x; bl = 1; }
          const half = Math.acos(Math.max(-1, Math.min(1, e.x * o.x + e.y * o.y))) / 2;
          const dist = Math.max(22, Math.min(48, (text.length * 3 + 4) / Math.max(Math.sin(half), 0.2)));
          const lx = V.x + (bx / bl) * dist, ly = V.y + (by / bl) * dist;
          extSVG += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" ${font} font-size="11.5" fill="#1e293b">${escapeXML(text)}</text>`;
        }
      });
      if (extSVG) svg = svg.replace(/(<polygon\b[^>]*\/>)/, `$1${extSVG}`);
      if (d.shapeType === 'triangle' && d.showAltitude) {
        const [A, B, C] = verts;
        const dx = C.x - A.x, dy = C.y - A.y, t = ((B.x - A.x) * dx + (B.y - A.y) * dy) / ((dx * dx + dy * dy) || 1);
        keepInView.push({ x: A.x + t * dx, y: A.y + t * dy });
      }

      return turnFigureSVG(svg, d, probId, { rot, segs, keepInView, frame: [0, 0, 280, 185], showKnob });
    }

    /*
     * Build 18f: the turning, upright relabeling, box fitting and ↻ knob, shared by the polygons and (through
     * finishRotatableFigure) the Lines & Angles and Similarity figures. frame is the figure's own viewBox; it turns
     * about the middle of it. segs are the drawn sides, used to push a turned label off the side it would now cover.
     */
    function turnFigureSVG(svg, d, probId, { rot, segs, keepInView, frame, showKnob, uprightKeepsFrame }) {
      const [fx, fy, fw, fh] = frame;
      const pivot = { x: fx + fw / 2, y: fy + fh / 2 };
      const open = svg.indexOf('>', svg.indexOf('<svg')) + 1;
      const close = svg.lastIndexOf('</svg>');
      let inner = svg.slice(open, close);
      const boxes = [];   // label boxes (upright, final position) to keep in view
      if (rot) {
        // Pull every label out of the rotated group and redraw it upright where the rotation takes it
        const texts = [];
        inner = inner.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/g, (m, attrs, body) => { texts.push({ attrs, body }); return ''; });
        const rotDir = (v) => { const p = polyRotate({ x: pivot.x + v.x, y: pivot.y + v.y }, rot, pivot); return { x: p.x - pivot.x, y: p.y - pivot.y }; };
        const nearest = (c) => {
          let best = null;
          segs.forEach(([p, q]) => {
            const vx = q.x - p.x, vy = q.y - p.y, L2 = vx * vx + vy * vy || 1;
            const t = Math.max(0, Math.min(1, ((c.x - p.x) * vx + (c.y - p.y) * vy) / L2));
            const pt = { x: p.x + vx * t, y: p.y + vy * t };
            const dd = Math.hypot(c.x - pt.x, c.y - pt.y);
            if (!best || dd < best.dd) best = { pt, dd };
          });
          return best;
        };
        const placed = texts.map(({ attrs, body }) => {
          const num = (k, def) => { const m = attrs.match(new RegExp(`\\b${k}="([-\\d.]+)"`)); return m ? Number(m[1]) : def; };
          const x = num('x', 0), y = num('y', 0), size = num('font-size', 13);
          const am = attrs.match(/text-anchor="(\w+)"/);
          const anchor = am ? am[1] : 'start';
          const { w, h } = polygonTextBox(body, size);
          const c0 = { x: x + (anchor === 'start' ? w / 2 : anchor === 'end' ? -w / 2 : 0), y: y - size * 0.33 };
          let c = polyRotate(c0, rot, pivot);
          const nb = nearest(c0);
          if (nb && nb.dd > 0.5) {
            const nv = { x: (c0.x - nb.pt.x) / nb.dd, y: (c0.y - nb.pt.y) / nb.dd };
            const nr = rotDir(nv);
            const e0 = Math.abs(nv.x) * w / 2 + Math.abs(nv.y) * h / 2;
            const e1 = Math.abs(nr.x) * w / 2 + Math.abs(nr.y) * h / 2;
            if (e1 > e0) c = { x: c.x + nr.x * (e1 - e0), y: c.y + nr.y * (e1 - e0) };
          }
          const rest = attrs.replace(/\s(x|y|text-anchor)="[^"]*"/g, '');
          return { c, c0, w, h, size, rest, body };
        });
        // Build 18f: a turned label that now sits on a line (and did not before) or on another label moves the
        // shortest distance to a clear spot, trying 16 directions at growing distances.
        const rsegs = segs.map(([p, q]) => [polyRotate(p, rot, pivot), polyRotate(q, rot, pivot)]);
        const boxOf = (c, w, h) => ({ x0: c.x - w / 2, x1: c.x + w / 2, y0: c.y - h / 2, y1: c.y + h / 2 });
        const hitsSeg = (b, list) => list.some(([p, q]) => segmentHitsBox(p, q, b));
        const done = [];
        placed.forEach(L => {
          const clearBefore = !hitsSeg(boxOf(L.c0, L.w * 0.75, L.h * 0.7), segs);   // widths are estimates, so judge "before" a little loosely
          const bad = (c) => {
            const b = boxOf(c, L.w + 2, L.h + 2);
            if (clearBefore && hitsSeg(b, rsegs)) return true;
            return done.some(o => b.x0 < o.c.x + o.w / 2 && b.x1 > o.c.x - o.w / 2 && b.y0 < o.c.y + o.h / 2 && b.y1 > o.c.y - o.h / 2);
          };
          if (bad(L.c)) {
            const out = Math.atan2(L.c.y - pivot.y, L.c.x - pivot.x);
            search: for (let r = 2; r <= 40; r += 2) {
              for (let k = 0; k < 16; k++) {
                const a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
                const c = { x: L.c.x + r * Math.cos(a), y: L.c.y + r * Math.sin(a) };
                if (!bad(c)) { L.c = c; break search; }
              }
            }
          }
          done.push(L);
        });
        const redrawn = placed.map(({ c, w, h, size, rest, body }) => {
          boxes.push({ x0: c.x - w / 2, x1: c.x + w / 2, y0: c.y - h / 2, y1: c.y + h / 2 });
          return `<text x="${c.x.toFixed(1)}" y="${(c.y + size * 0.33).toFixed(1)}" text-anchor="middle" pointer-events="none"${rest}>${body}</text>`;
        }).join('');
        inner = `<g data-rot-frame="1" transform="rotate(${-rot} ${pivot.x} ${pivot.y})">${inner}</g>${redrawn}`;
      }

      // The box grows to fit the turned figure and any extension; it holds still while a handle is being dragged
      const dragging = activeSVGDrag && activeSVGDrag.figId === probId;
      let vb = dragging && Array.isArray(d.polyVB) ? d.polyVB : null;
      if (!vb && !rot && uprightKeepsFrame) vb = frame.slice();   // not turned: exactly the figure's usual box
      if (!vb) {
        const pts = keepInView.map(p => (rot ? polyRotate(p, rot, pivot) : p));
        let x0 = Math.min(...pts.map(p => p.x)) - 24, x1 = Math.max(...pts.map(p => p.x)) + 24;
        let y0 = Math.min(...pts.map(p => p.y)) - 22, y1 = Math.max(...pts.map(p => p.y)) + 22;
        boxes.forEach(b => { x0 = Math.min(x0, b.x0 - 4); x1 = Math.max(x1, b.x1 + 4); y0 = Math.min(y0, b.y0 - 4); y1 = Math.max(y1, b.y1 + 4); });
        if (!rot) { x0 = Math.min(x0, fx); y0 = Math.min(y0, fy); x1 = Math.max(x1, fx + fw); y1 = Math.max(y1, fy + fh); }
        if (x1 - x0 < fw) { const g = (fw - (x1 - x0)) / 2; x0 -= g; x1 += g; }
        if (y1 - y0 < fh) { const g = (fh - (y1 - y0)) / 2; y0 -= g; y1 += g; }
        vb = [x0, y0, x1 - x0, y1 - y0].map(v => Math.round(v * 10) / 10);
        if (probId) d.polyVB = vb;
      }
      if (showKnob) {
        const kx = vb[0] + vb[2] - 15, ky = vb[1] + 15;
        inner += `<g class="no-print rot-knob" style="cursor:grab" onmousedown="startRotateDrag(event, '${probId}')" ontouchstart="startRotateDrag(event, '${probId}')"><title>Drag to rotate (${rot}°)</title><circle cx="${kx}" cy="${ky}" r="11" fill="#eef2ff" stroke="#4f46e5" stroke-width="1.4"/><path d="M ${kx + 5.5} ${ky - 1.5} A 5.8 5.8 0 1 1 ${kx + 1.5} ${ky - 5.6}" fill="none" stroke="#4f46e5" stroke-width="1.6" stroke-linecap="round"/><path d="M ${kx + 0.2} ${ky - 8.6} L ${kx + 3.6} ${ky - 5.4} L ${kx - 0.4} ${ky - 3.4} Z" fill="#4f46e5"/></g>`;
      }
      const head = svg.slice(0, open)
        .replace(/viewBox="[^"]*"/, `viewBox="${vb.join(' ')}" data-frame="${fw}x${fh}" data-pivot="${pivot.x} ${pivot.y}"`)
        .replace(/\bwidth="[\d.]+"/, `width="${vb[2]}"`)
        .replace(/\bheight="[\d.]+"/, `height="${vb[3]}"`);
      return head + inner + '</svg>';
    }

    // Build 18f: rotation for figures that are not polygons. The sides and the points to keep in view are read from
    // the drawing itself (lines, polygons, paths, circles), so each figure's own drawing code stays as it is.
    const ROTATABLE_TYPES = ['segaddition', 'transversal', 'angleaddition', 'linesrays', 'simcong'];
    function finishRotatableFigure(svg, d, probId) {
      if (!svg || !ROTATABLE_TYPES.includes(d.shapeType)) return svg;
      const rot = (((Number(d.figRotate) || 0) % 360) + 360) % 360;
      const figRef = probId ? findFigure(probId) : null;
      const showKnob = !!(figRef && figRef.fig.open);
      if (!rot && !showKnob) return svg;
      const vbm = svg.slice(0, svg.indexOf('>', svg.indexOf('<svg')) + 1).match(/viewBox="([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)"/);
      if (!vbm) return svg;
      const frame = vbm.slice(1, 5).map(Number);
      const body = svg.replace(/<defs>[\s\S]*?<\/defs>/g, '').replace(/<text\b[\s\S]*?<\/text>/g, '');
      const segs = [], pts = [];
      const attr = (tag, k) => { const m = tag.match(new RegExp(`\\s${k}="([-\\d.]+)"`)); return m ? Number(m[1]) : null; };
      (body.match(/<line\b[^>]*>/g) || []).forEach(tag => {
        const p = { x: attr(tag, 'x1'), y: attr(tag, 'y1') }, q = { x: attr(tag, 'x2'), y: attr(tag, 'y2') };
        if ([p.x, p.y, q.x, q.y].every(Number.isFinite)) { segs.push([p, q]); pts.push(p, q); }
      });
      (body.match(/<(?:polygon|polyline)\b[^>]*>/g) || []).forEach(tag => {
        const m = tag.match(/\spoints="([^"]*)"/);
        if (!m) return;
        const nums = m[1].trim().split(/[\s,]+/).map(Number);
        const vs = [];
        for (let i = 0; i + 1 < nums.length; i += 2) if (Number.isFinite(nums[i]) && Number.isFinite(nums[i + 1])) vs.push({ x: nums[i], y: nums[i + 1] });
        vs.forEach((v, i) => { pts.push(v); if (i) segs.push([vs[i - 1], v]); });
        if (/^<polygon/.test(tag) && vs.length > 2) segs.push([vs[vs.length - 1], vs[0]]);
      });
      (body.match(/<path\b[^>]*>/g) || []).forEach(tag => {
        const m = tag.match(/\sd="([^"]*)"/);
        if (!m) return;
        (m[1].match(/[ML]\s*-?[\d.]+[\s,]+-?[\d.]+/g) || []).forEach(c => { const n = c.slice(1).trim().split(/[\s,]+/).map(Number); pts.push({ x: n[0], y: n[1] }); });
      });
      (body.match(/<circle\b[^>]*>/g) || []).forEach(tag => {
        const cx = attr(tag, 'cx'), cy = attr(tag, 'cy');
        if (Number.isFinite(cx) && Number.isFinite(cy)) pts.push({ x: cx, y: cy });
      });
      if (!pts.length) return svg;
      return turnFigureSVG(svg, d, probId, { rot, segs, keepInView: pts, frame, showKnob, uprightKeepsFrame: true });
    }

    // The Rotate row of a figure's settings (Build 18f: the slider is gone; drag the ↻ knob on the figure instead)
    function rotateControlsHTML(id, d) {
      const rot = Number(d.figRotate) || 0;
      return `
          <div class="flex flex-wrap items-center gap-2 text-[11px]">
            <span class="text-[10px] font-semibold text-slate-500">Rotate</span>
            <input type="number" min="0" max="359" step="5" value="${rot}" aria-label="Rotate (degrees)" onchange="updateDiagramProp('${id}', 'figRotate', ((Math.round(Number(this.value) || 0) % 360) + 360) % 360, true)" class="w-14 bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]"/><span>°</span>
            <button type="button" onclick="updateDiagramProp('${id}', 'figRotate', ((${rot} + 90) % 360), true)" class="px-1.5 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer">+90°</button>
            <button type="button" onclick="updateDiagramProp('${id}', 'figRotate', 0, true)" ${rot ? '' : 'disabled'} class="px-1.5 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-100 cursor-pointer disabled:opacity-40 disabled:cursor-default">Reset</button>
            <span class="text-[10px] text-slate-400">counterclockwise; or drag ↻ on the figure</span>
          </div>`;
    }

    // Editor block shared by the four polygon figures: rotation and exterior angles
    function polygonExtrasControlsHTML(id, d) {
      const rot = Number(d.figRotate) || 0;
      const n = polygonFigureVertices(d).length;
      let ext = '';
      if (d.shapeType === 'ngon') {
        ext = `
          <div class="flex flex-wrap items-end gap-2">
            <div><label class="block text-[10px] font-semibold text-slate-500">Exterior angles</label>
              <select onchange="updateDiagramProp('${id}', 'nExt', this.value, true)" class="bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="" ${!d.nExt ? 'selected' : ''}>None</option>
                <option value="one" ${d.nExt === 'one' ? 'selected' : ''}>At one vertex</option>
                <option value="all" ${d.nExt === 'all' ? 'selected' : ''}>At every vertex</option>
              </select></div>
            ${d.nExt ? `<div><label class="block text-[10px] font-semibold text-slate-500">Label</label><input data-diag-input="true" value="${escapeXML(d.nExtLabel || '')}" placeholder="e.g. x°" oninput="handleDiagramInput('${id}', 'nExtLabel', this)" class="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>` : ''}
          </div>`;
      } else {
        const names = polygonVertexNames(d);
        const modes = Array.isArray(d.extModes) ? d.extModes : [];
        const labels = Array.isArray(d.extLabels) ? d.extLabels : [];
        ext = `
          <div class="text-[10px] font-semibold text-slate-500 mb-0.5">Exterior angles <span class="font-normal text-slate-400">extend a side past a vertex</span>
            <button type="button" onclick="setAllExteriorAngles('${id}', 'prev')" class="ml-2 text-indigo-700 hover:underline cursor-pointer">All, going around</button>
            <button type="button" onclick="setAllExteriorAngles('${id}', '')" class="ml-1 text-indigo-700 hover:underline cursor-pointer">None</button></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
            ${names.map((v, i) => {
              const P = names[(i + n - 1) % n], Q = names[(i + 1) % n];
              const m = modes[i] || '';
              return `<div class="flex items-center gap-1 text-[11px]"><span class="w-7 font-bold text-slate-600 truncate">${escapeXML(v)}</span>
                <select onchange="updateDiagramListItem('${id}', 'extModes', ${i}, this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                  <option value="" ${!m ? 'selected' : ''}>none</option>
                  <option value="prev" ${m === 'prev' ? 'selected' : ''}>extend ${escapeXML(P + v)}</option>
                  <option value="next" ${m === 'next' ? 'selected' : ''}>extend ${escapeXML(Q + v)}</option>
                </select>
                <input data-diag-input="true" value="${escapeXML(labels[i] || '')}" placeholder="label" oninput="updateDiagramListItem('${id}', 'extLabels', ${i}, this.value)" class="w-20 bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]"/></div>`;
            }).join('')}
          </div>`;
      }
      return `
        <div class="mt-2 pt-2 border-t border-slate-200 space-y-2">
          ${rotateControlsHTML(id, d)}
          ${ext}
        </div>`;
    }
