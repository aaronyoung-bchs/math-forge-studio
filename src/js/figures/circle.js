    function generateCircleSVG(d, probId) {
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

