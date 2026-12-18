    /*
     * FIGURE ACTIONS (roadmap Step 10.5: moved out of anvil/problem-actions.js unchanged)
     * Everything that edits a figure once it exists: its settings, points, curves, table cells, plots, and
     * redrawing it. Part of the shared engine, so any app that shows figures can use the figure editor.
     * Each app supplies renderProblem(id) and renderProblems() (see src/builds/anvil.txt).
     */
    // Window settings (Step 5.1). Turning "Separate y" on starts the y window as a copy of the x window.
    function setCoordWindowProp(d, prop, val) {
      // Step 5.3: x labels in multiples of π. Switching on starts a −2π to 2π window; switching off rounds back to whole numbers.
      if (prop === 'cpXPi') {
        const mode = Number(val) === 2 || Number(val) === 4 ? Number(val) : 0;
        const wasPi = d.cpXPi === 2 || d.cpXPi === 4;
        d.cpXPi = mode;
        if (mode && !wasPi) {
          const yW = getCoordWindow({ ...d, cpXPi: 0 });
          d.cpMin = -2 * Math.PI; d.cpMax = 2 * Math.PI;
          if (!d.cpSeparateY) { d.cpSeparateY = true; d.cpYMin = Math.max(-5, yW.yMin); d.cpYMax = Math.min(5, yW.yMax); d.cpYStep = 1; }
        } else if (!mode && wasPi) {
          d.cpMin = Math.floor(d.cpMin); d.cpMax = Math.ceil(d.cpMax); d.cpStep = 1;
        }
        return;
      }
      // x Min/Max typed in units of π while π labels are on
      if (prop === 'cpMinPi' || prop === 'cpMaxPi') {
        const n = Number(val);
        if (!Number.isFinite(n)) return;
        d[prop === 'cpMinPi' ? 'cpMin' : 'cpMax'] = n * Math.PI;
        return;
      }
      if (prop === 'cpSeparateY') {
        d.cpSeparateY = !!val;
        if (d.cpSeparateY) {
          const W = getCoordWindow({ ...d, cpSeparateY: false });
          d.cpYMin = W.xMin; d.cpYMax = W.xMax; d.cpYStep = W.xStep;
        }
        return;
      }
      if (/Step$/.test(prop)) {
        const n = Number(val);
        if (!(n > 0)) return;
        d[prop] = n;
        return;
      }
      if (prop === 'cpXTitle' || prop === 'cpYTitle' || prop === 'cpMidline') { d[prop] = String(val); return; }
      d[prop] = typeof val === 'number' ? val : Number(val);
    }

    function updateCoordWindow(figId, prop, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      setCoordWindowProp(ref.fig.diagram, prop, val);
      renderProblem(ref.prob.id);
    }

    // Step 6.6: set the x and y windows to fit the pasted data (undoable), and name the axes from a header row
    function fitCoordWindowToData(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const { pairs, header } = parseXYData(d.cpData);
      if (!pairs.length) { showToast('Paste some x, y pairs first'); return; }
      commitChange(ref.prob.id, () => {
        const fx = fitAxisToData(Math.min(...pairs.map(p => p.x)), Math.max(...pairs.map(p => p.x)));
        const fy = fitAxisToData(Math.min(...pairs.map(p => p.y)), Math.max(...pairs.map(p => p.y)));
        d.cpXPi = 0;
        d.cpMin = fx.min; d.cpMax = fx.max; d.cpStep = fx.step;
        d.cpSeparateY = true;
        d.cpYMin = fy.min; d.cpYMax = fy.max; d.cpYStep = fy.step;
        d.cpShowNumbers = true;
        if (header && header.length >= 2) {
          if (!String(d.cpXTitle || '').trim()) d.cpXTitle = header[0];
          if (!String(d.cpYTitle || '').trim()) d.cpYTitle = header[1];
        }
      });
      showToast('Window fits the data (Undo puts it back)');
    }

    // A figure stores settings for every figure type, so switching types keeps the rest: going back restores what you had.
    // Defaults fill in any setting an older saved worksheet doesn't have yet.
    function switchDiagramType(existing, shapeType) {
      if (!existing) return getDefaultDiagramState(shapeType);
      return { ...getDefaultDiagramState(shapeType), ...existing, shapeType };
    }

    function resetDiagramToDefaults(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      commitChange(ref.prob.id, () => { ref.fig.diagram = getDefaultDiagramState(ref.fig.diagram.shapeType); });
      showToast('Figure reset to its starting settings. Press Undo to get yours back.');
    }

    // While a figure is being dragged, redraw at most once per screen frame and save only when the drag ends (audit B1)
    let dragRedrawFrame = null;

    function drawDiagramNow(figId) {
      const ref = findFigure(figId);
      const host = document.getElementById(`svg-host-${figId}`);
      if (ref && host) {
        host.innerHTML = generateGeometrySVG(ref.fig.diagram, figId);
      }
    }

    function refreshDiagramSVG(figId) {
      if (activeSVGDrag && activeSVGDrag.figId === figId) {
        if (dragRedrawFrame === null) {
          dragRedrawFrame = requestAnimationFrame(() => { dragRedrawFrame = null; drawDiagramNow(figId); });
        }
        return;
      }
      drawDiagramNow(figId);
      persistWorksheetToStorage();
    }

    function updateDiagramProp(figId, key, val, fullRerender = false) {
      const ref = findFigure(figId);
      if (!ref) return;
      const prob = ref.prob;
      const d = ref.fig.diagram;

      if (key === 'shapeType') {
        commitChange(prob.id, () => { ref.fig.diagram = switchDiagramType(d, val); });
        return;
      }

      if (key === 'preset') {
        d.preset = val;
        d.triPts = getTrianglePresetCoords(val);
        if (val === 'right') {
          d.rightAngle = true;
          d.showAltitude = false;
          d.angA = '';
          d.sideAB = '6 cm';
          d.sideAC = '8 cm';
          d.sideBC = 'x';
        } else if (val === 'obtuse') {
          d.rightAngle = false;
          d.showAltitude = true;
          d.angA = '120°';
          d.sideAB = '9 cm';
          d.sideAC = '14 cm';
          d.sideBC = '';
        } else if (val === 'acute') {
          d.rightAngle = false;
          d.showAltitude = false;
          d.angA = '65°';
          d.angB = '55°';
          d.sideAB = '';
          d.sideAC = '12 cm';
          d.sideBC = '';
        } else if (val === 'isosceles') {
          d.rightAngle = false;
          d.showAltitude = false;
          d.tickAB = true;
          d.tickBC = true;
          d.angA = '';
          d.sideAB = '10 cm';
          d.sideBC = '10 cm';
          d.sideAC = '12 cm';
        }
        renderProblem(prob.id);
        return;
      }

      if (key === 'quadPreset') {
        d.quadPreset = val;
        d.quadPts = getQuadPresetCoords(val);
        d.qDiagRightAngle = (val === 'rhombus' || val === 'square' || val === 'kite');
        renderProblem(prob.id);
        return;
      }

      if (key === 'aaRightAngle') {
        d.aaRightAngle = !!val;
        if (d.aaRightAngle) {
          const count = d.aaRayCount === 4 ? 4 : 3;
          const a = normalizeAngleAddition(d);
          // Spread the inner rays evenly inside the new 90 degree angle
          for (let i = 1; i < count - 1; i++) a[i] = a[0] + Math.round((90 * i) / (count - 1));
          if (/^\s*\d+(\.\d+)?\s*°?\s*$/.test(d.aaTotalLabel || '')) d.aaTotalLabel = '90°';
        }
        renderProblem(prob.id);
        return;
      }

      if (key === 'saPointCount') {
        d.saPointCount = Number(val) === 4 ? 4 : 3;
        spreadSegmentPoints(d);
        renderProblem(prob.id);
        return;
      }

      if (key === 'ngonSides') {
        d.ngonSides = Math.max(3, Math.min(20, parseInt(val, 10) || 6));
        renderProblem(prob.id);
        return;
      }

      d[key] = val;
      // Step 6.2: dotplots and histograms show a live summary (n, bins) under their settings
      const statLine = document.getElementById(`stat-sum-${figId}`);
      if (statLine) statLine.innerHTML = statFigureSummaryLine(d);
      // Step 6.6: scatterplot data count under the paste box
      const dataLine = key === 'cpData' ? document.getElementById(`cp-data-sum-${figId}`) : null;
      if (dataLine) dataLine.innerHTML = coordDataSummary(d);
      // Step 6.3: keep the stem-and-leaf Key box's hint in step with the automatic key
      const slKeyBox = d.shapeType === 'stemleaf' ? document.getElementById(`sl-key-${figId}`) : null;
      if (slKeyBox) { const L = stemLeafLayout(d); slKeyBox.placeholder = L.error ? 'Key: 7 | 4 = 74' : stemLeafAutoKey(L); }
      if (fullRerender) {
        renderProblem(prob.id);
      } else {
        refreshDiagramSVG(figId);
      }
    }

    function setFigureNameSlot(figId, key, idx, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const v = String(val).slice(0, 8);
      if (idx === null) d[key] = v;
      else { if (!Array.isArray(d[key])) d[key] = []; d[key][idx] = v; }
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    function setSimVertexName(figId, key, k, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      if (!d[key] || typeof d[key] !== 'object') d[key] = {};
      d[key][k] = String(val).slice(0, 6);
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    function handleDiagramInput(figId, key, inputEl) {
      let val = inputEl.value;
      const replaced = val
        .replace(/deg|\^o/gi, '°')
        .replace(/sqrt/gi, '√')
        .replace(/\bpi\b/gi, 'π')
        .replace(/<=/g, '≤')
        .replace(/>=/g, '≥')
        .replace(/!=/g, '≠')
        .replace(/\+-/g, '±');
      if (replaced !== val) {
        inputEl.value = replaced;
        val = replaced;
      }
      updateDiagramProp(figId, key, val, false);
    }

    function appendDegreeToDiagramField(figId, key) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      const cur = String(ref.fig.diagram[key] || '');
      if (!cur.endsWith('°')) {
        ref.fig.diagram[key] = cur + '°';
        renderProblem(prob.id);
      }
    }

    function updateTableOrMatrixCell(figId, kind, r, c, val) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      if (kind === 'table') ref.fig.diagram.tblCells[r][c] = val;
      else ref.fig.diagram.matCells[r][c] = val;
      refreshDiagramSVG(figId);
    }

    /*
     * DATA TABLE TOTALS AND BLANKS (Step 4.3)
     */
    const tableBlankPicking = new Set();   // figure ids whose cell boxes are in "choose blank cells" mode (not saved)

    function toggleTableBlankPicking(figId) {
      if (tableBlankPicking.has(figId)) tableBlankPicking.delete(figId); else tableBlankPicking.add(figId);
      const ref = findFigure(figId);
      if (ref) renderProblem(ref.prob.id);
    }

    function toggleTableBlank(figId, r, c) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const key = `${r},${c}`;
      const list = new Set(Array.isArray(d.tblBlanks) ? d.tblBlanks : []);
      if (list.has(key)) list.delete(key); else list.add(key);
      d.tblBlanks = [...list];
      renderProblem(ref.prob.id);
    }

    // Step 6.7: blanks for the S / R-Sq / R-Sq(adj) line of regression output
    function toggleTableBlankKey(figId, key) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const list = new Set(Array.isArray(d.tblBlanks) ? d.tblBlanks : []);
      if (list.has(key)) list.delete(key); else list.add(key);
      d.tblBlanks = [...list];
      renderProblem(ref.prob.id);
    }

    // Step 6.7: the computer-output layout with example numbers for the teacher to type over (nothing is computed)
    function applyRegressionTablePreset(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      commitChange(ref.prob.id, () => fillRegressionPreset(ref.fig.diagram));
      showToast('Regression output: type your own numbers over the examples (Undo puts your table back)');
    }

    function fillRegressionPreset(d) {
      {
        const ex = [['Predictor', 'Coef', 'SE Coef', 'T', 'P'], ['Constant', '56.21', '1.832', '30.68', '0.000'], ['Hours', '4.907', '0.4105', '11.95', '0.000']];
        d.tblCells = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (ex[r] && ex[r][c]) || ''));
        d.tblRows = 3; d.tblCols = 5;
        d.tblStyle = 'regression';
        d.tblHeaderRow = true; d.tblHeaderCol = false; d.tblTotalRow = false; d.tblTotalCol = false;
        d.tblBlanks = [];
        d.tblRegS = '3.124'; d.tblRegRSq = '88.8%'; d.tblRegRSqAdj = '88.2%';
      }
    }

    // Turning a Total row or column on labels it "Total" when its header cell is empty
    function setTableTotal(figId, which, on) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const rows = d.tblRows || 4, cols = d.tblCols || 2;
      if (which === 'row') {
        d.tblTotalRow = !!on;
        if (on && d.tblHeaderCol && !String(d.tblCells[rows - 1][0] || '').trim()) d.tblCells[rows - 1][0] = 'Total';
      } else {
        d.tblTotalCol = !!on;
        if (on && d.tblHeaderRow && !String(d.tblCells[0][cols - 1] || '').trim()) d.tblCells[0][cols - 1] = 'Total';
      }
      renderProblem(ref.prob.id);
    }

    // Add up the body cells into the Total row and column. A sum is skipped (left as is) when a cell in it isn't a number.
    function calculateTableTotals(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const rows = d.tblRows || 4, cols = d.tblCols || 2;
      const r0 = d.tblHeaderRow ? 1 : 0, c0 = d.tblHeaderCol ? 1 : 0;
      const rEnd = d.tblTotalRow ? rows - 1 : rows, cEnd = d.tblTotalCol ? cols - 1 : cols;
      const num = s => {
        const t = String(s || '').trim().replace(/−/g, '-').replace(/,/g, '');
        if (t === '') return 0;
        return /^-?\d*\.?\d+$/.test(t) ? Number(t) : NaN;
      };
      const fmt = n => String(Math.round(n * 10000) / 10000);
      let skipped = 0;
      // Add up a list of cells. Returns null when they're all empty (nothing to total) and NaN when one isn't a number.
      const total = list => (list.every(v => !String(v || '').trim()) ? null : list.reduce((s, v) => s + num(v), 0));
      const put = (r, c, sum) => { if (sum === null) return; if (Number.isNaN(sum)) skipped++; else d.tblCells[r][c] = fmt(sum); };
      commitChange(ref.prob.id, () => {
        const cells = d.tblCells;
        const body = [];
        for (let r = r0; r < rEnd; r++) for (let c = c0; c < cEnd; c++) body.push(cells[r][c]);
        if (d.tblTotalRow) {
          for (let c = c0; c < cEnd; c++) put(rows - 1, c, total(cells.slice(r0, rEnd).map(row => row[c])));
        }
        if (d.tblTotalCol) {
          for (let r = r0; r < rEnd; r++) put(r, cols - 1, total(cells[r].slice(c0, cEnd)));
        }
        if (d.tblTotalRow && d.tblTotalCol) put(rows - 1, cols - 1, total(body));
      });
      showToast(skipped ? `Totals calculated. ${skipped} skipped because a cell isn't a number.` : 'Totals calculated');
    }

    function addIrregularVertex(figId) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      const vList = ref.fig.diagram.irrVertices;
      if (vList.length >= 10) return;
      const nextLetter = String.fromCharCode(65 + vList.length);
      const last = vList[vList.length - 1];
      const first = vList[0];
      vList.push({
        x: Math.round((last.x + first.x) / 2),
        y: Math.round((last.y + first.y) / 2),
        label: nextLetter,
        angle: '',
        side: ''
      });
      renderProblem(prob.id);
    }

    function removeIrregularVertex(figId, idx) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      if (ref.fig.diagram.irrVertices.length <= 3) return;
      ref.fig.diagram.irrVertices.splice(idx, 1);
      renderProblem(prob.id);
    }

    function adjustParallelLines(figId, delta) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      ref.fig.diagram.plCount = Math.max(2, Math.min(4, (ref.fig.diagram.plCount || 2) + delta));
      renderProblem(prob.id);
    }

    function adjustTransversals(figId, delta) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      ref.fig.diagram.trCount = Math.max(1, Math.min(3, (ref.fig.diagram.trCount || 1) + delta));
      renderProblem(prob.id);
    }

    function selectParallelIntersection(figId, ixKey) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      ref.fig.diagram.plSelectedIx = ixKey;
      renderProblem(prob.id);
    }

    function updateParallelIntersectionAngle(figId, ixKey, corner, val) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      if (!ref.fig.diagram.plAngles) ref.fig.diagram.plAngles = {};
      if (!ref.fig.diagram.plAngles[ixKey]) ref.fig.diagram.plAngles[ixKey] = { tl: '', tr: '', br: '', bl: '' };
      ref.fig.diagram.plAngles[ixKey][corner] = val;
      refreshDiagramSVG(figId);
    }

    function addCoordPoint(figId) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      if (!ref.fig.diagram.cpPoints) ref.fig.diagram.cpPoints = [];
      const nextLabel = String.fromCharCode(65 + (ref.fig.diagram.cpPoints.length % 26));
      // A new point starts at the origin, or at the window's lower-left corner when the origin is off the grid
      const W = getCoordWindow(ref.fig.diagram);
      const inside = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      ref.fig.diagram.cpPoints.push({ x: inside(0, W.xMin, W.xMax), y: inside(0, W.yMin, W.yMax), label: nextLabel });
      renderProblem(prob.id);
      persistWorksheetToStorage();
    }

    function updateCoordPoint(figId, idx, field, val) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref || !ref.fig.diagram.cpPoints || !ref.fig.diagram.cpPoints[idx]) return;
      if (field === 'vecFrom') {
        // '' = a plain point, -1 = from the origin, n = from point n
        if (val === '' || val === null) delete ref.fig.diagram.cpPoints[idx].vecFrom;
        else ref.fig.diagram.cpPoints[idx].vecFrom = Number(val);
        renderProblem(prob.id);
        persistWorksheetToStorage();
        return;
      }
      ref.fig.diagram.cpPoints[idx][field] = (field === 'x' || field === 'y') ? Number(val) : ((field === 'open' || field === 'vecDashed') ? !!val : val);
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    function removeCoordPoint(figId, idx) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref || !ref.fig.diagram.cpPoints) return;
      ref.fig.diagram.cpPoints.splice(idx, 1);
      // Vectors drawn from the removed point start at the origin instead; later points move down one place
      ref.fig.diagram.cpPoints.forEach(p => {
        if (!Number.isInteger(p.vecFrom) || p.vecFrom < 0) return;
        if (p.vecFrom === idx) p.vecFrom = -1;
        else if (p.vecFrom > idx) p.vecFrom -= 1;
      });
      renderProblem(prob.id);
      persistWorksheetToStorage();
    }

    function addCoordCurve(figId) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref) return;
      if (!ref.fig.diagram.cpCurves) ref.fig.diagram.cpCurves = [];
      if (ref.fig.diagram.cpCurves.length >= 6) return;

      const palette = ['#4f46e5', '#0d9488', '#e11d48', '#d97706', '#7c3aed', '#0284c7'];
      const color = palette[ref.fig.diagram.cpCurves.length % palette.length];

      ref.fig.diagram.cpCurves.push({ expr: '', color, label: '' });
      renderProblem(prob.id);
      persistWorksheetToStorage();
    }

    // Step 6.1 boxplots. field is 'name', 'mode', 'data' or 'summary.min' (… q1, med, q3, max).
    function updateBoxplot(figId, idx, field, val) {
      const ref = findFigure(figId);
      if (!ref || !ref.fig.diagram.bpPlots || !ref.fig.diagram.bpPlots[idx]) return;
      const d = ref.fig.diagram, p = d.bpPlots[idx];
      if (field === 'mode') {
        // Switching to a summary fills it from the data when there is some, so nothing has to be retyped
        if (val === 'summary' && p.mode !== 'summary') {
          const s = boxplotStats(p, false);
          if (!s.error) p.summary = { min: String(s.min), q1: String(s.q1), med: String(s.med), q3: String(s.q3), max: String(s.max) };
        }
        p.mode = val;
        renderProblem(ref.prob.id);
        persistWorksheetToStorage();
        return;
      }
      if (field.startsWith('summary.')) { p.summary = p.summary || {}; p.summary[field.slice(8)] = val; }
      else p[field] = val;
      const line = document.getElementById(`bp-sum-${figId}-${idx}`);
      if (line) line.innerHTML = boxplotSummaryLine(p, d.bpOutliers !== false);
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 6.5: Venn region values ('value:onlyA') and blank checkboxes ('blank:onlyA')
    function updateVenn(figId, field, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const [kind, region] = field.split(':');
      if (kind === 'value') {
        d.vnValues = Object.assign({}, d.vnValues || {}, { [region]: val });
      } else {
        const set = new Set(Array.isArray(d.vnBlanks) ? d.vnBlanks : []);
        if (val) set.add(region); else set.delete(region);
        d.vnBlanks = [...set];
      }
      const line = document.getElementById(`stat-sum-${figId}`);
      if (line) line.innerHTML = statFigureSummaryLine(d);
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 6.5: one branch of a probability tree ('name', 'prob' or 'blank')
    function updateTreeBranch(figId, path, field, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      d.trEdges = Object.assign({}, d.trEdges || {});
      d.trEdges[path] = Object.assign({}, treeBranch(d, path), { [field]: val });
      const line = document.getElementById(`stat-sum-${figId}`);
      if (line) line.innerHTML = statFigureSummaryLine(d);
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 7.3: slope field inputs refresh only the drawing, so typing keeps its place
    function updateSlopeField(figId, key, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      ref.fig.diagram[key] = val;
      if (key === 'cpSlopeField') {
        const note = document.getElementById(`slope-err-${figId}`);
        if (note) note.classList.toggle('hidden', !String(val).trim() || !!compileSlopeExpr(val));
      }
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 8.2: one entry of a list setting (a vertex letter, an angle label); redraws the picture only
    function updateDiagramListItem(figId, key, idx, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const arr = Array.isArray(d[key]) ? d[key].slice() : [];
      while (arr.length <= idx) arr.push('');
      arr[idx] = String(val);
      d[key] = arr;
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 8.3: exterior angles at every vertex (one going-around direction) or at none
    function setAllExteriorAngles(figId, mode) {
      const ref = findFigure(figId);
      if (!ref) return;
      commitChange(ref.prob.id, () => {
        const d = ref.fig.diagram;
        d.extModes = polygonFigureVertices(d).map(() => mode);
      });
    }

    // Step 8.2: rays from one point, 2 to 8; new rays go in the middle of the widest opening
    function setLineRayCount(figId, raw) {
      const ref = findFigure(figId);
      if (!ref) return;
      const n = Math.max(2, Math.min(8, Math.round(Number(raw)) || 3));
      commitChange(ref.prob.id, () => {
        const d = ref.fig.diagram;
        let rays = lineRayDirections(Object.assign({}, d, { laMode: 'rays' }));
        while (rays.length > n) rays.pop();
        while (rays.length < n) {
          const wide = lineRayGaps(rays).reduce((a, b) => (b.size > a.size ? b : a));
          rays.push(Math.round((wide.start + wide.size / 2) / 5) * 5 % 360);
        }
        d.laRays = rays;
      });
    }

    // Step 8.1: the unit circle's angle box takes degrees or radians; the drawing updates as you type, the editor stays put
    function updateUnitCircleAngle(figId, raw) {
      const ref = findFigure(figId);
      if (!ref) return;
      const deg = parseUnitCircleAngle(raw);
      const note = document.getElementById(`uc-angle-err-${figId}`);
      if (note) note.classList.toggle('hidden', Number.isFinite(deg) || !String(raw).trim());
      if (!Number.isFinite(deg)) return;
      ref.fig.diagram.ucAngle = Math.max(-1080, Math.min(1080, deg));
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Step 7.1: sign chart edits. Typing and ticking refresh only the drawing (keeps focus); add/remove are undoable.
    function updateSignChart(figId, kind, i, field, val) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const { points, intervals } = signChartParts(d);
      d.nlSignPoints = points.map(p => Object.assign({}, p));
      d.nlSignIntervals = intervals.map(iv => Object.assign({}, iv));
      const list = kind === 'point' ? d.nlSignPoints : d.nlSignIntervals;
      if (!list[i]) return;
      list[i][field] = val;
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    function addSignPoint(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const { points, intervals } = signChartParts(d);
      if (points.length >= 6) return;
      commitChange(ref.prob.id, () => {
        d.nlSignPoints = [...points, { label: '', mark: '0' }];
        d.nlSignIntervals = [...intervals, { sign: '', blank: false }];
      });
    }

    function removeSignPoint(figId, i) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      const { points, intervals } = signChartParts(d);
      commitChange(ref.prob.id, () => {
        d.nlSignPoints = points.filter((_, k) => k !== i);
        d.nlSignIntervals = intervals.filter((_, k) => k !== i + 1);   // the interval to its right merges into the left one
      });
    }

    function addBoxplot(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      const d = ref.fig.diagram;
      d.bpPlots = d.bpPlots || [];
      if (d.bpPlots.length >= 3) return;
      commitChange(ref.prob.id, () => { d.bpPlots.push({ name: '', mode: 'data', data: '', summary: { min: '', q1: '', med: '', q3: '', max: '' } }); });
    }

    function removeBoxplot(figId, idx) {
      const ref = findFigure(figId);
      if (!ref || !ref.fig.diagram.bpPlots || ref.fig.diagram.bpPlots.length <= 1) return;
      commitChange(ref.prob.id, () => { ref.fig.diagram.bpPlots.splice(idx, 1); });
    }

    function removeCoordCurve(figId, idx) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref || !ref.fig.diagram.cpCurves) return;
      ref.fig.diagram.cpCurves.splice(idx, 1);
      // Shading between two equations follows the other equation's new place; shading against the removed one stops
      ref.fig.diagram.cpCurves.forEach(c => {
        if (!Number.isInteger(c.shade)) return;
        if (c.shade === idx) delete c.shade;
        else if (c.shade > idx) c.shade -= 1;
      });
      renderProblem(prob.id);
      persistWorksheetToStorage();
    }

    function updateCoordCurve(figId, idx, field, val) {
      const ref = findFigure(figId);
      const prob = ref && ref.prob;
      if (!ref || !ref.fig.diagram.cpCurves || !ref.fig.diagram.cpCurves[idx]) return;
      if (field === 'shade') {
        // '' = none, 'axis' = to the x-axis, a number = between this and that equation. The from/to boxes appear, so redraw the editor.
        const c = ref.fig.diagram.cpCurves[idx];
        if (val === '' || val === null) delete c.shade;
        else c.shade = val === 'axis' ? 'axis' : Number(val);
        renderProblem(prob.id);
        persistWorksheetToStorage();
        return;
      }
      ref.fig.diagram.cpCurves[idx][field] = val;
      if (field === 'expr') {
        const note = document.getElementById(`curve-err-${figId}-${idx}`);
        if (note) note.classList.toggle('hidden', !val.trim() || !!compileMathRelation(val) || !!compileParametric(val));
        const arrows = document.getElementById(`par-arrows-${figId}-${idx}`);
        if (arrows) arrows.classList.toggle('hidden', !compileParametric(val));
      }
      if (field === 'domain') {
        const note = document.getElementById(`domain-err-${figId}-${idx}`);
        if (note) note.classList.toggle('hidden', !!parseDomain(val));
      }
      refreshDiagramSVG(figId);
      persistWorksheetToStorage();
    }

    // Point names some figures store but show no settings box for: [key, index or letter or null, default]
    function figureNameSlots(d) {
      const arr = (key, defs) => defs.map((def, i) => [key, i, def]);
      const t = d.shapeType;
      if (t === 'quadrilateral') return ['qA', 'qB', 'qC', 'qD'].map((k, i) => [k, null, 'ABCD'[i]]);
      if (t === 'circle') return [['cCenter', null, 'O'], ['cA', null, 'A'], ['cB', null, 'B'], ['cC', null, 'C']];
      if (t === 'segaddition') return arr('saPoints', (d.saPoints || []).map(() => ''));
      if (t === 'angleaddition') return [['aaVertex', null, 'O'], ...arr('aaRays', (d.aaRays || []).map(() => ''))];
      if (t === 'transversal') return [...arr('plLabels', (d.plLabels || []).map(() => '')), ...arr('trLabels', (d.trLabels || []).map(() => ''))];
      if (t === 'simcong' && (d.simMode || 'bowtie') === 'sbs') return [...arr('sbsLabels1', ['A', 'B', 'C', 'D']), ...arr('sbsLabels2', ['D', 'E', 'F', 'G'])];
      return [];
    }

    // A stand-in for a settings box, so a stored name renames the same way a box does
    function nameSlotBox(figId, [key, idx, def]) {
      const ref = findFigure(figId);
      const d = ref.fig.diagram;
      const cur = idx === null ? d[key] : (d[key] || [])[idx];
      const box = { value: String(cur != null && cur !== '' ? cur : def), placeholder: '' };
      box.oninput = () => {
        const v = String(box.value).slice(0, 8);
        if (idx === null) d[key] = v;
        else { if (!Array.isArray(d[key])) d[key] = []; d[key][idx] = v; }
        refreshDiagramSVG(figId);
      };
      return box;
    }
