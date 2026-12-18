    /*
     * Step 8.1: unit circle. Axes, a terminal ray at ucAngle degrees (draggable, snapping to the 16 special angles by
     * default), an angle arc, a dashed reference triangle, and labels for the angle and the point (x, y). The angle and
     * point labels can be shown, blanked for students (red on the key), or left off. Angles past 360° or negative
     * angles draw a spiral arc so the rotation shows.
     */
    const UC = { cx: 160, cy: 118, r: 80 };
    const UC_SPECIAL = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

    // "150", "150°", "2π/3", "-pi/4", "5π/6 rad", "2.5 rad" → degrees (NaN if unreadable)
    function parseUnitCircleAngle(raw) {
      let t = String(raw || '').trim().replace(/−/g, '-').replace(/°|deg(rees)?/gi, '').trim();
      if (!t) return NaN;
      const isRad = /π|pi|rad/i.test(t);
      t = t.replace(/rad(ians)?/gi, '').trim();
      const v = evalConstant(t);
      if (!Number.isFinite(v)) return NaN;
      return isRad ? Number(((v * 180) / Math.PI).toFixed(6)) : v;
    }

    // Degrees as a radian label: 150 → 5π/6, 405 → 9π/4, 20 → 0.349
    function ucRadianText(deg) {
      for (const den of [1, 2, 3, 4, 6, 12]) {
        const k = (deg * den) / 180;
        if (Math.abs(k - Math.round(k)) < 1e-9) return formatPiMultiple(Math.round(k), den);
      }
      return String(Number(((deg * Math.PI) / 180).toFixed(3)));
    }

    // The angle in degrees, kept to ±3 turns like the editor box (a file could hold anything; a huge angle would draw millions of arc points)
    function ucDeg(d) {
      const v = Number(d.ucAngle);
      return Number.isFinite(v) ? Math.max(-1080, Math.min(1080, v)) : 0;
    }

    function ucAngleText(d) {
      if (String(d.ucAngleText || '').trim()) return String(d.ucAngleText).trim();
      const deg = ucDeg(d);
      return d.ucUnits === 'rad' ? ucRadianText(deg) : `${Number(deg.toFixed(2))}°`;
    }

    // Exact (x, y) for multiples of 30° and 45°, otherwise 3 decimal places
    function ucExact(v) {
      const table = [[0, '0'], [0.5, '1/2'], [Math.SQRT2 / 2, '√2/2'], [Math.sqrt(3) / 2, '√3/2'], [1, '1']];
      for (const [num, txt] of table) {
        if (Math.abs(Math.abs(v) - num) < 1e-9) return (v < 0 && num !== 0 ? '−' : '') + txt;
      }
      return String(Number(v.toFixed(3))).replace('-', '−');
    }
    function ucPointText(d) {
      if (String(d.ucPointText || '').trim()) return String(d.ucPointText).trim();
      const a = (ucDeg(d) * Math.PI) / 180;
      return `(${ucExact(Math.cos(a))}, ${ucExact(Math.sin(a))})`;
    }

    function generateUnitCircleSVG(d, probId) {
      const { cx, cy, r } = UC;
      const font = 'font-family="STIX Two Text, Georgia, serif"';
      const deg = ucDeg(d);
      const a = (deg * Math.PI) / 180;
      const P = { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
      const red = '#be123c';
      let svg = '';
      // Axes with arrows, and ±1 where they cross the circle
      const ext = r + 22;
      svg += `<line x1="${cx - ext}" y1="${cy}" x2="${cx + ext}" y2="${cy}" stroke="#0f172a" stroke-width="1.4" marker-end="url(#uc-arr-${probId || 'p'})"/>`;
      svg += `<line x1="${cx}" y1="${cy + ext}" x2="${cx}" y2="${cy - ext}" stroke="#0f172a" stroke-width="1.4" marker-end="url(#uc-arr-${probId || 'p'})"/>`;
      svg += `<text x="${cx + ext + 3}" y="${cy + 4}" ${font} font-style="italic" font-weight="bold" font-size="12" fill="#0f172a">x</text>`;
      svg += `<text x="${cx + 5}" y="${cy - ext - 2}" ${font} font-style="italic" font-weight="bold" font-size="12" fill="#0f172a">y</text>`;
      if (d.ucAxisNumbers !== false) {
        svg += `<text x="${cx + r + 3}" y="${cy + 12}" ${font} font-size="9.5" fill="#475569">1</text>`;
        svg += `<text x="${cx - r - 3}" y="${cy + 12}" text-anchor="end" ${font} font-size="9.5" fill="#475569">−1</text>`;
        svg += `<text x="${cx - 4}" y="${cy - r - 3}" text-anchor="end" ${font} font-size="9.5" fill="#475569">1</text>`;
        svg += `<text x="${cx - 4}" y="${cy + r + 11}" text-anchor="end" ${font} font-size="9.5" fill="#475569">−1</text>`;
      }
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="1.8"/>`;
      // Dashed reference triangle: from P straight to the x-axis, then along the axis back to the origin
      const footX = P.x;
      const onAxis = Math.abs(Math.sin(a)) < 1e-9 || Math.abs(Math.cos(a)) < 1e-9;
      if (d.ucRefTriangle !== false && !onAxis) {
        svg += `<line x1="${P.x.toFixed(2)}" y1="${P.y.toFixed(2)}" x2="${footX.toFixed(2)}" y2="${cy}" stroke="#475569" stroke-width="1.6" stroke-dasharray="4,3"/>`;
        svg += `<line x1="${cx}" y1="${cy + 0.01}" x2="${footX.toFixed(2)}" y2="${cy}" stroke="#475569" stroke-width="3" stroke-dasharray="4,3" stroke-opacity="0.75"/>`;
        // Right-angle box at the foot, on the origin's side and P's side
        const sx = P.x > cx ? -1 : 1, sy = P.y < cy ? -1 : 1, b = 6;
        svg += `<path d="M ${(footX + sx * b).toFixed(2)} ${cy} L ${(footX + sx * b).toFixed(2)} ${cy + sy * b} L ${footX.toFixed(2)} ${cy + sy * b}" fill="none" stroke="#475569" stroke-width="1"/>`;
        if (String(d.ucRefLabel || '').trim()) {
          // The reference angle sits at the origin, between the axis and the ray
          const ref = Math.atan2(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
          const mid = ref / 2, dx = Math.cos(a) >= 0 ? 1 : -1, dy = Math.sin(a) >= 0 ? 1 : -1;
          svg += `<text x="${(cx + dx * 36 * Math.cos(mid)).toFixed(1)}" y="${(cy - dy * 36 * Math.sin(mid) + 4).toFixed(1)}" text-anchor="middle" ${font} font-size="10.5" fill="#475569">${escapeXML(d.ucRefLabel)}</text>`;
        }
      }
      // Angle arc from the positive x-axis to the ray; more than one turn (or a big negative angle) spirals outward
      const turns = Math.abs(deg) / 360;
      if (Math.abs(deg) > 0.01) {
        const steps = Math.max(12, Math.ceil(Math.abs(deg) / 4));
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const t = (deg * i) / steps;
          const rr = 15 + (turns > 1 ? 6 * (Math.abs(t) / 360) : 0);
          const ta = (t * Math.PI) / 180;
          pts.push([cx + rr * Math.cos(ta), cy - rr * Math.sin(ta)]);
        }
        svg += `<polyline points="${pts.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="#0f172a" stroke-width="1.2" marker-end="url(#uc-arr-${probId || 'p'})"/>`;
      }
      // Terminal ray and point P
      svg += `<line x1="${cx}" y1="${cy}" x2="${P.x.toFixed(2)}" y2="${P.y.toFixed(2)}" stroke="#4f46e5" stroke-width="2.2"/>`;
      svg += `<circle cx="${P.x.toFixed(2)}" cy="${P.y.toFixed(2)}" r="3.6" fill="#4f46e5"/>`;

      // A label, a write-on blank (students) or red text (key), or nothing
      const labelAt = (mode, text, x, y, anchor, slots) => {
        if (mode === 'none') return '';
        if (mode === 'blank' && !showAnswerKey) {
          const wSlot = 22, W = slots === 2 ? 2 * wSlot + 22 : wSlot + 4;
          const x0 = anchor === 'start' ? x : anchor === 'end' ? x - W : x - W / 2;
          if (slots === 2) {
            return `<text x="${x0}" y="${y}" ${font} font-size="12" fill="#0f172a">(</text>` +
              `<line x1="${x0 + 6}" y1="${y + 2}" x2="${x0 + 6 + wSlot}" y2="${y + 2}" stroke="#0f172a" stroke-width="1"/>` +
              `<text x="${x0 + 8 + wSlot}" y="${y}" ${font} font-size="12" fill="#0f172a">,</text>` +
              `<line x1="${x0 + 14 + wSlot}" y1="${y + 2}" x2="${x0 + 14 + 2 * wSlot}" y2="${y + 2}" stroke="#0f172a" stroke-width="1"/>` +
              `<text x="${x0 + 16 + 2 * wSlot}" y="${y}" ${font} font-size="12" fill="#0f172a">)</text>`;
          }
          return `<line x1="${x0}" y1="${y + 2}" x2="${x0 + W}" y2="${y + 2}" stroke="#0f172a" stroke-width="1"/>`;
        }
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" ${font} font-size="12" fill="${mode === 'blank' ? red : '#0f172a'}">${escapeXML(text)}</text>`;
      };
      // The point's label sits outward from P
      const c = Math.cos(a), s = Math.sin(a);
      let pAnchor = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle';
      let px = P.x + 9 * c, py = P.y - 11 * s + (s < -0.25 ? 9 : s > 0.25 ? -1 : 4);
      // On an axis the label would sit on the axis line or its arrow, so it moves diagonally off it
      if (Math.abs(s) < 0.02) { pAnchor = c > 0 ? 'start' : 'end'; px = P.x + (c > 0 ? 4 : -4); py = P.y - 7; }
      else if (Math.abs(c) < 0.02) { pAnchor = 'start'; px = P.x + 6; py = P.y + (s > 0 ? -5 : 14); }
      svg += labelAt(d.ucPointShow || 'show', ucPointText(d), px, py, pAnchor, 2);
      // The angle's label goes just outside the arc, halfway around it (for one turn or less)
      // Halfway around the arc, nudged off the axes; a small angle's label goes just past the ray (it won't fit inside)
      const sgn = deg >= 0 ? 1 : -1;
      let amDeg = Math.abs(deg) < 35 ? sgn * (Math.abs(deg) + 38) : Math.max(-360, Math.min(360, deg)) / 2;
      const offAxis = ((amDeg % 90) + 90) % 90;
      if (offAxis < 14) amDeg += sgn * (14 - offAxis) * (Math.abs(deg) >= 35 ? -1 : 1);
      else if (offAxis > 76) amDeg -= sgn * (offAxis - 76) * (Math.abs(deg) >= 35 ? -1 : 1);
      const am = (amDeg * Math.PI) / 180;
      const lr = 15 + (turns > 1 ? 6 * turns : 0) + 12;
      const ac = Math.cos(am);
      // Never centered: a centered label straddles the y-axis
      svg += labelAt(d.ucAngleShow || 'show', ucAngleText(d), cx + lr * ac + (ac >= 0 ? 1 : -1), cy - lr * Math.sin(am) + 4, ac >= 0 ? 'start' : 'end', 1);

      const handle = probId ? `<circle cx="${P.x.toFixed(1)}" cy="${P.y.toFixed(1)}" r="6.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'ucP')" ontouchstart="startSVGDrag(event, '${probId}', 'ucP')"/>` : '';
      return `
        <svg viewBox="0 0 320 236" width="320" height="236" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <defs><marker id="uc-arr-${probId || 'p'}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#0f172a"/></marker></defs>
          ${svg}
          ${handle}
        </svg>
      `;
    }

    /*
     * Step 8.2: three more circle pictures, each with its own points so switching modes doesn't scramble the others:
     * an inscribed quadrilateral (cqAng), a chord with its perpendicular bisector through the center (ccAng),
     * and two tangents from an outside point P (ctAng, ctDist as a multiple of the radius).
     */
    function circleExtraSVG(d, probId) {
      const r = 64, cy = 98;
      const cx = d.circlePreset === 'twotangents' ? 108 : 140;
      const font = 'font-family="STIX Two Text, Georgia, serif"';
      const at = (deg, rr = r) => ({ x: cx + rr * Math.cos((deg * Math.PI) / 180), y: cy + rr * Math.sin((deg * Math.PI) / 180) });
      const seg = (p, q, extra = '') => `<line x1="${p.x.toFixed(2)}" y1="${p.y.toFixed(2)}" x2="${q.x.toFixed(2)}" y2="${q.y.toFixed(2)}" stroke="#0f172a" stroke-width="1.8" ${extra}/>`;
      const letter = (p, text, away) => {
        if (!String(text || '').trim()) return '';
        const dx = p.x - away.x, dy = p.y - away.y, L = Math.hypot(dx, dy) || 1;
        return `<text x="${(p.x + (dx / L) * 13).toFixed(1)}" y="${(p.y + (dy / L) * 13 + 4).toFixed(1)}" text-anchor="middle" ${font} font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(text)}</text>`;
      };
      // A segment's label sits off its middle, on the side away from `away`
      // t slides the label along the segment (0.5 = middle) so it can clear a tick mark there
      const segLabel = (p, q, text, away, dist = 11, t = 0.5) => {
        if (!String(text || '').trim()) return '';
        const mx = p.x + (q.x - p.x) * t, my = p.y + (q.y - p.y) * t;
        let nx = -(q.y - p.y), ny = q.x - p.x;
        const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
        if ((mx - away.x) * nx + (my - away.y) * ny < 0) { nx = -nx; ny = -ny; }
        return `<text x="${(mx + nx * dist).toFixed(1)}" y="${(my + ny * dist + 4).toFixed(1)}" text-anchor="middle" ${font} font-size="12" fill="#1e293b">${escapeXML(text)}</text>`;
      };
      const tick = (p, q, n = 1) => {
        const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const ux = (q.x - p.x) / L, uy = (q.y - p.y) / L;
        let out = '';
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * 4;
          out += `<line x1="${(mx + ux * o - uy * 5).toFixed(2)}" y1="${(my + uy * o + ux * 5).toFixed(2)}" x2="${(mx + ux * o + uy * 5).toFixed(2)}" y2="${(my + uy * o - ux * 5).toFixed(2)}" stroke="#0f172a" stroke-width="1.3"/>`;
        }
        return out;
      };
      // Right-angle box at `v` between the directions toward p and q
      const box = (v, p, q, b = 7) => {
        const u = (t) => { const L = Math.hypot(t.x - v.x, t.y - v.y) || 1; return { x: (t.x - v.x) / L, y: (t.y - v.y) / L }; };
        const a = u(p), c = u(q);
        return `<path d="M ${(v.x + a.x * b).toFixed(2)} ${(v.y + a.y * b).toFixed(2)} L ${(v.x + (a.x + c.x) * b).toFixed(2)} ${(v.y + (a.y + c.y) * b).toFixed(2)} L ${(v.x + c.x * b).toFixed(2)} ${(v.y + c.y * b).toFixed(2)}" fill="none" stroke="#0f172a" stroke-width="1.1"/>`;
      };
      const handle = (key, p) => probId ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${key}')" ontouchstart="startSVGDrag(event, '${probId}', '${key}')"/>` : '';
      const O = { x: cx, y: cy };
      let body = '', handles = '';
      // An inscribed quadrilateral hides the center unless it's asked for (its angle labels sit where O would)
      const showCenter = d.circlePreset !== 'inscribedquad' || !!d.cqShowCenter;

      if (d.circlePreset === 'inscribedquad') {
        const angs = (Array.isArray(d.cqAng) && d.cqAng.length === 4 ? d.cqAng : [210, 290, 20, 130]).map(Number);
        const pts = angs.map(a => at(a));
        const names = Array.isArray(d.cqLabels) ? d.cqLabels : ['A', 'B', 'C', 'D'];
        const angLabels = Array.isArray(d.cqAngles) ? d.cqAngles : [];
        const gx = pts.reduce((s, p) => s + p.x, 0) / 4, gy = pts.reduce((s, p) => s + p.y, 0) / 4;
        body += `<polygon points="${pts.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round"/>`;
        pts.forEach((p, i) => {
          body += letter(p, names[i], O);
          const t = String(angLabels[i] || '').trim();
          if (t) {
            // Along the bisector of the corner, far enough in that the label clears both sides
            const unit = (q) => { const L = Math.hypot(q.x - p.x, q.y - p.y) || 1; return { x: (q.x - p.x) / L, y: (q.y - p.y) / L }; };
            const u1 = unit(pts[(i + 3) % 4]), u2 = unit(pts[(i + 1) % 4]);
            let dx = u1.x + u2.x, dy = u1.y + u2.y, L = Math.hypot(dx, dy);
            if (L < 0.05) { dx = gx - p.x; dy = gy - p.y; L = Math.hypot(dx, dy) || 1; }
            const halfAng = Math.acos(Math.max(-1, Math.min(1, u1.x * u2.x + u1.y * u2.y))) / 2;
            const dist = Math.max(15, Math.min(40, (t.length * 2.6 + 2) / Math.max(Math.sin(halfAng), 0.2)));
            dx /= L; dy /= L;
            body += `<text x="${(p.x + dx * dist).toFixed(1)}" y="${(p.y + dy * dist + 4).toFixed(1)}" text-anchor="middle" ${font} font-size="11.5" fill="#1e293b">${escapeXML(t)}</text>`;
          }
          handles += handle(`cq${i}`, p);
        });
      } else if (d.circlePreset === 'chord') {
        const angs = (Array.isArray(d.ccAng) && d.ccAng.length === 2 ? d.ccAng : [143, 37]).map(Number);
        const A = at(angs[0]), B = at(angs[1]);
        const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        let ux = M.x - cx, uy = M.y - cy, L = Math.hypot(ux, uy);
        if (L < 1) { ux = -(B.y - A.y); uy = B.x - A.x; L = Math.hypot(ux, uy) || 1; }   // a diameter: bisect it straight across
        ux /= L; uy /= L;
        const far = { x: cx - ux * r, y: cy - uy * r }, near = { x: cx + ux * r, y: cy + uy * r };
        body += seg(A, B);
        body += seg(far, near, 'stroke-width="1.5"');
        const isDiameter = Math.hypot(M.x - cx, M.y - cy) <= 4;
        if (!isDiameter) body += box(M, B, O);
        if (d.ccTicks !== false) body += tick(A, M) + tick(M, B);
        if (d.ccShowRadius !== false) body += seg(O, B, 'stroke-width="1.4" stroke-dasharray="4,3"') + segLabel(O, B, d.cRadius, A);
        body += segLabel(A, M, d.ccHalfLabel, O, 15);
        if (!isDiameter) body += segLabel(O, M, d.ccDistLabel, B, 9);
        const nm = Array.isArray(d.ccLabels) ? d.ccLabels : ['A', 'B', 'M'];
        body += letter(A, nm[0], O) + letter(B, nm[1], O);
        if (String(nm[2] || '').trim() && !isDiameter) body += `<text x="${(M.x + ux * 12 + (B.x - A.x) / (Math.hypot(B.x - A.x, B.y - A.y) || 1) * 12).toFixed(1)}" y="${(M.y + uy * 12 + 4).toFixed(1)}" text-anchor="middle" ${font} font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(nm[2])}</text>`;
        handles += handle('cc0', A) + handle('cc1', B);
      } else if (d.circlePreset === 'twotangents') {
        const ang = Math.max(-35, Math.min(35, Number(d.ctAng) || 0));
        const k = Math.max(1.3, Math.min(2.15, Number(d.ctDist) || 2));
        const Pp = at(ang, k * r);
        const phi = (Math.acos(1 / k) * 180) / Math.PI;
        const A = at(ang - phi), B = at(ang + phi);
        body += seg(Pp, A) + seg(Pp, B);
        if (d.ctRadii !== false) {
          body += seg(O, A, 'stroke-width="1.4"') + seg(O, B, 'stroke-width="1.4"');
          if (d.ctRight !== false) body += box(A, O, Pp) + box(B, O, Pp);
        }
        if (d.ctShowOP) body += seg(O, Pp, 'stroke-width="1.3" stroke-dasharray="4,3"') + segLabel(O, Pp, d.ctOPLabel, A, 9);
        if (d.ctTicks !== false) body += tick(Pp, A) + tick(Pp, B);
        body += segLabel(Pp, A, d.ctPALabel, O, 16) + segLabel(Pp, B, d.ctPBLabel, O, 16);
        if (d.ctRadii !== false) body += segLabel(O, A, d.cRadius, Pp, 9);
        const nm = Array.isArray(d.ctLabels) ? d.ctLabels : ['P', 'A', 'B'];
        body += letter(Pp, nm[0], O) + letter(A, nm[1], O) + letter(B, nm[2], O);
        handles += handle('ctP', Pp);
      }
      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
          ${body}
          ${showCenter ? `<circle cx="${cx}" cy="${cy}" r="3" fill="#0f172a"/>` : ''}
          ${showCenter && String(d.cCenter || '').trim() ? `<text x="${cx - 9}" y="${cy - 6}" text-anchor="end" ${font} font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.cCenter)}</text>` : ''}
          ${handles}
        </svg>
      `;
    }

    function generateCircleSVG(d, probId) {
      if (d.circlePreset === 'unit') return generateUnitCircleSVG(d, probId);
      if (['inscribedquad', 'chord', 'twotangents'].includes(d.circlePreset)) return circleExtraSVG(d, probId);
      const cx = 140, cy = 98, r = 64;
      const rad = (deg) => (deg * Math.PI) / 180;
      const a1 = rad(d.cAngA ?? 0);
      const a2 = rad(d.cAngB ?? -65);
      const a3 = rad(d.cAngC ?? 195);

      const pA = { x: cx + r * Math.cos(a1), y: cy + r * Math.sin(a1) };
      const pB = { x: cx + r * Math.cos(a2), y: cy + r * Math.sin(a2) };
      const pC = { x: cx + r * Math.cos(a3), y: cy + r * Math.sin(a3) };

      let detailSVG = '';
      if (d.circlePreset === 'central' || d.circlePreset === 'sector') {
        const sectorPath = `M ${cx} ${cy} L ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} A ${r} ${r} 0 0 0 ${pB.x.toFixed(1)} ${pB.y.toFixed(1)} Z`;
        detailSVG = `
          ${(d.circlePreset === 'sector' || d.cShaded) ? `<path d="${sectorPath}" fill="#6366f1" fill-opacity="0.16" stroke="none"/>` : ''}
          <line x1="${cx}" y1="${cy}" x2="${pA.x.toFixed(1)}" y2="${pA.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <line x1="${cx}" y1="${cy}" x2="${pB.x.toFixed(1)}" y2="${pB.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <text x="${(cx + pA.x) / 2}" y="${(cy + pA.y) / 2 + 15}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.cRadius)}</text>
          <text x="${cx + 22 * Math.cos((a1 + a2) / 2)}" y="${cy + 22 * Math.sin((a1 + a2) / 2) + 4}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(d.cAngle)}</text>
          <text x="${cx + (r + 16) * Math.cos((a1 + a2) / 2)}" y="${cy + (r + 16) * Math.sin((a1 + a2) / 2) + 4}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#4f46e5">${escapeXML(d.cArc)}</text>
        `;
      } else if (d.circlePreset === 'inscribed') {
        detailSVG = `
          <line x1="${pC.x.toFixed(1)}" y1="${pC.y.toFixed(1)}" x2="${pA.x.toFixed(1)}" y2="${pA.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <line x1="${pC.x.toFixed(1)}" y1="${pC.y.toFixed(1)}" x2="${pB.x.toFixed(1)}" y2="${pB.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <text x="${pC.x - 12}" y="${pC.y + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.cC || 'C')}</text>
          <text x="${pC.x + 24}" y="${pC.y + 2}" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(d.cAngle)}</text>
          <text x="${cx + (r + 16) * Math.cos((a1 + a2) / 2)}" y="${cy + (r + 16) * Math.sin((a1 + a2) / 2) + 4}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#4f46e5">${escapeXML(d.cArc)}</text>
        `;
      } else if (d.circlePreset === 'tangent') {
        const tx = -Math.sin(a1), ty = Math.cos(a1);
        const t1x = pA.x - tx * 65, t1y = pA.y - ty * 65;
        const t2x = pA.x + tx * 65, t2y = pA.y + ty * 65;
        detailSVG = `
          <line x1="${cx}" y1="${cy}" x2="${pA.x.toFixed(1)}" y2="${pA.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <line x1="${t1x.toFixed(1)}" y1="${t1y.toFixed(1)}" x2="${t2x.toFixed(1)}" y2="${t2y.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <text x="${(cx + pA.x) / 2}" y="${(cy + pA.y) / 2 - 6}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.cRadius)}</text>
        `;
      }

      const handle = (key, pt) => probId ? `
        <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${key}')" ontouchstart="startSVGDrag(event, '${probId}', '${key}')"/>
      ` : '';

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
          ${detailSVG}
          <circle cx="${cx}" cy="${cy}" r="3" fill="#0f172a"/>
          <text x="${cx - 10}" y="${cy + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.cCenter || 'O')}</text>
          <text x="${(cx + (r + 14) * Math.cos(a1)).toFixed(1)}" y="${(cy + (r + 14) * Math.sin(a1) + 4).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.cA || 'A')}</text>
          ${d.circlePreset !== 'tangent' ? `<text x="${(cx + (r + 14) * Math.cos(a2)).toFixed(1)}" y="${(cy + (r + 14) * Math.sin(a2) + 4).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.cB || 'B')}</text>` : ''}
          ${handle('cA', pA)}
          ${d.circlePreset !== 'tangent' ? handle('cB', pB) : ''}
          ${d.circlePreset === 'inscribed' ? handle('cC', pC) : ''}
        </svg>
      `;
    }

