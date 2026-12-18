    function generateIrregularPolygonSVG(d, probId) {
      const verts = d.irrVertices || [];
      if (verts.length < 3) return '';
      const cx = verts.reduce((s, v) => s + v.x, 0) / verts.length;
      const cy = verts.reduce((s, v) => s + v.y, 0) / verts.length;
      const polyStr = verts.map(v => `${v.x},${v.y}`).join(' ');

      const labelsSVG = verts.map((v, i) => {
        const next = verts[(i + 1) % verts.length];
        const outX = v.x - cx, outY = v.y - cy;
        const outLen = Math.hypot(outX, outY) || 1;
        const vx = v.x + (outX / outLen) * 14;
        const vy = v.y + (outY / outLen) * 14 + 4;
        const inX = v.x - (outX / outLen) * 18;
        const inY = v.y - (outY / outLen) * 18 + 4;
        const mx = (v.x + next.x) / 2;
        const my = (v.y + next.y) / 2;
        const sOutX = mx - cx, sOutY = my - cy;
        const sLen = Math.hypot(sOutX, sOutY) || 1;
        const sx = mx + (sOutX / sLen) * 13;
        const sy = my + (sOutY / sLen) * 13 + 4;

        const fitX = (x, text, size) => clampLabelX(x, 'middle', text, size).toFixed(1);
        const fitY = (y, size) => clampLabelY(y, size).toFixed(1);
        return `
          <text x="${fitX(vx, v.label, 13)}" y="${fitY(vy, 13)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(v.label)}</text>
          ${v.angle ? `<text x="${fitX(inX, v.angle, 11)}" y="${fitY(inY, 11)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#1e293b">${escapeXML(v.angle)}</text>` : ''}
          ${v.side ? `<text x="${fitX(sx, v.side, 12)}" y="${fitY(sy, 12)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#334155">${escapeXML(v.side)}</text>` : ''}
        `;
      }).join('');

      const handles = probId ? verts.map((v, i) => `
        <circle cx="${v.x}" cy="${v.y}" r="5.5" fill="#4f46e5" fill-opacity="0.2" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'irr${i}')" ontouchstart="startSVGDrag(event, '${probId}', 'irr${i}')"/>
      `).join('') : '';

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <polygon points="${polyStr}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
          ${labelsSVG}
          ${handles}
        </svg>
      `;
    }

