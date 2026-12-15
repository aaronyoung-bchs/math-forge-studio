    // Angle addition layout: vertex at the bottom center so every ray from 0 to 180 degrees stays in view
    const AA_VX = 150, AA_VY = 150, AA_LEN = 115, AA_MIN_GAP = 12;

    // Keep ray angles ordered, spaced, inside 0-180, and holding exactly 90 degrees when the right-angle box is on
    function normalizeAngleAddition(d) {
      const count = d.aaRayCount === 4 ? 4 : 3;
      const fallback = [0, 40, 85, 120];
      const a = [0, 1, 2, 3].map(i => Number.isFinite(Number((d.aaRayAngles || [])[i])) ? Number(d.aaRayAngles[i]) : fallback[i]);
      const last = count - 1;
      if (d.aaRightAngle) {
        a[0] = Math.max(0, Math.min(90, a[0]));
        a[last] = a[0] + 90;
      } else {
        a[0] = Math.max(0, Math.min(180 - AA_MIN_GAP * last, a[0]));
      }
      for (let i = 1; i <= last; i++) a[i] = Math.max(a[i], a[i - 1] + AA_MIN_GAP);
      a[last] = Math.min(180, a[last]);
      for (let i = last - 1; i >= 1; i--) a[i] = Math.min(a[i], a[i + 1] - AA_MIN_GAP);
      d.aaRayAngles = a;
      if (!Array.isArray(d.aaSubLabels)) d.aaSubLabels = [];
      while (d.aaSubLabels.length < 3) d.aaSubLabels.push('');
      return a;
    }

    // Center the figure on the space its rays actually use (an acute angle no longer hugs one side)
    function angleAdditionVertexX(angles) {
      const toX = (deg) => AA_LEN * Math.cos((deg * Math.PI) / 180);
      const maxX = Math.max(0, toX(angles[0]));
      const minX = Math.min(0, toX(angles[angles.length - 1]));
      return Math.round(AA_VX - (minX + maxX) / 2);
    }

    function generateAngleAdditionSVG(d, probId) {
      const count = d.aaRayCount === 4 ? 4 : 3;
      const angles = normalizeAngleAddition(d).slice(0, count);
      const dragging = activeSVGDrag && activeSVGDrag.probId === probId;
      if (!dragging || !Number.isFinite(d.aaVx)) d.aaVx = angleAdditionVertexX(angles);
      const vx = d.aaVx, vy = AA_VY, len = AA_LEN;
      const rad = (deg) => (-deg * Math.PI) / 180;
      const lockedOuter = (idx) => d.aaRightAngle && (idx === 0 || idx === count - 1);

      const raysSVG = angles.map((deg, idx) => {
        const a = rad(deg);
        const ex = vx + len * Math.cos(a);
        const ey = vy + len * Math.sin(a);
        const lx = vx + (len + 13) * Math.cos(a);
        const ly = vy + (len + 13) * Math.sin(a) + 4;
        return `
          <line x1="${vx}" y1="${vy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>
          <circle cx="${(vx + (len - 22) * Math.cos(a)).toFixed(1)}" cy="${(vy + (len - 22) * Math.sin(a)).toFixed(1)}" r="3" fill="#0f172a"/>
          <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="13" fill="#0f172a">${escapeXML((d.aaRays || [])[idx] || '')}</text>
          ${probId && !lockedOuter(idx) ? `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.3" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'aa${idx}')" ontouchstart="startSVGDrag(event, '${probId}', 'aa${idx}')"/>` : ''}
        `;
      }).join('');

      let arcsSVG = '';
      for (let i = 0; i < count - 1; i++) {
        const rArc = 26 + (i % 2) * 10;
        const a1 = rad(angles[i]), a2 = rad(angles[i + 1]);
        const x1 = vx + rArc * Math.cos(a1), y1 = vy + rArc * Math.sin(a1);
        const x2 = vx + rArc * Math.cos(a2), y2 = vy + rArc * Math.sin(a2);
        const midA = (a1 + a2) / 2;
        const lbl = (d.aaSubLabels || [])[i] || '';
        arcsSVG += `
          <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rArc} ${rArc} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#475569" stroke-width="1.3"/>
          <text x="${(vx + (58 + (i % 2) * 22) * Math.cos(midA)).toFixed(1)}" y="${(vy + (58 + (i % 2) * 22) * Math.sin(midA) + 4).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="12" fill="#0f172a">${escapeXML(lbl)}</text>
        `;
      }

      let totalArcSVG = '';
      if (d.aaShowTotal && count >= 2) {
        const rTot = 100;
        const aStart = rad(angles[0]), aEnd = rad(angles[count - 1]);
        const x1 = vx + rTot * Math.cos(aStart), y1 = vy + rTot * Math.sin(aStart);
        const x2 = vx + rTot * Math.cos(aEnd), y2 = vy + rTot * Math.sin(aEnd);
        // Put the total label in the middle of the wedge nearest the arc's center, so it never sits on a ray
        const wedgeMids = angles.slice(0, -1).map((deg, i) => (deg + angles[i + 1]) / 2);
        const center = (angles[0] + angles[count - 1]) / 2;
        const labelDeg = wedgeMids.reduce((best, m) => Math.abs(m - center) < Math.abs(best - center) ? m : best, wedgeMids[0]);
        const midA = rad(labelDeg);
        totalArcSVG = `
          <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rTot} ${rTot} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#4f46e5" stroke-width="1.5" stroke-dasharray="4,3"/>
          <text x="${(vx + (rTot + 16) * Math.cos(midA)).toFixed(1)}" y="${(vy + (rTot + 16) * Math.sin(midA) + 4).toFixed(1)}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="12" fill="#312e81">${escapeXML(d.aaTotalLabel || '')}</text>
        `;
      }

      // Right-angle square sits in the corner between the first and last rays (which are exactly 90 degrees apart)
      let rightBoxSVG = '';
      if (d.aaRightAngle) {
        const s = 13, u = rad(angles[0]), w = rad(angles[count - 1]);
        const p1 = [vx + s * Math.cos(u), vy + s * Math.sin(u)];
        const p3 = [vx + s * Math.cos(w), vy + s * Math.sin(w)];
        const p2 = [p1[0] + s * Math.cos(w), p1[1] + s * Math.sin(w)];
        rightBoxSVG = `<path d="M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L ${p3[0].toFixed(1)} ${p3[1].toFixed(1)}" fill="none" stroke="#0f172a" stroke-width="1.4"/>`;
      }

      return `
        <svg viewBox="0 0 300 172" width="300" height="172" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          ${rightBoxSVG}
          ${raysSVG}
          ${arcsSVG}
          ${totalArcSVG}
          <circle cx="${vx}" cy="${vy}" r="3.5" fill="#0f172a"/>
          <text x="${vx}" y="${vy + 18}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-weight="bold" font-size="14" fill="#0f172a">${escapeXML(d.aaVertex || 'O')}</text>
        </svg>
      `;
    }

    // Sub-angle label boxes (one per small angle)
    function setAASubLabel(probId, idx, inputEl) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      const val = inputEl.value.replace(/deg/gi, '°');
      if (val !== inputEl.value) inputEl.value = val;
      if (!Array.isArray(prob.diagram.aaSubLabels)) prob.diagram.aaSubLabels = [];
      prob.diagram.aaSubLabels[idx] = val;
      logAction(`setAASubLabel(${describeArg(probId)}, ${idx}, ${describeArg(val)})`, `setAASubLabel|${probId}|${idx}`);
      refreshDiagramSVG(probId);
    }

