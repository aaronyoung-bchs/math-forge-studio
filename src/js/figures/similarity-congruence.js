    function generateSimilarityCongruenceSVG(d, probId) {
      const mode = d.simMode || 'bowtie';

      // 1. BOWTIE / HOURGLASS TRIANGLES (△ABC & △EDC intersecting at C)
      if (mode === 'bowtie') {
        const bt = d.btPts || { A: { x: 46, y: 34 }, B: { x: 204, y: 34 }, D: { x: 64, y: 156 }, E: { x: 234, y: 156 } };
        const A = bt.A, B = bt.B, D = bt.D, E = bt.E;
        // Exact line-line intersection of AE and BD
        const denom = (A.x - E.x) * (B.y - D.y) - (A.y - E.y) * (B.x - D.x);
        let C = { x: 140, y: 95 };
        if (Math.abs(denom) > 1e-4) {
          const t = ((A.x - D.x) * (B.y - D.y) - (A.y - D.y) * (B.x - D.x)) / denom;
          C = { x: A.x + t * (E.x - A.x), y: A.y + t * (E.y - A.y) };
        }
        const lbl = d.btLabels || { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' };
        const s = d.btSides || {};

        let marksSVG = '';
        if (d.simParallel) {
          marksSVG += getParallelArrowSVG(A.x, A.y, B.x, B.y, 1, 0.65);
          marksSVG += getParallelArrowSVG(D.x, D.y, E.x, E.y, 1, 0.65);
        }
        if (d.simTicks) {
          marksSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.35);
          marksSVG += getTickSVG(D.x, D.y, E.x, E.y, 1, 0.35);
          marksSVG += getTickSVG(A.x, A.y, C.x, C.y, 2, 0.5);
          marksSVG += getTickSVG(E.x, E.y, C.x, C.y, 2, 0.5);
        }
        if (d.simVerticalArcs) {
          // Subtle vertical angle arcs at intersection C
          const rArc = 14;
          const aCA = Math.atan2(A.y - C.y, A.x - C.x);
          const aCB = Math.atan2(B.y - C.y, B.x - C.x);
          const aCD = Math.atan2(D.y - C.y, D.x - C.x);
          const aCE = Math.atan2(E.y - C.y, E.x - C.x);
          marksSVG += `
            <path d="M ${(C.x + rArc * Math.cos(aCA)).toFixed(1)} ${(C.y + rArc * Math.sin(aCA)).toFixed(1)} A ${rArc} ${rArc} 0 0 1 ${(C.x + rArc * Math.cos(aCB)).toFixed(1)} ${(C.y + rArc * Math.sin(aCB)).toFixed(1)}" fill="none" stroke="#4f46e5" stroke-width="1.3"/>
            <path d="M ${(C.x + rArc * Math.cos(aCE)).toFixed(1)} ${(C.y + rArc * Math.sin(aCE)).toFixed(1)} A ${rArc} ${rArc} 0 0 1 ${(C.x + rArc * Math.cos(aCD)).toFixed(1)} ${(C.y + rArc * Math.sin(aCD)).toFixed(1)}" fill="none" stroke="#4f46e5" stroke-width="1.3"/>
          `;
        }

        const handle = (key, pt) => probId ? `
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${key}')" ontouchstart="startSVGDrag(event, '${probId}', '${key}')"/>
        ` : '';

        return `
          <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
            <polygon points="${A.x.toFixed(1)},${A.y.toFixed(1)} ${B.x.toFixed(1)},${B.y.toFixed(1)} ${C.x.toFixed(1)},${C.y.toFixed(1)}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            <polygon points="${D.x.toFixed(1)},${D.y.toFixed(1)} ${E.x.toFixed(1)},${E.y.toFixed(1)} ${C.x.toFixed(1)},${C.y.toFixed(1)}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            ${marksSVG}
            <circle cx="${C.x.toFixed(1)}" cy="${C.y.toFixed(1)}" r="2.8" fill="#0f172a"/>

            <text x="${A.x - 8}" y="${A.y - 6}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.A)}</text>
            <text x="${B.x + 8}" y="${B.y - 6}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.B)}</text>
            <text x="${C.x.toFixed(1)}" y="${(C.y - 11).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.C)}</text>
            <text x="${D.x - 8}" y="${D.y + 14}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.D)}</text>
            <text x="${E.x + 8}" y="${E.y + 14}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.E)}</text>

            <text x="${(A.x + B.x) / 2}" y="${(A.y + B.y) / 2 - 8}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12.5" fill="#0f172a">${escapeXML(s.AB || '')}</text>
            <text x="${(D.x + E.x) / 2}" y="${(D.y + E.y) / 2 + 16}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12.5" fill="#0f172a">${escapeXML(s.DE || '')}</text>
            <text x="${(A.x + C.x) / 2 - 10}" y="${(A.y + C.y) / 2 + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(s.AC || '')}</text>
            <text x="${(C.x + E.x) / 2 + 10}" y="${(C.y + E.y) / 2 + 4}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(s.CE || '')}</text>
            <text x="${(B.x + C.x) / 2 + 10}" y="${(B.y + C.y) / 2 + 4}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(s.BC || '')}</text>
            <text x="${(C.x + D.x) / 2 - 10}" y="${(C.y + D.y) / 2 + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#1e293b">${escapeXML(s.CD || '')}</text>

            ${handle('btA', A)}
            ${handle('btB', B)}
            ${handle('btD', D)}
            ${handle('btE', E)}
          </svg>
        `;
      }

      // 2. NESTED / TRIANGLE PROPORTIONALITY (△ADE nested inside △ABC with DE ∥ BC)
      if (mode === 'nested') {
        const np = d.nstPts || { A: { x: 132, y: 26 }, B: { x: 44, y: 156 }, C: { x: 236, y: 156 } };
        const t = Math.max(0.22, Math.min(0.84, Number(d.nstRatio) || 0.52));
        const A = np.A, B = np.B, C = np.C;
        const D = { x: A.x + t * (B.x - A.x), y: A.y + t * (B.y - A.y) };
        const E = { x: A.x + t * (C.x - A.x), y: A.y + t * (C.y - A.y) };
        const lbl = d.nstLabels || { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' };
        const s = d.nstSides || {};

        let marksSVG = '';
        if (d.simParallel) {
          marksSVG += getParallelArrowSVG(D.x, D.y, E.x, E.y, 1, 0.62);
          marksSVG += getParallelArrowSVG(B.x, B.y, C.x, C.y, 1, 0.62);
        }
        if (d.simTicks) {
          marksSVG += getTickSVG(A.x, A.y, D.x, D.y, 1, 0.5);
          marksSVG += getTickSVG(D.x, D.y, B.x, B.y, 1, 0.5);
          marksSVG += getTickSVG(A.x, A.y, E.x, E.y, 2, 0.5);
          marksSVG += getTickSVG(E.x, E.y, C.x, C.y, 2, 0.5);
        }

        const handle = (key, pt) => probId ? `
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${key}')" ontouchstart="startSVGDrag(event, '${probId}', '${key}')"/>
        ` : '';

        return `
          <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
            <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            <line x1="${D.x.toFixed(1)}" y1="${D.y.toFixed(1)}" x2="${E.x.toFixed(1)}" y2="${E.y.toFixed(1)}" stroke="#0f172a" stroke-width="1.9"/>
            ${marksSVG}

            <text x="${A.x}" y="${A.y - 9}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.A)}</text>
            <text x="${B.x - 8}" y="${B.y + 14}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.B)}</text>
            <text x="${C.x + 8}" y="${C.y + 14}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.C)}</text>
            <text x="${(D.x - 10).toFixed(1)}" y="${(D.y + 3).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.D)}</text>
            <text x="${(E.x + 10).toFixed(1)}" y="${(E.y + 3).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.E)}</text>

            <text x="${((A.x + D.x) / 2 - 9).toFixed(1)}" y="${((A.y + D.y) / 2).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.AD || '')}</text>
            <text x="${((D.x + B.x) / 2 - 9).toFixed(1)}" y="${((D.y + B.y) / 2 + 4).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.DB || '')}</text>
            <text x="${((A.x + E.x) / 2 + 9).toFixed(1)}" y="${((A.y + E.y) / 2).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.AE || '')}</text>
            <text x="${((E.x + C.x) / 2 + 9).toFixed(1)}" y="${((E.y + C.y) / 2 + 4).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.EC || '')}</text>
            <text x="${((D.x + E.x) / 2).toFixed(1)}" y="${(D.y - 6).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#312e81">${escapeXML(s.DE || '')}</text>
            <text x="${(B.x + C.x) / 2}" y="${B.y + 17}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.BC || '')}</text>

            ${handle('nstA', A)}
            ${handle('nstB', B)}
            ${handle('nstC', C)}
            ${handle('nstD', D)}
          </svg>
        `;
      }

      // 3. SHARED-SIDE / REFLEXIVE TRIANGLES (△ABD and △CBD sharing segment BD)
      if (mode === 'shared') {
        const sp = d.shPts || { B: { x: 140, y: 28 }, D: { x: 140, y: 158 }, A: { x: 42, y: 96 }, C: { x: 238, y: 96 } };
        const A = sp.A, B = sp.B, C = sp.C, D = sp.D;
        const lbl = d.shLabels || { A: 'A', B: 'B', C: 'C', D: 'D' };
        const s = d.shSides || {};

        let marksSVG = '';
        if (d.simTicks) {
          marksSVG += getTickSVG(A.x, A.y, B.x, B.y, 1, 0.5);
          marksSVG += getTickSVG(C.x, C.y, B.x, B.y, 1, 0.5);
          marksSVG += getTickSVG(A.x, A.y, D.x, D.y, 2, 0.5);
          marksSVG += getTickSVG(C.x, C.y, D.x, D.y, 2, 0.5);
        }
        if (d.simReflexiveTick) {
          marksSVG += getTickSVG(B.x, B.y, D.x, D.y, 3, 0.5);
        }

        const handle = (key, pt) => probId ? `
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5.5" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.4" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', '${key}')" ontouchstart="startSVGDrag(event, '${probId}', '${key}')"/>
        ` : '';

        return `
          <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
            <polygon points="${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            <line x1="${B.x}" y1="${B.y}" x2="${D.x}" y2="${D.y}" stroke="#0f172a" stroke-width="2"/>
            ${marksSVG}

            <text x="${A.x - 10}" y="${A.y + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.A)}</text>
            <text x="${B.x}" y="${B.y - 9}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.B)}</text>
            <text x="${C.x + 10}" y="${C.y + 4}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.C)}</text>
            <text x="${D.x}" y="${D.y + 16}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(lbl.D)}</text>

            <text x="${(A.x + B.x) / 2 - 8}" y="${(A.y + B.y) / 2 - 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.AB || '')}</text>
            <text x="${(B.x + C.x) / 2 + 8}" y="${(B.y + C.y) / 2 - 4}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.BC || '')}</text>
            <text x="${(A.x + D.x) / 2 - 8}" y="${(A.y + D.y) / 2 + 12}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.AD || '')}</text>
            <text x="${(C.x + D.x) / 2 + 8}" y="${(C.y + D.y) / 2 + 12}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s.CD || '')}</text>
            ${s.BD ? `<text x="${B.x + 7}" y="${(B.y + D.y) / 2 - 8}" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#312e81">${escapeXML(s.BD)}</text>` : ''}

            ${handle('shA', A)}
            ${handle('shB', B)}
            ${handle('shC', C)}
            ${handle('shD', D)}
          </svg>
        `;
      }

      // 4. SIDE-BY-SIDE SIMILAR OR CONGRUENT SHAPES (Triangles or Quadrilaterals)
      const scale = Math.max(0.45, Math.min(1.05, Number(d.simScale) || 0.65));
      const isQuad = d.simShapeKind === 'quadrilateral';
      const l1 = d.sbsLabels1 || ['A', 'B', 'C', 'D'];
      const l2 = d.sbsLabels2 || ['D', 'E', 'F', 'G'];
      const s1 = d.sbsSides1 || [];
      const s2 = d.sbsSides2 || [];
      const a1 = d.sbsAngles1 || [];
      const a2 = d.sbsAngles2 || [];

      if (!isQuad) {
        // Two triangles side-by-side
        const T1 = [{ x: 24, y: 148 }, { x: 62, y: 36 }, { x: 128, y: 148 }];
        const baseW2 = 112 * scale;
        const h2 = 112 * scale;
        const x0 = Math.max(150, Math.min(164, 258 - baseW2));   // gap after the first triangle, and room for the last label
        const yBot = 148;
        const T2 = [{ x: x0, y: yBot }, { x: x0 + 40 * scale, y: yBot - h2 }, { x: x0 + baseW2, y: yBot }];

        let ticks = '';
        if (d.simTicks) {
          ticks += getTickSVG(T1[0].x, T1[0].y, T1[1].x, T1[1].y, 1, 0.5);
          ticks += getTickSVG(T2[0].x, T2[0].y, T2[1].x, T2[1].y, 1, 0.5);
          ticks += getTickSVG(T1[1].x, T1[1].y, T1[2].x, T1[2].y, 2, 0.5);
          ticks += getTickSVG(T2[1].x, T2[1].y, T2[2].x, T2[2].y, 2, 0.5);
          ticks += getTickSVG(T1[0].x, T1[0].y, T1[2].x, T1[2].y, 3, 0.5);
          ticks += getTickSVG(T2[0].x, T2[0].y, T2[2].x, T2[2].y, 3, 0.5);
        }

        return `
          <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
            <polygon points="${T1.map(p => `${p.x},${p.y}`).join(' ')}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            <polygon points="${T2.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
            ${ticks}

            <!-- Shape 1 Vertex & Side Labels -->
            <text x="${T1[0].x - 5}" y="${T1[0].y + 15}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l1[0] || 'A')}</text>
            <text x="${T1[1].x}" y="${T1[1].y - 8}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l1[1] || 'B')}</text>
            <text x="${T1[2].x + 6}" y="${T1[2].y + 15}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l1[2] || 'C')}</text>

            <text x="${(T1[0].x + T1[1].x) / 2 - 8}" y="${(T1[0].y + T1[1].y) / 2}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s1[0] || '')}</text>
            <text x="${(T1[1].x + T1[2].x) / 2 + 8}" y="${(T1[1].y + T1[2].y) / 2}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s1[1] || '')}</text>
            <text x="${(T1[0].x + T1[2].x) / 2}" y="${T1[0].y + 16}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s1[2] || '')}</text>
            ${a1[0] ? `<text x="${T1[0].x + 18}" y="${T1[0].y - 6}" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#312e81">${escapeXML(a1[0])}</text>` : ''}

            <!-- Shape 2 Vertex & Side Labels -->
            <text x="${(T2[0].x - 5).toFixed(1)}" y="${T2[0].y + 15}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l2[0] || 'D')}</text>
            <text x="${T2[1].x.toFixed(1)}" y="${(T2[1].y - 8).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l2[1] || 'E')}</text>
            <text x="${(T2[2].x + 6).toFixed(1)}" y="${T2[2].y + 15}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(l2[2] || 'F')}</text>

            <text x="${((T2[0].x + T2[1].x) / 2 - 7).toFixed(1)}" y="${((T2[0].y + T2[1].y) / 2).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s2[0] || '')}</text>
            <text x="${((T2[1].x + T2[2].x) / 2 + 7).toFixed(1)}" y="${((T2[1].y + T2[2].y) / 2).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s2[1] || '')}</text>
            <text x="${((T2[0].x + T2[2].x) / 2).toFixed(1)}" y="${T2[0].y + 16}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(s2[2] || '')}</text>
            ${a2[0] ? `<text x="${(T2[0].x + 15).toFixed(1)}" y="${T2[0].y - 5}" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#312e81">${escapeXML(a2[0])}</text>` : ''}
          </svg>
        `;
      }

      // Two Quadrilaterals side-by-side
      const Q1 = [{ x: 34, y: 52 }, { x: 118, y: 52 }, { x: 104, y: 142 }, { x: 20, y: 142 }];
      const w2 = 84 * scale, h2 = 90 * scale, skew = 14 * scale;
      const qx0 = 158, qyBot = 142;
      const Q2 = [
        { x: qx0 + skew, y: qyBot - h2 },
        { x: qx0 + skew + w2, y: qyBot - h2 },
        { x: qx0 + w2, y: qyBot },
        { x: qx0, y: qyBot }
      ];

      return `
        <svg viewBox="0 0 280 185" width="280" height="185" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <polygon points="${Q1.map(p => `${p.x},${p.y}`).join(' ')}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="${Q2.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="#f8fafc" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>

          <text x="${Q1[0].x - 6}" y="${Q1[0].y - 5}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l1[0] || 'A')}</text>
          <text x="${Q1[1].x + 6}" y="${Q1[1].y - 5}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l1[1] || 'B')}</text>
          <text x="${Q1[2].x + 6}" y="${Q1[2].y + 13}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l1[2] || 'C')}</text>
          <text x="${Q1[3].x - 6}" y="${Q1[3].y + 13}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l1[3] || 'D')}</text>

          <text x="${(Q1[0].x + Q1[1].x) / 2}" y="${Q1[0].y - 7}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#0f172a">${escapeXML(s1[0] || '')}</text>
          <text x="${(Q1[0].x + Q1[3].x) / 2 - 7}" y="${(Q1[0].y + Q1[3].y) / 2 + 4}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#0f172a">${escapeXML(s1[3] || '')}</text>

          <text x="${(Q2[0].x - 5).toFixed(1)}" y="${(Q2[0].y - 5).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l2[0] || 'E')}</text>
          <text x="${(Q2[1].x + 5).toFixed(1)}" y="${(Q2[1].y - 5).toFixed(1)}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l2[1] || 'F')}</text>
          <text x="${(Q2[2].x + 5).toFixed(1)}" y="${Q2[2].y + 13}" text-anchor="start" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l2[2] || 'G')}</text>
          <text x="${(Q2[3].x - 5).toFixed(1)}" y="${Q2[3].y + 13}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#0f172a">${escapeXML(l2[3] || 'H')}</text>

          <text x="${((Q2[0].x + Q2[1].x) / 2).toFixed(1)}" y="${(Q2[0].y - 7).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#0f172a">${escapeXML(s2[0] || '')}</text>
          <text x="${((Q2[0].x + Q2[3].x) / 2 - 6).toFixed(1)}" y="${((Q2[0].y + Q2[3].y) / 2 + 4).toFixed(1)}" text-anchor="end" font-family="STIX Two Text, Georgia, serif" font-size="11.5" fill="#0f172a">${escapeXML(s2[3] || '')}</text>
        </svg>
      `;
    }

