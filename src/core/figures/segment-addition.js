    // Even spacing for the chosen number of points (the default spot for a 4th point sat right next to the 3rd)
    function spreadSegmentPoints(d) {
      const count = d.saPointCount === 4 ? 4 : 3;
      const xs = (d.saXs || []).slice();
      for (let i = 0; i < count; i++) xs[i] = Math.round(42 + (i * 196) / (count - 1));
      d.saXs = xs;
    }

    function generateSegmentAdditionSVG(d, probId) {
      const count = d.saPointCount || 3;
      const xs = (d.saXs || [42, 132, 238, 250]).slice(0, count);
      const y = 62;
      const startX = xs[0], endX = xs[count - 1];
      const isLine = d.saLineMode === 'line';

      const lineSVG = isLine ? `
        <line x1="16" y1="${y}" x2="264" y2="${y}" stroke="#0f172a" stroke-width="2"/>
        <polyline points="23,${y - 4.5} 15,${y} 23,${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
        <polyline points="257,${y - 4.5} 265,${y} 257,${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
      ` : `<line x1="${startX}" y1="${y}" x2="${endX}" y2="${y}" stroke="#0f172a" stroke-width="2.2"/>`;

      const pointsSVG = xs.map((px, i) => `
        <circle cx="${px}" cy="${y}" r="4.2" fill="#0f172a"/>
        <text x="${px}" y="${y - 12}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="14" fill="#0f172a">${escapeXML((d.saPoints || [])[i] || '')}</text>
        ${probId ? `<circle cx="${px}" cy="${y}" r="7" fill="#4f46e5" fill-opacity="0.16" stroke="#4f46e5" stroke-width="1.3" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'sa${i}')" ontouchstart="startSVGDrag(event, '${probId}', 'sa${i}')"/>` : ''}
      `).join('');

      let subBracketsSVG = '';
      for (let i = 0; i < count - 1; i++) {
        const x1 = xs[i] + 3, x2 = xs[i + 1] - 3;
        const mid = (x1 + x2) / 2;
        const lbl = (d.saSubLabels || [])[i] || '';
        subBracketsSVG += `
          <path d="M ${x1} ${y + 12} L ${x1} ${y + 20} L ${x2} ${y + 20} L ${x2} ${y + 12}" fill="none" stroke="#475569" stroke-width="1.3"/>
          <text x="${mid}" y="${y + 35}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(lbl)}</text>
          ${d.saTicks ? getTickSVG(xs[i], y, xs[i + 1], y, 1, 0.5) : ''}
        `;
      }

      const totalBracketSVG = d.saShowTotal ? `
        <path d="M ${startX} ${y + 48} L ${startX} ${y + 58} L ${endX} ${y + 58} L ${endX} ${y + 48}" fill="none" stroke="#4f46e5" stroke-width="1.5"/>
        <text x="${(startX + endX) / 2}" y="${y + 74}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#312e81">${escapeXML(d.saTotalLabel || '')}</text>
      ` : '';

      return `
        <svg viewBox="0 0 280 165" width="280" height="165" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${lineSVG}
          ${pointsSVG}
          ${subBracketsSVG}
          ${totalBracketSVG}
        </svg>
      `;
    }

