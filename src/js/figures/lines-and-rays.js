    /*
     * Step 8.2: intersecting lines (an X) and rays from one point. Both are a list of directions (math degrees,
     * counterclockwise from the right) drawn from one vertex. X mode is four rays held as two straight lines:
     * [tilt, tilt + crossing, tilt + 180, tilt + 180 + crossing]. Each angle between neighboring rays (in order
     * around the vertex) can carry a label; a 90° angle gets a right-angle box when that's turned on.
     */
    const LR = { cx: 140, cy: 108, len: 86 };

    function lineRayDirections(d) {
      if (d.laMode !== 'rays') {
        const tilt = Number(d.laTilt) || 0;
        const alpha = Math.max(15, Math.min(165, Number(d.laAlpha) || 55));
        return [tilt, tilt + alpha, tilt + 180, tilt + 180 + alpha].map(v => ((v % 360) + 360) % 360);
      }
      const rays = Array.isArray(d.laRays) && d.laRays.length >= 2 ? d.laRays.slice(0, 8) : [20, 110, 215];
      return rays.map(v => (((Number(v) || 0) % 360) + 360) % 360);
    }

    // The angles between neighboring rays, going counterclockwise: [{ from, to, start, size }] (from/to are ray indexes)
    function lineRayGaps(dirs) {
      const order = dirs.map((v, i) => i).sort((a, b) => dirs[a] - dirs[b] || a - b);
      return order.map((from, k) => {
        const to = order[(k + 1) % order.length];
        let size = dirs[to] - dirs[from];
        if (size <= 0) size += 360;
        if (order.length === 1) size = 360;
        return { from, to, start: dirs[from], size };
      });
    }

    function generateLinesRaysSVG(d, probId) {
      const { cx, cy, len } = LR;
      const font = 'font-family="STIX Two Text, Georgia, serif"';
      const dirs = lineRayDirections(d);
      const isX = d.laMode !== 'rays';
      const P = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
      const labels = Array.isArray(d.laPoints) ? d.laPoints : [];
      const gapLabels = Array.isArray(d.laGapLabels) ? d.laGapLabels : [];
      const mk = `lr-arr-${probId || 'p'}-${Math.random().toString(36).slice(2, 6)}`;
      let svg = '';
      // Lines (X) are drawn end to end with arrows at both ends; rays start at the vertex
      if (isX) {
        [0, 1].forEach((i) => {
          const [x1, y1] = P(dirs[i], len), [x2, y2] = P(dirs[i + 2], len);
          svg += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#0f172a" stroke-width="1.8" marker-start="url(#${mk})" marker-end="url(#${mk})"/>`;
        });
      } else {
        dirs.forEach((deg) => {
          const [x2, y2] = P(deg, len);
          svg += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#0f172a" stroke-width="1.8" marker-end="url(#${mk})"/>`;
        });
      }
      // Angle marks and labels
      lineRayGaps(dirs).forEach((g, k) => {
        const text = String(gapLabels[g.from] || '').trim();
        const right = d.laMarkRight !== false && Math.abs(g.size - 90) < 0.01;
        if (!text && !right) return;
        if (right) {
          const b = 9;
          const [ax, ay] = P(g.start, b), [bx, by] = P(g.start + 90, b), [mx, my] = P(g.start + 45, b * Math.SQRT2);
          svg += `<path d="M ${ax.toFixed(2)} ${ay.toFixed(2)} L ${mx.toFixed(2)} ${my.toFixed(2)} L ${bx.toFixed(2)} ${by.toFixed(2)}" fill="none" stroke="#0f172a" stroke-width="1.1"/>`;
        } else if (g.size < 359) {
          const rr = 21 + (k % 2) * 6;   // starts past the vertex letter
          const [ax, ay] = P(g.start, rr), [bx, by] = P(g.start + g.size, rr);
          svg += `<path d="M ${ax.toFixed(2)} ${ay.toFixed(2)} A ${rr} ${rr} 0 ${g.size > 180 ? 1 : 0} 0 ${bx.toFixed(2)} ${by.toFixed(2)}" fill="none" stroke="#475569" stroke-width="1.1"/>`;
        }
        if (text) {
          // Far enough out that the label's half-width fits between the two rays (narrow angles push it out)
          // Stays inside the dots on the rays (66 px) so it never reaches the ray letters; if it still doesn't fit
          // between the rays there, the text shrinks a little (to 9.5 at the smallest) (Phase 8 stress test)
          const half = (Math.min(g.size, 180) * Math.PI) / 360;
          const hwAt = (size) => text.length * 3.1 * (size / 12) + 3;
          const lr = Math.max(39, Math.min(60, hwAt(12) / Math.max(Math.sin(half), 0.05)));
          const size = Math.max(9.5, Math.min(12, 12 * (lr * Math.sin(half) - 3) / (hwAt(12) - 3)));
          const [lx, ly] = P(g.start + g.size / 2, lr);
          svg += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" ${font} font-size="${Number(size.toFixed(1))}" fill="#1e293b">${escapeXML(text)}</text>`;
        }
      });
      // Points on each ray and their letters, the vertex and its letter
      dirs.forEach((deg, i) => {
        const name = String(labels[i] || '').trim();
        if (!name) return;
        const [px, py] = P(deg, len - 20);
        const [lx, ly] = P(deg, len + 12);
        svg += `<circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="2.8" fill="#0f172a"/>`;
        svg += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" ${font} font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(name)}</text>`;
      });
      svg += `<circle cx="${cx}" cy="${cy}" r="3" fill="#0f172a"/>`;
      if (String(d.laVertex || '').trim()) {
        // The vertex letter goes in the widest unlabeled angle (any widest one if all are labeled), past a right-angle box
        const all = lineRayGaps(dirs);
        const free = all.filter(g => !String(gapLabels[g.from] || '').trim());
        const widest = (free.length ? free : all).reduce((a, b) => (b.size > a.size + 0.01 ? b : a));
        const boxed = d.laMarkRight !== false && Math.abs(widest.size - 90) < 0.01;
        const [vx, vy] = P(widest.start + widest.size / 2, boxed ? 21 : 12);
        svg += `<text x="${vx.toFixed(1)}" y="${(vy + 4).toFixed(1)}" text-anchor="middle" ${font} font-weight="bold" font-size="13" fill="#0f172a">${escapeXML(d.laVertex)}</text>`;
      }
      // Drag handles: X mode moves the tilt (ray 1) and the crossing angle (ray 2); rays mode moves every ray
      let handles = '';
      if (probId) {
        const which = isX ? [0, 1] : dirs.map((_, i) => i);
        which.forEach((i) => {
          const [hx, hy] = P(dirs[i], len);
          handles += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6" fill="#4f46e5" fill-opacity="0.18" stroke="#4f46e5" stroke-width="1.3" class="no-print cursor-move" onmousedown="startSVGDrag(event, '${probId}', 'la${i}')" ontouchstart="startSVGDrag(event, '${probId}', 'la${i}')"/>`;
        });
      }
      return `
        <svg viewBox="0 0 280 216" width="280" height="216" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <defs><marker id="${mk}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="#0f172a"/></marker></defs>
          ${svg}
          ${handles}
        </svg>
      `;
    }
