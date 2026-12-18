    // Step 7.4: rectangular or polar grid
    function coordGridTypeRowHTML(d, id) {
      return `<div class="flex items-center gap-1.5 mb-2 text-[11px] text-slate-700">
            <label class="font-semibold text-slate-500">Grid</label>
            <select onchange="updateDiagramProp('${id}', 'cpGridType', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
              <option value="rect" ${d.cpGridType !== 'polar' ? 'selected' : ''}>Rectangular (x, y)</option>
              <option value="polar" ${d.cpGridType === 'polar' ? 'selected' : ''}>Polar (r, θ)</option>
            </select>
          </div>`;
    }

    /**
     * ============================================================================
     * DIAGRAM EDITOR PANEL HTML GENERATOR
     * ============================================================================
     */
    // `id` below is the figure's id: every editor control acts on this one figure
    /*
     * x and y window boxes for a coordinate plane (Step 5.1). `call` is the start of the change handler,
     * e.g. "updateCoordWindow('fig-1', " for a figure or "updateGraphScaleProp('prob-1', " for a graphing question.
     */
    function coordWindowControlsHTML(d, call) {
      const sep = !!d.cpSeparateY;
      const box = (label, prop, val, extra = '') => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input type="number" ${extra} value="${val}" onchange="${call}'${prop}', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
      const W = getCoordWindow(d);
      const piMode = W.xPi;
      const piRound = (v) => Number((v / Math.PI).toFixed(4));
      const piSelect = `<div><label class="block text-[10px] font-semibold text-slate-500">x labels</label><select onchange="${call}'cpXPi', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
            <option value="0" ${!piMode ? 'selected' : ''}>Numbers</option>
            <option value="2" ${piMode === 2 ? 'selected' : ''}>π/2, π, 3π/2…</option>
            <option value="4" ${piMode === 4 ? 'selected' : ''}>π/4, π/2, 3π/4…</option>
          </select></div>`;
      return `
        <div class="grid grid-cols-3 gap-2 mb-1.5">
          ${piMode ? box('x Min (× π)', 'cpMinPi', piRound(d.cpMin), 'step="any"') : box(sep ? 'x Min' : 'Axis Min', 'cpMin', d.cpMin)}
          ${piMode ? box('x Max (× π)', 'cpMaxPi', piRound(d.cpMax), 'step="any"') : box(sep ? 'x Max' : 'Axis Max', 'cpMax', d.cpMax)}
          ${piMode ? piSelect : box(sep ? 'x Step' : 'Grid Step', 'cpStep', d.cpStep, 'min="0.1" step="any"')}
        </div>
        ${piMode ? '' : `<div class="grid grid-cols-3 gap-2 mb-1.5">${piSelect}</div>`}
        <label class="flex items-center gap-1 mb-1.5 text-[11px] text-slate-700 cursor-pointer"><input type="checkbox" ${sep || piMode ? 'checked' : ''} ${piMode ? 'disabled title="π labels always use a separate y window"' : ''} onchange="${call}'cpSeparateY', this.checked)" class="accent-indigo-600"/> Separate y window <span class="text-slate-400">(for exponentials, word problems, scatterplots)</span></label>
        ${sep || piMode ? `
        <div class="grid grid-cols-3 gap-2 mb-2">
          ${box('y Min', 'cpYMin', W.yMin)}
          ${box('y Max', 'cpYMax', W.yMax)}
          ${box('y Step', 'cpYStep', W.yStep, 'min="0.1" step="any"')}
        </div>` : '<div class="mb-1"></div>'}
        ${(W.xMax - W.xMin) / W.xStep > 40 || (W.yMax - W.yMin) / W.yStep > 40 ? '<div class="text-[10px] text-amber-700 mb-2">More than 40 grid lines on an axis: the grid and numbers are hidden. Use a bigger step.</div>' : ''}
        ${W.xMax <= W.xMin || W.yMax <= W.yMin ? '<div class="text-[10px] text-rose-600 mb-2">Max must be bigger than Min.</div>' : ''}
      `;
    }

    function renderDiagramControlsHTML(prob, fig) {
      const id = fig.id;
      const d = fig.diagram;
      const st = d.shapeType || 'triangle';

      const shapeSelector = `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-200">
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Figure:</span>
            <select onchange="updateDiagramProp('${id}', 'shapeType', this.value)" class="bg-white border border-slate-300 rounded px-2 py-1 text-xs font-semibold text-slate-800">
              <optgroup label="Shapes">
                <option value="triangle" ${st === 'triangle' ? 'selected' : ''}>Triangle</option>
                <option value="quadrilateral" ${st === 'quadrilateral' ? 'selected' : ''}>Quadrilateral</option>
                <option value="circle" ${st === 'circle' ? 'selected' : ''}>Circle</option>
                <option value="ngon" ${st === 'ngon' ? 'selected' : ''}>Regular n-gon</option>
                <option value="irregular" ${st === 'irregular' ? 'selected' : ''}>Irregular Polygon</option>
              </optgroup>
              <optgroup label="Lines & Segments">
                <option value="segaddition" ${st === 'segaddition' ? 'selected' : ''}>Segment Addition (Collinear)</option>
                <option value="transversal" ${st === 'transversal' ? 'selected' : ''}>Parallel Lines & Transversals</option>
              </optgroup>
              <optgroup label="Angles">
                <option value="angleaddition" ${st === 'angleaddition' ? 'selected' : ''}>Angle Addition (Adjacent Rays)</option>
                <option value="linesrays" ${st === 'linesrays' ? 'selected' : ''}>Intersecting Lines / Rays from a Point</option>
              </optgroup>
              <optgroup label="Similarity &amp; Congruence">
                <option value="simcong" ${st === 'simcong' ? 'selected' : ''}>Similarity &amp; Congruence Figures</option>
              </optgroup>
              <optgroup label="Graphing & Arrays">
                <option value="numberline" ${st === 'numberline' ? 'selected' : ''}>Number Line</option>
                <option value="coordplane" ${st === 'coordplane' ? 'selected' : ''}>Coordinate Plane</option>
                <option value="table" ${st === 'table' ? 'selected' : ''}>Data Table (up to 6×6)</option>
                <option value="matrix" ${st === 'matrix' ? 'selected' : ''}>Matrix [ ] (up to 6×6)</option>
              </optgroup>
              <optgroup label="Statistics">
                <option value="boxplot" ${st === 'boxplot' ? 'selected' : ''}>Boxplot (up to 3)</option>
                <option value="dotplot" ${st === 'dotplot' ? 'selected' : ''}>Dotplot</option>
                <option value="histogram" ${st === 'histogram' ? 'selected' : ''}>Histogram</option>
                <option value="stemleaf" ${st === 'stemleaf' ? 'selected' : ''}>Stem-and-Leaf Plot</option>
                <option value="distcurve" ${st === 'distcurve' ? 'selected' : ''}>Normal / t Curve</option>
                <option value="venn" ${st === 'venn' ? 'selected' : ''}>Venn Diagram (2 sets)</option>
                <option value="tree" ${st === 'tree' ? 'selected' : ''}>Probability Tree</option>
              </optgroup>
            </select>
          </div>
          <div class="flex items-center gap-2">
            ${['table', 'matrix', 'boxplot', 'dotplot', 'histogram', 'stemleaf', 'distcurve', 'venn', 'tree'].includes(st) || (st === 'numberline' && d.nlMode === 'sign') ? '' : '<span class="text-[10px] text-indigo-600 font-medium">Drag blue handles on figure to adjust</span>'}
            <button type="button" onclick="resetDiagramToDefaults('${id}')" class="text-[10px] font-semibold text-slate-500 hover:text-red-600 border border-slate-300 rounded px-1.5 py-0.5 bg-white cursor-pointer" title="Put this figure back to its starting settings (Undo can bring yours back)">Reset figure</button>
          </div>
        </div>
      `;

      let specificControls = '';

      if (st === 'triangle') {
        specificControls = `
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Triangle Type</label>
              <select onchange="updateDiagramProp('${id}', 'preset', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="obtuse" ${d.preset === 'obtuse' ? 'selected' : ''}>Obtuse</option>
                <option value="acute" ${d.preset === 'acute' ? 'selected' : ''}>Acute</option>
                <option value="right" ${d.preset === 'right' ? 'selected' : ''}>Right</option>
                <option value="isosceles" ${d.preset === 'isosceles' ? 'selected' : ''}>Isosceles</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Vertices (A, B, C)</label>
              <div class="flex gap-1">
                <input data-diag-input="true" value="${escapeXML(d.vA)}" oninput="handleDiagramInput('${id}', 'vA', this)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs text-center font-bold"/>
                <input data-diag-input="true" value="${escapeXML(d.vB)}" oninput="handleDiagramInput('${id}', 'vB', this)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs text-center font-bold"/>
                <input data-diag-input="true" value="${escapeXML(d.vC)}" oninput="handleDiagramInput('${id}', 'vC', this)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs text-center font-bold"/>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Side AB / BC</label>
              <div class="flex gap-1">
                <input data-diag-input="true" placeholder="AB" value="${escapeXML(d.sideAB)}" oninput="handleDiagramInput('${id}', 'sideAB', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
                <input data-diag-input="true" placeholder="BC" value="${escapeXML(d.sideBC)}" oninput="handleDiagramInput('${id}', 'sideBC', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Base AC / Altitude</label>
              <div class="flex gap-1">
                <input data-diag-input="true" placeholder="AC" value="${escapeXML(d.sideAC)}" oninput="handleDiagramInput('${id}', 'sideAC', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
                <input data-diag-input="true" placeholder="h" value="${escapeXML(d.altLabel)}" oninput="handleDiagramInput('${id}', 'altLabel', this)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle (${escapeXML(d.vA)})</label>
              <div class="flex">
                <input data-diag-input="true" value="${escapeXML(d.angA)}" oninput="handleDiagramInput('${id}', 'angA', this)" class="w-full bg-white border border-slate-300 rounded-l px-1.5 py-1 text-xs"/>
                <button type="button" onclick="appendDegreeToDiagramField('${id}', 'angA')" class="px-1.5 bg-slate-100 border border-l-0 border-slate-300 rounded-r text-xs font-bold cursor-pointer">°</button>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle (${escapeXML(d.vB)})</label>
              <div class="flex">
                <input data-diag-input="true" value="${escapeXML(d.angB)}" oninput="handleDiagramInput('${id}', 'angB', this)" class="w-full bg-white border border-slate-300 rounded-l px-1.5 py-1 text-xs"/>
                <button type="button" onclick="appendDegreeToDiagramField('${id}', 'angB')" class="px-1.5 bg-slate-100 border border-l-0 border-slate-300 rounded-r text-xs font-bold cursor-pointer">°</button>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle (${escapeXML(d.vC)})</label>
              <div class="flex">
                <input data-diag-input="true" value="${escapeXML(d.angC)}" oninput="handleDiagramInput('${id}', 'angC', this)" class="w-full bg-white border border-slate-300 rounded-l px-1.5 py-1 text-xs"/>
                <button type="button" onclick="appendDegreeToDiagramField('${id}', 'angC')" class="px-1.5 bg-slate-100 border border-l-0 border-slate-300 rounded-r text-xs font-bold cursor-pointer">°</button>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.rightAngle ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'rightAngle', this.checked)" class="accent-indigo-600"/> 90° Box</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.showAltitude ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'showAltitude', this.checked, true)" class="accent-indigo-600"/> ${d.preset === 'obtuse' ? 'External Altitude' : 'Altitude'}</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.tickAB ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'tickAB', this.checked)" class="accent-indigo-600"/> Tick AB</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.tickBC ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'tickBC', this.checked)" class="accent-indigo-600"/> Tick BC</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.tickAC ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'tickAC', this.checked)" class="accent-indigo-600"/> Tick AC</label>
          </div>
        `;
      } else if (st === 'quadrilateral') {
        specificControls = `
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Quadrilateral Type</label>
              <select onchange="updateDiagramProp('${id}', 'quadPreset', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="parallelogram" ${d.quadPreset === 'parallelogram' ? 'selected' : ''}>Parallelogram</option>
                <option value="rectangle" ${d.quadPreset === 'rectangle' ? 'selected' : ''}>Rectangle</option>
                <option value="square" ${d.quadPreset === 'square' ? 'selected' : ''}>Square</option>
                <option value="rhombus" ${d.quadPreset === 'rhombus' ? 'selected' : ''}>Rhombus</option>
                <option value="trapezoid" ${d.quadPreset === 'trapezoid' ? 'selected' : ''}>Trapezoid</option>
                <option value="right_trap" ${d.quadPreset === 'right_trap' ? 'selected' : ''}>Right Trapezoid</option>
                <option value="isosceles_trap" ${d.quadPreset === 'isosceles_trap' ? 'selected' : ''}>Isosceles Trapezoid</option>
                <option value="kite" ${d.quadPreset === 'kite' ? 'selected' : ''}>Kite</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Top / Bottom Sides</label>
              <div class="flex gap-1">
                <input data-diag-input="true" placeholder="Top" value="${escapeXML(d.qTop)}" oninput="handleDiagramInput('${id}', 'qTop', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
                <input data-diag-input="true" placeholder="Bot" value="${escapeXML(d.qBottom)}" oninput="handleDiagramInput('${id}', 'qBottom', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Left / Right Sides</label>
              <div class="flex gap-1">
                <input data-diag-input="true" placeholder="Left" value="${escapeXML(d.qLeft)}" oninput="handleDiagramInput('${id}', 'qLeft', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
                <input data-diag-input="true" placeholder="Right" value="${escapeXML(d.qRight)}" oninput="handleDiagramInput('${id}', 'qRight', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Diagonal 1 / Diagonal 2</label>
              <div class="flex gap-1">
                <input data-diag-input="true" placeholder="d1" value="${escapeXML(d.qDiag1)}" oninput="handleDiagramInput('${id}', 'qDiag1', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
                <input data-diag-input="true" placeholder="d2" value="${escapeXML(d.qDiag2)}" oninput="handleDiagramInput('${id}', 'qDiag2', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Height Label</label>
              <input data-diag-input="true" value="${escapeXML(d.qHeight)}" oninput="handleDiagramInput('${id}', 'qHeight', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.qParallel ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'qParallel', this.checked)" class="accent-indigo-600"/> Parallel Arrows</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.qTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'qTicks', this.checked)" class="accent-indigo-600"/> Congruence Ticks</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.qDiagonals ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'qDiagonals', this.checked)" class="accent-indigo-600"/> Diagonals</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.qDiagRightAngle ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'qDiagRightAngle', this.checked)" class="accent-indigo-600"/> Diagonal 90°</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.qShowHeight ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'qShowHeight', this.checked)" class="accent-indigo-600"/> Altitude</label>
          </div>
        `;
      } else if (st === 'circle' && ['inscribedquad', 'chord', 'twotangents'].includes(d.circlePreset)) {
        // Step 8.2: settings for the inscribed quadrilateral, chord and two-tangent circles
        const P = d.circlePreset;
        const modes = [['central', 'Central Angle'], ['sector', 'Shaded Sector'], ['inscribed', 'Inscribed Angle'], ['tangent', 'Tangent & Radius'], ['unit', 'Unit Circle'], ['inscribedquad', 'Inscribed Quadrilateral'], ['chord', 'Chord & Perpendicular Bisector'], ['twotangents', 'Two Tangents from a Point']];
        const txt = (label, key, ph = '', w = 'w-full') => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input data-diag-input="true" value="${escapeXML(d[key] || '')}" placeholder="${escapeXML(ph)}" oninput="handleDiagramInput('${id}', '${key}', this)" class="${w} bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        const arrTxt = (label, key, i, ph = '') => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input data-diag-input="true" value="${escapeXML(((d[key] || [])[i]) || '')}" placeholder="${escapeXML(ph)}" oninput="updateDiagramListItem('${id}', '${key}', ${i}, this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        const chk = (label, key, def = true) => `<label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${(def ? d[key] !== false : !!d[key]) ? 'checked' : ''} onchange="updateDiagramProp('${id}', '${key}', this.checked)" class="accent-indigo-600"/> ${label}</label>`;
        let body = '';
        if (P === 'inscribedquad') {
          const nm = d.cqLabels || ['A', 'B', 'C', 'D'];
          body = `
            <div class="grid grid-cols-4 gap-2 mb-2">${[0, 1, 2, 3].map(i => arrTxt(`Vertex ${i + 1}`, 'cqLabels', i, 'ABCD'[i])).join('')}</div>
            <div class="grid grid-cols-4 gap-2 mb-2">${[0, 1, 2, 3].map(i => arrTxt(`∠${escapeXML(nm[i] || '')} label`, 'cqAngles', i, i % 2 ? '' : 'e.g. 85°')).join('')}</div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700 mb-1">${chk('Show the center', 'cqShowCenter', false)}</div>
            <div class="text-[10px] text-slate-500">Drag the four corners around the circle. Opposite angles of an inscribed quadrilateral add to 180°.</div>`;
        } else if (P === 'chord') {
          body = `
            <div class="grid grid-cols-4 gap-2 mb-2">${arrTxt('Chord end 1', 'ccLabels', 0, 'A')}${arrTxt('Chord end 2', 'ccLabels', 1, 'B')}${arrTxt('Midpoint', 'ccLabels', 2, 'M')}${txt('Center', 'cCenter', 'O')}</div>
            <div class="grid grid-cols-3 gap-2 mb-2">${txt('Half chord (AM)', 'ccHalfLabel', 'e.g. 4')}${txt('Center to chord (OM)', 'ccDistLabel', 'e.g. 3')}${txt('Radius (OB)', 'cRadius', 'e.g. 5')}</div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">${chk('Tick marks on the halves', 'ccTicks')}${chk('Show radius OB (dashed)', 'ccShowRadius')}</div>
            <div class="text-[10px] text-slate-500 mt-1">Drag the chord's ends. The line through the center always meets the chord at a right angle at its midpoint.</div>`;
        } else {
          body = `
            <div class="grid grid-cols-4 gap-2 mb-2">${arrTxt('Outside point', 'ctLabels', 0, 'P')}${arrTxt('Tangent point 1', 'ctLabels', 1, 'A')}${arrTxt('Tangent point 2', 'ctLabels', 2, 'B')}${txt('Center', 'cCenter', 'O')}</div>
            <div class="grid grid-cols-4 gap-2 mb-2">${txt('PA', 'ctPALabel', 'e.g. 2x + 3')}${txt('PB', 'ctPBLabel', 'e.g. 15')}${txt('Radius', 'cRadius', 'e.g. 8')}${txt('OP (if shown)', 'ctOPLabel', '')}</div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">${chk('Tick marks (PA = PB)', 'ctTicks')}${chk('Radii to the tangent points', 'ctRadii')}${chk('Right-angle boxes', 'ctRight')}${chk('Segment OP (dashed)', 'ctShowOP', false)}</div>
            <div class="text-[10px] text-slate-500 mt-1">Drag P to move it closer or farther and up or down.</div>`;
        }
        specificControls = `
          <div class="mb-2">
            <label class="block text-[10px] font-semibold text-slate-500">Circle Mode</label>
            <select onchange="updateDiagramProp('${id}', 'circlePreset', this.value, true)" class="bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
              ${modes.map(([v, n]) => `<option value="${v}" ${v === P ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
          ${body}
        `;
      } else if (st === 'linesrays') {
        // Step 8.2: intersecting lines and rays from one point
        const isX = d.laMode !== 'rays';
        const dirs = lineRayDirections(d);
        const pts = d.laPoints || [];
        const gaps = lineRayGaps(dirs);
        const nm = (i) => escapeXML(pts[i] || `ray ${i + 1}`);
        specificControls = `
          <div class="flex flex-wrap items-end gap-2 mb-2 text-[11px]">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Figure</label>
              <select onchange="updateDiagramProp('${id}', 'laMode', this.value, true)" class="bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="x" ${isX ? 'selected' : ''}>Intersecting lines (X)</option>
                <option value="rays" ${!isX ? 'selected' : ''}>Rays from one point</option>
              </select>
            </div>
            ${isX ? `
              <div><label class="block text-[10px] font-semibold text-slate-500">Crossing angle (15–165°)</label><input type="number" min="15" max="165" value="${Number(d.laAlpha) || 55}" onchange="updateDiagramProp('${id}', 'laAlpha', Math.max(15, Math.min(165, Number(this.value) || 55)), true)" class="w-20 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Tilt</label><input type="number" min="-90" max="90" value="${Number(d.laTilt) || 0}" onchange="updateDiagramProp('${id}', 'laTilt', Number(this.value) || 0, true)" class="w-16 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>` : `
              <div><label class="block text-[10px] font-semibold text-slate-500">Rays (2–8)</label><input type="number" min="2" max="8" value="${dirs.length}" onchange="setLineRayCount('${id}', this.value)" class="w-16 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`}
            <div><label class="block text-[10px] font-semibold text-slate-500">Vertex</label><input data-diag-input="true" value="${escapeXML(d.laVertex || '')}" oninput="handleDiagramInput('${id}', 'laVertex', this)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <label class="flex items-center gap-1 cursor-pointer pb-1"><input type="checkbox" ${d.laMarkRight !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'laMarkRight', this.checked)" class="accent-indigo-600"/> Box on 90° angles</label>
          </div>
          <div class="grid grid-cols-4 gap-2 mb-2 text-[11px]">
            ${dirs.map((deg, i) => `<div><label class="block text-[10px] font-semibold text-slate-500">${isX ? `Point ${i + 1}` : `Ray ${i + 1} (at ${Math.round(deg)}°)`}</label><input data-diag-input="true" value="${escapeXML(pts[i] || '')}" oninput="updateDiagramListItem('${id}', 'laPoints', ${i}, this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`).join('')}
          </div>
          <div class="text-[10px] font-semibold text-slate-500 mb-0.5">Angle labels <span class="font-normal text-slate-400">blank = no label</span></div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-1 text-[11px]">
            ${gaps.map(g => `<div><label class="block text-[10px] text-slate-500">∠${nm(g.from)}${escapeXML(d.laVertex || '')}${nm(g.to)} <span class="text-slate-400">(${Number(g.size.toFixed(1))}°)</span></label><input data-diag-input="true" value="${escapeXML((d.laGapLabels || [])[g.from] || '')}" oninput="updateDiagramListItem('${id}', 'laGapLabels', ${g.from}, this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`).join('')}
          </div>
          <div class="text-[10px] text-slate-500">Drag the blue ends to turn ${isX ? 'the lines' : 'the rays'} (they snap to 5°).</div>
        `;
      } else if (st === 'circle' && d.circlePreset === 'unit') {
        // Step 8.1: unit circle settings
        const showSel = (key) => `<select onchange="updateDiagramProp('${id}', '${key}', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
            <option value="show" ${(d[key] || 'show') === 'show' ? 'selected' : ''}>show</option>
            <option value="blank" ${d[key] === 'blank' ? 'selected' : ''}>blank for students</option>
            <option value="none" ${d[key] === 'none' ? 'selected' : ''}>hide</option>
          </select>`;
        specificControls = `
          <div class="flex flex-wrap items-end gap-2 mb-2 text-[11px]">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Circle Mode</label>
              <select onchange="updateDiagramProp('${id}', 'circlePreset', this.value, true)" class="bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="central">Central Angle</option>
                <option value="sector">Shaded Sector</option>
                <option value="inscribed">Inscribed Angle</option>
                <option value="tangent">Tangent & Radius</option>
                <option value="unit" selected>Unit Circle</option>
                <option value="inscribedquad">Inscribed Quadrilateral</option>
                <option value="chord">Chord & Perpendicular Bisector</option>
                <option value="twotangents">Two Tangents from a Point</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle θ</label>
              <input data-diag-input="true" id="uc-angle-${id}" value="${escapeXML(d.ucUnits === 'rad' ? ucRadianText(Number(d.ucAngle) || 0) : String(Number(d.ucAngle) || 0))}" placeholder="150 or 2π/3" oninput="updateUnitCircleAngle('${id}', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono" title="Degrees (150) or radians with π (2π/3, -π/4). Negative and past-360 angles work."/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Label θ in</label>
              <select onchange="updateDiagramProp('${id}', 'ucUnits', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                <option value="deg" ${d.ucUnits !== 'rad' ? 'selected' : ''}>degrees</option>
                <option value="rad" ${d.ucUnits === 'rad' ? 'selected' : ''}>radians</option>
              </select>
            </div>
            <label class="flex items-center gap-1 cursor-pointer pb-1" title="Dragging the ray lands exactly on 0°, 30°, 45°, 60°, 90° and so on"><input type="checkbox" ${d.ucSnap !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'ucSnap', this.checked)" class="accent-indigo-600"/> Snap to special angles</label>
          </div>
          <div id="uc-angle-err-${id}" class="hidden text-[10px] text-rose-600 -mt-1 mb-1">Can't read this angle. Try 150, −45, 2π/3 or 7π/4.</div>
          <div class="grid grid-cols-2 gap-2 mb-2 text-[11px]">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle label ${showSel('ucAngleShow')}</label>
              <input data-diag-input="true" value="${escapeXML(d.ucAngleText || '')}" placeholder="${escapeXML(ucAngleText(Object.assign({}, d, { ucAngleText: '' })))} (automatic)" oninput="handleDiagramInput('${id}', 'ucAngleText', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Point label ${showSel('ucPointShow')}</label>
              <input data-diag-input="true" value="${escapeXML(d.ucPointText || '')}" placeholder="${escapeXML(ucPointText(Object.assign({}, d, { ucPointText: '' })))} (automatic)" oninput="handleDiagramInput('${id}', 'ucPointText', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.ucRefTriangle !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'ucRefTriangle', this.checked)" class="accent-indigo-600"/> Reference triangle (dashed)</label>
            <label class="flex items-center gap-1">Reference angle label <input data-diag-input="true" value="${escapeXML(d.ucRefLabel || '')}" placeholder="e.g. 30°" oninput="handleDiagramInput('${id}', 'ucRefLabel', this)" class="w-16 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/></label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.ucAxisNumbers !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'ucAxisNumbers', this.checked)" class="accent-indigo-600"/> ±1 on the axes</label>
          </div>
        `;
      } else if (st === 'circle') {
        specificControls = `
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Circle Mode</label>
              <select onchange="updateDiagramProp('${id}', 'circlePreset', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="central" ${d.circlePreset === 'central' ? 'selected' : ''}>Central Angle</option>
                <option value="sector" ${d.circlePreset === 'sector' ? 'selected' : ''}>Shaded Sector</option>
                <option value="inscribed" ${d.circlePreset === 'inscribed' ? 'selected' : ''}>Inscribed Angle</option>
                <option value="tangent" ${d.circlePreset === 'tangent' ? 'selected' : ''}>Tangent & Radius</option>
                <option value="unit">Unit Circle</option>
                <option value="inscribedquad">Inscribed Quadrilateral</option>
                <option value="chord">Chord & Perpendicular Bisector</option>
                <option value="twotangents">Two Tangents from a Point</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Radius</label>
              <input data-diag-input="true" value="${escapeXML(d.cRadius)}" oninput="handleDiagramInput('${id}', 'cRadius', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle Label</label>
              <input data-diag-input="true" value="${escapeXML(d.cAngle)}" oninput="handleDiagramInput('${id}', 'cAngle', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Arc Label</label>
              <input data-diag-input="true" value="${escapeXML(d.cArc)}" oninput="handleDiagramInput('${id}', 'cArc', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
            <input type="checkbox" ${d.cShaded ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'cShaded', this.checked)" class="accent-indigo-600"/> Shade Sector
          </label>
        `;
      } else if (st === 'ngon') {
        const interiorDeg = (((d.ngonSides - 2) * 180) / d.ngonSides).toFixed(1).replace(/\.0$/, '');
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Sides (3–20)</label>
              <input type="number" min="3" max="20" value="${d.ngonSides}" onchange="updateDiagramProp('${id}', 'ngonSides', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Side Length</label>
              <input data-diag-input="true" value="${escapeXML(d.nSideLabel)}" oninput="handleDiagramInput('${id}', 'nSideLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Apothem (a)</label>
              <input data-diag-input="true" value="${escapeXML(d.nApothemLabel)}" oninput="handleDiagramInput('${id}', 'nApothemLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Radius (r)</label>
              <input data-diag-input="true" value="${escapeXML(d.nRadiusLabel || '')}" placeholder="r" oninput="handleDiagramInput('${id}', 'nRadiusLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Central ∠ label</label>
              <input data-diag-input="true" value="${escapeXML(d.nCentralLabel || '')}" placeholder="${(360 / d.ngonSides).toFixed(1).replace(/\.0$/, '')}°" oninput="handleDiagramInput('${id}', 'nCentralLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
            <div class="flex items-center gap-3">
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.nShowApothem ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'nShowApothem', this.checked)" class="accent-indigo-600"/> Apothem</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.nShowRadius ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'nShowRadius', this.checked)" class="accent-indigo-600"/> Radius</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.nShowCentralAngle ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'nShowCentralAngle', this.checked)" class="accent-indigo-600"/> Central ∠</label>
            </div>
            <span class="text-slate-500">Interior ∠ = <b>${interiorDeg}°</b></span>
          </div>
        `;
      } else if (st === 'irregular') {
        specificControls = `
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
            <label class="flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input type="checkbox" ${d.irrSnapGrid ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'irrSnapGrid', this.checked)" class="accent-indigo-600"/> Snap Vertices to Grid
            </label>
            <button type="button" onclick="addIrregularVertex('${id}')" class="text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add Vertex</button>
          </div>
          <div class="space-y-1 max-h-32 overflow-y-auto pr-1">
            ${d.irrVertices.map((v, i) => `
              <div class="grid grid-cols-12 gap-1 items-center text-xs">
                <input value="${escapeXML(v.label)}" oninput="figState('${id}').irrVertices[${i}].label = this.value; refreshDiagramSVG('${id}');" class="col-span-2 bg-white border border-slate-300 rounded px-1 py-0.5 text-center font-bold"/>
                <input placeholder="Side" value="${escapeXML(v.side)}" oninput="figState('${id}').irrVertices[${i}].side = this.value; refreshDiagramSVG('${id}');" class="col-span-5 bg-white border border-slate-300 rounded px-1.5 py-0.5"/>
                <input placeholder="Angle" value="${escapeXML(v.angle)}" oninput="figState('${id}').irrVertices[${i}].angle = this.value.replace(/deg/gi,'°'); refreshDiagramSVG('${id}');" class="col-span-4 bg-white border border-slate-300 rounded px-1.5 py-0.5"/>
                ${d.irrVertices.length > 3 ? `<button type="button" onclick="removeIrregularVertex('${id}', ${i})" class="col-span-1 text-rose-500 font-bold cursor-pointer">×</button>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      } else if (st === 'segaddition') {
        const count = d.saPointCount || 3;
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Points</label>
              <select onchange="updateDiagramProp('${id}', 'saPointCount', Number(this.value), true)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="3" ${count === 3 ? 'selected' : ''}>3 Points (A, B, C)</option>
                <option value="4" ${count === 4 ? 'selected' : ''}>4 Points (A, B, C, D)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Endpoints</label>
              <select onchange="updateDiagramProp('${id}', 'saLineMode', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="segment" ${d.saLineMode === 'segment' ? 'selected' : ''}>Segment</option>
                <option value="line" ${d.saLineMode === 'line' ? 'selected' : ''}>Line Arrows (↔)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Total Span</label>
              <input data-diag-input="true" value="${escapeXML(d.saTotalLabel)}" oninput="handleDiagramInput('${id}', 'saTotalLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Part 1 (AB)</label>
              <input value="${escapeXML(d.saSubLabels[0] || '')}" oninput="figState('${id}').saSubLabels[0] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Part 2 (BC)</label>
              <input value="${escapeXML(d.saSubLabels[1] || '')}" oninput="figState('${id}').saSubLabels[1] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            ${count === 4 ? `
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">Part 3 (CD)</label>
                <input value="${escapeXML(d.saSubLabels[2] || '')}" oninput="figState('${id}').saSubLabels[2] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
              </div>
            ` : ''}
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.saShowTotal ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'saShowTotal', this.checked)" class="accent-indigo-600"/> Show Total Bracket</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.saTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'saTicks', this.checked)" class="accent-indigo-600"/> Midpoint Ticks</label>
          </div>
        `;
      } else if (st === 'transversal') {
        const ixKey = d.plSelectedIx || '0-0';
        const curIx = (d.plAngles && d.plAngles[ixKey]) || { tl: '', tr: '', br: '', bl: '' };
        specificControls = `
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
            <div class="flex items-center gap-1.5">
              <span class="font-semibold text-slate-600">Parallel Lines:</span>
              <button type="button" onclick="adjustParallelLines('${id}', -1)" class="px-2 py-0.5 bg-white border border-slate-300 rounded font-bold cursor-pointer">-</button>
              <span class="font-bold">${d.plCount || 2}</span>
              <button type="button" onclick="adjustParallelLines('${id}', 1)" class="px-2 py-0.5 bg-white border border-slate-300 rounded font-bold cursor-pointer">+</button>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="font-semibold text-slate-600">Transversals:</span>
              <button type="button" onclick="adjustTransversals('${id}', -1)" class="px-2 py-0.5 bg-white border border-slate-300 rounded font-bold cursor-pointer">-</button>
              <span class="font-bold">${d.trCount || 1}</span>
              <button type="button" onclick="adjustTransversals('${id}', 1)" class="px-2 py-0.5 bg-white border border-slate-300 rounded font-bold cursor-pointer">+</button>
            </div>
          </div>
          <div class="flex items-center gap-3 mb-2 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.plAutoNumber ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'plAutoNumber', this.checked, true)" class="accent-indigo-600"/> Auto-Number Angles (1..8)</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.plShowArrows ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'plShowArrows', this.checked)" class="accent-indigo-600"/> Parallel Arrows</label>
          </div>
          ${!d.plAutoNumber ? `
            <div class="grid grid-cols-4 gap-1.5 text-xs">
              <div><label class="block text-[9px] text-slate-500">Top-Left</label><input value="${escapeXML(curIx.tl)}" oninput="updateParallelIntersectionAngle('${id}', '${ixKey}', 'tl', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5"/></div>
              <div><label class="block text-[9px] text-slate-500">Top-Right</label><input value="${escapeXML(curIx.tr)}" oninput="updateParallelIntersectionAngle('${id}', '${ixKey}', 'tr', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5"/></div>
              <div><label class="block text-[9px] text-slate-500">Bot-Left</label><input value="${escapeXML(curIx.bl)}" oninput="updateParallelIntersectionAngle('${id}', '${ixKey}', 'bl', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5"/></div>
              <div><label class="block text-[9px] text-slate-500">Bot-Right</label><input value="${escapeXML(curIx.br)}" oninput="updateParallelIntersectionAngle('${id}', '${ixKey}', 'br', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5"/></div>
            </div>
          ` : ''}
        `;
      } else if (st === 'angleaddition') {
        const count = Number(d.aaRayCount) === 4 ? 4 : 3;
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Rays</label>
              <select onchange="updateDiagramProp('${id}', 'aaRayCount', Number(this.value), true)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                <option value="3" ${count === 3 ? 'selected' : ''}>3 Rays (2 Angles)</option>
                <option value="4" ${count === 4 ? 'selected' : ''}>4 Rays (3 Angles)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Vertex</label>
              <input data-diag-input="true" value="${escapeXML(d.aaVertex)}" oninput="handleDiagramInput('${id}', 'aaVertex', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Total Angle</label>
              <input data-diag-input="true" value="${escapeXML(d.aaTotalLabel)}" oninput="handleDiagramInput('${id}', 'aaTotalLabel', this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
          <div class="grid ${count === 4 ? 'grid-cols-3' : 'grid-cols-2'} gap-2 mb-2">
            ${Array.from({ length: count - 1 }, (_, i) => `
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Angle ${i + 1}</label>
              <input value="${escapeXML((d.aaSubLabels || [])[i] || '')}" oninput="setAASubLabel('${id}', ${i}, this)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>`).join('')}
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.aaShowTotal ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'aaShowTotal', this.checked)" class="accent-indigo-600"/> Outer Total Arc</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.aaRightAngle ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'aaRightAngle', this.checked)" class="accent-indigo-600"/> Make it 90° (right-angle box)</label>
          </div>
        `;
      } else if (st === 'simcong') {
        const sm = d.simMode || 'bowtie';
        let modeInputs = '';
        // Vertex names for the bowtie, nested and shared-side figures (feedback 2026-12-18: rename by clicking a label)
        const simNames = (key, letters) => {
          const cur = d[key] || {};
          return `<div class="text-[10px] font-semibold text-slate-500 mb-0.5">Vertex names</div><div class="flex gap-1 mb-2">${letters.split('').map(k => `<input data-diag-input="true" aria-label="Vertex ${k}" value="${escapeXML(cur[k] != null ? cur[k] : k)}" oninput="setSimVertexName('${id}', '${key}', '${k}', this.value)" class="w-10 bg-white border border-slate-300 rounded px-1 py-1 text-xs text-center font-bold"/>`).join('')}</div>`;
        };

        if (sm === 'bowtie') {
          const s = d.btSides || {};
          modeInputs = `
            ${simNames('btLabels', 'ABCDE')}
            <div class="grid grid-cols-3 gap-2 mb-2">
              <div><label class="block text-[10px] font-semibold text-slate-500">Top Base (AB)</label><input value="${escapeXML(s.AB || '')}" oninput="figState('${id}').btSides.AB = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Bottom Base (DE)</label><input value="${escapeXML(s.DE || '')}" oninput="figState('${id}').btSides.DE = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">AC / CE</label><div class="flex gap-1"><input placeholder="AC" value="${escapeXML(s.AC || '')}" oninput="figState('${id}').btSides.AC = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="CE" value="${escapeXML(s.CE || '')}" oninput="figState('${id}').btSides.CE = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simParallel ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simParallel', this.checked)" class="accent-indigo-600"/> Parallel Bases (AB ∥ DE)</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simVerticalArcs ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simVerticalArcs', this.checked)" class="accent-indigo-600"/> Vertical ∠ Arcs</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simTicks', this.checked)" class="accent-indigo-600"/> Congruence Ticks</label>
            </div>
          `;
        } else if (sm === 'nested') {
          const s = d.nstSides || {};
          modeInputs = `
            ${simNames('nstLabels', 'ABCDE')}
            <div class="grid grid-cols-3 gap-2 mb-2">
              <div><label class="block text-[10px] font-semibold text-slate-500">Left Parts (AD / DB)</label><div class="flex gap-1"><input placeholder="AD" value="${escapeXML(s.AD || '')}" oninput="figState('${id}').nstSides.AD = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="DB" value="${escapeXML(s.DB || '')}" oninput="figState('${id}').nstSides.DB = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Right Parts (AE / EC)</label><div class="flex gap-1"><input placeholder="AE" value="${escapeXML(s.AE || '')}" oninput="figState('${id}').nstSides.AE = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="EC" value="${escapeXML(s.EC || '')}" oninput="figState('${id}').nstSides.EC = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Bases (DE / BC)</label><div class="flex gap-1"><input placeholder="DE" value="${escapeXML(s.DE || '')}" oninput="figState('${id}').nstSides.DE = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="BC" value="${escapeXML(s.BC || '')}" oninput="figState('${id}').nstSides.BC = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simParallel ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simParallel', this.checked)" class="accent-indigo-600"/> Parallel Segments (DE ∥ BC)</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simTicks', this.checked)" class="accent-indigo-600"/> Midsegment Ticks</label>
            </div>
          `;
        } else if (sm === 'shared') {
          const s = d.shSides || {};
          modeInputs = `
            ${simNames('shLabels', 'ABCD')}
            <div class="grid grid-cols-3 gap-2 mb-2">
              <div><label class="block text-[10px] font-semibold text-slate-500">Top Sides (AB / BC)</label><div class="flex gap-1"><input placeholder="AB" value="${escapeXML(s.AB || '')}" oninput="figState('${id}').shSides.AB = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="BC" value="${escapeXML(s.BC || '')}" oninput="figState('${id}').shSides.BC = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Bottom Sides (AD / CD)</label><div class="flex gap-1"><input placeholder="AD" value="${escapeXML(s.AD || '')}" oninput="figState('${id}').shSides.AD = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/><input placeholder="CD" value="${escapeXML(s.CD || '')}" oninput="figState('${id}').shSides.CD = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs"/></div></div>
              <div><label class="block text-[10px] font-semibold text-slate-500">Shared Side (BD)</label><input placeholder="BD" value="${escapeXML(s.BD || '')}" oninput="figState('${id}').shSides.BD = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            </div>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simTicks', this.checked)" class="accent-indigo-600"/> Outer Congruence Ticks</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.simReflexiveTick ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simReflexiveTick', this.checked)" class="accent-indigo-600"/> Reflexive Shared-Side Tick</label>
            </div>
          `;
        } else {
          const s1 = d.sbsSides1 || [], s2 = d.sbsSides2 || [];
          modeInputs = `
            <div class="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">Shape Type</label>
                <select onchange="updateDiagramProp('${id}', 'simShapeKind', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs">
                  <option value="triangle" ${(d.simShapeKind || 'triangle') === 'triangle' ? 'selected' : ''}>Triangles (△ABC &amp; △DEF)</option>
                  <option value="quadrilateral" ${d.simShapeKind === 'quadrilateral' ? 'selected' : ''}>Quadrilaterals (ABCD &amp; EFGH)</option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">Second Shape Scale (${Math.round((d.simScale || 0.65) * 100)}%)</label>
                <input type="range" min="0.45" max="1.0" step="0.05" value="${d.simScale || 0.65}" oninput="updateDiagramProp('${id}', 'simScale', Number(this.value))" class="w-full accent-indigo-600 mt-1"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">Left Shape Sides (AB, BC, AC)</label>
                <div class="flex gap-1">
                  <input value="${escapeXML(s1[0] || '')}" oninput="figState('${id}').sbsSides1[0] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                  <input value="${escapeXML(s1[1] || '')}" oninput="figState('${id}').sbsSides1[1] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                  <input value="${escapeXML(s1[2] || '')}" oninput="figState('${id}').sbsSides1[2] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                </div>
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">Right Shape Sides (DE, EF, DF)</label>
                <div class="flex gap-1">
                  <input value="${escapeXML(s2[0] || '')}" oninput="figState('${id}').sbsSides2[0] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                  <input value="${escapeXML(s2[1] || '')}" oninput="figState('${id}').sbsSides2[1] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                  <input value="${escapeXML(s2[2] || '')}" oninput="figState('${id}').sbsSides2[2] = this.value; refreshDiagramSVG('${id}');" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/>
                </div>
              </div>
            </div>
            <label class="flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer">
              <input type="checkbox" ${d.simTicks ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'simTicks', this.checked)" class="accent-indigo-600"/> Congruence Ticks (for ≅ shapes)
            </label>
          `;
        }

        specificControls = `
          <div class="mb-2">
            <label class="block text-[10px] font-semibold text-slate-500">Relationship Configuration</label>
            <select onchange="updateDiagramProp('${id}', 'simMode', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-medium">
              <option value="bowtie" ${sm === 'bowtie' ? 'selected' : ''}>Bowtie / Hourglass Triangles (Vertical Angles)</option>
              <option value="nested" ${sm === 'nested' ? 'selected' : ''}>Nested / Proportionality Triangles (DE ∥ BC)</option>
              <option value="shared" ${sm === 'shared' ? 'selected' : ''}>Shared-Side / Reflexive Triangles</option>
              <option value="sidebyside" ${sm === 'sidebyside' ? 'selected' : ''}>Side-by-Side Similar / Congruent Shapes</option>
            </select>
          </div>
          ${modeInputs}
        `;
      } else if (st === 'numberline' && d.nlMode === 'sign') {
        const { points, intervals } = signChartParts(d);
        const ivRow = (iv, i) => `
          <div class="flex items-center gap-1.5 pl-2 text-[11px] text-slate-600">
            <span class="w-16 text-slate-500">Interval ${i + 1}</span>
            <select onchange="updateSignChart('${id}', 'interval', ${i}, 'sign', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-sm font-bold w-14">
              ${[['+', '+'], ['−', '−'], ['', '(none)']].map(([v, t]) => `<option value="${v}" ${normalizeSign(iv.sign) === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${iv.blank ? 'checked' : ''} onchange="updateSignChart('${id}', 'interval', ${i}, 'blank', this.checked)" class="accent-amber-500"/> blank for students</label>
          </div>`;
        const ptRow = (p, i) => `
          <div class="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span class="w-16 font-semibold text-slate-700">x =</span>
            <input data-diag-input="true" value="${escapeXML(String(p.label || ''))}" placeholder="e.g. −2 or √3" oninput="updateSignChart('${id}', 'point', ${i}, 'label', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
            <select onchange="updateSignChart('${id}', 'point', ${i}, 'mark', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]" title="What to write above the tick">
              <option value="0" ${p.mark === '0' ? 'selected' : ''}>0 above</option>
              <option value="und" ${p.mark === 'und' ? 'selected' : ''}>und above</option>
              <option value="" ${p.mark !== '0' && p.mark !== 'und' ? 'selected' : ''}>nothing above</option>
            </select>
            <button type="button" onclick="removeSignPoint('${id}', ${i})" class="text-slate-400 hover:text-rose-600 font-bold cursor-pointer px-1" title="Remove this critical value (its two intervals merge)">×</button>
          </div>`;
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Mode</label>
              <select onchange="updateDiagramProp('${id}', 'nlMode', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                <option value="inequality">Inequality</option>
                <option value="points">Points Only</option>
                <option value="blank">Blank Line</option>
                <option value="sign" selected>Sign Chart</option>
              </select>
            </div>
            <div><label class="block text-[10px] font-semibold text-slate-500">Left label</label><input data-diag-input="true" value="${escapeXML(d.nlSignLabel || '')}" placeholder="f′(x)" oninput="updateDiagramProp('${id}', 'nlSignLabel', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs italic"/></div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Words under the signs</label>
              <select onchange="updateDiagramProp('${id}', 'nlSignWords', this.value)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                <option value="none" ${!SIGN_WORDS[d.nlSignWords] ? 'selected' : ''}>none</option>
                <option value="incdec" ${d.nlSignWords === 'incdec' ? 'selected' : ''}>inc / dec</option>
                <option value="concavity" ${d.nlSignWords === 'concavity' ? 'selected' : ''}>CU / CD</option>
              </select>
            </div>
          </div>
          <div class="space-y-1">
            ${intervals.map((iv, i) => ivRow(iv, i) + (i < points.length ? ptRow(points[i], i) : '')).join('')}
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-[10px] text-slate-500">
            <span>You type the signs: nothing is worked out from a function, so a chart can be wrong on purpose. Critical values are evenly spaced, not to scale.</span>
            ${points.length < 6 ? `<button type="button" onclick="addSignPoint('${id}')" class="px-2 py-0.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer text-[11px]">+ Critical value</button>` : ''}
          </div>
        `;
      } else if (st === 'numberline') {
        specificControls = `
          <div class="grid grid-cols-4 gap-2 mb-2">
            <div><label class="block text-[10px] font-semibold text-slate-500">Min</label><input type="number" value="${d.nlMin}" onchange="updateDiagramProp('${id}', 'nlMin', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div><label class="block text-[10px] font-semibold text-slate-500">Max</label><input type="number" value="${d.nlMax}" onchange="updateDiagramProp('${id}', 'nlMax', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div><label class="block text-[10px] font-semibold text-slate-500">Step</label><input type="number" step="any" min="0.01" value="${d.nlStep}" onchange="updateDiagramProp('${id}', 'nlStep', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500">Mode</label>
              <select onchange="updateDiagramProp('${id}', 'nlMode', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                <option value="inequality" ${d.nlMode === 'inequality' ? 'selected' : ''}>Inequality</option>
                <option value="points" ${d.nlMode === 'points' ? 'selected' : ''}>Points Only</option>
                <option value="blank" ${d.nlMode === 'blank' ? 'selected' : ''}>Blank Line</option>
                <option value="sign">Sign Chart</option>
              </select>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.nlConnectBetween ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'nlConnectBetween', this.checked)" class="accent-indigo-600"/> Compound Segment</label>
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.nlShowNumbers ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'nlShowNumbers', this.checked)" class="accent-indigo-600"/> Show Numbers</label>
          </div>
        `;
      } else if (st === 'coordplane' && d.cpGridType === 'polar') {
        // Step 7.4: polar grid settings, polar points and r = f(θ) curves
        const curves = d.cpCurves || [];
        specificControls = `
          ${coordGridTypeRowHTML(d, id)}
          <div class="grid grid-cols-3 gap-2 mb-2 text-[11px]">
            <div><label class="block text-[10px] font-semibold text-slate-500">Outer circle r =</label><input data-diag-input="true" type="number" min="0.5" step="any" value="${escapeXML(String(d.cpPolarRMax ?? 4))}" oninput="updateDiagramProp('${id}', 'cpPolarRMax', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div><label class="block text-[10px] font-semibold text-slate-500">Circles every</label><input data-diag-input="true" type="number" min="0.1" step="any" value="${escapeXML(String(d.cpPolarRStep ?? 1))}" oninput="updateDiagramProp('${id}', 'cpPolarRStep', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div><label class="block text-[10px] font-semibold text-slate-500">Spokes every</label>
              <select onchange="updateDiagramProp('${id}', 'cpPolarSpokes', Number(this.value))" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                <option value="6" ${Number(d.cpPolarSpokes) !== 4 ? 'selected' : ''}>π/6 (30°)</option>
                <option value="4" ${Number(d.cpPolarSpokes) === 4 ? 'selected' : ''}>π/4 (45°)</option>
              </select></div>
          </div>
          <div class="mb-2 text-[11px]">
            <label class="block text-[10px] font-semibold text-slate-500">Points (r, θ), one per line <span class="font-normal text-slate-400">like A(2, π/3) or (−1, 3π/4)</span></label>
            <textarea data-diag-input="true" rows="2" placeholder="A(2, π/3)" oninput="updateDiagramProp('${id}', 'cpPolarPoints', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono">${escapeXML(d.cpPolarPoints || '')}</textarea>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-200 text-[11px] text-slate-700">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.cpShowNumbers !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'cpShowNumbers', this.checked)" class="accent-indigo-600"/> r numbers</label>
            <button type="button" onclick="addCoordCurve('${id}')" class="text-teal-700 font-semibold hover:underline cursor-pointer">+ Add Curve</button>
          </div>
          ${curves.length > 0 ? `
            <div class="space-y-1.5 max-h-72 overflow-y-auto pr-0.5 mb-2">
              ${curves.map((c, idx) => `
                <div class="flex items-center gap-1.5 text-xs">
                  <input type="color" value="${c.color || '#4f46e5'}" onchange="updateCoordCurve('${id}', ${idx}, 'color', this.value)" class="w-5 h-5 rounded border border-slate-300 cursor-pointer shrink-0" title="Curve Color"/>
                  <input data-diag-input="true" placeholder="r = 3cos(2θ), r = 2 + 2sin θ, θ = π/3" value="${escapeXML(c.expr || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'expr', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-1 font-mono text-[11px]"/>
                  <input data-diag-input="true" placeholder="Label" value="${escapeXML(c.label || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'label', this.value)" class="w-14 bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px]"/>
                  <button type="button" onclick="removeCoordCurve('${id}', ${idx})" class="text-rose-500 hover:text-rose-700 font-bold px-1 cursor-pointer" title="Remove">×</button>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] -mt-0.5" style="padding-left:1.6rem">
                  <span class="text-slate-500 shrink-0">θ from:</span>
                  <input data-diag-input="true" placeholder="0 <= θ <= 2π (blank)" value="${escapeXML(c.domain || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'domain', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-0.5 font-mono text-[11px]" title="Blank draws θ from 0 to 2π. Type a range like 0 <= θ <= π or [0, 4π] for part of a curve or one that needs more turns."/>
                  <label class="flex items-center gap-1 cursor-pointer shrink-0"><input type="checkbox" ${c.dashed ? 'checked' : ''} onchange="updateCoordCurve('${id}', ${idx}, 'dashed', this.checked)" class="accent-indigo-600"/> Dashed</label>
                </div>
                ${String(c.expr || '').trim() && !compilePolarExpr(c.expr) ? `<div class="text-[10px] text-rose-600" style="padding-left:1.6rem">Can't read this yet. Use θ (or theta), like r = 3cos(2θ) or θ = π/4.</div>` : ''}
              `).join('')}
            </div>` : ''}
        `;
      } else if (st === 'coordplane') {
        const curves = d.cpCurves || [];
        specificControls = `
          ${coordGridTypeRowHTML(d, id)}
          ${coordWindowControlsHTML(d, `updateCoordWindow('${id}', `)}
          <div class="flex items-center gap-1.5 mb-2 text-[11px] text-slate-700">
            <label class="font-semibold text-slate-500" title="A dashed horizontal line, e.g. the midline of a sine graph">Midline y =</label>
            <input data-diag-input="true" value="${escapeXML(d.cpMidline || '')}" placeholder="blank = none" oninput="updateDiagramProp('${id}', 'cpMidline', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
            <span class="text-slate-400">dashed line for sine and cosine graphs</span>
          </div>
          <div class="grid grid-cols-2 gap-2 mb-2">
            <div><label class="block text-[10px] font-semibold text-slate-500">x-axis title (optional)</label><input data-diag-input="true" value="${escapeXML(d.cpXTitle || '')}" placeholder="e.g. Time (years)" oninput="updateDiagramProp('${id}', 'cpXTitle', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
            <div><label class="block text-[10px] font-semibold text-slate-500">y-axis title (optional)</label><input data-diag-input="true" value="${escapeXML(d.cpYTitle || '')}" placeholder="e.g. Population" oninput="updateDiagramProp('${id}', 'cpYTitle', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>
          </div>

          <details class="mb-2 border border-slate-200 rounded bg-white/60" ${String(d.cpData || '').trim() ? 'open' : ''}>
            <summary class="cursor-pointer select-none px-2 py-1 text-[11px] font-semibold text-slate-600">Scatterplot data <span class="font-normal text-slate-400">paste x, y pairs: two columns from a spreadsheet, or one pair per line</span></summary>
            <div class="px-2 pb-2">
              <textarea data-diag-input="true" rows="4" placeholder="Hours&#9;Score&#10;1&#9;62&#10;2&#9;70&#10;or 3, 75 on each line" oninput="updateDiagramProp('${id}', 'cpData', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono">${escapeXML(d.cpData || '')}</textarea>
              <div class="flex flex-wrap items-center justify-between gap-2 mt-0.5">
                <div id="cp-data-sum-${id}" class="text-[10px] text-slate-600">${coordDataSummary(d)}</div>
                <div class="flex items-center gap-2 text-[11px]">
                  <label class="flex items-center gap-1 text-slate-600 cursor-pointer" title="Segments from each dot straight up or down to line 1 (Equation 1)"><input type="checkbox" ${d.cpResiduals ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'cpResiduals', this.checked, true)" class="accent-indigo-600"/> Residuals to line 1</label>
                  <label class="flex items-center gap-1 text-slate-600">Dots
                    <select onchange="updateDiagramProp('${id}', 'cpDataSize', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                      <option value="small" ${d.cpDataSize !== 'large' ? 'selected' : ''}>small</option>
                      <option value="large" ${d.cpDataSize === 'large' ? 'selected' : ''}>large</option>
                    </select></label>
                  <button type="button" onclick="fitCoordWindowToData('${id}')" class="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold cursor-pointer" title="Set the x and y windows to fit these points (Undo puts them back)">Fit window to data</button>
                </div>
              </div>
            </div>
          </details>

          <details class="mb-2 border border-slate-200 rounded bg-white/60" ${String(d.cpSlopeField || '').trim() ? 'open' : ''}>
            <summary class="cursor-pointer select-none px-2 py-1 text-[11px] font-semibold text-slate-600">Slope field <span class="font-normal text-slate-400">dy/dx in x and y, with an optional solution curve</span></summary>
            <div class="px-2 pb-2 space-y-1 text-[11px] text-slate-600">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-semibold text-slate-700">dy/dx =</span>
                <input data-diag-input="true" value="${escapeXML(d.cpSlopeField || '')}" placeholder="e.g. x - y, or x/y, or 0.5y" oninput="updateSlopeField('${id}', 'cpSlopeField', this.value)" class="flex-1 min-w-[8rem] bg-white border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs"/>
                <select onchange="updateSlopeField('${id}', 'cpSlopeDensity', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]" title="Where segments are drawn">
                  <option value="grid" ${d.cpSlopeDensity !== 'half' ? 'selected' : ''}>at each grid point</option>
                  <option value="half" ${d.cpSlopeDensity === 'half' ? 'selected' : ''}>every half step</option>
                </select>
              </div>
              <div id="slope-err-${id}" class="${String(d.cpSlopeField || '').trim() && !compileSlopeExpr(d.cpSlopeField) ? '' : 'hidden'} text-[10px] text-rose-600">Can't read this slope yet. Use x and y, like x - y, x/y, 2xy or y(1 - y).</div>
              <div class="flex flex-wrap items-center gap-1.5">
                <span>Solution curve through</span>
                <input data-diag-input="true" value="${escapeXML(d.cpSlopeStart || '')}" placeholder="(0, 1) or blank" oninput="updateSlopeField('${id}', 'cpSlopeStart', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs"/>
                <label class="flex items-center gap-1 cursor-pointer" title="Students see only the starting dot and sketch the curve themselves"><input type="checkbox" ${d.cpSlopeCurveKey ? 'checked' : ''} onchange="updateSlopeField('${id}', 'cpSlopeCurveKey', this.checked)" class="accent-amber-500"/> curve on the answer key only</label>
              </div>
            </div>
          </details>

          ${(() => {
            // Step 8.4: transformation image of the lettered points
            const k = d.cpImage || '';
            const T = k ? coordImageTransform(d) : null;
            const inp = (key, ph, w = 'w-16') => `<input data-diag-input="true" value="${escapeXML(d[key] === undefined ? '' : String(d[key]))}" placeholder="${escapeXML(ph)}" oninput="updateDiagramProp('${id}', '${key}', this.value)" onchange="updateDiagramProp('${id}', '${key}', this.value, true)" class="${w} bg-white border border-slate-300 rounded px-1.5 py-0.5 font-mono text-xs"/>`;
            const chk = (key, label, def, title = '') => `<label class="flex items-center gap-1 cursor-pointer" title="${escapeXML(title)}"><input type="checkbox" ${(def ? d[key] !== false : !!d[key]) ? 'checked' : ''} onchange="updateDiagramProp('${id}', '${key}', this.checked, true)" class="accent-indigo-600"/> ${label}</label>`;
            let fields = '';
            if (k === 'translate') fields = `<span>x moves by</span>${inp('cpImgDx', '0')}<span>y moves by</span>${inp('cpImgDy', '0')}`;
            if (k === 'reflect') {
              const L = d.cpImgLine || 'y=x';
              fields = `<span>over</span><select onchange="updateDiagramProp('${id}', 'cpImgLine', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                ${[['x-axis', 'the x-axis'], ['y-axis', 'the y-axis'], ['y=x', 'y = x'], ['y=-x', 'y = −x'], ['x=k', 'x = a number'], ['y=k', 'y = a number']].map(([v, n]) => `<option value="${v}" ${L === v ? 'selected' : ''}>${n}</option>`).join('')}
              </select>${L === 'x=k' || L === 'y=k' ? `<span>${L[0]} =</span>${inp('cpImgK', '0', 'w-12')}` : ''}`;
            }
            if (k === 'rotate') fields = `${inp('cpImgAngle', '90', 'w-12')}<span>°</span><select onchange="updateDiagramProp('${id}', 'cpImgDir', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]"><option value="ccw" ${d.cpImgDir !== 'cw' ? 'selected' : ''}>counterclockwise</option><option value="cw" ${d.cpImgDir === 'cw' ? 'selected' : ''}>clockwise</option></select><span>about</span>${inp('cpImgCenter', '(0, 0)', 'w-20')}`;
            if (k === 'dilate') fields = `<span>scale factor</span>${inp('cpImgScale', '2', 'w-12')}<span>center</span>${inp('cpImgCenter', '(0, 0)', 'w-20')}`;
            const src = coordImagePoints(d);
            const readout = T && src.length ? src.map((p, i) => { const q = T.map(p); return `${escapeXML(primeLabel(p.label) || ('P' + (i + 1) + '′'))}(${coordNumText(q.x)}, ${coordNumText(q.y)})`; }).join(', ') : '';
            return `
          <details class="mb-2 border border-slate-200 rounded bg-white/60" ${k ? 'open' : ''}>
            <summary class="cursor-pointer select-none px-2 py-1 text-[11px] font-semibold text-slate-600">Transformation image <span class="font-normal text-slate-400">A′B′C′ from the lettered points, drawn dashed</span></summary>
            <div class="px-2 pb-2 space-y-1 text-[11px] text-slate-600">
              <div class="flex flex-wrap items-center gap-1.5">
                <select onchange="updateDiagramProp('${id}', 'cpImage', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                  ${[['', 'No image'], ['translate', 'Translation'], ['reflect', 'Reflection'], ['rotate', 'Rotation'], ['dilate', 'Dilation']].map(([v, n]) => `<option value="${v}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
                ${fields}
              </div>
              ${k ? `
                ${!T ? `<div class="text-[10px] text-rose-600">Can't read these numbers yet. Use numbers like 3, −2 or 1/2, and a center like (1, −2).</div>` : ''}
                ${!src.length ? `<div class="text-[10px] text-amber-700">Add lettered points (and turn on Connect Points for a polygon) to see the image.</div>` : ''}
                <div class="flex flex-wrap items-center gap-3">
                  ${chk('cpImgGuide', k === 'reflect' ? 'Show the mirror line' : k === 'translate' ? 'Show the slide arrow' : 'Show the center', true)}
                  ${chk('cpImgPrime', 'Label with ′', true)}
                  ${chk('cpImgKeyOnly', 'Image on the answer key only', false, 'Students see the original (and the line or center) and draw the image themselves')}
                </div>
                ${readout ? `<div class="text-[11px] text-slate-700"><span class="text-slate-500">Image points:</span> <span class="font-mono">${readout}</span></div>` : ''}` : ''}
            </div>
          </details>`;
          })()}

          <div class="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-200 text-[11px] text-slate-700">
            <div class="flex items-center gap-3">
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.cpConnectPoly ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'cpConnectPoly', this.checked)" class="accent-indigo-600"/> Connect Points</label>
              <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.cpShowNumbers ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'cpShowNumbers', this.checked)" class="accent-indigo-600"/> Numbers</label>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" onclick="addCoordPoint('${id}')" class="text-indigo-700 font-semibold hover:underline cursor-pointer">+ Add Point</button>
              <button type="button" onclick="addCoordCurve('${id}')" class="text-teal-700 font-semibold hover:underline cursor-pointer">+ Add Equation</button>
            </div>
          </div>

          ${curves.length > 0 ? `
            <div class="space-y-1.5 max-h-72 overflow-y-auto pr-0.5 mb-2">
              ${curves.map((c, idx) => `
                <div class="flex items-center gap-1.5 text-xs">
                  <input type="color" value="${c.color || '#4f46e5'}" onchange="updateCoordCurve('${id}', ${idx}, 'color', this.value)" class="w-5 h-5 rounded border border-slate-300 cursor-pointer shrink-0" title="Curve Color"/>
                  <input data-diag-input="true" placeholder="e.g. y = 2x + 1, x^2 + y^2 = 9, or x = 2cos(t), y = 2sin(t)" value="${escapeXML(c.expr || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'expr', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-1 font-mono text-[11px]"/>
                  <input data-diag-input="true" placeholder="Label" value="${escapeXML(c.label || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'label', this.value)" class="w-14 bg-white border border-slate-300 rounded px-1.5 py-1 text-[11px]" title="Optional Graph Label"/>
                  <button type="button" onclick="removeCoordCurve('${id}', ${idx})" class="text-rose-500 hover:text-rose-700 font-bold px-1 cursor-pointer" title="Remove">×</button>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] pl-6.5 -mt-0.5" style="padding-left:1.6rem">
                  <span class="text-slate-500 shrink-0">Domain:</span>
                  <input data-diag-input="true" placeholder="all x, or 1 <= x < 4; parametric: 0 <= t <= 2π" value="${escapeXML(c.domain || '')}" oninput="updateCoordCurve('${id}', ${idx}, 'domain', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-2 py-0.5 font-mono text-[11px]" title="Limit the graph to part of the x-axis. Ends get open (<) or closed (<=) dots. For a parametric curve this is the t range (blank = 0 to 2π)."/>
                  <label class="flex items-center gap-1 cursor-pointer shrink-0" title="Draw this equation dashed, e.g. an asymptote"><input type="checkbox" ${c.dashed ? 'checked' : ''} onchange="updateCoordCurve('${id}', ${idx}, 'dashed', this.checked)" class="accent-indigo-600"/> Dashed</label>
                  <label id="par-arrows-${id}-${idx}" class="${compileParametric(c.expr) ? '' : 'hidden'} flex items-center gap-1 shrink-0" title="Arrows showing the direction t moves. Two or three is plenty.">Arrows
                    <select onchange="updateCoordCurve('${id}', ${idx}, 'arrows', Number(this.value))" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                      ${[0, 1, 2, 3].map(k => `<option value="${k}" ${(c.arrows === undefined ? 2 : Number(c.arrows)) === k ? 'selected' : ''}>${k === 0 ? 'none' : k}</option>`).join('')}
                    </select></label>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] -mt-0.5 flex-wrap" style="padding-left:1.6rem" title="Gray shading for area under a curve or between two curves. Prints gray on any copier.">
                  <span class="text-slate-500 shrink-0">Shade:</span>
                  <select onchange="updateCoordCurve('${id}', ${idx}, 'shade', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                    <option value="" ${c.shade === undefined || c.shade === '' ? 'selected' : ''}>none</option>
                    <option value="axis" ${c.shade === 'axis' ? 'selected' : ''}>to the x-axis</option>
                    ${curves.map((other, j) => j === idx ? '' : `<option value="${j}" ${c.shade === j ? 'selected' : ''}>between this and ${escapeXML(other.expr || `equation ${j + 1}`)}</option>`).join('')}
                  </select>
                  ${c.shade === undefined || c.shade === '' ? '' : `
                    <span class="text-slate-500">from</span>
                    <input data-diag-input="true" value="${escapeXML(c.shadeFrom || '')}" placeholder="${Number.isInteger(c.shade) ? 'crossing' : 'start'}" oninput="updateCoordCurve('${id}', ${idx}, 'shadeFrom', this.value)" class="w-14 bg-white border border-slate-300 rounded px-1 py-0.5 font-mono text-[11px]"/>
                    <span class="text-slate-500">to</span>
                    <input data-diag-input="true" value="${escapeXML(c.shadeTo || '')}" placeholder="${Number.isInteger(c.shade) ? 'crossing' : 'end'}" oninput="updateCoordCurve('${id}', ${idx}, 'shadeTo', this.value)" class="w-14 bg-white border border-slate-300 rounded px-1 py-0.5 font-mono text-[11px]"/>`}
                  ${c.shade === 'axis' ? `
                    <span class="text-slate-500 ml-1" title="Step 7.2: Riemann sums and trapezoids instead of smooth shading">as</span>
                    <select onchange="updateCoordCurve('${id}', ${idx}, 'riemann', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]">
                      <option value="" ${!RIEMANN_METHODS[c.riemann] ? 'selected' : ''}>smooth area</option>
                      ${Object.entries(RIEMANN_METHODS).map(([k, t]) => `<option value="${k}" ${c.riemann === k ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                    <span class="text-slate-500">n =</span>
                    <input data-diag-input="true" type="number" min="1" max="50" value="${riemannN(c)}" oninput="updateCoordCurve('${id}', ${idx}, 'riemannN', this.value)" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-[11px]" title="Number of subintervals (1 to 50)"/>` : ''}
                </div>
                <div id="domain-err-${id}-${idx}" class="${parseDomain(c.domain) ? 'hidden' : ''} text-[10px] text-rose-600 -mt-1" style="padding-left:1.6rem">Can't read this domain. Try 1 <= x < 4, x >= 0, or [1, 4).</div>
                <div id="curve-err-${id}-${idx}" class="${c.expr && !compileMathRelation(c.expr) && !compileParametric(c.expr) ? '' : 'hidden'} text-[10px] text-rose-600 pl-7 -mt-1">Can't read this equation yet. Try a form like y = 2x + 1, y = -x^2 + 4, x^2 + y^2 = 9, or x = 2cos(t), y = 2sin(t).</div>
              `).join('')}
            </div>
          ` : ''}

          <!-- Plotted Points List -->
          <div class="space-y-1 max-h-56 overflow-y-auto">
            ${(d.cpPoints || []).map((pt, idx) => `
              <div class="flex items-center gap-1.5 text-xs">
                <button type="button" onclick="updateCoordPoint('${id}', ${idx}, 'open', ${pt.open ? 'false' : 'true'}); renderProblem(findFigure('${id}').prob.id)" title="${pt.open ? 'Open point (a hole). Click to fill it in.' : 'Closed point. Click to make it open (a hole).'}" class="w-6 h-6 shrink-0 rounded border border-slate-300 bg-white hover:bg-indigo-50 text-indigo-600 text-[15px] leading-none cursor-pointer">${pt.open ? '○' : '●'}</button>
                <input value="${escapeXML(pt.label)}" oninput="updateCoordPoint('${id}', ${idx}, 'label', this.value)" class="w-10 bg-white border border-slate-300 rounded px-1 py-0.5 text-center font-bold"/>
                <span>(</span>
                <input type="number" value="${pt.x}" onchange="updateCoordPoint('${id}', ${idx}, 'x', this.value)" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/>
                <span>,</span>
                <input type="number" value="${pt.y}" onchange="updateCoordPoint('${id}', ${idx}, 'y', this.value)" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/>
                <span>)</span>
                <button type="button" onclick="removeCoordPoint('${id}', ${idx})" class="text-rose-500 font-bold ml-auto cursor-pointer">×</button>
              </div>
              <div class="flex items-center gap-1.5 text-[11px] text-slate-600 -mt-0.5 mb-1" style="padding-left:1.9rem">
                <label class="flex items-center gap-1">Draw as
                  <select onchange="updateCoordPoint('${id}', ${idx}, 'vecFrom', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5">
                    <option value="" ${!Number.isInteger(pt.vecFrom) ? 'selected' : ''}>a point</option>
                    <option value="-1" ${pt.vecFrom === -1 ? 'selected' : ''}>a vector from the origin</option>
                    ${(d.cpPoints || []).map((other, j) => j === idx ? '' : `<option value="${j}" ${pt.vecFrom === j ? 'selected' : ''}>a vector from ${escapeXML(other.label ? other.label.replace(/vec\(\s*([^()]*?)\s*\)/g, '$1\u20D7') : `point ${j + 1}`)}</option>`).join('')}
                  </select>
                </label>
                ${Number.isInteger(pt.vecFrom) ? `<label class="flex items-center gap-1 cursor-pointer" title="Dashed, e.g. for a resultant"><input type="checkbox" ${pt.vecDashed ? 'checked' : ''} onchange="updateCoordPoint('${id}', ${idx}, 'vecDashed', this.checked)" class="accent-indigo-600"/> Dashed</label><span class="text-slate-400" title="Type vec(u) in the label box to get u with an arrow over it">vec(u) → u⃗</span>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      } else if (st === 'table') {
        // Step 8.5: the same 1–6 the drawing uses (a typed 7 used to stop the whole worksheet from drawing)
        const rows = Math.max(1, Math.min(6, Number(d.tblRows) || 4)), cols = Math.max(1, Math.min(6, Number(d.tblCols) || 2));
        const pickingBlanks = tableBlankPicking.has(id);
        const blankSet = new Set((d.tblBlanks || []).filter(k => { const [r, c] = k.split(',').map(Number); return r < rows && c < cols; }));
        const blankCount = blankSet.size;
        specificControls = `
          <div class="flex flex-wrap items-center gap-3 mb-2 text-xs">
            <label class="flex items-center gap-1 font-semibold">Rows: <input type="number" min="1" max="6" value="${rows}" onchange="updateDiagramProp('${id}', 'tblRows', Math.max(1, Math.min(6, Math.round(Number(this.value)) || 1)), true)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5"/></label>
            <label class="flex items-center gap-1 font-semibold">Cols: <input type="number" min="1" max="6" value="${cols}" onchange="updateDiagramProp('${id}', 'tblCols', Math.max(1, Math.min(6, Math.round(Number(this.value)) || 1)), true)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5"/></label>
            <label class="flex items-center gap-1 font-semibold">Style:
              <select onchange="updateDiagramProp('${id}', 'tblStyle', this.value, true)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-xs font-normal">
                <option value="grid" ${d.tblStyle !== 'regression' ? 'selected' : ''}>Grid</option>
                <option value="regression" ${d.tblStyle === 'regression' ? 'selected' : ''}>Regression output</option>
              </select></label>
            <button type="button" onclick="applyRegressionTablePreset('${id}')" class="px-2 py-0.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer" title="Fill in the Predictor / Coef / SE Coef / T / P layout with example numbers to type over (Undo puts your table back)">Regression output preset</button>
            ${d.tblStyle === 'regression' ? '' : `<label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.tblHeaderRow ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'tblHeaderRow', this.checked)" class="accent-indigo-600"/> Header Row</label>`}
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" ${d.tblHeaderCol ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'tblHeaderCol', this.checked)" class="accent-indigo-600"/> Header Col</label>
            <label class="flex items-center gap-1 cursor-pointer" title="Make the last row a bold Total row"><input type="checkbox" ${d.tblTotalRow ? 'checked' : ''} onchange="setTableTotal('${id}', 'row', this.checked)" class="accent-indigo-600"/> Total Row</label>
            <label class="flex items-center gap-1 cursor-pointer" title="Make the last column a bold Total column"><input type="checkbox" ${d.tblTotalCol ? 'checked' : ''} onchange="setTableTotal('${id}', 'col', this.checked)" class="accent-indigo-600"/> Total Col</label>
            ${d.tblTotalRow || d.tblTotalCol ? `<button type="button" onclick="calculateTableTotals('${id}')" class="px-2 py-0.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer" title="Add up the numbers into the Total row and column">Σ Calculate totals</button>` : ''}
          </div>
          <div class="flex flex-wrap items-center gap-2 mb-2 text-xs">
            <button type="button" onclick="toggleTableBlankPicking('${id}')" class="px-2 py-0.5 rounded border font-semibold cursor-pointer ${pickingBlanks ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-50'}">${pickingBlanks ? '✓ Done choosing blanks' : '▢ Choose blank cells'}</button>
            <span class="text-slate-500">${pickingBlanks ? 'Click cells to hide or show them on the student copy.' : (blankCount ? `${blankCount} blank cell${blankCount === 1 ? '' : 's'}: empty on the student copy, shown in red on the answer key.` : 'Blank cells are empty for students and filled in on the answer key.')}</span>
          </div>
          <div class="space-y-1">
            ${Array.from({ length: rows }, (_, r) => `
              <div class="grid gap-1" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">
                ${Array.from({ length: cols }, (_, c) => {
                  const blank = blankSet.has(`${r},${c}`);
                  return `
                  <input value="${escapeXML((d.tblCells[r] || [])[c] || '')}" ${pickingBlanks ? `readonly onclick="toggleTableBlank('${id}', ${r}, ${c})"` : `oninput="updateTableOrMatrixCell('${id}', 'table', ${r}, ${c}, this.value)"`} ${blank ? 'title="Blank on the student copy"' : ''} class="w-full border rounded px-1.5 py-0.5 text-xs text-center ${blank ? 'bg-amber-100 border-amber-400 text-rose-700 font-semibold' : 'bg-white border-slate-300'} ${pickingBlanks ? 'cursor-pointer hover:ring-2 hover:ring-amber-300' : ''}"/>
                `;
                }).join('')}
              </div>
            `).join('')}
          </div>
          ${d.tblStyle === 'regression' ? `
          <div class="grid grid-cols-3 gap-2 mt-2">
            ${[['S', 'tblRegS', 'S'], ['R-Sq', 'tblRegRSq', 'RSq'], ['R-Sq(adj)', 'tblRegRSqAdj', 'RSqAdj']].map(([label, prop, key]) => `
              <div>
                <label class="block text-[10px] font-semibold text-slate-500">${label} =</label>
                <input data-diag-input="true" value="${escapeXML(d[prop] || '')}" placeholder="blank = leave off" oninput="updateDiagramProp('${id}', '${prop}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs font-mono"/>
                <label class="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer mt-0.5"><input type="checkbox" ${(d.tblBlanks || []).includes(key) ? 'checked' : ''} onchange="toggleTableBlankKey('${id}', '${key}')" class="accent-amber-500"/> blank for students</label>
              </div>`).join('')}
          </div>
          <div class="text-[10px] text-slate-500 mt-1">Every number here is what you type: the app does not run the regression, so you can write output with a mistake in it on purpose. Header cells can't be blanks.</div>` : ''}
        `;
      } else if (st === 'boxplot') {
        const plots = (d.bpPlots || []).slice(0, 3);
        const showOut = d.bpOutliers !== false;
        const axisBox = (label, prop, ph) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input data-diag-input="true" value="${escapeXML(String(d[prop] ?? ''))}" placeholder="${ph}" oninput="updateDiagramProp('${id}', '${prop}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        specificControls = `
          <div class="text-[10px] text-slate-500 mb-2">Quartiles use the <b>TI-84 method</b> (the median is left out of both halves), so they match what students get on a calculator.</div>
          <div class="space-y-2 mb-2">
            ${plots.map((p, i) => `
              <div class="border border-slate-200 rounded-lg p-2 bg-white">
                <div class="flex items-center gap-1.5 mb-1.5 text-xs">
                  <input data-diag-input="true" value="${escapeXML(p.name || '')}" placeholder="Name (optional), e.g. Class A" oninput="updateBoxplot('${id}', ${i}, 'name', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
                  <select onchange="updateBoxplot('${id}', ${i}, 'mode', this.value)" class="bg-white border border-slate-300 rounded px-1 py-0.5 text-xs">
                    <option value="data" ${p.mode !== 'summary' ? 'selected' : ''}>Raw data</option>
                    <option value="summary" ${p.mode === 'summary' ? 'selected' : ''}>5-number summary</option>
                  </select>
                  ${plots.length > 1 ? `<button type="button" onclick="removeBoxplot('${id}', ${i})" class="text-rose-500 font-bold px-1 cursor-pointer" title="Remove this boxplot">×</button>` : ''}
                </div>
                ${p.mode === 'summary' ? `
                  <div class="grid grid-cols-5 gap-1">
                    ${[['min', 'Min'], ['q1', 'Q1'], ['med', 'Median'], ['q3', 'Q3'], ['max', 'Max']].map(([k, lab]) => `<div><label class="block text-[10px] font-semibold text-slate-500">${lab}</label><input data-diag-input="true" value="${escapeXML(String((p.summary || {})[k] ?? ''))}" oninput="updateBoxplot('${id}', ${i}, 'summary.${k}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1 py-0.5 text-xs text-center"/></div>`).join('')}
                  </div>
                  <div class="text-[10px] text-slate-400 mt-1">A summary has no raw data, so it can't show outliers. Paste the data to show them.</div>
                ` : `
                  <textarea data-diag-input="true" rows="2" placeholder="Paste numbers from a spreadsheet, or type them with commas or spaces" oninput="updateBoxplot('${id}', ${i}, 'data', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono">${escapeXML(p.data || '')}</textarea>
                `}
                <div id="bp-sum-${id}-${i}" class="text-[10px] text-slate-600 mt-1">${boxplotSummaryLine(p, showOut)}</div>
              </div>
            `).join('')}
          </div>
          <div class="flex items-center gap-3 mb-2 text-[11px]">
            ${plots.length < 3 ? `<button type="button" onclick="addBoxplot('${id}')" class="text-teal-700 font-semibold hover:underline cursor-pointer">+ Add a boxplot (same axis)</button>` : '<span class="text-slate-400">Up to 3 boxplots</span>'}
            <label class="flex items-center gap-1 cursor-pointer text-slate-700"><input type="checkbox" ${showOut ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'bpOutliers', this.checked, true)" class="accent-indigo-600"/> Show outliers (1.5 × IQR)</label>
          </div>
          <div class="grid grid-cols-4 gap-2">
            ${axisBox('Axis Min', 'bpAxisMin', 'auto')}
            ${axisBox('Axis Max', 'bpAxisMax', 'auto')}
            ${axisBox('Step', 'bpAxisStep', 'auto')}
            ${axisBox('Axis title', 'bpAxisTitle', 'e.g. Score')}
          </div>
        `;
      } else if (st === 'dotplot' || st === 'histogram') {
        const dp = st === 'dotplot';
        const box = (label, prop, ph) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input data-diag-input="true" value="${escapeXML(String(d[prop] ?? ''))}" placeholder="${ph}" oninput="updateDiagramProp('${id}', '${prop}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        specificControls = `
          <label class="block text-[10px] font-semibold text-slate-500">Data</label>
          <textarea data-diag-input="true" rows="3" placeholder="Paste numbers from a spreadsheet, or type them with commas or spaces" oninput="updateDiagramProp('${id}', '${dp ? 'dpData' : 'hgData'}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono">${escapeXML(d[dp ? 'dpData' : 'hgData'] || '')}</textarea>
          <div id="stat-sum-${id}" class="text-[10px] text-slate-600 mb-2">${statFigureSummaryLine(d)}</div>
          ${dp ? `
            <div class="grid grid-cols-4 gap-2">
              ${box('Axis Min', 'dpAxisMin', 'auto')}
              ${box('Axis Max', 'dpAxisMax', 'auto')}
              ${box('Step', 'dpAxisStep', 'auto')}
              ${box('Axis title', 'dpAxisTitle', 'e.g. Pets')}
            </div>
          ` : `
            <div class="text-[10px] text-slate-500 mb-1.5">A value on a bin edge goes in the bin to its <b>right</b> (left-inclusive, like the TI-84): with bins of 10, a 60 counts in 60–70.</div>
            <div class="grid grid-cols-4 gap-2">
              ${box('Bin width', 'hgBinWidth', 'auto')}
              ${box('Bin start', 'hgBinStart', 'auto')}
              <div><label class="block text-[10px] font-semibold text-slate-500">y-axis</label>
                <select onchange="updateDiagramProp('${id}', 'hgScale', this.value)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                  <option value="freq" ${d.hgScale !== 'rel' ? 'selected' : ''}>Frequency</option>
                  <option value="rel" ${d.hgScale === 'rel' ? 'selected' : ''}>Relative frequency</option>
                </select>
              </div>
              ${box('x-axis title', 'hgAxisTitle', 'e.g. Score')}
            </div>
          `}
        `;
      } else if (st === 'venn') {
        const vals = d.vnValues || {};
        const blanks = Array.isArray(d.vnBlanks) ? d.vnBlanks : [];
        const a = d.vnNameA || 'A', b = d.vnNameB || 'B';
        const txt = (label, prop, ph) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input type="text" data-diag-input="true" value="${escapeXML(String(d[prop] ?? ''))}" placeholder="${ph}" oninput="updateDiagramProp('${id}', '${prop}', this.value)" onchange="renderProblem(findFigure('${id}').prob.id)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        const region = (key, label) => `
          <div>
            <div class="flex items-center justify-between"><label class="text-[10px] font-semibold text-slate-500">${escapeXML(label)}</label>
              <label class="flex items-center gap-0.5 text-[10px] text-rose-700 cursor-pointer" title="Empty on the student copy, shown in red on the answer key"><input type="checkbox" ${blanks.includes(key) ? 'checked' : ''} onchange="updateVenn('${id}', 'blank:${key}', this.checked)" class="accent-rose-600"/> Blank</label></div>
            <input type="text" data-diag-input="true" value="${escapeXML(String(vals[key] ?? ''))}" placeholder="e.g. 12 or 0.3" oninput="updateVenn('${id}', 'value:${key}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
          </div>`;
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            ${txt('First set', 'vnNameA', 'A')}
            ${txt('Second set', 'vnNameB', 'B')}
            ${txt('Sample space', 'vnUniverse', 'S or U')}
          </div>
          <div class="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-1">
            ${region('onlyA', `${a} only`)}
            ${region('both', `${a} and ${b}`)}
            ${region('onlyB', `${b} only`)}
            ${region('neither', 'Neither')}
          </div>
          <div id="stat-sum-${id}" class="text-[10px] text-slate-600 mb-2">${statFigureSummaryLine(d)}</div>
          <div class="grid grid-cols-2 gap-2 items-end">
            <div><label class="block text-[10px] font-semibold text-slate-500">Shade</label>
              <select onchange="updateDiagramProp('${id}', 'vnShade', this.value)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">
                ${vennShadeOptions(a, b).map(([v, t]) => `<option value="${v}" ${(d.vnShade || 'none') === v ? 'selected' : ''}>${escapeXML(t)}</option>`).join('')}
              </select></div>
            <label class="flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer pb-1"><input type="checkbox" ${d.vnShowBox !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'vnShowBox', this.checked, true)" class="accent-indigo-600"/> Sample-space box</label>
          </div>
        `;
      } else if (st === 'tree') {
        const shape = treeShape(d);
        const P = treePaths(d);
        const sel = (label, prop, opts) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><select onchange="updateDiagramProp('${id}', '${prop}', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">${opts.map(([v, t]) => `<option value="${v}" ${String(d[prop] ?? '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
        const rows = P.map((level, s) => `
          <div class="text-[10px] font-bold text-slate-500 mt-1.5 mb-0.5">Stage ${s + 1}</div>
          ${level.map(p => {
            const b = treeBranch(d, p);
            const parts = p.split('.');
            const after = parts.slice(0, -1).map((_, i) => treeBranch(d, parts.slice(0, i + 1).join('.')).name).join(', ');
            return `
            <div class="grid grid-cols-12 gap-1 items-center mb-0.5">
              <span class="col-span-3 text-[10px] text-slate-500 truncate" title="${escapeXML(after ? `after ${after}` : 'from the start')}">${escapeXML(after ? `after ${after}` : 'start')}</span>
              <input type="text" data-diag-input="true" value="${escapeXML(b.name)}" placeholder="name" oninput="updateTreeBranch('${id}', '${p}', 'name', this.value)" class="col-span-3 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
              <input type="text" data-diag-input="true" value="${escapeXML(b.prob)}" placeholder="0.5 or 1/2" oninput="updateTreeBranch('${id}', '${p}', 'prob', this.value)" class="col-span-4 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
              <label class="col-span-2 flex items-center gap-0.5 text-[10px] text-rose-700 cursor-pointer" title="Empty line on the student copy, shown in red on the answer key"><input type="checkbox" ${b.blank ? 'checked' : ''} onchange="updateTreeBranch('${id}', '${p}', 'blank', this.checked)" class="accent-rose-600"/> Blank</label>
            </div>`;
          }).join('')}`).join('');
        specificControls = `
          <div class="grid grid-cols-4 gap-2 mb-1">
            ${sel('Stages', 'trStages', [['2', '2'], ['3', '3']])}
            ${sel('Stage 1 branches', 'trBranches1', [['2', '2'], ['3', '3']])}
            ${sel('Stage 2 branches', 'trBranches2', [['2', '2'], ['3', '3']])}
            ${shape.stages === 3 ? sel('Stage 3 branches', 'trBranches3', [['2', '2'], ['3', '3']]) : '<div></div>'}
          </div>
          <div class="max-h-72 overflow-y-auto pr-1 border-t border-slate-200">${rows}</div>
          <div id="stat-sum-${id}" class="text-[10px] text-slate-600 mt-1 mb-2">${statFigureSummaryLine(d)}</div>
          <div class="grid grid-cols-2 gap-2 items-end">
            <label class="flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer pb-1"><input type="checkbox" ${d.trOutcomes !== false ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'trOutcomes', this.checked)" class="accent-indigo-600"/> List outcomes at the end</label>
            ${sel('Outcome probabilities', 'trProducts', [['none', "Don't show"], ['key', 'Answer key only'], ['always', 'Show on both copies']])}
          </div>
        `;
      } else if (st === 'distcurve') {
        const isT = d.dcDist === 't';
        const sh = d.dcShade || 'none';
        const two = sh === 'between' || sh === 'outside';
        const box = (label, prop, ph) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><input data-diag-input="true" value="${escapeXML(String(d[prop] ?? ''))}" placeholder="${ph}" oninput="updateDiagramProp('${id}', '${prop}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/></div>`;
        const sel = (label, prop, opts, rerender = true) => `<div><label class="block text-[10px] font-semibold text-slate-500">${label}</label><select onchange="updateDiagramProp('${id}', '${prop}', this.value, ${rerender})" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs">${opts.map(([v, t]) => `<option value="${v}" ${String(d[prop]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
        const check = (prop, label) => `<label class="flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer"><input type="checkbox" ${d[prop] ? 'checked' : ''} onchange="updateDiagramProp('${id}', '${prop}', this.checked, true)" class="accent-indigo-600"/> ${label}</label>`;
        specificControls = `
          <div class="grid grid-cols-3 gap-2 mb-2">
            ${sel('Curve', 'dcDist', [['normal', 'Normal'], ['t', 't']])}
            ${isT ? box('Degrees of freedom', 'dcDF', '10') + '<div></div>' : box('Mean', 'dcMean', '0') + box('SD', 'dcSD', '1')}
            ${sel('Shade', 'dcShade', [['none', 'None'], ['left', 'Left of'], ['right', 'Right of'], ['between', 'Between'], ['outside', 'Two tails']])}
            ${sh === 'none' ? '<div></div>' : box(two ? 'Lower cutoff' : 'Cutoff', 'dcA', isT ? '2.228' : '1.96')}
            ${two ? box('Upper cutoff', 'dcB', isT ? '2.228' : '1.96') : '<div></div>'}
            ${isT ? '' : sel('Axis labels', 'dcLabels', [['values', 'Values'], ['z', 'z-scores'], ['both', 'Values and z'], ['none', 'None']], false)}
            <div class="${isT ? 'col-span-3' : 'col-span-2'}">${box('Axis title', 'dcAxisTitle', isT ? 'blank = t (df = …)' : 'e.g. Height (in.)')}</div>
          </div>
          <div class="text-[10px] text-slate-500 mb-1">Cutoffs use the same units as the ${isT ? 't-axis' : 'mean (for z-scores, keep mean 0 and SD 1)'}. Two tails shades below the lower cutoff and above the upper one.</div>
          <div id="stat-sum-${id}" class="text-[10px] text-slate-600 mb-2">${statFigureSummaryLine(d)}</div>
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            ${isT ? check('dcCompareNormal', 'Dashed standard normal for comparison') : check('dcEmpirical', '68-95-99.7 marks')}
            ${check('dcShowArea', 'Show area on the worksheet')}
          </div>
        `;
      } else if (st === 'stemleaf') {
        const back = !!d.slBackToBack;
        const area = (prop, label, nameProp, namePh) => `
          <div>
            <div class="flex items-center gap-1.5 mb-0.5">
              <label class="text-[10px] font-semibold text-slate-500 shrink-0">${label}</label>
              <input data-diag-input="true" value="${escapeXML(d[nameProp] || '')}" placeholder="${namePh}" oninput="updateDiagramProp('${id}', '${nameProp}', this.value)" class="flex-1 min-w-0 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs"/>
            </div>
            <textarea data-diag-input="true" rows="2" placeholder="Paste numbers from a spreadsheet, or type them with commas or spaces" oninput="updateDiagramProp('${id}', '${prop}', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs font-mono">${escapeXML(d[prop] || '')}</textarea>
          </div>`;
        specificControls = `
          <label class="flex items-center gap-1 mb-1.5 text-[11px] text-slate-700 cursor-pointer"><input type="checkbox" ${back ? 'checked' : ''} onchange="updateDiagramProp('${id}', 'slBackToBack', this.checked, true)" class="accent-indigo-600"/> Back to back (two data sets share the stems)</label>
          <div class="${back ? 'grid grid-cols-2 gap-2' : ''}">
            ${back ? area('slData2', 'Left:', 'slName2', 'Name, e.g. Class A') : ''}
            ${area('slData', back ? 'Right:' : 'Data:', 'slName1', back ? 'Name, e.g. Class B' : 'Name (optional)')}
          </div>
          <div id="stat-sum-${id}" class="text-[10px] text-slate-600 mt-1 mb-2">${statFigureSummaryLine(d)}</div>
          <div class="grid grid-cols-4 gap-2">
            <div><label class="block text-[10px] font-semibold text-slate-500">Leaf unit</label>
              <select onchange="updateDiagramProp('${id}', 'slLeafUnit', this.value, true)" class="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs" title="The place value of each leaf digit">
                ${[['100', '100s'], ['10', '10s'], ['1', '1s (74 → 7 | 4)'], ['0.1', '0.1s (7.4 → 7 | 4)'], ['0.01', '0.01s']].map(([v, lab]) => `<option value="${v}" ${String(d.slLeafUnit || '1') === v ? 'selected' : ''}>${lab}</option>`).join('')}
              </select>
            </div>
            <div class="col-span-3"><label class="block text-[10px] font-semibold text-slate-500">Key (blank = automatic)</label>
              <input id="sl-key-${id}" data-diag-input="true" value="${escapeXML(d.slKey || '')}" placeholder="${escapeXML((() => { const L = stemLeafLayout(d); return L.error ? 'Key: 7 | 4 = 74' : stemLeafAutoKey(L); })())}" oninput="updateDiagramProp('${id}', 'slKey', this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-1 text-xs"/>
            </div>
          </div>
        `;
      } else if (st === 'matrix') {
        const rows = Math.max(1, Math.min(6, Number(d.matRows) || 2)), cols = Math.max(1, Math.min(6, Number(d.matCols) || 2));
        specificControls = `
          <div class="flex flex-wrap items-center gap-2 mb-2 text-xs">
            <label class="flex items-center gap-1 font-semibold">Label: <input value="${escapeXML(d.matName)}" oninput="updateDiagramProp('${id}', 'matName', this.value)" class="w-14 bg-white border border-slate-300 rounded px-1.5 py-0.5"/></label>
            <label class="flex items-center gap-1 font-semibold">Style:
              <select onchange="updateDiagramProp('${id}', 'matStyle', this.value)" class="bg-white border border-slate-300 rounded px-1.5 py-0.5 font-medium">
                <option value="brackets" ${d.matStyle !== 'det' ? 'selected' : ''}>Matrix [ ]</option>
                <option value="det" ${d.matStyle === 'det' ? 'selected' : ''}>Determinant | |</option>
              </select>
            </label>
            <label class="flex items-center gap-1 font-semibold">Rows: <input type="number" min="1" max="6" value="${rows}" onchange="updateDiagramProp('${id}', 'matRows', Math.max(1, Math.min(6, Math.round(Number(this.value)) || 1)), true)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5"/></label>
            <label class="flex items-center gap-1 font-semibold">Cols: <input type="number" min="1" max="6" value="${cols}" onchange="updateDiagramProp('${id}', 'matCols', Math.max(1, Math.min(6, Math.round(Number(this.value)) || 1)), true)" class="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5"/></label>
          </div>
          <div class="space-y-1">
            ${Array.from({ length: rows }, (_, r) => `
              <div class="grid gap-1" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">
                ${Array.from({ length: cols }, (_, c) => `
                  <input value="${escapeXML((d.matCells[r] || [])[c] || '')}" oninput="updateTableOrMatrixCell('${id}', 'matrix', ${r}, ${c}, this.value)" class="w-full bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs text-center"/>
                `).join('')}
              </div>
            `).join('')}
          </div>
        `;
      }

      // Step 8.3: rotation and exterior angles for every polygon figure
      if (['triangle', 'quadrilateral', 'ngon', 'irregular'].includes(st)) specificControls += polygonExtrasControlsHTML(id, d);
      else if (ROTATABLE_TYPES.includes(st)) specificControls += `<div class="mt-2 pt-2 border-t border-slate-200">${rotateControlsHTML(id, d)}</div>`;

      // Feedback 2026-12-18: names stored with no settings box of their own (a quadrilateral's vertices, a circle's points,
      // ...) get one here, so a name that was cleared can be typed back. Clear a box to hide that name.
      const nameSlots = figureNameSlots(d);
      if (nameSlots.length) {
        specificControls += `<div class="mt-2 pt-2 border-t border-slate-200">
          <label class="block text-[10px] font-semibold text-slate-500 mb-1">Point names <span class="font-normal text-slate-400">(clear a box to hide that name)</span></label>
          <div class="flex flex-wrap gap-1">${nameSlots.map(([key, idx, def], n) => {
            const cur = idx === null ? d[key] : (d[key] || [])[idx];
            return `<input data-diag-input="true" maxlength="8" aria-label="Point name ${n + 1}" placeholder="${escapeXML(def || '')}" value="${escapeXML(cur == null ? '' : cur)}" oninput="setFigureNameSlot('${id}', '${key}', ${idx === null ? 'null' : idx}, this.value)" class="w-11 text-center bg-white border border-slate-300 rounded px-1 py-1 text-xs"/>`;
          }).join('')}</div>
        </div>`;
      }

      return `
        <div data-fig-controls="true" class="no-print flex-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3">
          ${shapeSelector}
          ${specificControls}
        </div>
      `;
    }

