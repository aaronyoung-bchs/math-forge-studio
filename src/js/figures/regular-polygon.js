    // Every regular polygon sits flat side down (Build 2026-12-16d). An odd-sided one has a point at the top and its
    // center sits a little lower, so the shape stays centered in the box. The drag handle uses the same center.
    function ngonCenterY(n) {
      return n % 2 ? 98 + Math.round(34 * (1 - Math.cos(Math.PI / n))) : 98;
    }

    // The corners, center and radius (shared with exterior angles and rotation, Step 8.3)
    function ngonPoints(d) {
      const n = Math.max(3, Math.min(20, parseInt(d.ngonSides, 10) || 6));
      // At the largest sizes the bottom side would push its label out of the box, so the drawing stops growing there
      const cx = 140, cy = ngonCenterY(n), r = Math.min(d.ngonR || 68, (166 - cy) / Math.cos(Math.PI / n));
      const startAngle = n % 2 ? -Math.PI / 2 : -Math.PI / 2 - Math.PI / n;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = startAngle + (2 * Math.PI * i) / n;
        pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
      }
      return { n, cx, cy, r, pts };
    }

    function generateNgonSVG(d, probId) {
      const { n, cx, cy, r, pts } = ngonPoints(d);
      const polyStr = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      // Apothem, radius and central angle all use the same side, so they line up the way textbooks draw them
      const iL = Math.floor(n / 2), iR = (iL + 1) % n;
      const vL = pts[iL], vR = pts[iR];
      const bottomMid = { x: (vL.x + vR.x) / 2, y: (vL.y + vR.y) / 2 };
      const centralDeg = (360 / n).toFixed(1).replace(/\.0$/, '');

      let extraSVG = '';
      if (d.nShowCentralAngle) {
        // Two radii to the ends of that side, an arc between them, and the label inside the angle
        const aL = Math.atan2(vL.y - cy, vL.x - cx), aR = Math.atan2(vR.y - cy, vR.x - cx);
        const rArc = Math.min(16, r * 0.3);
        let delta = aR - aL;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta <= -Math.PI) delta += 2 * Math.PI;
        const sweep = delta > 0 ? 1 : 0; // always the short way round, centered on the polygon's center
        const p1 = { x: cx + rArc * Math.cos(aL), y: cy + rArc * Math.sin(aL) };
        const p2 = { x: cx + rArc * Math.cos(aL + delta), y: cy + rArc * Math.sin(aL + delta) };
        const bis = Math.atan2(bottomMid.y - cy, bottomMid.x - cx);
        const lblR = rArc + 12;
        extraSVG += `
          <line x1="${cx}" y1="${cy}" x2="${vL.x.toFixed(1)}" y2="${vL.y.toFixed(1)}" stroke="#334155" stroke-width="1.3"/>
          <line x1="${cx}" y1="${cy}" x2="${vR.x.toFixed(1)}" y2="${vR.y.toFixed(1)}" stroke="#334155" stroke-width="1.3"/>
          <path d="M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${rArc.toFixed(1)} ${rArc.toFixed(1)} 0 0 ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}" fill="none" stroke="#334155" stroke-width="1.2"/>
          <text x="${(cx + lblR * Math.cos(bis) + 3).toFixed(1)}" y="${(cy + lblR * Math.sin(bis) + 4).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#334155">${escapeXML(d.nCentralLabel || (centralDeg + '°'))}</text>
        `;
      }
      if (d.nShowApothem) {
        const ay = cy + 0.72 * (bottomMid.y - cy), ax = cx + 0.72 * (bottomMid.x - cx);
        extraSVG += `
          <line x1="${cx}" y1="${cy}" x2="${bottomMid.x.toFixed(1)}" y2="${bottomMid.y.toFixed(1)}" stroke="#4f46e5" stroke-width="1.5" stroke-dasharray="4,3"/>
          <text x="${(ax + 5).toFixed(1)}" y="${(ay + 4).toFixed(1)}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="12" fill="#4f46e5">${escapeXML(d.nApothemLabel || 'a')}</text>
        `;
      }
      if (d.nShowRadius) {
        // Radius to the left end of that side; label sits just outside the line
        const mx = (cx + vL.x) / 2, my = (cy + vL.y) / 2;
        const nx = -(vL.y - cy), ny = vL.x - cx, nl = Math.hypot(nx, ny) || 1;
        const side = (nx / nl) * (bottomMid.x - cx) + (ny / nl) * (bottomMid.y - cy) > 0 ? -1 : 1; // away from the apothem
        extraSVG += `
          <line x1="${cx}" y1="${cy}" x2="${vL.x.toFixed(1)}" y2="${vL.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.5" stroke-dasharray="3,3"/>
          <text x="${(mx + side * (nx / nl) * 6).toFixed(1)}" y="${(my + side * (ny / nl) * 6 + 4).toFixed(1)}" text-anchor="${side * nx > 0 ? 'start' : 'end'}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="12" fill="#0f172a">${escapeXML(d.nRadiusLabel || 'r')}</text>
        `;
      }

      const handle = probId ? `
        <circle cx="${pts[0].x.toFixed(1)}" cy="${pts[0].y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'ngonR')" ontouchstart="startSVGDrag(event, '${probId}', 'ngonR')"/>
      ` : '';

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <polygon points="${polyStr}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
          ${extraSVG}
          <circle cx="${cx}" cy="${cy}" r="2.8" fill="#0f172a"/>
          <text x="${(bottomMid.x + 14 * Math.cos(Math.atan2(bottomMid.y - cy, bottomMid.x - cx))).toFixed(1)}" y="${clampLabelY(bottomMid.y + 14 * Math.sin(Math.atan2(bottomMid.y - cy, bottomMid.x - cx)) + 5, 13).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.nSideLabel)}</text>
          ${handle}
        </svg>
      `;
    }

