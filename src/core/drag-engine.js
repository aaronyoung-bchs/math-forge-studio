    /**
     * ============================================================================
     * CONSTRAINT-PRESERVING DRAG ENGINE FOR SVG GEOMETRY HANDLES
     * ============================================================================
     */
    let activeSVGDrag = null;
    let lastSVGDragEndAt = 0;

    function getRawSVGPoint(evt, svgEl) {
      if (!svgEl) return null;
      const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
      const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
      // A rotated polygon (Step 8.3) reads the pointer in its own unrotated frame
      const frame = svgEl.querySelector('g[data-rot-frame]') || svgEl;
      const ctm = frame.getScreenCTM();
      if (ctm && svgEl.createSVGPoint) {
        const pt = svgEl.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const svgPt = pt.matrixTransform(ctm.inverse());
        return { x: svgPt.x, y: svgPt.y };
      }
      const rect = svgEl.getBoundingClientRect();
      const vb = svgEl.viewBox.baseVal;
      if (!rect.width || !rect.height) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * vb.width,
        y: ((clientY - rect.top) / rect.height) * vb.height
      };
    }

    function startSVGDrag(evt, figId, handleKey) {
      evt.preventDefault();
      evt.stopPropagation();
      const svgEl = evt.currentTarget.ownerSVGElement;
      if (!svgEl) return;
      const rawPt = getRawSVGPoint(evt, svgEl);
      const cx = parseFloat(evt.currentTarget.getAttribute('cx'));
      const cy = parseFloat(evt.currentTarget.getAttribute('cy'));
      const grabOffsetX = (rawPt && Number.isFinite(cx)) ? (rawPt.x - cx) : 0;
      const grabOffsetY = (rawPt && Number.isFinite(cy)) ? (rawPt.y - cy) : 0;
      activeSVGDrag = { figId, handleKey, grabOffsetX, grabOffsetY };

      // Touch: the rest of a touch is always sent to the handle it started on, even after a redraw has
      // removed that handle from the page (then it never reaches window). Listen on the handle itself.
      if (evt.type === 'touchstart') {
        const target = evt.currentTarget;
        const onMove = (e) => { e.stopPropagation(); handleGlobalSVGDragMove(e); };
        const onEnd = (e) => { e.stopPropagation(); window.endSVGDrag(e); };
        target.addEventListener('touchmove', onMove, { passive: false });
        target.addEventListener('touchend', onEnd);
        target.addEventListener('touchcancel', onEnd);
        activeSVGDrag.releaseTouch = () => {
          target.removeEventListener('touchmove', onMove);
          target.removeEventListener('touchend', onEnd);
          target.removeEventListener('touchcancel', onEnd);
        };
      }
    }

    // Feedback 2026-12-18: turn a polygon figure by dragging its ↻ knob around the figure's middle.
    // The angle follows the pointer (counterclockwise is positive, like the Rotate setting) in 5° steps.
    function startRotateDrag(evt, figId) {
      const svgEl = evt.currentTarget.ownerSVGElement;
      const ref = findFigure(figId);
      if (!svgEl || !ref) return;
      const vb = svgEl.viewBox.baseVal;
      if (vb && vb.width) ref.fig.diagram.polyVB = [vb.x, vb.y, vb.width, vb.height];   // the box holds still while turning
      pushUndoState();   // Undo puts the old angle back
      startSVGDrag(evt, figId, '__rotate');
      const pm = (svgEl.getAttribute('data-pivot') || '').split(' ').map(Number);
      activeSVGDrag.pivot = pm.length === 2 && pm.every(Number.isFinite) ? { x: pm[0], y: pm[1] } : POLY_PIVOT;
      const p = outerSVGPoint(evt, svgEl);
      activeSVGDrag.startRot = Number(ref.fig.diagram.figRotate) || 0;
      activeSVGDrag.startAngle = p ? pivotAngle(p, activeSVGDrag.pivot) : 0;
      activeSVGDrag.startedAt = performance.now();
    }

    function outerSVGPoint(evt, svgEl) {
      const src = evt.touches && evt.touches.length ? evt.touches[0] : evt;
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return null;
      const pt = svgEl.createSVGPoint();
      pt.x = src.clientX;
      pt.y = src.clientY;
      return pt.matrixTransform(ctm.inverse());
    }

    function pivotAngle(p, pivot = POLY_PIVOT) {
      return Math.atan2(-(p.y - pivot.y), p.x - pivot.x) * 180 / Math.PI;
    }

    function getSVGCoordsFromEvent(evt, svgEl, grabOffsetX = 0, grabOffsetY = 0) {
      const rawPt = getRawSVGPoint(evt, svgEl);
      if (!rawPt) return null;
      const vb = svgEl.viewBox.baseVal;
      // A figure whose box grew for rotation or an exterior angle still keeps its points in its own frame (data-frame="W×H")
      const fm = (svgEl.getAttribute('data-frame') || '').split('x').map(Number);
      const framed = fm.length === 2 && fm.every(v => v > 0);
      const maxW = framed ? fm[0] : (vb && vb.width) ? vb.width : 280;
      const maxH = framed ? fm[1] : (vb && vb.height) ? vb.height : 185;
      const x = rawPt.x - grabOffsetX;
      const y = rawPt.y - grabOffsetY;
      return {
        x: Math.max(16, Math.min(maxW - 16, x)),
        y: Math.max(16, Math.min(maxH - 16, y))
      };
    }

    function handleGlobalSVGDragMove(evt) {
      if (!activeSVGDrag) return;
      if (evt.cancelable) evt.preventDefault();
      const { figId, handleKey, grabOffsetX, grabOffsetY } = activeSVGDrag;
      const ref = findFigure(figId);
      if (!ref) return;
      if (handleKey === '__rotate') {
        const svgEl = document.querySelector(`#svg-host-${figId} svg`);
        const p = svgEl ? outerSVGPoint(evt, svgEl) : null;
        if (!p) return;
        activeSVGDrag.moves = (activeSVGDrag.moves || 0) + 1;
        const raw = activeSVGDrag.startRot + pivotAngle(p, activeSVGDrag.pivot) - activeSVGDrag.startAngle;
        ref.fig.diagram.figRotate = ((Math.round(raw / 5) * 5) % 360 + 360) % 360;
        refreshDiagramSVG(figId);
        return;
      }
      const liveSvgEl = document.querySelector(`#svg-host-${figId} svg`);
      const pt = liveSvgEl ? getSVGCoordsFromEvent(evt, liveSvgEl, grabOffsetX, grabOffsetY) : null;
      if (!pt) {
        activeSVGDrag.missedMoves = (activeSVGDrag.missedMoves || 0) + 1; // counted in the bug-report drag log
        return;
      }
      activeSVGDrag.moves = (activeSVGDrag.moves || 0) + 1;
      const d = ref.fig.diagram;

      // 1. Triangle constraint solver
      if (d.shapeType === 'triangle') {
        const pts = d.triPts;
        if (d.preset === 'right') {
          // Right angle locked at A (pts.A.x, pts.A.y); B stays vertically above A, C stays horizontally right of A
          if (handleKey === 'A') {
            const dx = pt.x - pts.A.x;
            const dy = pt.y - pts.A.y;
            pts.A.x += dx; pts.A.y += dy;
            pts.B.x += dx; pts.B.y += dy;
            pts.C.x += dx; pts.C.y += dy;
          } else if (handleKey === 'B') {
            pts.B.x = pts.A.x;
            pts.B.y = Math.min(pts.A.y - 30, pt.y);
          } else if (handleKey === 'C') {
            pts.C.y = pts.A.y;
            pts.C.x = Math.max(pts.A.x + 35, pt.x);
          }
        } else if (d.preset === 'isosceles') {
          // Base AC horizontal, B stays centered above midpoint of AC
          const midX = (pts.A.x + pts.C.x) / 2;
          if (handleKey === 'B') {
            pts.B.x = midX;
            pts.B.y = Math.min(pts.A.y - 30, pt.y);
          } else if (handleKey === 'A') {
            const halfSpan = Math.max(25, Math.min(115, midX - pt.x));
            pts.A.x = midX - halfSpan;
            pts.C.x = midX + halfSpan;
            pts.A.y = pts.C.y = Math.max(pts.B.y + 30, pt.y);
          } else if (handleKey === 'C') {
            const halfSpan = Math.max(25, Math.min(115, pt.x - midX));
            pts.A.x = midX - halfSpan;
            pts.C.x = midX + halfSpan;
            pts.A.y = pts.C.y = Math.max(pts.B.y + 30, pt.y);
          }
        } else if (d.preset === 'obtuse') {
          // Keep angle A obtuse (B stays to the left of A, AC horizontal)
          if (handleKey === 'B') {
            pts.B.x = Math.min(pts.A.x - 18, pt.x);
            pts.B.y = Math.min(pts.A.y - 28, pt.y);
          } else if (handleKey === 'A') {
            pts.A.x = Math.max(pts.B.x + 18, Math.min(pts.C.x - 35, pt.x));
            pts.A.y = pts.C.y = Math.max(pts.B.y + 28, pt.y);
          } else if (handleKey === 'C') {
            pts.C.x = Math.max(pts.A.x + 35, pt.x);
            pts.A.y = pts.C.y = Math.max(pts.B.y + 28, pt.y);
          }
        } else {
          // Acute triangle: keep B horizontally between A and C
          if (handleKey === 'B') {
            pts.B.x = Math.max(pts.A.x + 15, Math.min(pts.C.x - 15, pt.x));
            pts.B.y = Math.min(pts.A.y - 28, pt.y);
          } else if (handleKey === 'A') {
            pts.A.x = Math.min(pts.B.x - 15, pt.x);
            pts.A.y = pts.C.y = Math.max(pts.B.y + 28, pt.y);
          } else if (handleKey === 'C') {
            pts.C.x = Math.max(pts.B.x + 15, pt.x);
            pts.A.y = pts.C.y = Math.max(pts.B.y + 28, pt.y);
          }
        }
        refreshDiagramSVG(figId);
        return;
      }

      // 2. Quadrilateral constraint solver
      if (d.shapeType === 'quadrilateral') {
        const idx = parseInt(handleKey.replace('q', ''), 10);
        const q = d.quadPts;
        if (d.quadPreset === 'rectangle') {
          const opp = (idx + 2) % 4;
          const x1 = Math.min(pt.x, q[opp].x), x2 = Math.max(pt.x, q[opp].x);
          const y1 = Math.min(pt.y, q[opp].y), y2 = Math.max(pt.y, q[opp].y);
          q[0] = { x: x1, y: y1 }; q[1] = { x: x2, y: y1 };
          q[2] = { x: x2, y: y2 }; q[3] = { x: x1, y: y2 };
        } else if (d.quadPreset === 'square') {
          const cx = (q[0].x + q[2].x) / 2;
          const cy = (q[0].y + q[2].y) / 2;
          const half = Math.max(24, Math.min(72, Math.max(Math.abs(pt.x - cx), Math.abs(pt.y - cy))));
          q[0] = { x: cx - half, y: cy - half }; q[1] = { x: cx + half, y: cy - half };
          q[2] = { x: cx + half, y: cy + half }; q[3] = { x: cx - half, y: cy + half };
        } else if (d.quadPreset === 'parallelogram') {
          q[idx].x = pt.x; q[idx].y = pt.y;
          if (idx === 0) { q[1].y = q[0].y; q[2].x = q[3].x + (q[1].x - q[0].x); }
          else if (idx === 1) { q[0].y = q[1].y; q[2].x = q[3].x + (q[1].x - q[0].x); }
          else if (idx === 2) { q[3].y = q[2].y; q[1].x = q[0].x + (q[2].x - q[3].x); }
          else if (idx === 3) { q[2].y = q[3].y; q[0].x = q[1].x - (q[2].x - q[3].x); }
        } else if (d.quadPreset === 'rhombus') {
          const cx = (q[0].x + q[2].x) / 2;
          const cy = (q[0].y + q[2].y) / 2;
          if (idx === 0 || idx === 2) {
            const dy = Math.max(24, Math.min(75, Math.abs(pt.y - cy)));
            q[0] = { x: cx, y: cy - dy }; q[2] = { x: cx, y: cy + dy };
          } else {
            const dx = Math.max(30, Math.min(110, Math.abs(pt.x - cx)));
            q[1] = { x: cx + dx, y: cy }; q[3] = { x: cx - dx, y: cy };
          }
        } else if (d.quadPreset === 'kite') {
          const cx = q[0].x;
          if (idx === 0) q[0].y = Math.min(q[1].y - 16, pt.y);
          else if (idx === 2) q[2].y = Math.max(q[1].y + 20, pt.y);
          else {
            const dx = Math.max(24, Math.min(105, Math.abs(pt.x - cx)));
            q[1] = { x: cx + dx, y: pt.y };
            q[3] = { x: cx - dx, y: pt.y };
          }
        } else if (d.quadPreset === 'right_trap') {
          q[idx].x = pt.x; q[idx].y = pt.y;
          if (idx === 0 || idx === 3) {
            q[0].x = q[3].x = pt.x;
          }
          q[1].y = q[0].y;
          q[2].y = q[3].y;
        } else if (d.quadPreset === 'isosceles_trap') {
          const cx = (q[0].x + q[1].x) / 2;
          if (idx === 0 || idx === 1) {
            const halfTop = Math.max(20, Math.min(95, Math.abs(pt.x - cx)));
            q[0] = { x: cx - halfTop, y: pt.y };
            q[1] = { x: cx + halfTop, y: pt.y };
          } else {
            const halfBot = Math.max(30, Math.min(115, Math.abs(pt.x - cx)));
            q[3] = { x: cx - halfBot, y: pt.y };
            q[2] = { x: cx + halfBot, y: pt.y };
          }
        } else {
          // General Trapezoid: top & bottom remain horizontal parallel bases
          q[idx].x = pt.x;
          if (idx === 0 || idx === 1) q[0].y = q[1].y = pt.y;
          else q[2].y = q[3].y = pt.y;
        }
        refreshDiagramSVG(figId);
        return;
      }

      // 3. Circle points constrained to circle circumference
      // Step 8.2: the extra circle modes' points (screen degrees, center depends on the mode) and lines/rays
      if (d.shapeType === 'circle' && /^(cq|cc)\d$/.test(handleKey)) {
        const deg = Math.round((Math.atan2(pt.y - 98, pt.x - 140) * 180) / Math.PI);
        const i = Number(handleKey.slice(2));
        const key = handleKey.startsWith('cq') ? 'cqAng' : 'ccAng';
        const arr = (Array.isArray(d[key]) ? d[key] : key === 'cqAng' ? [210, 290, 20, 130] : [143, 37]).slice();
        arr[i] = ((deg % 360) + 360) % 360;
        d[key] = arr;
        refreshDiagramSVG(figId);
        return;
      }
      if (d.shapeType === 'circle' && handleKey === 'ctP') {
        d.ctAng = Math.round(Math.max(-35, Math.min(35, (Math.atan2(pt.y - 98, pt.x - 108) * 180) / Math.PI)));
        d.ctDist = Number(Math.max(1.3, Math.min(2.15, Math.hypot(pt.x - 108, pt.y - 98) / 64)).toFixed(2));
        refreshDiagramSVG(figId);
        return;
      }
      if (d.shapeType === 'linesrays' && /^la\d$/.test(handleKey)) {
        // Snap to 5° so angles land on round numbers
        let deg = Math.round(((Math.atan2(LR.cy - pt.y, pt.x - LR.cx) * 180) / Math.PI) / 5) * 5;
        deg = ((deg % 360) + 360) % 360;
        const i = Number(handleKey.slice(2));
        if (d.laMode !== 'rays') {
          if (i === 0) d.laTilt = deg > 180 ? deg - 360 : deg;
          else {
            let alpha = deg - (Number(d.laTilt) || 0);
            alpha = ((alpha % 180) + 180) % 180;
            d.laAlpha = Math.max(15, Math.min(165, alpha));
          }
        } else {
          const rays = (Array.isArray(d.laRays) ? d.laRays : [20, 110, 215]).slice();
          rays[i] = deg;
          d.laRays = rays;
        }
        refreshDiagramSVG(figId);
        return;
      }
      if (d.shapeType === 'circle' && handleKey === 'ucP') {
        // Step 8.1: the unit circle's terminal ray. Snaps to the 16 special angles unless snapping is off;
        // a negative angle stays negative (−45° dragged a little is −40°, not 320°).
        let deg = (Math.atan2(UC.cy - pt.y, pt.x - UC.cx) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        if (d.ucSnap !== false) {
          deg = UC_SPECIAL.concat([360]).reduce((best, v) => (Math.abs(v - deg) < Math.abs(best - deg) ? v : best), 0) % 360;
        } else {
          deg = Math.round(deg) % 360;
        }
        const prev = Number(d.ucAngle) || 0;
        if (prev < 0 && deg > 0) deg -= 360;
        d.ucAngle = deg;
        d.ucAngleText = '';
        d.ucPointText = '';
        refreshDiagramSVG(figId);
        return;
      }
      if (d.shapeType === 'circle') {
        const deg = (Math.atan2(pt.y - 98, pt.x - 140) * 180) / Math.PI;
        if (handleKey === 'cA') d.cAngA = Math.round(deg);
        else if (handleKey === 'cB') d.cAngB = Math.round(deg);
        else if (handleKey === 'cC') d.cAngC = Math.round(deg);
        refreshDiagramSVG(figId);
        return;
      }

      // 4. Regular n-gon radius resize handle
      if (d.shapeType === 'ngon' && handleKey === 'ngonR') {
        const n = Math.max(3, Math.min(20, parseInt(d.ngonSides, 10) || 6));
        const dist = Math.hypot(pt.x - 140, pt.y - ngonCenterY(n));
        d.ngonR = Math.max(36, Math.min(78, Math.round(dist)));
        refreshDiagramSVG(figId);
        return;
      }

      // 5. Irregular polygon vertices
      if (d.shapeType === 'irregular') {
        const idx = parseInt(handleKey.replace('irr', ''), 10);
        if (d.irrVertices[idx]) {
          d.irrVertices[idx].x = d.irrSnapGrid ? Math.round(pt.x / 10) * 10 : Math.round(pt.x);
          d.irrVertices[idx].y = d.irrSnapGrid ? Math.round(pt.y / 10) * 10 : Math.round(pt.y);
          refreshDiagramSVG(figId);
        }
        return;
      }

      // 6. Segment addition points constrained along the horizontal line
      if (d.shapeType === 'segaddition') {
        const idx = parseInt(handleKey.replace('sa', ''), 10);
        const count = d.saPointCount || 3;
        const minX = idx === 0 ? 28 : d.saXs[idx - 1] + 24;
        const maxX = idx === count - 1 ? 252 : d.saXs[idx + 1] - 24;
        d.saXs[idx] = Math.max(minX, Math.min(maxX, Math.round(pt.x)));
        refreshDiagramSVG(figId);
        return;
      }

      // 7. Angle addition rays constrained around the vertex, anywhere from 0 to 180 degrees
      if (d.shapeType === 'angleaddition') {
        const idx = parseInt(handleKey.replace('aa', ''), 10);
        const count = d.aaRayCount === 4 ? 4 : 3;
        if (d.aaRightAngle && (idx === 0 || idx === count - 1)) return; // outer rays hold the 90 degree angle
        let rawDeg = (-Math.atan2(pt.y - AA_VY, pt.x - (Number.isFinite(d.aaVx) ? d.aaVx : AA_VX)) * 180) / Math.PI;
        if (rawDeg < 0) rawDeg = rawDeg < -90 ? 180 : 0; // pointer below the vertex: pin to the nearest end
        const clampedDeg = Math.max(0, Math.min(180, Math.round(rawDeg)));
        const minA = idx === 0 ? 0 : d.aaRayAngles[idx - 1] + AA_MIN_GAP;
        const maxA = idx === count - 1 ? 180 : d.aaRayAngles[idx + 1] - AA_MIN_GAP;
        d.aaRayAngles[idx] = Math.max(minA, Math.min(maxA, clampedDeg));
        refreshDiagramSVG(figId);
        return;
      }

      // 8. Number line draggable values
      if (d.shapeType === 'numberline') {
        const min = numOr(d.nlMin, -5);
        const max = numOr(d.nlMax, 5);
        const step = Math.max(0.25, Number(d.nlStep) || 1);
        const ratio = Math.max(0, Math.min(1, (pt.x - 30) / 220));
        const rawVal = min + ratio * (max - min);
        const snapped = Math.round(rawVal / step) * step;
        if (handleKey === 'nl1') d.nlVal1 = Number(snapped.toFixed(2));
        else if (handleKey === 'nl2') d.nlVal2 = Number(snapped.toFixed(2));
        refreshDiagramSVG(figId);
        return;
      }

      // 9. Coordinate plane draggable points
      if (d.shapeType === 'coordplane') {
        const idx = parseInt(handleKey.replace('cp', ''), 10);
        const W = getCoordWindow(d);
        const svgEl = document.querySelector(`#svg-host-${figId} svg`);
        // The plot's left edge moves right when there's a y title or long y numbers; read it from the drawing
        const frame = svgEl && svgEl.querySelector('rect');
        const xL = frame ? Number(frame.getAttribute('x')) : 32;
        const xR = 248;
        if (d.cpPoints[idx] && W.xMax > W.xMin && W.yMax > W.yMin) {
          const gx = W.xMin + ((pt.x - xL) / (xR - xL)) * (W.xMax - W.xMin);
          const gy = W.yMax - ((pt.y - 20) / 156) * (W.yMax - W.yMin);
          const snap = (v, unit) => Number((Math.round(v / unit) * unit).toFixed(6));
          d.cpPoints[idx].x = Math.max(W.xMin, Math.min(W.xMax, snap(gx, W.xPi ? W.xStep : coordSnapUnit(W.xStep))));
          d.cpPoints[idx].y = Math.max(W.yMin, Math.min(W.yMax, snap(gy, coordSnapUnit(W.yStep))));
          refreshDiagramSVG(figId);
        }
        return;
      }

      // 10. Similarity & Congruence draggable handles
      if (d.shapeType === 'simcong') {
        if (d.simMode === 'bowtie') {
          const bt = d.btPts;
          if (handleKey === 'btA') {
            bt.A.x = Math.min(bt.B.x - 30, pt.x);
            if (d.simParallel) bt.A.y = bt.B.y = Math.min(bt.D.y - 48, pt.y);
            else bt.A.y = Math.min(bt.D.y - 40, pt.y);
          } else if (handleKey === 'btB') {
            bt.B.x = Math.max(bt.A.x + 30, pt.x);
            if (d.simParallel) bt.A.y = bt.B.y = Math.min(bt.D.y - 48, pt.y);
            else bt.B.y = Math.min(bt.E.y - 40, pt.y);
          } else if (handleKey === 'btD') {
            bt.D.x = Math.min(bt.E.x - 30, pt.x);
            if (d.simParallel) bt.D.y = bt.E.y = Math.max(bt.A.y + 48, pt.y);
            else bt.D.y = Math.max(bt.A.y + 40, pt.y);
          } else if (handleKey === 'btE') {
            bt.E.x = Math.max(bt.D.x + 30, pt.x);
            if (d.simParallel) bt.D.y = bt.E.y = Math.max(bt.A.y + 48, pt.y);
            else bt.E.y = Math.max(bt.B.y + 40, pt.y);
          }
          refreshDiagramSVG(figId);
          return;
        }

        if (d.simMode === 'nested') {
          const np = d.nstPts;
          if (handleKey === 'nstA') {
            np.A.x = Math.max(np.B.x + 15, Math.min(np.C.x - 15, pt.x));
            np.A.y = Math.min(np.B.y - 50, pt.y);
          } else if (handleKey === 'nstB') {
            np.B.x = Math.min(np.A.x - 15, pt.x);
            np.B.y = np.C.y = Math.max(np.A.y + 50, pt.y);
          } else if (handleKey === 'nstC') {
            np.C.x = Math.max(np.A.x + 15, pt.x);
            np.B.y = np.C.y = Math.max(np.A.y + 50, pt.y);
          } else if (handleKey === 'nstD') {
            const dy = np.B.y - np.A.y;
            if (dy > 10) {
              const rawT = (pt.y - np.A.y) / dy;
              d.nstRatio = Math.max(0.24, Math.min(0.82, Number(rawT.toFixed(2))));
            }
          }
          refreshDiagramSVG(figId);
          return;
        }

        if (d.simMode === 'shared') {
          const sp = d.shPts;
          if (handleKey === 'shB') {
            sp.B.x = sp.D.x = Math.max(85, Math.min(195, pt.x));
            sp.B.y = Math.min(sp.D.y - 45, pt.y);
          } else if (handleKey === 'shD') {
            sp.B.x = sp.D.x = Math.max(85, Math.min(195, pt.x));
            sp.D.y = Math.max(sp.B.y + 45, pt.y);
          } else if (handleKey === 'shA') {
            sp.A.x = Math.min(sp.B.x - 28, pt.x);
            sp.A.y = pt.y;
          } else if (handleKey === 'shC') {
            sp.C.x = Math.max(sp.B.x + 28, pt.x);
            sp.C.y = pt.y;
          }
          refreshDiagramSVG(figId);
          return;
        }
      }
    }

    function endSVGDrag() {
      if (!activeSVGDrag) return;
      const { figId, releaseTouch, handleKey } = activeSVGDrag;
      const rotStartAngle = activeSVGDrag.startRot;
      if (releaseTouch) releaseTouch();
      lastSVGDragEndAt = performance.now();   // the click that ends a drag must not open a label rename
      activeSVGDrag = null;
      // Draw the final position now instead of waiting for the next frame
      if (dragRedrawFrame !== null) {
        cancelAnimationFrame(dragRedrawFrame);
        dragRedrawFrame = null;
        drawDiagramNow(figId);
      }
      const ref = findFigure(figId);
      const endedType = ref ? ref.fig.diagram.shapeType : '';
      // The unit circle's editor shows the angle and the automatic labels, so it redraws too (Step 8.1)
      if (handleKey === '__rotate' && ref && (Number(ref.fig.diagram.figRotate) || 0) === rotStartAngle) undoStack.pop();   // no turn, no undo step
      if (handleKey === '__rotate' && ref) {
        renderProblem(ref.prob.id);   // the box refits the turned figure, and the Rotate setting shows the new angle
      } else if (endedType === 'coordplane' || endedType === 'numberline' || (endedType === 'circle' && ref.fig.diagram.circlePreset === 'unit') || endedType === 'linesrays') {
        renderProblem(ref.prob.id);
      } else if (endedType === 'angleaddition') {
        refreshDiagramSVG(figId);
      }
      persistWorksheetToStorage();
    }

    window.addEventListener('mousemove', handleGlobalSVGDragMove);
    window.addEventListener('touchmove', handleGlobalSVGDragMove, { passive: false });
    window.addEventListener('mouseup', endSVGDrag);
    window.addEventListener('touchend', endSVGDrag);
    window.addEventListener('touchcancel', endSVGDrag);

