    function createGeoHTML(type, letters = 'AB') {
      let svgInner = '';
      if (type === 'segment') {
        svgInner = `<line x1="0" y1="4.5" x2="40" y2="4.5" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
      } else if (type === 'ray') {
        svgInner = `
          <line x1="0" y1="4.5" x2="38.5" y2="4.5" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
          <polyline points="34,2.2 39.2,4.5 34,6.8" fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        `;
      } else if (type === 'line') {
        svgInner = `
          <line x1="1.5" y1="4.5" x2="38.5" y2="4.5" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
          <polyline points="6,2.2 0.8,4.5 6,6.8" fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline points="34,2.2 39.2,4.5 34,6.8" fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        `;
      } else if (type === 'arc') {
        svgInner = `<path d="M 1 6 Q 20 1 39 6" fill="none" stroke="#0f172a" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
      } else if (type === 'vec') {
        // Vector arrow (v⃗, AB⃗): the shaft stretches over the letters, the head keeps its size so it reads over a single letter
        svgInner = `<line x1="1" y1="4.5" x2="39" y2="4.5" stroke="#0f172a" stroke-width="1.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
        return `<span class="geo-notation geo-vec" contenteditable="false"><svg class="geo-bar" viewBox="0 0 40 7" preserveAspectRatio="none">${svgInner}</svg><svg class="geo-vec-head" viewBox="0 0 6 7"><polyline points="1.2,2.3 5.2,4.5 1.2,6.7" fill="none" stroke="#0f172a" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><span class="geo-letters" contenteditable="true">${escapeXML(letters)}</span></span>&#8203;`;
      }
      return `<span class="geo-notation" contenteditable="false"><svg class="geo-bar" viewBox="0 0 40 7" preserveAspectRatio="none">${svgInner}</svg><span class="geo-letters" contenteditable="true">${escapeXML(letters)}</span></span>&#8203;`;
    }

    function createFractionHTML(num = 'a', den = 'b') {
      return `<span class="math-frac" contenteditable="false"><span class="math-frac-num" contenteditable="true">${escapeXML(num)}</span><span class="math-frac-den" contenteditable="true">${escapeXML(den)}</span></span>&#8203;`;
    }

    function createAbsHTML(inner = 'x') {
      return `<span class="math-abs" contenteditable="false"><span class="math-abs-bar"></span><span class="math-edit-slot" contenteditable="true">${escapeXML(inner)}</span><span class="math-abs-bar"></span></span>&#8203;`;
    }

    function createRootHTML(index = '', radicand = 'x') {
      const idxHTML = index ? `<span class="math-root-index math-edit-slot" contenteditable="true">${escapeXML(index)}</span>` : '';
      return `<span class="math-root" contenteditable="false">${idxHTML}<span class="math-root-sign">√</span><span class="math-root-radicand math-edit-slot" contenteditable="true">${escapeXML(radicand)}</span></span>&#8203;`;
    }

    function createLogHTML(base = 'b', arg = 'x') {
      return `<span>log</span><sub class="math-edit-slot" contenteditable="true">${escapeXML(base)}</sub><span>(</span><span class="math-edit-slot" contenteditable="true">${escapeXML(arg)}</span><span>)</span>&#8203;`;
    }

    // Combinations and permutations (Aaron 2026-12-19): ₙCᵣ and ₙPᵣ, with n and r as slots (Tab steps between them)
    function createCountHTML(kind = 'C', n = 'n', r = 'r') {
      const letter = kind === 'P' ? 'P' : 'C';
      return `<sub class="math-edit-slot" contenteditable="true">${escapeXML(n)}</sub><span>${letter}</span><sub class="math-edit-slot" contenteditable="true">${escapeXML(r)}</sub>&#8203;`;
    }

    function createPiecewiseHTML() {
      return `<span class="math-piecewise" contenteditable="false"><span class="math-piecewise-brace">{</span><span class="math-piecewise-rows"><span class="math-piecewise-row"><span class="math-edit-slot" contenteditable="true">x + 2</span><span>, if </span><span class="math-edit-slot" contenteditable="true">x &lt; 0</span></span><span class="math-piecewise-row"><span class="math-edit-slot" contenteditable="true">x²</span><span>, if </span><span class="math-edit-slot" contenteditable="true">x ≥ 0</span></span></span></span>&#8203;`;
    }

    // System of equations (Step 4.2): a left brace over 2 or 3 stacked equations, each an editable slot.
    // Built on the piecewise layout; the brace grows with the number of rows.
    function createSystemHTML(rows = ['2x + y = 7', 'x − y = 2']) {
      const list = (Array.isArray(rows) && rows.length ? rows : ['', '']).slice(0, 4);
      return `<span class="math-piecewise math-system math-system-${list.length}" contenteditable="false"><span class="math-piecewise-brace">{</span><span class="math-piecewise-rows">${list.map(r => `<span class="math-piecewise-row"><span class="math-edit-slot" contenteditable="true">${escapeXML(r)}</span></span>`).join('')}</span></span>&#8203;`;
    }

    function createLimitHTML(varName = 'x', targetVal = '0') {
      return `<span class="math-limit" contenteditable="false"><span class="math-limit-op">lim</span><span class="math-limit-sub"><span class="math-edit-slot" contenteditable="true">${escapeXML(varName)}</span>→<span class="math-edit-slot" contenteditable="true">${escapeXML(targetVal)}</span></span></span>&#8203;`;
    }

    function createBigOpHTML(symbol = '∫', lower = 'a', upper = 'b') {
      return `<span class="math-bigop" contenteditable="false"><span class="math-bigop-sym">${escapeXML(symbol)}</span><span class="math-bigop-bounds"><span class="math-edit-slot" contenteditable="true">${escapeXML(upper)}</span><span class="math-edit-slot" contenteditable="true">${escapeXML(lower)}</span></span></span>&#8203;`;
    }

    function createEvalBarHTML(lower = 'a', upper = 'b') {
      return `<span class="math-eval" contenteditable="false"><span class="math-eval-line"></span><span class="math-eval-bounds"><span class="math-edit-slot" contenteditable="true">${escapeXML(upper)}</span><span class="math-edit-slot" contenteditable="true">${escapeXML(lower)}</span></span></span>&#8203;`;
    }

    function createVectorHTML(xComp = 'x', yComp = 'y') {
      return `<span>⟨</span><span class="math-edit-slot" contenteditable="true">${escapeXML(xComp)}</span><span>, </span><span class="math-edit-slot" contenteditable="true">${escapeXML(yComp)}</span><span>⟩</span>&#8203;`;
    }

    // Default diagram configs for each of the geometry, graphing, table, and matrix figure types
    function getDefaultDiagramState(shapeType = 'triangle') {
      return {
        shapeType,
        // Triangle settings & constrained points
        preset: 'obtuse',
        triPts: { A: { x: 96, y: 152 }, B: { x: 42, y: 52 }, C: { x: 238, y: 152 } },
        vA: 'A', vB: 'B', vC: 'C',
        sideAB: '9 cm', sideBC: '', sideAC: '14 cm',
        angA: '120°', angB: '', angC: '',
        rightAngle: false,
        showAltitude: true,
        altLabel: 'h',
        tickAB: false, tickBC: false, tickAC: false,
        // Quadrilateral settings & constrained points
        quadPreset: 'parallelogram',
        quadPts: [
          { x: 85, y: 45 },
          { x: 235, y: 45 },
          { x: 195, y: 152 },
          { x: 45, y: 152 }
        ],
        qA: 'A', qB: 'B', qC: 'C', qD: 'D',
        qTop: '12 cm', qBottom: '12 cm', qLeft: '7 cm', qRight: '',
        qDiag1: '', qDiag2: '',
        qHeight: 'h',
        qDiagonals: false,
        qDiagRightAngle: false,
        qParallel: true,
        qTicks: false,
        qShowHeight: false,
        // Circle settings & draggable angles
        circlePreset: 'central',
        cAngA: 0,
        cAngB: -65,
        cAngC: 195,
        cCenter: 'O', cA: 'A', cB: 'B', cC: 'C',
        cRadius: '6 cm', cAngle: '75°', cArc: '',
        cShaded: true,
        // Step 8.2: inscribed quadrilateral, chord with perpendicular bisector, two tangents (screen degrees, y down)
        cqAng: [210, 290, 20, 130], cqLabels: ['A', 'B', 'C', 'D'], cqAngles: ['(2x + 4)°', '', '(3x + 1)°', ''],
        ccAng: [143, 37], ccLabels: ['A', 'B', 'M'], ccHalfLabel: '4', ccDistLabel: '3', ccTicks: true, ccShowRadius: true,
        ctAng: 0, ctDist: 2, ctLabels: ['P', 'A', 'B'], ctPALabel: '2x + 3', ctPBLabel: '15', ctOPLabel: '', ctTicks: true, ctRadii: true, ctRight: true, ctShowOP: false,
        // Step 8.1: unit circle (circlePreset 'unit')
        ucAngle: 150,          // degrees; any value, negative or past 360
        ucUnits: 'deg',        // angle label in 'deg' or 'rad'
        ucAngleText: '',       // typed angle label; blank = automatic from ucAngle and ucUnits
        ucPointText: '',       // typed (x, y) label; blank = exact values for special angles
        ucAngleShow: 'show',   // 'show' | 'blank' (write-on for students, red on the key) | 'none'
        ucPointShow: 'show',
        ucRefTriangle: true,
        ucRefLabel: '',        // reference angle label, e.g. 30°; blank = none
        ucSnap: true,          // dragging snaps to 0°, 30°, 45°, 60°, 90° …
        ucAxisNumbers: true,
        // Regular n-gon settings (3 <= n <= 20)
        ngonSides: 6,
        ngonR: 68,
        nSideLabel: '8 cm',
        nApothemLabel: 'a',
        nRadiusLabel: '',
        nCentralLabel: '',
        nShowApothem: true,
        nShowRadius: false,
        nShowCentralAngle: false,
        // Irregular Polygon settings (draggable vertices)
        irrSnapGrid: true,
        irrVertices: [
          { x: 65, y: 45, label: 'A', angle: '', side: '10 cm' },
          { x: 205, y: 38, label: 'B', angle: '95°', side: '8 cm' },
          { x: 235, y: 122, label: 'C', angle: '', side: '12 cm' },
          { x: 135, y: 162, label: 'D', angle: '', side: '9 cm' },
          { x: 48, y: 118, label: 'E', angle: '', side: '7 cm' }
        ],
        // Parallel Lines & Transversals settings (2-4 parallel lines, 1-3 transversals)
        plCount: 2,
        trCount: 1,
        plLabels: ['l', 'm', 'n', 'p'],
        trLabels: ['t', 'u', 'v'],
        plShowArrows: true,
        plAutoNumber: false,
        plSelectedIx: '0-0',
        plAngles: {
          '0-0': { tl: '1', tr: '2', br: '3', bl: '4' },
          '1-0': { tl: '5', tr: '6', br: '7', bl: '8' }
        },
        // Number Line settings
        nlMin: -5,
        nlMax: 5,
        nlStep: 1,
        nlShowNumbers: true,
        nlMode: 'blank',
        nlVal1: -2,
        nlType1: 'open',
        nlDir1: 'left',
        nlVal2: 3,
        nlType2: 'closed',
        nlDir2: 'right',
        nlConnectBetween: false,
        nlPointLabel1: '',
        nlPointLabel2: '',
        // Sign chart mode (Step 7.1): typed critical values (evenly spaced, not to scale) and typed interval signs
        nlSignLabel: 'f′(x)',
        nlSignPoints: [{ label: '−2', mark: '0' }, { label: '1', mark: '0' }],    // mark: '' | '0' | 'und'
        nlSignIntervals: [{ sign: '+', blank: false }, { sign: '−', blank: false }, { sign: '+', blank: false }],
        nlSignWords: 'none',   // 'none' | 'incdec' | 'concavity'
        // Coordinate Plane settings
        cpMin: -5,
        cpMax: 5,
        cpStep: 1,
        cpSeparateY: false,   // Step 5.1: when on, y uses cpYMin/cpYMax/cpYStep; when off, y copies the x window
        cpYMin: -5,
        cpYMax: 5,
        cpYStep: 1,
        cpXPi: 0,             // Step 5.3: 0 = number labels on x, 2 = multiples of π/2, 4 = multiples of π/4
        cpMidline: '',        // Step 5.3: dashed midline at this y (blank = none), e.g. "1"
        cpXTitle: '',         // Step 5.1: optional axis titles, e.g. "Time (years)"
        cpYTitle: '',
        cpShowNumbers: true,
        cpShowGrid: true,
        cpConnectPoly: false,
        cpPoints: [],
        cpData: '',           // Step 6.6: pasted x, y pairs drawn as small dots (separate from the lettered points)
        cpDataSize: 'small',
        cpResiduals: false,
        cpGridType: 'rect',   // Step 7.4: 'rect' | 'polar'
        cpPolarRMax: 4,       // polar: outer circle
        cpPolarRStep: 1,      // polar: circle spacing
        cpPolarSpokes: 6,     // polar: spokes every π/6 (6) or π/4 (4)
        cpPolarPoints: '',    // polar: typed points like A(2, π/3), one per line
        cpSlopeField: '',     // Step 7.3: dy/dx in x and y (blank = no slope field)
        cpSlopeDensity: 'grid',   // 'grid' (each grid point) | 'half' (each half step)
        cpSlopeStart: '',     // a starting point like (0, 1) for a solution curve; blank = none
        cpSlopeCurveKey: false,   // draw the solution curve on the answer key only (students see the starting dot)   // Step 6.7: residual segments from each data dot to line 1
        cpCurves: [],
        // Segment Addition Postulate settings (3 or 4 collinear points with stacked dimension spans)
        saPointCount: 3,
        saXs: [42, 132, 238, 250],
        saLineMode: 'segment',
        saPoints: ['A', 'B', 'C', 'D'],
        saSubLabels: ['2x + 4', '3 − x', '5'],
        saTotalLabel: '15',
        saShowTotal: true,
        saTicks: false,
        // Angle Addition Postulate settings (2 or 3 adjacent sub-angles with inner & outer arcs)
        // Step 8.2: intersecting lines ('x') and rays from one point ('rays'); directions in math degrees
        laMode: 'x',
        laAlpha: 55, laTilt: 0,
        laRays: [20, 110, 215],
        laPoints: ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'J'],
        laVertex: 'E',
        laGapLabels: ['1', '2', '3', '4', '', '', '', ''],
        laMarkRight: true,
        aaRayCount: 3,
        aaRayAngles: [0, 40, 85, 120],
        aaVertex: 'O',
        aaRays: ['A', 'B', 'C', 'D'],
        aaSubLabels: ['(2x + 10)°', '(3x − 5)°', '25°'],
        aaTotalLabel: '85°',
        aaShowTotal: true,
        aaRightAngle: false,
        // Table settings (up to 6x6)
        tblRows: 4,
        tblCols: 2,
        tblHeaderRow: true,
        tblHeaderCol: false,
        tblTotalRow: false,      // Step 4.3: last row is a bold Total row
        tblTotalCol: false,      // Step 4.3: last column is a bold Total column
        tblBlanks: [],           // Step 4.3: cells hidden on the student copy, as 'row,col' (the key shows them); also 'S', 'RSq', 'RSqAdj'
        tblStyle: 'grid',        // Step 6.7: 'grid' or 'regression' (computer output look; every number is typed by the teacher)
        tblRegS: '',
        tblRegRSq: '',
        tblRegRSqAdj: '',
        tblCells: Array.from({ length: 6 }, (_, r) =>
          Array.from({ length: 6 }, (_, c) => {
            if (r === 0 && c === 0) return 'x';
            if (r === 0 && c === 1) return 'f(x)';
            if (r === 1 && c === 0) return '-1';
            if (r === 1 && c === 1) return '2';
            if (r === 2 && c === 0) return '0';
            if (r === 2 && c === 1) return '5';
            if (r === 3 && c === 0) return '1';
            if (r === 3 && c === 1) return '8';
            return '';
          })
        ),
        // Boxplot settings (Step 6.1): up to 3 plots on one axis. mode 'data' (pasted numbers) or 'summary' (typed 5 numbers).
        bpPlots: [{ name: '', mode: 'data', data: '2, 4, 5, 7, 8, 9, 11, 13, 40', summary: { min: '', q1: '', med: '', q3: '', max: '' } }],
        bpOutliers: true,     // mark 1.5 × IQR outliers as dots (raw data only)
        bpAxisMin: '',        // blank = fit the data
        bpAxisMax: '',
        bpAxisStep: '',
        bpAxisTitle: '',
        // Dotplot settings (Step 6.2): pasted data, axis blank = fit the data
        dpData: '3 4 4 5 5 5 6 6 6 6 7 7 7 8 8 9 9 10 12 15',
        dpAxisMin: '',
        dpAxisMax: '',
        dpAxisStep: '',
        dpAxisTitle: '',
        // Histogram settings (Step 6.2): bins are left-inclusive [a, a + w); blank width/start = automatic
        hgData: '52 55 58 61 63 64 66 67 68 70 71 72 73 75 76 78 80 81 85 92',
        hgBinWidth: '10',
        hgBinStart: '50',
        hgScale: 'freq',      // 'freq' or 'rel' (relative frequency)
        hgAxisTitle: '',
        // Stem-and-leaf settings (Step 6.3): slData is the main (right) side; slData2 is the left side when back to back
        slData: '58 62 65 67 71 72 74 74 76 78 81 83 85 85 88 92 95',
        slData2: '55 59 63 64 66 70 73 77 79 80 84 86 90',
        slBackToBack: false,
        slName1: '',
        slName2: '',
        slLeafUnit: '1',      // the place value of the leaf digit: 1 (74 → 7 | 4), 0.1, 10 …
        slKey: '',            // blank = automatic, e.g. "Key: 7 | 4 = 74"
        // Normal / t curve settings (Step 6.4). Cutoffs are in the same units as the mean (t units for a t curve).
        dcDist: 'normal',     // 'normal' | 't'
        dcMean: '0',
        dcSD: '1',
        dcDF: '10',
        dcShade: 'right',     // 'none' | 'left' | 'right' | 'between' | 'outside' (two tails)
        dcA: '1.96',          // the cutoff for left/right; the lower cutoff for between/outside
        dcB: '',              // the upper cutoff for between/outside
        dcLabels: 'values',   // 'values' | 'z' | 'both' | 'none'
        dcEmpirical: false,   // 68-95-99.7 marks
        dcCompareNormal: false,
        dcShowArea: false,    // print the shaded area on the worksheet (off: it would give the answer away)
        dcAxisTitle: '',
        // Venn diagram settings (Step 6.5): values for each region; blanks are empty for students, red in the key
        vnNameA: 'A',
        vnNameB: 'B',
        vnUniverse: 'S',
        vnShowBox: true,
        vnValues: { onlyA: '0.25', both: '0.15', onlyB: '0.35', neither: '0.25' },
        vnBlanks: [],
        vnShade: 'none',
        // Probability tree settings (Step 6.5): trEdges['0.1'] = { name, prob, blank } overrides the defaults for that branch
        trStages: 2,
        trBranches1: 2,
        trBranches2: 2,
        trBranches3: 2,
        trEdges: {},
        trOutcomes: true,
        trProducts: 'none',   // 'none' | 'key' (answer key only, in red) | 'always'
        // Matrix settings (up to 6x6)
        matRows: 2,
        matCols: 2,
        matName: 'A =',
        matStyle: 'brackets',    // Step 4.3: 'brackets' [ ] or 'det' (determinant bars | |)
        matCells: Array.from({ length: 6 }, (_, r) =>
          Array.from({ length: 6 }, (_, c) => {
            const defaults = [
              ['3', '-2', '1', '0', '0', '0'],
              ['5', '4', '-1', '0', '0', '0'],
              ['0', '1', '2', '0', '0', '0'],
              ['0', '0', '0', '1', '0', '0'],
              ['0', '0', '0', '0', '1', '0'],
              ['0', '0', '0', '0', '0', '1']
            ];
            return defaults[r][c];
          })
        ),
        // Similarity & Congruence settings
        simMode: 'bowtie',
        simParallel: true,
        simTicks: false,
        simVerticalArcs: true,
        simReflexiveTick: true,
        simScale: 0.65,
        simShapeKind: 'triangle',
        // Bowtie points: A (top-left), B (top-right), C (center intersection), D (bottom-left), E (bottom-right)
        btPts: { A: { x: 46, y: 34 }, B: { x: 204, y: 34 }, D: { x: 64, y: 156 }, E: { x: 234, y: 156 } },
        btLabels: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' },
        btSides: { AB: '12', DE: '18', AC: '8', CE: 'x', BC: '', CD: '' },
        // Nested triangle points: A (top), B (bottom-left), C (bottom-right), tRatio (0.25..0.80 along AB/AC)
        nstPts: { A: { x: 132, y: 26 }, B: { x: 44, y: 156 }, C: { x: 236, y: 156 } },
        nstRatio: 0.52,
        nstLabels: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' },
        nstSides: { AD: '6', DB: '4', AE: '9', EC: 'x', DE: '', BC: '' },
        // Shared-side (reflexive) triangles: B (top), D (bottom), A (left), C (right)
        shPts: { B: { x: 140, y: 28 }, D: { x: 140, y: 158 }, A: { x: 42, y: 96 }, C: { x: 238, y: 96 } },
        shLabels: { A: 'A', B: 'B', C: 'C', D: 'D' },
        shSides: { AB: '10', BC: '10', AD: '7', CD: '7', BD: '' },
        // Side-by-side similar / congruent shapes
        sbsLabels1: ['A', 'B', 'C', 'D'],
        sbsLabels2: ['D', 'E', 'F', 'G'],
        sbsSides1: ['12', '15', '18', '10'],
        sbsSides2: ['8', '10', 'x', 'y'],
        sbsAngles1: ['65°', '', '', ''],
        sbsAngles2: ['65°', '', '', '']
      };
    }

    // Helper to reset preset vertex coordinates cleanly
    function getTrianglePresetCoords(preset) {
      if (preset === 'right') return { A: { x: 60, y: 152 }, B: { x: 60, y: 45 }, C: { x: 225, y: 152 } };
      if (preset === 'acute') return { A: { x: 52, y: 152 }, B: { x: 132, y: 42 }, C: { x: 228, y: 152 } };
      if (preset === 'isosceles') return { A: { x: 68, y: 152 }, B: { x: 140, y: 38 }, C: { x: 212, y: 152 } };
      return { A: { x: 96, y: 152 }, B: { x: 42, y: 52 }, C: { x: 238, y: 152 } };
    }

    function getQuadPresetCoords(preset) {
      if (preset === 'rectangle') return [{ x: 55, y: 45 }, { x: 225, y: 45 }, { x: 225, y: 150 }, { x: 55, y: 150 }];
      if (preset === 'square') return [{ x: 88, y: 42 }, { x: 192, y: 42 }, { x: 192, y: 146 }, { x: 88, y: 146 }];
      if (preset === 'trapezoid') return [{ x: 85, y: 45 }, { x: 190, y: 45 }, { x: 238, y: 152 }, { x: 42, y: 152 }];
      if (preset === 'right_trap') return [{ x: 65, y: 45 }, { x: 185, y: 45 }, { x: 235, y: 152 }, { x: 65, y: 152 }];
      if (preset === 'isosceles_trap') return [{ x: 85, y: 45 }, { x: 195, y: 45 }, { x: 235, y: 152 }, { x: 45, y: 152 }];
      if (preset === 'rhombus') return [{ x: 140, y: 32 }, { x: 225, y: 98 }, { x: 140, y: 164 }, { x: 55, y: 98 }];
      if (preset === 'kite') return [{ x: 140, y: 28 }, { x: 205, y: 80 }, { x: 140, y: 168 }, { x: 75, y: 80 }];
      return [{ x: 85, y: 45 }, { x: 235, y: 45 }, { x: 195, y: 152 }, { x: 45, y: 152 }];
    }

    // Start with a completely blank worksheet (1 empty problem block)
    function createBlankProblems() {
      return [createProblem('prob-1')];
    }

    let problems = createBlankProblems();

    function escapeXML(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function showToast(msg) {
      const banner = document.getElementById('toast-banner');
      const label = document.getElementById('toast-message');
      if (!banner || !label) return;
      label.textContent = msg;
      banner.classList.remove('opacity-0', 'translate-y-2');
      banner.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        banner.classList.remove('opacity-100', 'translate-y-0');
        banner.classList.add('opacity-0', 'translate-y-2');
      }, 2200);
    }

    // The ribbon (Build 19i): five tabs, the last one used remembered; ^ hides the ribbon until a tab is clicked
    const RIBBON_TABS = ['graphs', 'algebra', 'geometry', 'calculus', 'statistics'];
    const RIBBON_TAB_KEY = 'math_forge_ribbon_tab';
    const RIBBON_COLLAPSED_KEY = 'math_forge_ribbon_collapsed';

    function switchPaletteTab(tabName) {
      if (!RIBBON_TABS.includes(tabName)) tabName = 'graphs';
      RIBBON_TABS.forEach(t => {
        const panel = document.getElementById(`palette-${t}`);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (!panel || !btn) return;
        const on = t === tabName;
        panel.classList.toggle('hidden', !on);
        btn.classList.toggle('text-indigo-700', on);
        btn.classList.toggle('border-indigo-600', on);
        btn.classList.toggle('border-transparent', !on);
        btn.classList.toggle('text-slate-600', !on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      try { localStorage.setItem(RIBBON_TAB_KEY, tabName); } catch (e) { /* private mode: not remembered */ }
      // With the ribbon hidden, a tab click shows it until the next click outside it
      const ribbon = document.getElementById('ribbon');
      if (ribbon && ribbon.classList.contains('ribbon-collapsed')) ribbon.classList.add('ribbon-peek');
      updateRibbonOffset();
    }

    function ribbonCollapsedSaved() {
      try { return localStorage.getItem(RIBBON_COLLAPSED_KEY) === '1'; } catch (e) { return false; }
    }

    function applyRibbonCollapsed(collapsed) {
      const ribbon = document.getElementById('ribbon');
      const btn = document.getElementById('ribbon-collapse-btn');
      if (!ribbon) return;
      ribbon.classList.toggle('ribbon-collapsed', collapsed);
      ribbon.classList.remove('ribbon-peek');
      if (btn) {
        btn.textContent = collapsed ? '▾' : '▴';
        btn.title = collapsed ? 'Keep the ribbon open' : 'Hide the ribbon (click a tab to show it)';
        btn.setAttribute('aria-label', collapsed ? 'Keep the ribbon open' : 'Hide the ribbon');
      }
      updateRibbonOffset();
    }

    function toggleRibbonCollapsed() {
      const collapsed = !document.getElementById('ribbon')?.classList.contains('ribbon-collapsed');
      try { localStorage.setItem(RIBBON_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) { /* not remembered */ }
      applyRibbonCollapsed(collapsed);
    }

    // The ribbon sticks right under the header, whose height changes as the toolbar wraps
    function updateRibbonOffset() {
      const header = document.querySelector('header');
      const ribbon = document.getElementById('ribbon');
      if (header && ribbon) ribbon.style.top = header.offsetHeight + 'px';
    }

    function initRibbon() {
      let tab = null;
      try { tab = localStorage.getItem(RIBBON_TAB_KEY); } catch (e) { tab = null; }
      applyRibbonCollapsed(ribbonCollapsedSaved());
      switchPaletteTab(tab || 'graphs');
      document.getElementById('ribbon')?.classList.remove('ribbon-peek');
      window.addEventListener('resize', updateRibbonOffset);
      document.addEventListener('mousedown', (e) => {
        const ribbon = document.getElementById('ribbon');
        if (ribbon && ribbon.classList.contains('ribbon-peek') && !ribbon.contains(e.target)) ribbon.classList.remove('ribbon-peek');
      });
    }

    // Run a "question id" action on the question being edited (the last one typed in, else the active one)
    function runOnActiveProblem(fn) {
      let target = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) target = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!target) target = questionFor(activeProblemId);
      if (target) fn(target.id);
    }

    function toggleFigureDropdown(menuKey) {
      const target = document.getElementById(`fig-menu-${menuKey}`);
      const wasHidden = target ? target.classList.contains('hidden') : true;
      closeFigureDropdowns();
      if (target && wasHidden) target.classList.remove('hidden');
    }

    function closeFigureDropdowns() {
      document.querySelectorAll('.fig-dropdown').forEach(el => el.classList.add('hidden'));
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-fig-menu="true"]')) {
        closeFigureDropdowns();
      }
    });

    function openShortcutsModal() {
      const m = document.getElementById('shortcuts-modal');
      if (m) m.classList.remove('hidden');
    }

    function closeShortcutsModal() {
      const m = document.getElementById('shortcuts-modal');
      if (m) m.classList.add('hidden');
    }

    // Read a numeric setting; fall back only when it's blank or not a number (so a real 0 stays 0)
    function numOr(val, fallback) {
      if (val === '' || val === null || val === undefined) return fallback;
      const n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    }

    function demoInsertShortcut(type, args) {
      closeShortcutsModal();
      if (type === 'root') insertRoot(args[0], args[1]);
      else if (type === 'abs') insertAbs(args[0]);
      else if (type === 'log') insertLog(args[0], args[1]);
      else if (type === 'piecewise') insertPiecewise();
      else if (type === 'system') insertSystem(args[0]);
      else if (type === 'sub') insertScript('sub', args[1]);
      else if (type === 'sup') insertScript('sup', args[1]);
      else if (type === 'frac') insertFraction(args[0], args[1]);
      else if (type === 'geo') insertGeoNotation(args[0], args[1]);
      else if (type === 'limit') insertLimit(args[0], args[1]);
      else if (type === 'bigop') insertBigOp(args[0], args[1], args[2]);
      else if (type === 'text') insertTextAtCursor(args[0]);
      else if (type === 'vec') insertVectorArrow(args[0]);
      else if (type === 'nthderiv') insertNthDerivative(args[0], args[1]);
    }

    /*
     * Feedback 2026-12-18 (5.1 spiral review Q2): parentheses right around a stacked fraction, like 44000(1/2)^t, grow to
     * the fraction's height. This is display only: the tall ( ) are spans added after drawing and taken out again
     * whenever the text is saved, so saved files keep plain ( ). Only a ( directly before and a ) directly after the
     * same fraction count; a fraction written small in an exponent is left alone.
     */
    const PAREN_GAP = /[\u200b\u00a0 ]*$/;
    function stripFractionParens(html) {
      html = String(html || '');
      if (!html.includes('math-paren')) return html;
      const t = document.createElement('template');
      t.innerHTML = html;
      unwrapFractionParens(t.content);
      return t.innerHTML;
    }
    function unwrapFractionParens(root) {
      root.querySelectorAll('.math-paren-group').forEach(g => g.replaceWith(...g.childNodes));
      root.querySelectorAll('span.math-paren').forEach(sp => sp.replaceWith(document.createTextNode(sp.textContent)));
    }
    function growFractionParens(root) {
      if (!root || !root.querySelectorAll) return;
      // Undo first, so a ( ) left over from a deleted fraction goes back to normal size
      unwrapFractionParens(root);
      root.normalize();
      root.querySelectorAll('.math-frac').forEach(frac => {
        if (frac.closest('sup, sub')) return;
        const prev = frac.previousSibling, next = frac.nextSibling;
        if (!prev || prev.nodeType !== 3 || !next || next.nodeType !== 3) return;
        const before = prev.data.replace(PAREN_GAP, '');
        const afterLead = next.data.match(/^[\u200b\u00a0 ]*/)[0];
        if (!before.endsWith('(') || next.data.charAt(afterLead.length) !== ')') return;
        const make = ch => {
          const sp = document.createElement('span');
          sp.className = 'math-paren';
          sp.setAttribute('contenteditable', 'false');
          sp.textContent = ch;
          return sp;
        };
        // ( : split it off the end of the text before the fraction
        const openAt = before.length - 1;
        const openNode = prev.splitText(openAt);
        openNode.splitText(1);
        const openSpan = make('(');
        openNode.replaceWith(openSpan);
        // ) : split it off the start of the text after the fraction and put it right against the fraction, ahead of
        // the invisible break mark the fraction shortcut leaves, so a line never breaks between the fraction and its )
        const closeNode = afterLead.length ? next.splitText(afterLead.length) : next;
        closeNode.splitText(1);
        closeNode.remove();
        // ( fraction ) never splits across lines
        const group = document.createElement('span');
        group.className = 'math-paren-group';
        frac.replaceWith(group);
        group.append(openSpan, frac, make(')'));   // any gap between ( and the fraction stays outside, before the group
        // An exponent right after the ) stays on its line too (feedback 2026-12-18: (1/2)ᵗ split when zoomed in on a TV).
        // Only invisible break marks may sit between them; those stay where they are, after the group.
        let after = group.nextSibling;
        while (after && after.nodeType === 3 && /^[\u200b]*$/.test(after.data)) after = after.nextSibling;
        if (after && after.nodeType === 1 && after.tagName === 'SUP') group.append(after);
      });
    }

    function syncProblemHTMLFromDOM(editableEl) {
      const probId = editableEl.getAttribute('data-prob-id');
      const field = editableEl.getAttribute('data-field');
      const subIdx = editableEl.getAttribute('data-sub-idx');
      const subKey = editableEl.getAttribute('data-sub-key');
      if (probId === '__worksheet__') {   // the worksheet's general directions
        refreshDirectionsPrintState();
        persistWorksheetToStorage();
        return;
      }
      const prob = problems.find(p => p.id === probId);
      if (!prob || !field) return;

      if (subIdx !== null && Array.isArray(prob[field])) {
        const idx = Number(subIdx);
        if (subKey) {
          prob[field][idx][subKey] = stripFractionParens(editableEl.innerHTML);
        } else {
          prob[field][idx] = stripFractionParens(editableEl.innerHTML);
        }
      } else {
        prob[field] = stripFractionParens(editableEl.innerHTML);
      }
      persistWorksheetToStorage();
    }

