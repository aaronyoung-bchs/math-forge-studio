    // Side label just outside side PQ (away from the third vertex R). When a dashed altitude runs along the
    // outside of that side, the label goes just inside instead so the two don't overlap (Step 2.4).
    function triangleSideLabel(P, Q, R, text, inside) {
      if (!text) return '';
      const mx = (P.x + Q.x) / 2, my = (P.y + Q.y) / 2;
      let nx = -(Q.y - P.y), ny = Q.x - P.x;
      const len = Math.hypot(nx, ny) || 1;
      nx /= len; ny /= len;
      if (nx * (R.x - mx) + ny * (R.y - my) > 0) { nx = -nx; ny = -ny; }   // point away from R
      if (inside) { nx = -nx; ny = -ny; }
      const off = 9, size = 13;
      const anchor = nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle';
      const x = clampLabelX(mx + nx * off, anchor, text, size);
      const y = clampLabelY(my + ny * off + (anchor === 'middle' ? (ny > 0 ? 8 : -1) : 4), size);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-family="STIX Two Text, Georgia, serif" font-size="${size}" fill="#0f172a">${escapeXML(text)}</text>`;
    }

    function generateTriangleSVG(d, probId) {
      const pts = d.triPts || getTrianglePresetCoords(d.preset || 'obtuse');
      const { A, B, C } = pts;

      let extraSVG = '';
      let altitudeOutside = '';   // 'A' or 'C': the dashed altitude runs outside the triangle next to that vertex

      // Right-angle box at A
      if (d.rightAngle) {
        const uAB = { x: B.x - A.x, y: B.y - A.y };
        const lenAB = Math.hypot(uAB.x, uAB.y) || 1;
        const uAC = { x: C.x - A.x, y: C.y - A.y };
        const lenAC = Math.hypot(uAC.x, uAC.y) || 1;
        const s = 12;
        const p1 = { x: A.x + (uAB.x / lenAB) * s, y: A.y + (uAB.y / lenAB) * s };
        const p3 = { x: A.x + (uAC.x / lenAC) * s, y: A.y + (uAC.y / lenAC) * s };
        const p2 = { x: p1.x + (uAC.x / lenAC) * s, y: p1.y + (uAC.y / lenAC) * s };
        extraSVG += `<polyline points="${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
      }

      // Altitude from B perpendicular to base line AC (including external altitude extension for obtuse triangles)
      if (d.showAltitude) {
        const dx = C.x - A.x;
        const dy = C.y - A.y;
        const lenSq = dx * dx + dy * dy || 1;
        const t = ((B.x - A.x) * dx + (B.y - A.y) * dy) / lenSq;
        const foot = { x: A.x + t * dx, y: A.y + t * dy };
        altitudeOutside = t < 0 ? 'A' : t > 1 ? 'C' : '';

        if (t < 0) {
          extraSVG += `<line x1="${foot.x.toFixed(1)}" y1="${foot.y.toFixed(1)}" x2="${A.x}" y2="${A.y}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,3"/>`;
        } else if (t > 1) {
          extraSVG += `<line x1="${C.x}" y1="${C.y}" x2="${foot.x.toFixed(1)}" y2="${foot.y.toFixed(1)}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3,3"/>`;
        }

        extraSVG += `<line x1="${B.x}" y1="${B.y}" x2="${foot.x.toFixed(1)}" y2="${foot.y.toFixed(1)}" stroke="#475569" stroke-width="1.4" stroke-dasharray="4,3"/>`;
        const boxDir = foot.x < C.x ? 1 : -1;
        extraSVG += `<polyline points="${foot.x.toFixed(1)},${(foot.y - 9).toFixed(1)} ${(foot.x + 9 * boxDir).toFixed(1)},${(foot.y - 9).toFixed(1)} ${(foot.x + 9 * boxDir).toFixed(1)},${foot.y.toFixed(1)}" fill="none" stroke="#475569" stroke-width="1.2"/>`;
        if (d.altLabel) {
          extraSVG += `<text x="${(foot.x + (t < 0 ? -8 : 7)).toFixed(1)}" y="${((B.y + foot.y) / 2 + 4).toFixed(1)}" text-anchor="${t < 0 ? 'end' : 'start'}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="12" fill="#334155">${escapeXML(d.altLabel)}</text>`;
        }
      }

      // Congruence tick marks
      if (d.tickAB) extraSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.5);
      if (d.tickBC) extraSVG += getTickSVG(B.x, B.y, C.x, C.y, 1, 0.5);
      if (d.tickAC) extraSVG += getTickSVG(A.x, A.y, C.x, C.y, 2, 0.5);

      const handles = probId ? ['A', 'B', 'C'].map(k => `
        <circle cx="${pts[k].x}" cy="${pts[k].y}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${k}')" ontouchstart="startSVGDrag(event, '${probId}', '${k}')"/>
      `).join('') : '';

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
          ${extraSVG}

          <!-- Vertex Labels -->
          <text x="${A.x - 8}" y="${A.y + 15}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.vA || 'A')}</text>
          <text x="${B.x}" y="${B.y - 9}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.vB || 'B')}</text>
          <text x="${C.x + 8}" y="${C.y + 15}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.vC || 'C')}</text>

          <!-- Side Labels -->
          ${triangleSideLabel(A, B, C, d.sideAB, altitudeOutside === 'A')}
          ${triangleSideLabel(B, C, A, d.sideBC, altitudeOutside === 'C')}
          ${triangleSideLabel(A, C, B, d.sideAC, false)}

          <!-- Interior Angle Labels -->
          ${d.angA ? `<text x="${A.x + 15}" y="${A.y - 7}" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#1e293b">${escapeXML(d.angA)}</text>` : ''}
          ${d.angB ? `<text x="${B.x}" y="${B.y + 24}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#1e293b">${escapeXML(d.angB)}</text>` : ''}
          ${d.angC ? `<text x="${C.x - 16}" y="${C.y - 7}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#1e293b">${escapeXML(d.angC)}</text>` : ''}

          ${handles}
        </svg>
      `;
    }

