    /**
     * ============================================================================
     * PROBLEM BLOCK CRUD & DIAGRAM CONTROLS
     * ============================================================================
     */
    function addProblemBlock() {
      pushUndoState();
      const newId = 'prob-' + Date.now();
      activeProblemId = newId;
      problems.push({
        id: newId,
        qType: 'open',
        workspaceSize: 'medium',
        questionHTML: '',
        answerHTML: '',
        hasDiagram: false,
        diagramOpen: true,
        diagram: getDefaultDiagramState('triangle'),
        mcLayout: '2x2',
        mcCorrect: 0,
        mcChoices: ['', '', '', ''],
        matchStyle: 'blank',
        matchPairs: [
          { left: '', right: '', answerLetter: 'A' },
          { left: '', right: '', answerLetter: 'B' },
          { left: '', right: '', answerLetter: 'C' }
        ],
        graphKind: 'coordplane',
        graphDiagram: getDefaultDiagramState('coordplane'),
        multiParts: [
          { prompt: '', answer: '' },
          { prompt: '', answer: '' }
        ],
        proofGiven: '',
        proofProve: '',
        proofRows: [
          { statement: '', reason: '', hideStatement: false, hideReason: true },
          { statement: '', reason: '', hideStatement: true, hideReason: false }
        ]
      });
      renderProblems();
      persistWorksheetToStorage();
      const newEditable = document.querySelector(`[data-prob-id="${newId}"][data-field="questionHTML"]`);
      if (newEditable) newEditable.focus();
      showToast('Added new problem block');
    }

    function duplicateProblem(probId) {
      const idx = problems.findIndex(p => p.id === probId);
      if (idx === -1) return;
      pushUndoState();
      const copy = JSON.parse(JSON.stringify(problems[idx]));
      copy.id = 'prob-' + Date.now();
      copy.diagramOpen = false;
      problems.splice(idx + 1, 0, copy);
      activeProblemId = copy.id;
      renderProblems();
      persistWorksheetToStorage();
      showToast(`Duplicated Problem ${idx + 1}`);
    }

    function moveProblem(probId, direction) {
      const idx = problems.findIndex(p => p.id === probId);
      const targetIdx = idx + direction;
      if (idx === -1 || targetIdx < 0 || targetIdx >= problems.length) return;
      pushUndoState();
      const [moved] = problems.splice(idx, 1);
      problems.splice(targetIdx, 0, moved);
      activeProblemId = moved.id;
      renderProblems();
      persistWorksheetToStorage();
    }

    function changeQuestionType(probId, newType) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      pushUndoState();
      prob.qType = newType;
      if (newType === 'graphing' && !prob.graphDiagram) {
        prob.graphDiagram = getDefaultDiagramState(prob.graphKind || 'coordplane');
      }
      if (newType === 'proof') {
        switchPaletteTab('geometry');
      }
      renderProblem(probId);
      persistWorksheetToStorage();
      const labels = {
        open: 'Open Response',
        mc: 'Multiple Choice',
        matching: 'Two-Column Matching',
        graphing: 'Side-by-Side Graphing',
        multipart: 'Multi-Part (a, b, c)',
        proof: 'Two-Column Proof'
      };
      showToast(`Switched format to ${labels[newType] || newType}`);
    }

    function updateProblemProp(probId, key, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      prob[key] = val;
      if (key === 'graphKind') {
        prob.graphDiagram = switchDiagramType(prob.graphDiagram, val);
        prob.graphAnswerOnly = true;
      }
      renderProblem(probId);
    }

    function updateGraphScaleProp(probId, prop, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (!prob.graphDiagram) {
        prob.graphDiagram = getDefaultDiagramState(prob.graphKind || 'coordplane');
      }
      prob.graphDiagram[prop] = val;
      renderProblem(probId);
    }

    function addTemplateItem(probId, kind) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (kind === 'mc') {
        if (prob.mcChoices.length >= 6) return;
        prob.mcChoices.push('');
      } else if (kind === 'matching') {
        if (prob.matchPairs.length >= 8) return;
        const nextLetter = String.fromCharCode(65 + prob.matchPairs.length);
        prob.matchPairs.push({ left: '', right: '', answerLetter: nextLetter });
      } else if (kind === 'multipart') {
        if (prob.multiParts.length >= 6) return;
        prob.multiParts.push({ prompt: '', answer: '' });
      } else if (kind === 'proof') {
        if (prob.proofRows.length >= 10) return;
        prob.proofRows.push({ statement: '', reason: '', hideStatement: false, hideReason: true });
      }
      renderProblem(probId);
    }

    function removeTemplateItem(probId, kind, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (kind === 'mc' && prob.mcChoices.length > 2) {
        prob.mcChoices.splice(idx, 1);
        if (prob.mcCorrect >= prob.mcChoices.length) prob.mcCorrect = 0;
      } else if (kind === 'matching' && prob.matchPairs.length > 2) {
        prob.matchPairs.splice(idx, 1);
      } else if (kind === 'multipart' && prob.multiParts.length > 1) {
        prob.multiParts.splice(idx, 1);
      } else if (kind === 'proof' && prob.proofRows.length > 1) {
        prob.proofRows.splice(idx, 1);
      }
      renderProblem(probId);
    }

    // Matching answer-key letters: save while typing (keeping the cursor in place), redraw once the box is left
    // Audit C5: mix up the right column and move each answer letter with its choice, so the key stays correct.
    // Tries for an order where no item's answer is its own row letter (1→A, 2→B...), which would give the key away.
    function shuffleMatchingChoices(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !Array.isArray(prob.matchPairs) || prob.matchPairs.length < 2) return;
      const pairs = prob.matchPairs;
      const n = pairs.length;
      const letterIndex = (L) => { const i = String(L || '').trim().toUpperCase().charCodeAt(0) - 65; return i >= 0 && i < n ? i : -1; };
      const answers = pairs.map(p => letterIndex(p.answerLetter));
      const inOrderCount = (order) => answers.reduce((c, a, i) => c + (a !== -1 && order.indexOf(a) === i ? 1 : 0), 0);
      const isIdentity = (order) => order.every((v, i) => v === i);
      let best = null;
      for (let attempt = 0; attempt < 60; attempt++) {
        const order = Array.from({ length: n }, (_, i) => i);   // order[k] = old position of the choice now at letter k
        for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        if (isIdentity(order)) continue;
        if (!best || inOrderCount(order) < inOrderCount(best)) best = order;
        if (inOrderCount(best) === 0) break;
      }
      if (!best) return;
      pushUndoState();
      const oldRights = pairs.map(p => p.right);
      best.forEach((oldIdx, k) => { pairs[k].right = oldRights[oldIdx]; });
      pairs.forEach((p, i) => {
        if (answers[i] !== -1) p.answerLetter = String.fromCharCode(65 + best.indexOf(answers[i]));
      });
      renderProblem(probId);
      showToast('Right column shuffled. The answer key moved with it.');
    }

    function dismissQuickstart() {
      try { localStorage.setItem('math_forge_quickstart_seen', '1'); } catch (e) { /* storage blocked: card just reappears next visit */ }
      document.getElementById('quickstart-card')?.classList.add('hidden');
      logAction('dismissed quick start tips');
    }

    function showQuickstartIfNew() {
      let seen = false;
      try { seen = localStorage.getItem('math_forge_quickstart_seen') === '1'; } catch (e) { seen = false; }
      if (!seen) document.getElementById('quickstart-card')?.classList.remove('hidden');
    }

    function setMatchAnswer(probId, idx, val, redraw) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.matchPairs[idx]) return;
      prob.matchPairs[idx].answerLetter = String(val).toUpperCase();
      if (redraw) renderProblem(probId);
      else persistWorksheetToStorage();
    }

    function toggleProofBlank(probId, idx, field) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.proofRows[idx]) return;
      prob.proofRows[idx][field] = !prob.proofRows[idx][field];
      renderProblem(probId);
    }

    function deleteProblem(probId) {
      if (problems.length <= 1) {
        showToast('Worksheet must have at least 1 problem');
        return;
      }
      pushUndoState();
      problems = problems.filter(p => p.id !== probId);
      renderProblems();
      persistWorksheetToStorage();
      showToast('Removed problem block');
    }

    // Print a specific version regardless of what's on screen, then put the screen back the way it was
    function setAnswerKeyMode(on) {
      showAnswerKey = !!on;
      const toggle = document.getElementById('toggle-answer-key');
      const badge = document.getElementById('answer-key-badge');
      if (toggle) toggle.checked = showAnswerKey;
      if (badge) badge.classList.toggle('hidden', !showAnswerKey);
      renderProblems();
    }

    function printWorksheet(withKey) {
      const previous = showAnswerKey;
      setAnswerKeyMode(withKey);
      let restored = false;
      const restore = () => {
        if (restored) return;
        restored = true;
        setAnswerKeyMode(previous);
      };
      // afterprint fires when the print dialog closes (printed or cancelled) in all current browsers
      window.addEventListener('afterprint', restore, { once: true });
      window.print();
    }

    function resetToBlankWorksheet() {
      if (!confirm('Clear the whole worksheet and start blank?\n\nTip: use ⋯ → Save File first if you might want it back.')) return;
      pushUndoState();
      const titleInput = document.getElementById('worksheet-title-input');
      if (titleInput) titleInput.value = 'Untitled Worksheet';
      worksheetColumns = 1;
      applyWorksheetColumnsUI();
      problems = createBlankProblems();
      activeProblemId = 'prob-1';
      renderProblems();
      persistWorksheetToStorage();
      const firstEditable = document.querySelector('[data-prob-id="prob-1"][data-field="questionHTML"]');
      if (firstEditable) firstEditable.focus();
      showToast('Worksheet cleared to blank state');
    }

    function toggleDiagramOnProblem(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      pushUndoState();
      prob.hasDiagram = !prob.hasDiagram;
      if (prob.hasDiagram && !prob.diagram) {
        prob.diagram = getDefaultDiagramState('triangle');
      }
      prob.diagramOpen = true;
      if (prob.hasDiagram) switchPaletteTab('geometry');
      renderProblem(probId);
      persistWorksheetToStorage();
    }

    // A figure stores settings for every figure type, so switching types keeps the rest: going back restores what you had.
    // Defaults fill in any setting an older saved worksheet doesn't have yet.
    function switchDiagramType(existing, shapeType) {
      if (!existing) return getDefaultDiagramState(shapeType);
      return { ...getDefaultDiagramState(shapeType), ...existing, shapeType };
    }

    function resetDiagramToDefaults(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      pushUndoState();
      prob.diagram = getDefaultDiagramState(prob.diagram.shapeType);
      renderProblem(probId);
      persistWorksheetToStorage();
      showToast('Figure reset to its starting settings. Press Undo to get yours back.');
    }

    function toggleDiagramControls(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      prob.diagramOpen = !prob.diagramOpen;
      renderProblem(probId);
    }

    function insertDiagramInProblem(probId, shapeType) {
      const targetProb = problems.find(p => p.id === probId) || problems[0];
      if (!targetProb) return;
      pushUndoState();
      // Collapse other open figure editors to keep the worksheet clean
      problems.forEach(p => { if (p.id !== targetProb.id) p.diagramOpen = false; });
      targetProb.hasDiagram = true;
      targetProb.diagramOpen = true;
      targetProb.diagram = switchDiagramType(targetProb.diagram, shapeType);
      switchPaletteTab('geometry');
      renderProblems();
      persistWorksheetToStorage();
      showToast(`Inserted ${shapeType} diagram in Problem ${problems.indexOf(targetProb) + 1}`);
    }

    function insertDiagramInActiveProblem(shapeType) {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) {
          targetProb = problems.find(p => p.id === holder.getAttribute('data-prob-id'));
        }
      }
      if (!targetProb) targetProb = problems.find(p => p.id === activeProblemId) || problems[0];
      if (!targetProb) return;
      insertDiagramInProblem(targetProb.id, shapeType);
    }

    function insertSimilarityDiagramInProblem(probId, simMode) {
      const targetProb = problems.find(p => p.id === probId) || problems[0];
      if (!targetProb) return;
      pushUndoState();
      problems.forEach(p => { if (p.id !== targetProb.id) p.diagramOpen = false; });
      targetProb.hasDiagram = true;
      targetProb.diagramOpen = true;
      const diag = switchDiagramType(targetProb.diagram, 'simcong');
      diag.simMode = simMode;
      if (simMode === 'shared') {
        diag.simTicks = true;
        diag.simReflexiveTick = true;
      }
      targetProb.diagram = diag;
      switchPaletteTab('geometry');
      renderProblems();
      persistWorksheetToStorage();
      const modeNames = {
        bowtie: 'Bowtie / Hourglass Triangles',
        nested: 'Nested / Proportionality Triangles',
        shared: 'Shared-Side Triangles',
        sidebyside: 'Side-by-Side Similar / Congruent Shapes'
      };
      showToast(`Inserted ${modeNames[simMode] || 'Similarity & Congruence'} diagram`);
    }

    function insertSimilarityDiagram(simMode) {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) {
          targetProb = problems.find(p => p.id === holder.getAttribute('data-prob-id'));
        }
      }
      if (!targetProb) targetProb = problems.find(p => p.id === activeProblemId) || problems[0];
      if (!targetProb) return;
      insertSimilarityDiagramInProblem(targetProb.id, simMode);
    }

    // While a figure is being dragged, redraw at most once per screen frame and save only when the drag ends (audit B1)
    let dragRedrawFrame = null;

    function drawDiagramNow(probId) {
      const prob = problems.find(p => p.id === probId);
      const host = document.getElementById(`svg-host-${probId}`);
      if (prob && host) {
        host.innerHTML = generateGeometrySVG(prob.diagram, probId);
      }
    }

    function refreshDiagramSVG(probId) {
      if (activeSVGDrag && activeSVGDrag.probId === probId) {
        if (dragRedrawFrame === null) {
          dragRedrawFrame = requestAnimationFrame(() => { dragRedrawFrame = null; drawDiagramNow(probId); });
        }
        return;
      }
      drawDiagramNow(probId);
      persistWorksheetToStorage();
    }

    function updateDiagramProp(probId, key, val, fullRerender = false) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      const d = prob.diagram;

      if (key === 'shapeType') {
        pushUndoState();
        prob.diagram = switchDiagramType(d, val);
        renderProblem(probId);
        persistWorksheetToStorage();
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
        renderProblem(probId);
        return;
      }

      if (key === 'quadPreset') {
        d.quadPreset = val;
        d.quadPts = getQuadPresetCoords(val);
        d.qDiagRightAngle = (val === 'rhombus' || val === 'square' || val === 'kite');
        renderProblem(probId);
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
        renderProblem(probId);
        return;
      }

      if (key === 'ngonSides') {
        d.ngonSides = Math.max(3, Math.min(20, parseInt(val, 10) || 6));
        renderProblem(probId);
        return;
      }

      d[key] = val;
      if (fullRerender) {
        renderProblem(probId);
      } else {
        refreshDiagramSVG(probId);
      }
    }

    function handleDiagramInput(probId, key, inputEl) {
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
      updateDiagramProp(probId, key, val, false);
    }

    function appendDegreeToDiagramField(probId, key) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      const cur = String(prob.diagram[key] || '');
      if (!cur.endsWith('°')) {
        prob.diagram[key] = cur + '°';
        renderProblem(probId);
      }
    }

    function updateTableOrMatrixCell(probId, kind, r, c, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      if (kind === 'table') prob.diagram.tblCells[r][c] = val;
      else prob.diagram.matCells[r][c] = val;
      refreshDiagramSVG(probId);
    }

    function addIrregularVertex(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      const vList = prob.diagram.irrVertices;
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
      renderProblem(probId);
    }

    function removeIrregularVertex(probId, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      if (prob.diagram.irrVertices.length <= 3) return;
      prob.diagram.irrVertices.splice(idx, 1);
      renderProblem(probId);
    }

    function adjustParallelLines(probId, delta) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      prob.diagram.plCount = Math.max(2, Math.min(4, (prob.diagram.plCount || 2) + delta));
      renderProblem(probId);
    }

    function adjustTransversals(probId, delta) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      prob.diagram.trCount = Math.max(1, Math.min(3, (prob.diagram.trCount || 1) + delta));
      renderProblem(probId);
    }

    function selectParallelIntersection(probId, ixKey) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      prob.diagram.plSelectedIx = ixKey;
      renderProblem(probId);
    }

    function updateParallelIntersectionAngle(probId, ixKey, corner, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      if (!prob.diagram.plAngles) prob.diagram.plAngles = {};
      if (!prob.diagram.plAngles[ixKey]) prob.diagram.plAngles[ixKey] = { tl: '', tr: '', br: '', bl: '' };
      prob.diagram.plAngles[ixKey][corner] = val;
      refreshDiagramSVG(probId);
    }

    function addCoordPoint(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      if (!prob.diagram.cpPoints) prob.diagram.cpPoints = [];
      const nextLabel = String.fromCharCode(65 + (prob.diagram.cpPoints.length % 26));
      prob.diagram.cpPoints.push({ x: 0, y: 0, label: nextLabel });
      renderProblem(probId);
      persistWorksheetToStorage();
    }

    function updateCoordPoint(probId, idx, field, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram || !prob.diagram.cpPoints || !prob.diagram.cpPoints[idx]) return;
      prob.diagram.cpPoints[idx][field] = (field === 'x' || field === 'y') ? Number(val) : val;
      refreshDiagramSVG(probId);
      persistWorksheetToStorage();
    }

    function removeCoordPoint(probId, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram || !prob.diagram.cpPoints) return;
      prob.diagram.cpPoints.splice(idx, 1);
      renderProblem(probId);
      persistWorksheetToStorage();
    }

    function addCoordCurve(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram) return;
      if (!prob.diagram.cpCurves) prob.diagram.cpCurves = [];
      if (prob.diagram.cpCurves.length >= 6) return;

      const palette = ['#4f46e5', '#0d9488', '#e11d48', '#d97706', '#7c3aed', '#0284c7'];
      const color = palette[prob.diagram.cpCurves.length % palette.length];

      prob.diagram.cpCurves.push({ expr: '', color, label: '' });
      renderProblem(probId);
      persistWorksheetToStorage();
    }

    function removeCoordCurve(probId, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram || !prob.diagram.cpCurves) return;
      prob.diagram.cpCurves.splice(idx, 1);
      renderProblem(probId);
      persistWorksheetToStorage();
    }

    function updateCoordCurve(probId, idx, field, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.diagram || !prob.diagram.cpCurves || !prob.diagram.cpCurves[idx]) return;
      prob.diagram.cpCurves[idx][field] = val;
      if (field === 'expr') {
        const note = document.getElementById(`curve-err-${probId}-${idx}`);
        if (note) note.classList.toggle('hidden', !val.trim() || !!compileMathRelation(val));
      }
      refreshDiagramSVG(probId);
      persistWorksheetToStorage();
    }

