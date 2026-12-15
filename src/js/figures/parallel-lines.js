    function generateTransversalSVG(d, probId) {
      const plCount = Math.max(2, Math.min(4, d.plCount || 2));
      const trCount = Math.max(1, Math.min(3, d.trCount || 1));
      const yStart = plCount === 2 ? 62 : (plCount === 3 ? 46 : 36);
      const yStep = plCount === 2 ? 66 : (plCount === 3 ? 48 : 38);
      const ys = Array.from({ length: plCount }, (_, i) => yStart + i * yStep);

      const trConfigs = trCount === 1
        ? [{ x1: 98, y1: 18, x2: 182, y2: 168 }]
        : trCount === 2
          ? [{ x1: 72, y1: 18, x2: 146, y2: 168 }, { x1: 208, y1: 18, x2: 134, y2: 168 }]
          : [{ x1: 56, y1: 18, x2: 112, y2: 168 }, { x1: 122, y1: 18, x2: 164, y2: 168 }, { x1: 224, y1: 18, x2: 174, y2: 168 }];

      const linesSVG = ys.map((y, idx) => `
        <line x1="22" y1="${y}" x2="258" y2="${y}" stroke="#0f172a" stroke-width="1.8"/>
        <polyline points="28,${y - 4} 21,${y} 28,${y + 4}" fill="none" stroke="#0f172a" stroke-width="1.5"/>
        <polyline points="252,${y - 4} 259,${y} 252,${y + 4}" fill="none" stroke="#0f172a" stroke-width="1.5"/>
        ${d.plShowArrows ? getParallelArrowSVG(22, y, 258, y, 1, 0.14) : ''}
        <text x="266" y="${y + 4}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML((d.plLabels || [])[idx] || '')}</text>
      `).join('');

      let autoCounter = 1;
      const transSVG = trConfigs.map((tr, tIdx) => {
        const ixNodes = ys.map((y, pIdx) => {
          const tRatio = (y - tr.y1) / (tr.y2 - tr.y1);
          const ix = tr.x1 + tRatio * (tr.x2 - tr.x1);
          const key = `${pIdx}-${tIdx}`;
          const isSelected = d.plSelectedIx === key;
          const stored = (d.plAngles && d.plAngles[key]) || {};
          const aTL = d.plAutoNumber ? String(autoCounter++) : (stored.tl || '');
          const aTR = d.plAutoNumber ? String(autoCounter++) : (stored.tr || '');
          const aBR = d.plAutoNumber ? String(autoCounter++) : (stored.br || '');
          const aBL = d.plAutoNumber ? String(autoCounter++) : (stored.bl || '');

          return `
            ${aTL ? `<text x="${ix - 13}" y="${y - 6}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(aTL)}</text>` : ''}
            ${aTR ? `<text x="${ix + 11}" y="${y - 6}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(aTR)}</text>` : ''}
            ${aBR ? `<text x="${ix + 11}" y="${y + 14}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(aBR)}</text>` : ''}
            ${aBL ? `<text x="${ix - 13}" y="${y + 14}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${escapeXML(aBL)}</text>` : ''}
            ${probId ? `<circle cx="${ix}" cy="${y}" r="8" fill="${isSelected ? '#4f46e5' : '#94a3b8'}" fill-opacity="${isSelected ? '0.28' : '0.14'}" stroke="${isSelected ? '#4f46e5' : 'none'}" stroke-width="1.3" class="no-print cursor-pointer" onclick="selectParallelIntersection('${probId}', '${key}')"/>` : ''}
          `;
        }).join('');

        return `
          <line x1="${tr.x1}" y1="${tr.y1}" x2="${tr.x2}" y2="${tr.y2}" stroke="#0f172a" stroke-width="1.8"/>
          <text x="${tr.x1 - 4}" y="${tr.y1 - 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML((d.trLabels || [])[tIdx] || '')}</text>
          ${ixNodes}
        `;
      }).join('');

      return `
        <svg viewBox="0 0 285 185" width="285" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${linesSVG}
          ${transSVG}
        </svg>
      `;
    }

