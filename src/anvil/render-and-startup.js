    /**
     * ============================================================================
     * MAIN WORKSHEET RENDERER & INITIALIZATION
     * ============================================================================
     */
    function renderQuestionTemplateBody(prob) {
      const id = prob.id;
      const qType = prob.qType || 'open';

      // 1. OPEN RESPONSE
      if (qType === 'open') {
        const heightMap = { compact: 'h-10', medium: 'h-20', large: 'h-36' };
        const wsHeight = heightMap[prob.workspaceSize || 'medium'] || 'h-20';
        return `
          <div class="no-print mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span class="font-semibold">Student Workspace:</span>
            <select onchange="updateProblemProp('${id}', 'workspaceSize', this.value)" class="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-slate-700 font-medium">
              <option value="compact" ${prob.workspaceSize === 'compact' ? 'selected' : ''}>Compact (1 line)</option>
              <option value="medium" ${(prob.workspaceSize || 'medium') === 'medium' ? 'selected' : ''}>Medium (Standard)</option>
              <option value="large" ${prob.workspaceSize === 'large' ? 'selected' : ''}>Large (Show Work Box)</option>
            </select>
            <span class="font-semibold ml-2">Bubble sheet:</span>
            <select onchange="setGridInMode('${id}', this.value === 'grid')" title="Grid-in: students bubble a number answer on the bubble sheet, and it's graded from the scan" class="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-slate-700 font-medium">
              <option value="written" ${prob.gridIn ? '' : 'selected'}>Not on it (you grade it)</option>
              <option value="grid" ${prob.gridIn ? 'selected' : ''}>Grid-in number answer</option>
            </select>
          </div>
          ${prob.gridIn ? renderGridInSetupHTML(prob) : ''}
          <div class="answer-space ${showAnswerKey ? 'hidden' : 'block'} ${wsHeight} ${prob.workspaceSize === 'large' ? 'mt-2 border border-dashed border-slate-300 rounded-lg' : ''}"></div>
          <div class="${showAnswerKey ? 'block' : 'hidden'} mt-3 rounded-lg bg-rose-50/90 border border-rose-200 px-3 py-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-rose-700 mb-0.5">Answer / Solution</div>
            <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="answerHTML" data-placeholder="Enter teacher solution steps or final answer..." oninput="handleSmartAutoFormat(this, event)" class="math-doc text-sm font-semibold text-rose-900 min-h-[24px]">${prob.answerHTML}</div>
            ${prob.gridIn ? `<div id="gridin-key-${id}" class="text-xs text-rose-800 mt-1">${escapeXML(gridInKeyText(prob.gridIn))}</div>` : ''}
          </div>
          ${keyNotesHTML(prob)}
        `;
      }

      // 2. MULTIPLE CHOICE
      if (qType === 'mc') {
        const layout = mcEffectiveLayout(prob);
        const gridClass = { '1col': 'grid-cols-1', '4row': 'grid-cols-2 sm:grid-cols-4', '2x2': 'grid-cols-1 sm:grid-cols-2' }[layout];
        const selectAll = prob.mcSelectAll === true;
        const correctList = prob.mcCorrectList || [];
        return `
          <div class="no-print mt-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-slate-600">Layout:</span>
              <select onchange="updateProblemProp('${id}', 'mcLayout', this.value)" class="bg-white border border-slate-300 rounded px-2 py-0.5 font-medium">
                <option value="auto" ${prob.mcLayout === 'auto' ? 'selected' : ''}>Auto (${{ '1col': '1 column', '4row': '1 row', '2x2': '2×2' }[mcAutoLayout(prob)]})</option>
                <option value="4row" ${prob.mcLayout === '4row' ? 'selected' : ''}>1 Row (short answers)</option>
                <option value="2x2" ${prob.mcLayout === '2x2' ? 'selected' : ''}>2×2 Grid</option>
                <option value="1col" ${prob.mcLayout === '1col' ? 'selected' : ''}>1 Column</option>
              </select>
              <span class="font-semibold text-slate-600 ml-2">Answers:</span>
              <select onchange="setMcAnswerMode('${id}', this.value)" class="bg-white border border-slate-300 rounded px-2 py-0.5 font-medium">
                <option value="one" ${!selectAll ? 'selected' : ''}>One answer ( ○ )</option>
                <option value="all" ${selectAll ? 'selected' : ''}>Select all that apply ( ☐ )</option>
              </select>
            </div>
            <button type="button" onclick="addTemplateItem('${id}', 'mc')" class="text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add Choice</button>
          </div>
          ${selectAll ? `<p class="math-doc mt-2 text-[15px] italic text-slate-700">Select all that apply.</p>` : ''}
          <div class="${selectAll ? 'mt-1.5' : 'mt-3'} grid ${gridClass} gap-2.5">
            ${prob.mcChoices.map((choiceHTML, idx) => {
              const letter = seqLetter(idx);
              const isCorrect = selectAll ? correctList.includes(idx) : prob.mcCorrect === idx;
              const keyMark = showAnswerKey && isCorrect;
              const highlightClass = showAnswerKey && isCorrect
                ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                : 'border-slate-200 bg-white';
              return `
                <div class="mc-choice flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${highlightClass} transition">
                  ${selectAll ? `
                  <button type="button" onclick="toggleMcCorrect('${id}', ${idx})" title="${isCorrect ? 'Unmark' : 'Mark'} ${letter} as a correct answer" class="no-print w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border transition cursor-pointer shrink-0 ${isCorrect ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-indigo-50'}">
                    ${letter}
                  </button>
                  <span class="hidden print:inline-flex items-center gap-1 shrink-0">
                    <span class="mc-checkbox w-[15px] h-[15px] border-[1.5px] rounded-[2px] flex items-center justify-center text-[11px] font-bold leading-none ${keyMark ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-800'}">${keyMark ? '✓' : ''}</span>
                    <span class="text-xs font-bold text-slate-900 w-3">${letter}</span>
                  </span>` : `
                  <button type="button" onclick="updateProblemProp('${id}', 'mcCorrect', ${idx})" title="Mark ${letter} as Correct Answer" class="no-print w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border transition cursor-pointer shrink-0 ${isCorrect ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-indigo-50'}">
                    ${letter}
                  </button>
                  <span class="hidden print:inline-flex w-6 h-6 rounded-full items-center justify-center text-xs font-bold border shrink-0 ${keyMark ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-800 text-slate-900'}">
                    ${letter}
                  </span>`}
                  <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="mcChoices" data-sub-idx="${idx}" data-placeholder="Choice ${letter}..." oninput="handleSmartAutoFormat(this, event)" class="math-doc flex-1 min-w-0 text-[16px] text-slate-900 min-h-[26px]">${choiceHTML}</div>
                  ${prob.mcChoices.length > 2 ? `<button type="button" onclick="removeTemplateItem('${id}', 'mc', ${idx})" class="no-print text-slate-400 hover:text-rose-600 text-sm font-bold px-1 cursor-pointer" title="Remove choice">×</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          ${keyNotesHTML(prob)}
        `;
      }

      // 3. TWO-COLUMN MATCHING
      if (qType === 'matching') {
        const isDrawLine = prob.matchStyle === 'lines';
        return `
          <div class="no-print mt-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-slate-600">Matching Style:</span>
              <select onchange="updateProblemProp('${id}', 'matchStyle', this.value)" class="bg-white border border-slate-300 rounded px-2 py-0.5 font-medium">
                <option value="blank" ${!isDrawLine ? 'selected' : ''}>Write Letter Blanks (a. ____ )</option>
                <option value="lines" ${isDrawLine ? 'selected' : ''}>Draw Connecting Lines (•   •)</option>
              </select>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" onclick="shuffleMatchingChoices('${id}')" title="Mix up the right column. The answer key follows each choice to its new letter." class="text-indigo-700 hover:underline font-semibold cursor-pointer">🔀 Shuffle right column</button>
              <button type="button" onclick="addTemplateItem('${id}', 'matching')" class="text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add Row</button>
            </div>
          </div>
          <div class="mt-3 space-y-2">
            ${prob.matchPairs.map((pair, idx) => {
              const letter = seqLetter(idx);
              const item = letter.toLowerCase();   // items are a, b, c, as on the bubble sheet (7a, 7b, 7c)
              const ansVal = showAnswerKey ? escapeXML(pair.answerLetter || '') : '';
              // Step 3.3: a small figure beside an item's text, on either side
              const sideFigs = side => pair[side + 'Figures'] || [];
              const matchFigHTML = side => sideFigs(side).map(f => `<div class="match-fig shrink-0">${renderFigureBoxHTML(f, { compact: true, highlight: f.open })}</div>`).join('');
              const matchFigButton = side => sideFigs(side).length ? '' : `<button type="button" onclick="addFigureToMatchItem('${id}', ${idx}, '${side}')" title="Add a figure to ${side === 'left' ? 'item ' + item : 'choice ' + letter}" class="no-print shrink-0 text-[10px] font-semibold text-slate-400 hover:text-indigo-700 border border-transparent hover:border-slate-200 rounded px-1 py-0.5 cursor-pointer">+ Fig</button>`;
              const openEditors = '';   // Aaron 2026-12-18: figure settings open in the side panel
              return `
                <div class="grid grid-cols-12 items-center gap-2">
                  <div class="${isDrawLine ? 'col-span-5' : 'col-span-6'} flex flex-wrap items-center gap-2">
                    ${!isDrawLine ? `
                      <span class="font-serif font-semibold text-sm text-slate-800 shrink-0">${item}.</span>
                      <input type="text" maxlength="2" value="${ansVal}" data-match-ans="line" data-idx="${idx}" onkeydown="matchAnswerKeydown(event, this, '${id}', ${idx})" oninput="setMatchAnswer('${id}', ${idx}, this.value, false)" onchange="setMatchAnswer('${id}', ${idx}, this.value, true)" title="Answer key letter for item ${item}" class="w-9 text-center border-b-2 border-slate-800 font-serif font-bold text-sm bg-transparent focus:outline-none ${showAnswerKey ? 'text-rose-700' : 'text-transparent'}"/>
                    ` : `
                      <span class="font-serif font-semibold text-sm text-slate-800 shrink-0">${item}.</span>
                    `}
                    ${matchFigHTML('left')}
                    <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="matchPairs" data-sub-idx="${idx}" data-sub-key="left" data-placeholder="Item ${item}..." oninput="handleSmartAutoFormat(this, event)" class="match-text math-doc flex-1 ${sideFigs('left').length ? 'min-w-[9rem]' : 'min-w-0'} text-[15px] px-2 py-1 rounded border border-slate-200 bg-white min-h-[30px]">${pair.left}</div>
                    ${matchFigButton('left')}
                  </div>

                  ${isDrawLine ? `
                    <div class="col-span-2 flex items-center justify-between px-2">
                      <span class="w-2.5 h-2.5 rounded-full bg-slate-800 inline-block"></span>
                      <span class="text-[10px] font-bold text-rose-700 ${showAnswerKey ? 'opacity-100' : 'opacity-0'}">→ ${escapeXML(pair.answerLetter || '')}</span>
                      <span class="w-2.5 h-2.5 rounded-full bg-slate-800 inline-block"></span>
                    </div>
                  ` : ''}

                  <div class="${isDrawLine ? 'col-span-5' : 'col-span-6'} flex flex-wrap items-center gap-2">
                    <span class="font-serif font-bold text-sm text-slate-800 shrink-0">${letter}.</span>
                    ${matchFigHTML('right')}
                    <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="matchPairs" data-sub-idx="${idx}" data-sub-key="right" data-placeholder="Choice ${letter}..." oninput="handleSmartAutoFormat(this, event)" class="match-text math-doc flex-1 ${sideFigs('right').length ? 'min-w-[9rem]' : 'min-w-0'} text-[15px] px-2 py-1 rounded border border-slate-200 bg-white min-h-[30px]">${pair.right}</div>
                    ${matchFigButton('right')}
                    ${prob.matchPairs.length > 2 ? `<button type="button" onclick="removeTemplateItem('${id}', 'matching', ${idx})" class="no-print text-slate-400 hover:text-rose-600 font-bold cursor-pointer">×</button>` : ''}
                  </div>
                  ${openEditors}
                </div>
              `;
            }).join('')}
          </div>
          ${showAnswerKey ? `
            <div class="no-print mt-2.5 rounded-lg bg-rose-50/90 border border-rose-200 px-3 py-2 flex flex-wrap items-center gap-3 text-xs">
              <span class="font-bold uppercase tracking-wider text-rose-700">Answer Key Mapping:</span>
              ${prob.matchPairs.map((pair, idx) => `
                <label class="flex items-center gap-1 font-semibold text-rose-900">
                  <span>${seqLetter(idx).toLowerCase()} →</span>
                  <input type="text" maxlength="2" value="${escapeXML(pair.answerLetter || '')}" data-match-ans="panel" data-idx="${idx}" onkeydown="matchAnswerKeydown(event, this, '${id}', ${idx})" oninput="setMatchAnswer('${id}', ${idx}, this.value, false)" onchange="setMatchAnswer('${id}', ${idx}, this.value, true)" class="w-7 text-center bg-white border border-rose-300 rounded font-bold uppercase"/>
                </label>
              `).join('')}
            </div>
          ` : ''}
        `;
      }

      // 4. SIDE-BY-SIDE GRAPHING WORKSPACE
      if (qType === 'graphing') {
        if (!prob.graphDiagram) {
          prob.graphDiagram = getDefaultDiagramState(prob.graphKind || 'coordplane');
        }
        const gDiag = prob.graphDiagram;
        const isNL = (prob.graphKind || 'coordplane') === 'numberline';
        const minVal = isNL ? gDiag.nlMin : gDiag.cpMin;
        const maxVal = isNL ? gDiag.nlMax : gDiag.cpMax;
        const stepVal = isNL ? gDiag.nlStep : gDiag.cpStep;
        const minKey = isNL ? 'nlMin' : 'cpMin';
        const maxKey = isNL ? 'nlMax' : 'cpMax';
        const stepKey = isNL ? 'nlStep' : 'cpStep';

        const gSVG = isNL
          ? generateNumberLineSVG(gDiag, '')
          : generateCoordPlaneSVG(gDiag, '');
        return `
          <div class="no-print mt-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-slate-600">Graph:</span>
              <select onchange="updateProblemProp('${id}', 'graphKind', this.value)" class="bg-white border border-slate-300 rounded px-2 py-0.5 font-medium">
                <option value="coordplane" ${!isNL ? 'selected' : ''}>Coordinate Plane</option>
                <option value="numberline" ${isNL ? 'selected' : ''}>Number Line</option>
              </select>
              <span class="text-slate-300">|</span>
              ${isNL ? `
              <label class="flex items-center gap-1 text-slate-600">Min: <input type="number" value="${minVal}" onchange="updateGraphScaleProp('${id}', '${minKey}', Number(this.value))" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/></label>
              <label class="flex items-center gap-1 text-slate-600">Max: <input type="number" value="${maxVal}" onchange="updateGraphScaleProp('${id}', '${maxKey}', Number(this.value))" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/></label>
              <label class="flex items-center gap-1 text-slate-600">Step: <input type="number" step="0.5" min="0.25" value="${stepVal}" onchange="updateGraphScaleProp('${id}', '${stepKey}', Number(this.value))" class="w-12 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/></label>
              ` : (() => {
                const W = getCoordWindow(gDiag);
                const sep = !!gDiag.cpSeparateY;
                const inp = (label, prop, val, extra = '') => `<label class="flex items-center gap-1 text-slate-600">${label} <input type="number" ${extra} value="${val}" onchange="updateGraphScaleProp('${id}', '${prop}', Number(this.value))" class="w-14 bg-white border border-slate-300 rounded px-1 py-0.5 text-center"/></label>`;
                return `
                  ${W.xPi
                    ? `${inp('x Min (×π):', 'cpMinPi', Number((gDiag.cpMin / Math.PI).toFixed(4)), 'step="any"')}${inp('x Max (×π):', 'cpMaxPi', Number((gDiag.cpMax / Math.PI).toFixed(4)), 'step="any"')}`
                    : `${inp(sep ? 'x Min:' : 'Min:', 'cpMin', gDiag.cpMin)}${inp(sep ? 'x Max:' : 'Max:', 'cpMax', gDiag.cpMax)}${inp(sep ? 'x Step:' : 'Step:', 'cpStep', gDiag.cpStep, 'min="0.1" step="any"')}`}
                  <label class="flex items-center gap-1 text-slate-600">x labels: <select onchange="updateGraphScaleProp('${id}', 'cpXPi', Number(this.value))" class="bg-white border border-slate-300 rounded px-1 py-0.5"><option value="0" ${!W.xPi ? 'selected' : ''}>Numbers</option><option value="2" ${W.xPi === 2 ? 'selected' : ''}>π/2</option><option value="4" ${W.xPi === 4 ? 'selected' : ''}>π/4</option></select></label>
                  <label class="flex items-center gap-1 text-slate-600 cursor-pointer"><input type="checkbox" ${sep || W.xPi ? 'checked' : ''} ${W.xPi ? 'disabled' : ''} onchange="updateGraphScaleProp('${id}', 'cpSeparateY', this.checked)" class="accent-indigo-600"/> Separate y</label>
                  ${sep || W.xPi ? `${inp('y Min:', 'cpYMin', W.yMin)}${inp('y Max:', 'cpYMax', W.yMax)}${inp('y Step:', 'cpYStep', W.yStep, 'min="0.1" step="any"')}` : ''}
                  <label class="flex items-center gap-1 text-slate-600">x title: <input value="${escapeXML(gDiag.cpXTitle || '')}" onchange="updateGraphScaleProp('${id}', 'cpXTitle', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1 py-0.5"/></label>
                  <label class="flex items-center gap-1 text-slate-600">y title: <input value="${escapeXML(gDiag.cpYTitle || '')}" onchange="updateGraphScaleProp('${id}', 'cpYTitle', this.value)" class="w-24 bg-white border border-slate-300 rounded px-1 py-0.5"/></label>`;
              })()}
            </div>
            <span class="text-[11px] text-slate-500">Blank student workspace</span>
          </div>
          <div class="mt-3 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div class="md:col-span-6 space-y-2">
              <div class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspace / Equation Notes</div>
              <div class="answer-space ${showAnswerKey ? 'hidden' : 'block'} h-36 border border-dashed border-slate-300 rounded-lg"></div>
              <div class="${showAnswerKey ? 'block' : 'hidden'} rounded-lg bg-rose-50/90 border border-rose-200 px-3 py-2">
                <div class="text-[11px] font-bold uppercase tracking-wider text-rose-700 mb-0.5">Graph Answer Key Notes</div>
                <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="answerHTML" data-placeholder="Enter key points, slope, intercepts, or interval..." oninput="handleSmartAutoFormat(this, event)" class="math-doc text-sm font-semibold text-rose-900 min-h-[36px]">${prob.answerHTML}</div>
              </div>
            </div>
            <div class="md:col-span-6 flex justify-center border border-slate-200 rounded-lg bg-white p-2">
              ${gSVG}
            </div>
          </div>
        `;
      }

      // 5. MULTI-PART QUESTION (a, b, c)
      if (qType === 'multipart') {
        const mpSpace = prob.mpSpace || 'compact';
        const partSpaceClass = { compact: 'h-10 border-b border-slate-300', medium: 'h-20', large: 'h-36 mt-1 border border-dashed border-slate-300 rounded-lg' }[mpSpace] || 'h-10 border-b border-slate-300';
        return `
          <div class="no-print mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <span class="font-semibold text-slate-600">Sub-Questions (${prob.multiParts.length} parts)</span>
            <label class="flex items-center gap-1 text-slate-500">Space per part:
              <select onchange="updateProblemProp('${id}', 'mpSpace', this.value)" class="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 font-medium">
                <option value="compact" ${mpSpace === 'compact' ? 'selected' : ''}>1 line</option>
                <option value="medium" ${mpSpace === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="large" ${mpSpace === 'large' ? 'selected' : ''}>Work box</option>
              </select>
            </label>
            <label class="flex items-center gap-1 text-slate-500" title="Replace the parts with a ready-made set of steps">Preset:
              <select onchange="applyMultiPartPreset('${id}', this.value); this.value = ''" class="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 font-medium">
                <option value="">Choose…</option>
                ${Object.entries(MULTIPART_PRESETS).map(([key, p]) => `<option value="${key}">${p.label}</option>`).join('')}
              </select>
            </label>
            <button type="button" onclick="addTemplateItem('${id}', 'multipart')" class="ml-auto text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add Part (${String.fromCharCode(97 + prob.multiParts.length)})</button>
          </div>
          <div class="mt-3 space-y-3 pl-2 border-l-2 border-indigo-200">
            ${prob.multiParts.map((part, idx) => {
              const partLetter = seqLetter(idx).toLowerCase();
              const partFigs = part.figures || [];
              return `
                <div class="mp-part space-y-1.5">
                  <div class="flex items-start gap-2">
                    <span class="math-doc font-bold text-[16px] text-slate-900 pt-1 shrink-0">(${partLetter})</span>
                    <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="multiParts" data-sub-idx="${idx}" data-sub-key="prompt" data-placeholder="Part (${partLetter}) question..." oninput="handleSmartAutoFormat(this, event)" class="mp-part-prompt math-doc flex-1 min-w-0 text-[16px] text-slate-900 px-2 py-1 rounded border border-slate-200 bg-white min-h-[34px]">${part.prompt}</div>
                    <button type="button" onclick="addFigureToPart('${id}', ${idx})" title="Add a figure to part (${partLetter})" class="no-print shrink-0 mt-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold cursor-pointer transition ${partFigs.length ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100' : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}">${partFigs.length ? '+ Another figure' : '+ Figure'}</button>
                    ${prob.multiParts.length > 1 ? `<button type="button" onclick="removeTemplateItem('${id}', 'multipart', ${idx})" class="no-print text-slate-400 hover:text-rose-600 font-bold pt-1 cursor-pointer">×</button>` : ''}
                  </div>
                  ${partFigs.length ? `<div class="ml-7">${renderFigureListHTML(prob, partFigs)}</div>` : ''}
                  <div class="answer-space ${showAnswerKey ? 'hidden' : 'block'} ${partSpaceClass} ml-7"></div>
                  <div class="${showAnswerKey ? 'block' : 'hidden'} ml-7 rounded-md bg-rose-50/90 border border-rose-200 px-2.5 py-1.5">
                    <span class="text-[10px] font-bold uppercase text-rose-700 mr-1.5">(${partLetter}) Key:</span>
                    <span contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="multiParts" data-sub-idx="${idx}" data-sub-key="answer" data-placeholder="Answer for (${partLetter})..." oninput="handleSmartAutoFormat(this, event)" class="math-doc text-sm font-semibold text-rose-900 inline-block min-w-[120px]">${part.answer}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      // 6. TWO-COLUMN GEOMETRY PROOF
      if (qType === 'proof') {
        return `
          <div class="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            <div class="flex items-center gap-2">
              <span class="font-serif font-bold text-sm text-slate-900 shrink-0">Given:</span>
              <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="proofGiven" data-placeholder="e.g. seg(AB) ~= seg(CD)" oninput="handleSmartAutoFormat(this, event)" class="math-doc flex-1 min-w-0 text-[15px] bg-white border border-slate-200 rounded px-2 py-1 min-h-[30px]">${prob.proofGiven}</div>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-serif font-bold text-sm text-slate-900 shrink-0">Prove:</span>
              <div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="proofProve" data-placeholder="e.g. tri ABC ~= tri DEF" oninput="handleSmartAutoFormat(this, event)" class="math-doc flex-1 min-w-0 text-[15px] bg-white border border-slate-200 rounded px-2 py-1 min-h-[30px]">${prob.proofProve}</div>
            </div>
          </div>

          <div class="no-print mt-2 flex items-center justify-between text-xs">
            <span class="text-slate-500">Toggle <b>Blank</b> on cells students must fill in (auto-revealed in Answer Key mode).</span>
            <button type="button" onclick="addTemplateItem('${id}', 'proof')" class="text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add Proof Step</button>
          </div>

          <div class="mt-2 border border-slate-900 rounded-lg overflow-hidden">
            <div class="grid grid-cols-12 bg-slate-100 border-b border-slate-900 font-serif font-bold text-sm text-slate-900">
              <div class="col-span-6 px-3 py-1.5 border-r border-slate-900">Statements</div>
              <div class="col-span-6 px-3 py-1.5">Reasons</div>
            </div>
            ${prob.proofRows.map((row, idx) => {
              const stmtMasked = !showAnswerKey && row.hideStatement;
              const rsnMasked = !showAnswerKey && row.hideReason;
              return `
                <div class="grid grid-cols-12 border-b last:border-b-0 border-slate-300 items-stretch">
                  <div class="col-span-6 px-2.5 py-2 border-r border-slate-900 flex items-start justify-between gap-1.5 ${showAnswerKey && row.hideStatement ? 'bg-rose-50/70' : ''}">
                    <span class="font-serif font-semibold text-sm text-slate-700 pt-0.5 shrink-0">${idx + 1}.</span>
                    ${stmtMasked
                      ? `<div class="flex-1 h-6 border-b border-slate-400"></div>`
                      : `<div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="proofRows" data-sub-idx="${idx}" data-sub-key="statement" data-placeholder="Statement ${idx + 1}..." oninput="handleSmartAutoFormat(this, event)" class="math-doc flex-1 min-w-0 text-[15px] ${showAnswerKey && row.hideStatement ? 'text-rose-900 font-semibold' : 'text-slate-900'} min-h-[26px]">${row.statement}</div>`
                    }
                    <button type="button" onclick="toggleProofBlank('${id}', ${idx}, 'hideStatement')" class="no-print text-[10px] px-1.5 py-0.5 rounded border cursor-pointer shrink-0 ${row.hideStatement ? 'bg-amber-100 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-400 border-slate-200'}" title="Leave blank on student worksheet">
                      ${row.hideStatement ? 'Blank' : 'Shown'}
                    </button>
                  </div>

                  <div class="col-span-6 px-2.5 py-2 flex items-start justify-between gap-1.5 ${showAnswerKey && row.hideReason ? 'bg-rose-50/70' : ''}">
                    <span class="font-serif font-semibold text-sm text-slate-700 pt-0.5 shrink-0">${idx + 1}.</span>
                    ${rsnMasked
                      ? `<div class="flex-1 h-6 border-b border-slate-400"></div>`
                      : `<div contenteditable="true" data-rich-editable="true" data-prob-id="${id}" data-field="proofRows" data-sub-idx="${idx}" data-sub-key="reason" data-placeholder="Reason ${idx + 1} (e.g. Given, SAS)..." oninput="handleSmartAutoFormat(this, event)" class="math-doc flex-1 min-w-0 text-[15px] ${showAnswerKey && row.hideReason ? 'text-rose-900 font-semibold' : 'text-slate-900'} min-h-[26px]">${row.reason}</div>`
                    }
                    <div class="no-print flex items-center gap-1 shrink-0">
                      <button type="button" onclick="toggleProofBlank('${id}', ${idx}, 'hideReason')" class="text-[10px] px-1.5 py-0.5 rounded border cursor-pointer ${row.hideReason ? 'bg-amber-100 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-400 border-slate-200'}" title="Leave blank on student worksheet">
                        ${row.hideReason ? 'Blank' : 'Shown'}
                      </button>
                      ${prob.proofRows.length > 1 ? `<button type="button" onclick="removeTemplateItem('${id}', 'proof', ${idx})" class="text-slate-400 hover:text-rose-600 font-bold px-0.5 cursor-pointer">×</button>` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      return '';
    }

    // Aaron 2026-12-18: Auto picks the choice layout from the longest choice. Short answers share one row,
    // medium ones a 2×2 grid, and long ones (sentences) go one per line, which is shorter than tall 2×2 boxes.
    function mcAutoLayout(prob) {
      const lens = (prob.mcChoices || []).map(html => {
        const s = String(html || '');
        const extra = /math-frac|<svg|<img/i.test(s) ? 6 : 0;   // stacked fractions and pictures need extra room
        return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, 'x').replace(/\s+/g, ' ').trim().length + extra;
      });
      const longest = Math.max(0, ...lens);
      if (lens.length <= 4 && longest <= 16) return '4row';
      if (longest <= 45) return '2x2';
      return '1col';
    }

    function mcEffectiveLayout(prob) {
      return ['1col', '4row', '2x2'].includes(prob.mcLayout) ? prob.mcLayout : mcAutoLayout(prob);
    }

    document.addEventListener('focusout', (e) => {
      const box = e.target.closest && e.target.closest('[data-rich-editable], #worksheet-directions');
      if (!box || box.contains(e.relatedTarget)) return;
      const root = box.closest('[data-rich-editable]:not([data-rich-editable] [data-rich-editable])') || box;
      if (root.querySelector('.math-frac')) growFractionParens(root);
    });

    function renderProblems() {
      const container = document.getElementById('problems-list');
      if (!container) return;

      enforceSingleOpenFigure();
      container.innerHTML = problems.map((prob, index) => safeProblemCardHTML(prob, index)).join('');
      growFractionParens(container);
      growFractionParens(document.getElementById('worksheet-directions'));
      refreshDirectionsPrintState();
      refreshFigurePanel();
      refreshFormsUI();   // Step 11.2b: form tabs, the linked-form banner and lock

      // Every state change ends in a re-render, so saving here guarantees nothing is lost on refresh
      persistWorksheetToStorage();
    }

    // Redraw one problem card in place (audit B3): the rest of the worksheet, and the cursor in it, stay untouched
    function renderProblem(probId) {
      const index = problems.findIndex(p => p.id === probId);
      const card = document.querySelector(`[data-card-prob-id="${probId}"]`);
      if (index === -1 || !card) { renderProblems(); return; }
      // Opening a figure here closed one in another question: redraw everything so that question's highlight goes too
      if (enforceSingleOpenFigure().some(id => id !== probId)) { renderProblems(); return; }
      const holder = document.createElement('div');
      holder.innerHTML = safeProblemCardHTML(problems[index], index).trim();
      growFractionParens(holder);
      card.replaceWith(holder.firstElementChild);
      applyFormLock();
      refreshFigurePanel();
      persistWorksheetToStorage();
    }

    /*
     * FIGURE SIDE PANEL (Aaron 2026-12-18)
     * A figure's settings open in one panel docked on the right (a sheet at the bottom on narrow screens) instead of
     * inside the worksheet. The figure stays in place, highlighted, and changes as you edit. One figure is open at a time.
     */
    let panelFigId = null;
    let preferredOpenFigId = null;   // set when a figure's Edit button is clicked

    // Keep one figure open. When a second one opens, the newer one wins. Returns the ids of questions that changed.
    function enforceSingleOpenFigure() {
      const open = [];
      problems.forEach(p => figureLists(p).forEach(o => o.list.forEach(f => { if (f.open) open.push({ f, p }); })));
      if (open.length <= 1) { panelFigId = open.length ? open[0].f.id : null; return []; }
      const keep = open.find(o => o.f.id === preferredOpenFigId) || open.find(o => o.f.id !== panelFigId) || open[0];
      const changed = [];
      open.forEach(o => { if (o !== keep) { o.f.open = false; changed.push(o.p.id); } });
      panelFigId = keep.f.id;
      return changed;
    }

    function refreshFigurePanel() {
      const panel = document.getElementById('figure-panel');
      const body = document.getElementById('figure-panel-body');
      if (!panel || !body) return;
      const ref = panelFigId ? findFigure(panelFigId) : null;
      if (!ref || !ref.fig.open) {
        panel.classList.add('hidden');
        document.body.classList.remove('fig-panel-open');
        body.innerHTML = '';
        panel.removeAttribute('data-fig-id');
        return;
      }
      const sameFig = panel.getAttribute('data-fig-id') === ref.fig.id;
      const scroll = sameFig ? body.scrollTop : 0;
      // Saving a box redraws the panel. Send the cursor where the teacher was going: the box clicked (panelGoTo, set on
      // pointerdown) or the next box (set by Tab). Otherwise back into the box it was in.
      const active = document.activeElement && body.contains(document.activeElement) ? document.activeElement : null;
      const activeIdx = panelGoTo >= 0 ? panelGoTo : (active ? panelFocusables().indexOf(active) : -1);
      const caret = panelGoTo < 0 && active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
      panelGoTo = -1;
      const num = questionNumber(ref.prob);
      const where = ref.partIndex >= 0 ? `, part ${ref.label}` : (ref.side ? `, ${ref.label}` : '');
      const many = ref.list.length > 1 ? ` · figure ${ref.index + 1} of ${ref.list.length}` : '';
      document.getElementById('figure-panel-title').textContent = `Question ${num}${where}${many}`;
      body.innerHTML = safeDiagramControlsHTML(ref.prob, ref.fig);
      body.scrollTop = scroll;
      if (sameFig && activeIdx >= 0) {
        const again = panelFocusables()[activeIdx];
        if (again) {
          again.focus({ preventScroll: true });
          if (caret !== null && typeof again.setSelectionRange === 'function') { try { again.setSelectionRange(caret, caret); } catch (e) { /* not a text box */ } }
          else if (typeof again.select === 'function' && /^(text|number)$/.test(again.type)) again.select();
        }
      }
      panel.setAttribute('data-fig-id', ref.fig.id);
      positionFigurePanel();
      panel.classList.remove('hidden');
      document.body.classList.add('fig-panel-open');
    }

    // The panel starts just under the sticky toolbars, so it never covers Print or Feedback
    function positionFigurePanel() {
      const panel = document.getElementById('figure-panel');
      const bars = document.querySelector('section.sticky');
      if (!panel) return;
      const top = bars ? Math.max(8, Math.round(bars.getBoundingClientRect().bottom) + 8) : 8;
      panel.style.setProperty('--fig-panel-top', top + 'px');
    }
    window.addEventListener('resize', positionFigurePanel);

    let panelGoTo = -1;
    function panelFocusables() {
      const body = document.getElementById('figure-panel-body');
      return body ? [...body.querySelectorAll('input, select, textarea, button, [contenteditable="true"]')].filter(el => !el.disabled) : [];
    }

    // Clicking another box while one has an unsaved change: remember which, since saving redraws the panel
    document.addEventListener('pointerdown', (e) => {
      const body = document.getElementById('figure-panel-body');
      if (!body || !body.contains(e.target)) return;
      const el = e.target.closest('input, select, textarea, button, [contenteditable="true"]');
      const active = document.activeElement;
      if (el && active && active !== el && body.contains(active) && active.onchange) panelGoTo = panelFocusables().indexOf(el);
    }, true);

    // Tab out of a changed box: save it, then go to the next box in the redrawn panel
    document.addEventListener('keydown', (e) => {
      const body = document.getElementById('figure-panel-body');
      const t = e.target;
      if (e.key !== 'Tab' || !body || !body.contains(t) || t.tagName !== 'INPUT' || !/^(text|number)$/.test(t.type) || !t.onchange) return;
      const list = panelFocusables();
      const idx = list.indexOf(t);
      const next = idx + (e.shiftKey ? -1 : 1);
      if (idx < 0 || next < 0 || next >= list.length) return;
      e.preventDefault();
      const handler = t.onchange;
      t.onchange = null;               // so leaving the box doesn't save it a second time
      panelGoTo = next;
      handler.call(t, new Event('change'));
      if (panelGoTo === next) {        // nothing redrew the panel: move on in place
        panelGoTo = -1;
        list[next].focus();
        if (typeof list[next].select === 'function' && /^(text|number)$/.test(list[next].type)) list[next].select();
      }
    }, true);

    function closeFigurePanel() {
      if (panelFigId) toggleDiagramControls(panelFigId);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !panelFigId || (typeof slashState !== 'undefined' && slashState.open)) return;
      if (document.getElementById('figure-panel')?.classList.contains('hidden')) return;
      closeFigurePanel();
    });

    /*
     * CLICK A LABEL TO RENAME IT (feedback 2026-12-18)
     * Clicking a label on a figure opens a small box right on the label. It edits the same setting as the matching label
     * box in the figure's settings: those boxes are drawn off-screen and the one showing this text is used, so this works
     * for every figure type without a list of label names. Enter or clicking away keeps the change; Esc puts it back.
     */
    let labelRename = null;

    document.addEventListener('click', (e) => {
      if (e.detail > 1 || labelRename || performance.now() - lastSVGDragEndAt < 300) return;
      const host = e.target && e.target.closest ? e.target.closest('[id^="svg-host-"]') : null;
      if (!host || e.target.closest('.cursor-move, .rot-knob')) return;
      const svg = host.querySelector('svg');
      if (!svg) return;
      const texts = [...svg.querySelectorAll('text')].filter(t => !t.closest('.rot-knob') && t.textContent.trim());
      // Labels may let clicks pass through to the drawing, so find the one under the pointer by position
      const hit = texts.find(t => {
        const r = t.getBoundingClientRect();
        return r.width && e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 3 && e.clientY <= r.bottom + 3;
      });
      if (hit) openLabelRename(host.id.slice('svg-host-'.length), hit, texts);
    });

    function openLabelRename(figId, hit, texts) {
      const ref = findFigure(figId);
      if (!ref) return;
      const shown = hit.textContent.trim();
      const holder = document.createElement('div');
      try { holder.innerHTML = safeDiagramControlsHTML(ref.prob, ref.fig); } catch (err) { return; }
      const boxes = [...holder.querySelectorAll('input')].filter(inp => (!inp.type || inp.type === 'text') && (inp.getAttribute('oninput') || inp.getAttribute('onchange')));
      const same = s => String(s || '').trim();
      let matches = boxes.filter(inp => same(inp.value) === shown || (!same(inp.value) && same(inp.placeholder) === shown) || (same(inp.value) && same(inp.value) + '°' === shown));
      if (!matches.length) matches = figureNameSlots(ref.fig.diagram).map(slot => nameSlotBox(figId, slot)).filter(b => same(b.value) === shown);
      if (!matches.length) {
        // Axis numbers and other worked-out labels come from the figure's settings, not a name
        showToast('This label comes from the figure settings. Double-click the figure to open them.');
        return;
      }
      // Two labels can show the same text: the 2nd one on the figure goes with the 2nd matching box
      const nth = texts.filter(t => t.textContent.trim() === shown).indexOf(hit);
      const box = matches[Math.max(0, Math.min(nth, matches.length - 1))];
      const original = box.value;
      pushUndoState();   // Undo puts the old name back
      const r = hit.getBoundingClientRect();
      const wrap = document.createElement('div');
      wrap.setAttribute('data-fig-controls', 'true');   // label shortcuts (tri ABC, deg, pi) work in it too
      wrap.className = 'no-print fixed z-50';
      wrap.style.left = Math.max(4, r.left + r.width / 2 - 55) + 'px';
      wrap.style.top = Math.max(4, r.top - 6) + 'px';
      wrap.innerHTML = `<input type="text" aria-label="Rename label" class="w-[110px] bg-white border-2 border-indigo-500 rounded-md px-1.5 py-0.5 text-sm font-semibold text-slate-900 shadow-lg focus:outline-none" />`;
      document.body.appendChild(wrap);
      const input = wrap.querySelector('input');
      input.value = original || shown;
      const send = (kind) => {
        box.value = input.value;
        const h = kind === 'input' ? box.oninput : box.onchange;
        if (h) h.call(box, new Event(kind));
        if (kind === 'input' && box.value !== input.value) input.value = box.value;   // the box's own replacements (deg → °)
      };
      labelRename = { figId, close: (keep) => {
        if (!labelRename) return;
        labelRename = null;
        if (!keep || input.value === (original || shown)) undoStack.pop();   // nothing changed, so no undo step
        if (!keep) { input.value = original; send('input'); }
        if (box.onchange) send('change');
        wrap.remove();
        const now = findFigure(figId);
        if (now) renderProblem(now.prob.id);   // redraw the card and the settings panel with the new name, and save
        logAction(`label renamed on ${describeArg(figId)}${keep ? '' : ' (cancelled)'}`);
      } };
      input.addEventListener('input', () => send('input'));
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); labelRename && labelRename.close(true); }
        else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); labelRename && labelRename.close(false); }
      });
      input.addEventListener('blur', () => { setTimeout(() => labelRename && labelRename.close(true), 0); });
      input.focus();
      input.select();
    }

    // One figure box: the drawing plus its Edit / Copy PNG / Remove buttons.
    // compact (matching items, Step 3.3): a smaller drawing and only Edit / Remove.
    function renderFigureBoxHTML(fig, opts) {
      const o = opts || {};
      return `
          <div class="figure-box ${o.compact ? 'figure-box-compact' : ''} border ${o.highlight ? 'border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200'} rounded-lg bg-white ${o.compact ? 'p-1' : 'p-2'} flex flex-col items-center min-w-0">
            <div id="svg-host-${fig.id}" class="w-full flex justify-center" ondblclick="if (!labelRename) toggleDiagramControls('${fig.id}')" title="Click a label to rename it. Double-click the figure to open its settings.">
              ${generateGeometrySVG(fig.diagram, fig.id)}
            </div>
            <div class="no-print w-full pt-1.5 mt-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <button onclick="toggleDiagramControls('${fig.id}')" class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer">
                ${fig.open ? 'Done Editing' : (o.compact ? 'Edit' : (o.editLabel || 'Edit Figure'))}
              </button>
              <span class="flex items-center gap-1">
                ${o.compact ? '' : `<button onclick="copyDiagramAsPNG('${fig.id}')" class="text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded transition cursor-pointer" title="Copy PNG to paste into Otus, Wayground, or Google Forms">
                  Copy PNG
                </button>`}
                <button onclick="removeFigure('${fig.id}')" class="text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded transition cursor-pointer" title="Remove this figure (Undo brings it back)">
                  Remove
                </button>
              </span>
            </div>
          </div>`;
    }

    // A list of figures (a question's own, or one part's): one figure with its editor beside it,
    // or several side by side (Step 3.1). Used by question cards and multi-part parts (Step 3.2).
    // Step 8.5: settings that can't be shown give a note and a Reset button, instead of stopping the whole worksheet from drawing
    function safeDiagramControlsHTML(prob, fig) {
      try {
        return renderDiagramControlsHTML(prob, fig);
      } catch (err) {
        recordError('figure settings', (err && err.message) || String(err), (fig.diagram && fig.diagram.shapeType) || '');
        return `<div class="no-print w-full rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">This figure's settings couldn't be shown. <button type="button" onclick="resetDiagramToDefaults('${fig.id}')" class="ml-1 font-semibold underline">Reset figure</button> (Undo brings the old settings back.)</div>`;
      }
    }

    function renderFigureListHTML(prob, figs) {
      const many = figs.length > 1;
      const figureBoxHTML = (fig, i) => renderFigureBoxHTML(fig, { highlight: fig.open, editLabel: many ? `Edit Figure ${i + 1}` : 'Edit Figure' });
      let diagramSection = '';
      if (figs.length === 1) {
        // One figure: the figure with its editor beside it (wide pages) or below it
        const fig = figs[0];
        diagramSection = `
        <div class="mt-3 flex flex-col items-start gap-3" data-figure-id="${fig.id}">
          ${figureBoxHTML(fig, 0)}
        </div>`;
      } else if (many) {
        // Several figures (Step 3.1): side by side, shrunk to fit, wrapping onto new rows when they don't fit.
        // Open editors sit below the row, labeled with their figure number.
        diagramSection = `
        <div class="figure-row mt-3 grid gap-3 items-start" style="grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));">
          ${figs.map((fig, i) => `<div data-figure-id="${fig.id}" class="min-w-0">${figureBoxHTML(fig, i)}</div>`).join('')}
        </div>`;
      }
      return diagramSection;
    }

    // Step 8.5: one question that can't be shown gets a note; the rest of the worksheet still draws
    function safeProblemCardHTML(prob, index) {
      try {
        return renderProblemCardHTML(prob, index);
      } catch (err) {
        recordError('question', (err && err.message) || String(err), `item ${index + 1}`);
        return `<div data-card-prob-id="${escapeXML(String(prob && prob.id))}" class="problem-card no-print rounded-xl border border-rose-200 bg-rose-50 p-4 my-3 text-sm text-rose-800">Item ${index + 1} couldn't be shown. Press Undo, or <button type="button" onclick="deleteProblem('${escapeXML(String(prob && prob.id))}')" class="font-semibold underline">delete this question</button>.</div>`;
      }
    }

    // Tester feedback 2026-12-17: a section header card. Not numbered; spans both columns in a 2-column worksheet.
    // Empty heading or directions print nothing (the gray hints are screen-only).
    function renderSectionCardHTML(prob, index) {
      const isActiveCard = prob.id === activeProblemId;
      const id = prob.id;
      return `
          <div data-card-prob-id="${id}" class="problem-card section-card group relative rounded-xl border ${isActiveCard ? 'border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200/90'} bg-slate-50/70 px-4 pt-2 pb-3 hover:border-slate-300 transition">
            <div class="no-print flex items-center justify-between gap-2 mb-1">
              <span class="text-xs font-bold uppercase tracking-wider text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">Section</span>
              <div class="flex items-center gap-1">
                <button onclick="moveProblem('${id}', -1)" ${index === 0 ? 'disabled' : ''} title="Move Up" class="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"/></svg>
                </button>
                <button onclick="moveProblem('${id}', 1)" ${index === problems.length - 1 ? 'disabled' : ''} title="Move Down" class="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
                </button>
                <button onclick="deleteProblem('${id}')" title="Delete Section (the questions stay)" class="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              </div>
            </div>
            <div contenteditable="true" data-rich-editable="true" data-text-only="true" data-prob-id="${id}" data-field="questionHTML" data-placeholder="Section heading, e.g. Part A: Graphing..." oninput="handleSmartAutoFormat(this, event)" class="section-heading math-doc ${richHasContent(prob.questionHTML) ? '' : 'print-empty'} text-[18px] font-bold text-slate-900 min-h-[30px] border-b-2 border-slate-800 px-1 py-0.5">${prob.questionHTML}</div>
            <div contenteditable="true" data-rich-editable="true" data-text-only="true" data-prob-id="${id}" data-field="directionsHTML" data-placeholder="Directions for this section (optional)..." oninput="handleSmartAutoFormat(this, event)" class="section-directions math-doc ${richHasContent(prob.directionsHTML) ? '' : 'print-empty'} mt-1.5 text-[15px] text-slate-800 min-h-[26px] px-1">${prob.directionsHTML || ''}</div>
          </div>
        `;
    }

    function renderProblemCardHTML(prob, index) {
        if (isSection(prob)) return renderSectionCardHTML(prob, index);
        const qType = prob.qType || 'open';
        const qNum = questionNumber(prob);
        const isActiveCard = prob.id === activeProblemId;
        const figs = prob.figures || [];
        const hasFigure = figs.length > 0;
        // Aaron 2026-12-18: one figure can sit beside the question text (while its settings are open it goes back below)
        const canBeside = figs.length === 1;
        const beside = canBeside && prob.figPlace === 'beside';
        const diagramSection = beside ? '' : renderFigureListHTML(prob, figs);
        const promptHTML = `<div contenteditable="true" data-rich-editable="true" data-prob-id="${prob.id}" data-field="questionHTML" data-placeholder="Type prompt or '/' for figures & templates..." oninput="handleSmartAutoFormat(this, event)" class="problem-editable-box math-doc text-[17px] text-slate-900 min-h-[36px] rounded-lg px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-400 focus:bg-indigo-50/20 transition">${prob.questionHTML}</div>`;
        const topBlock = beside ? `
                <div class="fig-beside flex items-start gap-3">
                  <div class="flex-1 min-w-0">${promptHTML}${renderPromptImagesHTML(prob)}</div>
                  <div class="fig-beside-fig shrink-0 w-[44%] min-w-[170px]" data-figure-id="${figs[0].id}">${renderFigureBoxHTML(figs[0], { highlight: figs[0].open })}</div>
                </div>` : `${promptHTML}
                ${renderPromptImagesHTML(prob)}`;

        return `
          <div data-card-prob-id="${prob.id}" class="problem-card group relative rounded-xl border ${isActiveCard ? 'border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200/90'} bg-white p-4 hover:border-slate-300 transition">
            <div class="no-print flex flex-wrap items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-100">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                  #${qNum}
                </span>
                ${formLinkChipHTML(prob)}
                ${questionTargets(prob).length ? `<button type="button" onclick="openTagQuestions('${prob.id}')" title="Learning targets${questionStandards(prob).length ? ' · ' + escapeXML(questionStandards(prob).join(', ')) : ''} (click to change)" class="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded cursor-pointer">LT ${escapeXML(questionTargets(prob).join(', '))}</button>` : ''}
                ${answerNoteCount(prob) ? `<button type="button" onclick="openAnswerDetails('${prob.id}')" title="Wrong-answer notes (click to change)" class="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded cursor-pointer">📝 ${answerNoteCount(prob)}</button>` : ''}
                ${rubricCardButtonHTML(prob)}

                <select onchange="changeQuestionType('${prob.id}', this.value)" aria-label="Question Format" class="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-indigo-400">
                  <option value="open" ${qType === 'open' ? 'selected' : ''}>Open Response</option>
                  <option value="mc" ${qType === 'mc' ? 'selected' : ''}>Multiple Choice</option>
                  <option value="matching" ${qType === 'matching' ? 'selected' : ''}>Two-Column Matching</option>
                  <option value="graphing" ${qType === 'graphing' ? 'selected' : ''}>Side-by-Side Graphing</option>
                  <option value="multipart" ${qType === 'multipart' ? 'selected' : ''}>Multi-Part (a, b, c)</option>
                  <option value="proof" ${qType === 'proof' ? 'selected' : ''}>Two-Column Proof</option>
                </select>
              </div>

              <div class="flex items-center gap-1">
                <button onclick="addFigureToProblem('${prob.id}')" title="${hasFigure ? 'Add another figure to this question' : 'Add a figure to this question'}" class="px-2 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${hasFigure ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                  ${hasFigure ? '+ Another figure' : '+ Figure'}
                </button>

                ${canBeside ? `<button onclick="toggleFigurePlacement('${prob.id}')" title="${prob.figPlace === 'beside' ? 'Put the figure under the question text' : 'Put the figure to the right of the question text (saves space)'}" class="px-2 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${prob.figPlace === 'beside' ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                  ${prob.figPlace === 'beside' ? '⇩ Figure below' : '⇥ Figure beside'}
                </button>` : ''}

                <button onclick="chooseImageForProblem('${prob.id}')" title="Add a picture to this question (or paste a screenshot into its prompt)" class="px-2 py-1 rounded-md text-xs font-medium border transition cursor-pointer bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100">
                  🖼 Image
                </button>

                <button onclick="duplicateProblem('${prob.id}')" title="Duplicate Problem" class="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                </button>

                <button onclick="moveProblem('${prob.id}', -1)" ${index === 0 ? 'disabled' : ''} title="Move Up" class="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"/></svg>
                </button>

                <button onclick="moveProblem('${prob.id}', 1)" ${index === problems.length - 1 ? 'disabled' : ''} title="Move Down" class="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>
                </button>

                <button onclick="deleteProblem('${prob.id}')" title="Delete Problem" class="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              </div>
            </div>

            <div class="flex items-start gap-2.5">
              <span class="math-doc font-bold text-base text-slate-900 pt-1.5 select-none">${qNum}.</span>

              <div class="flex-1 min-w-0">
                ${topBlock}

                ${diagramSection}

                ${renderQuestionTemplateBody(prob)}

                ${rubricKeyHTML(prob)}
              </div>
            </div>
          </div>
        `;
    }

    window.onload = function () {
      const answerToggle = document.getElementById('toggle-answer-key');
      const keyBadge = document.getElementById('answer-key-badge');
      const titleInput = document.getElementById('worksheet-title-input');

      if (titleInput) {
        titleInput.addEventListener('input', persistWorksheetToStorage);
      }
      refreshDirectionsPrintState();

      const buildLabel = document.getElementById('app-build-label');
      if (buildLabel) buildLabel.textContent = APP_BUILD;
      logAction(`page loaded (${APP_BUILD})`);

      applyAnswerKeyUI();
      initRibbon();
      if (answerToggle) {
        answerToggle.addEventListener('change', (e) => {
          logAction(`answer key toggle → ${e.target.checked ? 'on' : 'off'}`);
          showAnswerKey = e.target.checked;
          if (keyBadge) {
            keyBadge.classList.toggle('hidden', !showAnswerKey);
          }
          renderProblems();
        });
      }

      const restored = loadWorksheetFromStorage();
      problems.forEach(p => closeFiguresInProblem(p));   // a new visit starts with the figure panel closed
      if (restored) {
        activeProblemId = (problems.find(p => !isSection(p)) || problems[0]).id;
        applyWorksheetColumnsUI();
      }
      renderProblems();
      showQuickstartIfNew();

      const firstEditable = document.querySelector(`[data-prob-id="${activeProblemId}"][data-field="questionHTML"]`);
      if (firstEditable) {
        firstEditable.focus();
        lastActiveEditable = firstEditable;
      }
    };
