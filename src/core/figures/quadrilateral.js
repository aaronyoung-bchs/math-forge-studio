    function generateQuadrilateralSVG(d, probId) {
      const q = d.quadPts || getQuadPresetCoords(d.quadPreset || 'parallelogram');
      const [A, B, C, D] = q;
      const preset = d.quadPreset || 'parallelogram';

      const ix = (A.x + B.x + C.x + D.x) / 4;
      const iy = (A.y + B.y + C.y + D.y) / 4;

      let marksSVG = '';
      if (d.qParallel) {
        if (['parallelogram', 'rectangle', 'square', 'rhombus'].includes(preset)) {
          marksSVG += getParallelArrowSVG(A.x, A.y, B.x, B.y, 1, 0.64);
          marksSVG += getParallelArrowSVG(D.x, D.y, C.x, C.y, 1, 0.64);
          marksSVG += getParallelArrowSVG(D.x, D.y, A.x, A.y, 2, 0.64);
          marksSVG += getParallelArrowSVG(C.x, C.y, B.x, B.y, 2, 0.64);
        } else if (['trapezoid', 'right_trap', 'isosceles_trap'].includes(preset)) {
          marksSVG += getParallelArrowSVG(A.x, A.y, B.x, B.y, 1, 0.64);
          marksSVG += getParallelArrowSVG(D.x, D.y, C.x, C.y, 1, 0.64);
        }
      }

      if (d.qTicks) {
        if (preset === 'square' || preset === 'rhombus') {
          marksSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.36);
          marksSVG += getTickSVG(B.x, B.y, C.x, C.y, 1, 0.36);
          marksSVG += getTickSVG(C.x, C.y, D.x, D.y, 1, 0.36);
          marksSVG += getTickSVG(D.x, D.y, A.x, A.y, 1, 0.36);
        } else if (preset === 'parallelogram' || preset === 'rectangle') {
          marksSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.36);
          marksSVG += getTickSVG(D.x, D.y, C.x, C.y, 1, 0.36);
          marksSVG += getTickSVG(D.x, D.y, A.x, A.y, 2, 0.36);
          marksSVG += getTickSVG(C.x, C.y, B.x, B.y, 2, 0.36);
        } else if (preset === 'isosceles_trap') {
          marksSVG += getTickSVG(D.x, D.y, A.x, A.y, 1, 0.45);
          marksSVG += getTickSVG(C.x, C.y, B.x, B.y, 1, 0.45);
        } else if (preset === 'kite') {
          marksSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.45);
          marksSVG += getTickSVG(A.x, A.y, D.x, D.y, 1, 0.45);
          marksSVG += getTickSVG(C.x, C.y, B.x, B.y, 2, 0.45);
          marksSVG += getTickSVG(C.x, C.y, D.x, D.y, 2, 0.45);
        }
      }

      if (preset === 'rectangle' || preset === 'square') {
        marksSVG += `<polyline points="${A.x + 11},${A.y} ${A.x + 11},${A.y + 11} ${A.x},${A.y + 11}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
        marksSVG += `<polyline points="${D.x + 11},${D.y} ${D.x + 11},${D.y - 11} ${D.x},${D.y - 11}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
      } else if (preset === 'right_trap') {
        marksSVG += `<polyline points="${A.x + 11},${A.y} ${A.x + 11},${A.y + 11} ${A.x},${A.y + 11}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
        marksSVG += `<polyline points="${D.x + 11},${D.y} ${D.x + 11},${D.y - 11} ${D.x},${D.y - 11}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
      }

      let diagSVG = '';
      if (d.qDiagonals) {
        diagSVG += `
          <line x1="${A.x}" y1="${A.y}" x2="${C.x}" y2="${C.y}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4,3"/>
          <line x1="${B.x}" y1="${B.y}" x2="${D.x}" y2="${D.y}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4,3"/>
        `;
        if (d.qDiagRightAngle) {
          diagSVG += `<rect x="${ix}" y="${iy - 9}" width="9" height="9" fill="none" stroke="#0f172a" stroke-width="1.2"/>`;
        }
        if (d.qDiag1) {
          diagSVG += `<text x="${(A.x + ix) / 2 + 8}" y="${(A.y + iy) / 2 - 2}" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#334155">${escapeXML(d.qDiag1)}</text>`;
        }
        if (d.qDiag2) {
          diagSVG += `<text x="${(B.x + ix) / 2 - 8}" y="${(B.y + iy) / 2 - 2}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#334155">${escapeXML(d.qDiag2)}</text>`;
        }
      }

      let heightSVG = '';
      if (d.qShowHeight) {
        heightSVG = `
          <line x1="${A.x}" y1="${A.y}" x2="${A.x}" y2="${D.y}" stroke="#475569" stroke-width="1.4" stroke-dasharray="4,3"/>
          <polyline points="${A.x},${D.y - 9} ${A.x + 9},${D.y - 9} ${A.x + 9},${D.y}" fill="none" stroke="#475569" stroke-width="1.2"/>
          <text x="${A.x + 6}" y="${(A.y + D.y) / 2 + 4}" font-family="STIX Two Text, Georgia, serif" font-style="italic" font-size="12" fill="#334155">${escapeXML(d.qHeight || 'h')}</text>
        `;
      }

      const handles = probId ? q.map((pt, idx) => `
        <circle cx="${pt.x}" cy="${pt.y}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'q${idx}')" ontouchstart="startSVGDrag(event, '${probId}', 'q${idx}')"/>
      `).join('') : '';

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
          ${diagSVG}
          ${heightSVG}
          ${marksSVG}

          <text x="${A.x - 8}" y="${A.y - 6}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.qA)}</text>
          <text x="${B.x + 8}" y="${B.y - 6}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.qB)}</text>
          <text x="${C.x + 8}" y="${C.y + 14}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.qC)}</text>
          <text x="${D.x - 8}" y="${D.y + 14}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.qD)}</text>

          <text x="${(A.x + B.x) / 2}" y="${(A.y + B.y) / 2 - 8}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.qTop)}</text>
          <text x="${(D.x + C.x) / 2}" y="${(D.y + C.y) / 2 + 16}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.qBottom)}</text>
          <text x="${(A.x + D.x) / 2 - 10}" y="${(A.y + D.y) / 2 + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.qLeft)}</text>
          <text x="${(B.x + C.x) / 2 + 10}" y="${(B.y + C.y) / 2 + 4}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="13" fill="#0f172a">${escapeXML(d.qRight)}</text>
          ${handles}
        </svg>
      `;
    }

