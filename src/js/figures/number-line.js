    function generateNumberLineSVG(d, probId) {
      const min = numOr(d.nlMin, -5);
      const max = numOr(d.nlMax, 5);
      const step = Math.max(0.01, Number(d.nlStep) || 1);
      const y = 62, xL = 30, xR = 250;
      const toX = (val) => max > min ? xL + ((val - min) / (max - min)) * (xR - xL) : (xL + xR) / 2;

      let ticksSVG = '';
      if (max > min) {
        const count = Math.floor((max - min) / step);
        // Label every tick when steps are fractions and there's room (0 to 1 by 0.1); otherwise whole numbers only
        const labelAll = step < 1 && count <= 12;
        if (count <= 60) {
          for (let i = 0; i <= count; i++) {
            const val = Number((min + i * step).toFixed(2));
            const tx = toX(val);
            const isMajor = labelAll || Math.abs(val % 1) < 1e-6;
            ticksSVG += `<line x1="${tx.toFixed(1)}" y1="${y - (isMajor ? 6 : 4)}" x2="${tx.toFixed(1)}" y2="${y + (isMajor ? 6 : 4)}" stroke="#0f172a" stroke-width="${isMajor ? 1.5 : 1.1}"/>`;
            if (d.nlShowNumbers && isMajor) {
              ticksSVG += `<text x="${tx.toFixed(1)}" y="${y + 20}" text-anchor="middle" font-family="STIX Two Text, Georgia, serif" font-size="11" fill="#0f172a">${val}</text>`;
            }
          }
        }
      }

      let overlaySVG = '';
      const x1 = toX(numOr(d.nlVal1, -2));
      const x2 = toX(numOr(d.nlVal2, 3));

      if (d.nlMode === 'inequality') {
        if (d.nlConnectBetween) {
          overlaySVG += `<line x1="${Math.min(x1, x2).toFixed(1)}" y1="${y}" x2="${Math.max(x1, x2).toFixed(1)}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
        } else {
          if (d.nlDir1 === 'left') {
            overlaySVG += `<line x1="${xL - 8}" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
            overlaySVG += `<polyline points="${xL - 2},${y - 5} ${xL - 10},${y} ${xL - 2},${y + 5}" fill="none" stroke="#4f46e5" stroke-width="2.2" stroke-linecap="round"/>`;
          } else if (d.nlDir1 === 'right') {
            overlaySVG += `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${xR + 8}" y2="${y}" stroke="#4f46e5" stroke-width="3.5"/>`;
            overlaySVG += `<polyline points="${xR + 2},${y - 5} ${xR + 10},${y} ${xR + 2},${y + 5}" fill="none" stroke="#4f46e5" stroke-width="2.2" stroke-linecap="round"/>`;
          }
        }
      }

      // The endpoint circles are the answer (open or closed), not just drag handles, so they print and copy too
      if (d.nlMode === 'inequality' || d.nlMode === 'points') {
        const fill1 = d.nlType1 === 'open' ? '#ffffff' : '#4f46e5';
        overlaySVG += `<circle cx="${x1.toFixed(1)}" cy="${y}" r="5" fill="${fill1}" stroke="#4f46e5" stroke-width="2" class="${probId ? 'cursor-move' : ''}" ${probId ? `onmousedown="startSVGDrag(event, '${probId}', 'nl1')" ontouchstart="startSVGDrag(event, '${probId}', 'nl1')"` : ''}/>`;
        if (d.nlConnectBetween || d.nlMode === 'points') {
          const fill2 = d.nlType2 === 'open' ? '#ffffff' : '#4f46e5';
          overlaySVG += `<circle cx="${x2.toFixed(1)}" cy="${y}" r="5" fill="${fill2}" stroke="#4f46e5" stroke-width="2" class="${probId ? 'cursor-move' : ''}" ${probId ? `onmousedown="startSVGDrag(event, '${probId}', 'nl2')" ontouchstart="startSVGDrag(event, '${probId}', 'nl2')"` : ''}/>`;
        }
      }

      return `
        <svg viewBox="0 0 280 110" width="280" height="110" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <line x1="${xL - 10}" y1="${y}" x2="${xR + 10}" y2="${y}" stroke="#0f172a" stroke-width="1.8"/>
          <polyline points="${xL - 4},${y - 4.5} ${xL - 11},${y} ${xL - 4},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
          <polyline points="${xR + 4},${y - 4.5} ${xR + 11},${y} ${xR + 4},${y + 4.5}" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
          ${ticksSVG}
          ${overlaySVG}
        </svg>
      `;
    }

