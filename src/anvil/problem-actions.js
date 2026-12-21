    /**
     * ============================================================================
     * PROBLEM BLOCK CRUD & DIAGRAM CONTROLS
     * ============================================================================
     */
    function addProblemBlock() {
      const newId = 'prob-' + Date.now();
      commitChange('all', () => {
        activeProblemId = newId;
        problems.push(createProblem(newId));
      });
      const newEditable = document.querySelector(`[data-prob-id="${newId}"][data-field="questionHTML"]`);
      if (newEditable) newEditable.focus();
      showToast('Added new problem block');
    }

    // Tester feedback 2026-12-17: a section header (heading + directions). beforeProbId puts it above that question
    // (the /section command); without one it goes at the end.
    function addSectionBlock(beforeProbId) {
      const newId = 'sec-' + Date.now();
      commitChange('all', () => {
        const at = beforeProbId ? problems.findIndex(p => p.id === beforeProbId) : -1;
        if (at >= 0) problems.splice(at, 0, createSection(newId));
        else problems.push(createSection(newId));
        activeProblemId = newId;
      });
      const heading = document.querySelector(`[data-prob-id="${newId}"][data-field="questionHTML"]`);
      if (heading) heading.focus();
      showToast('Added a section: type its heading and any directions');
    }

    // Aaron 2026-12-18: a question's one figure goes beside its text or below it
    function toggleFigurePlacement(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || isSection(prob)) return;
      commitChange(probId, () => {
        prob.figPlace = prob.figPlace === 'beside' ? 'below' : 'beside';
      });
      showToast(prob.figPlace === 'beside' ? 'Figure beside the text' : 'Figure below the text');
    }

    function duplicateProblem(probId) {
      const idx = problems.findIndex(p => p.id === probId);
      if (idx === -1) return;
      commitChange('all', () => {
        const copy = JSON.parse(JSON.stringify(problems[idx]));
        copy.id = 'prob-' + Date.now();
        figureLists(copy).forEach(o => o.list.forEach(f => { f.id = newFigureId(); f.open = false; }));
        (copy.images || []).forEach(im => { im.id = newImageId(); });
        problems.splice(idx + 1, 0, copy);
        activeProblemId = copy.id;
      });
      showToast(isSection(problems[idx]) ? 'Duplicated section' : `Duplicated Problem ${questionNumber(problems[idx])}`);
    }

    function moveProblem(probId, direction) {
      const idx = problems.findIndex(p => p.id === probId);
      const targetIdx = idx + direction;
      if (idx === -1 || targetIdx < 0 || targetIdx >= problems.length) return;
      commitChange('all', () => {
        const [moved] = problems.splice(idx, 1);
        problems.splice(targetIdx, 0, moved);
        activeProblemId = moved.id;
      });
    }

    function changeQuestionType(probId, newType) {
      const prob = questionFor(probId);
      if (!prob) return;
      probId = prob.id;
      commitChange(probId, () => {
        prob.qType = newType;
        if (newType === 'graphing' && !prob.graphDiagram) {
          prob.graphDiagram = getDefaultDiagramState(prob.graphKind || 'coordplane');
        }
      });
      if (newType === 'proof') switchPaletteTab('geometry');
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

    /*
     * MULTI-PART PRESETS (Step 4.4): ready-made steps for AP Statistics inference.
     * Plain labels on purpose; no curriculum's brand name.
     */
    const MULTIPART_PRESETS = {
      hypothesis: {
        label: 'Hypothesis test (4 parts)',
        parts: [
          'State the hypotheses and define the parameter in context.',
          'Name the test and check the conditions.',
          'Calculate the test statistic and the p-value.',
          'Make a conclusion in context at the α = 0.05 significance level.'
        ]
      },
      interval: {
        label: 'Confidence interval (4 parts)',
        parts: [
          'Define the parameter in context and state the confidence level.',
          'Name the interval and check the conditions.',
          'Calculate the confidence interval.',
          'Interpret the interval in context.'
        ]
      }
    };

    // Replace a multi-part question's parts with a preset. The stem is kept; Undo brings the old parts back.
    function applyMultiPartPreset(probId, key) {
      const preset = MULTIPART_PRESETS[key];
      const prob = questionFor(probId);
      if (!preset || !prob) return;
      probId = prob.id;
      const hasText = html => String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;|\u200B/g, '').trim() !== '';
      const hadWork = (prob.multiParts || []).some(part => hasText(part.prompt) || hasText(part.answer) || (part.figures || []).length);
      commitChange(probId, () => {
        prob.qType = 'multipart';
        prob.multiParts = preset.parts.map(text => ({ prompt: escapeXML(text), answer: '', figures: [] }));
        if (!prob.mpSpace || prob.mpSpace === 'compact') prob.mpSpace = 'large';
      });
      showToast(hadWork ? `${preset.label.replace(/ \(.*/, '')} preset added. Your old parts were replaced; press Undo to get them back.` : `${preset.label.replace(/ \(.*/, '')} preset added`);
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

    // Step 4.2: switch a multiple-choice question between one answer and "Select all that apply"
    function setMcAnswerMode(probId, mode) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      commitChange(probId, () => {
        if (mode === 'all') {
          prob.mcSelectAll = true;
          if (!prob.mcCorrectList || !prob.mcCorrectList.length) prob.mcCorrectList = [prob.mcCorrect || 0];
        } else {
          prob.mcSelectAll = false;
          if (prob.mcCorrectList && prob.mcCorrectList.length) prob.mcCorrect = prob.mcCorrectList[0];
        }
      });
    }

    // Select-all questions: each letter button turns that choice on or off in the answer key
    function toggleMcCorrect(probId, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !Number.isInteger(idx) || idx < 0 || idx >= (prob.mcChoices || []).length) return;
      const list = new Set(prob.mcCorrectList || []);
      if (list.has(idx)) list.delete(idx); else list.add(idx);
      prob.mcCorrectList = [...list].sort((a, b) => a - b);
      renderProblem(probId);
    }

    function updateGraphScaleProp(probId, prop, val) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (!prob.graphDiagram) {
        prob.graphDiagram = getDefaultDiagramState(prob.graphKind || 'coordplane');
      }
      setCoordWindowProp(prob.graphDiagram, prop, val);
      renderProblem(probId);
    }

    function addTemplateItem(probId, kind) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      commitChange(probId, () => {
        if (kind === 'mc') {
          if (prob.mcChoices.length >= 6) return false;
          prob.mcChoices.push('');
        } else if (kind === 'matching') {
          if (prob.matchPairs.length >= 8) return false;
          const nextLetter = String.fromCharCode(65 + prob.matchPairs.length);
          prob.matchPairs.push({ left: '', right: '', answerLetter: nextLetter });
        } else if (kind === 'multipart') {
          if (prob.multiParts.length >= 6) return false;
          prob.multiParts.push({ prompt: '', answer: '', figures: [] });
        } else if (kind === 'proof') {
          if (prob.proofRows.length >= 10) return false;
          prob.proofRows.push({ statement: '', reason: '', hideStatement: false, hideReason: true });
        } else {
          return false;
        }
      });
    }

    function removeTemplateItem(probId, kind, idx) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      commitChange(probId, () => {
        if (kind === 'mc' && prob.mcChoices.length > 2) {
          prob.mcChoices.splice(idx, 1);
          // Keep the key on the same answers: choices after the removed one move up a letter
          if (idx < prob.mcCorrect) prob.mcCorrect--;
          else if (idx === prob.mcCorrect || prob.mcCorrect >= prob.mcChoices.length) prob.mcCorrect = 0;
          prob.mcCorrectList = (prob.mcCorrectList || []).filter(n => n !== idx).map(n => (n > idx ? n - 1 : n));
          if (Array.isArray(prob.mcChoiceNotes)) { prob.mcChoiceNotes.splice(idx, 1); normalizeAnswerNotes(prob); }   // its note goes with it
        } else if (kind === 'matching' && prob.matchPairs.length > 2) {
          prob.matchPairs.splice(idx, 1);
        } else if (kind === 'multipart' && prob.multiParts.length > 1) {
          prob.multiParts.splice(idx, 1);
          // Step 11.6: the part's rubric criteria go with it; criteria on later parts move up a letter
          if (prob.rubric && Array.isArray(prob.rubric.criteria)) {
            prob.rubric.criteria = prob.rubric.criteria.filter(c => c.part !== idx).map(c => (Number.isInteger(c.part) && c.part > idx ? { ...c, part: c.part - 1 } : c));
            normalizeRubric(prob);
          }
        } else if (kind === 'proof' && prob.proofRows.length > 1) {
          prob.proofRows.splice(idx, 1);
        } else {
          return false;
        }
      });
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
      commitChange(probId, () => {
        const oldRights = pairs.map(p => p.right);
        const oldFigs = pairs.map(p => p.rightFigures || []);   // a choice's figure moves with its text (Step 3.3)
        best.forEach((oldIdx, k) => { pairs[k].right = oldRights[oldIdx]; pairs[k].rightFigures = oldFigs[oldIdx]; });
        pairs.forEach((p, i) => {
          if (answers[i] !== -1) p.answerLetter = String.fromCharCode(65 + best.indexOf(answers[i]));
        });
      });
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

    // Feedback 2026-12-17: Tab or Enter in a matching answer box goes straight to the next answer box (Shift+Tab goes
    // back), skipping the item text and figure buttons in between. Saving the letter redraws the question, so the
    // next box is found again after the redraw.
    function matchAnswerKeydown(e, input, probId, idx) {
      if (!(e.key === 'Tab' || e.key === 'Enter')) return;
      const kind = input.getAttribute('data-match-ans');
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      const target = idx + (e.key === 'Tab' && e.shiftKey ? -1 : 1);
      const last = target < 0 || target >= prob.matchPairs.length;
      if (last && e.key === 'Tab') return;          // past the first or last box, Tab leaves the list as usual
      e.preventDefault();
      input.onchange = null;                          // saved here, so leaving the box doesn't save and redraw again
      setMatchAnswer(probId, idx, input.value, true);
      if (last) return;
      const next = document.querySelector(`[data-card-prob-id="${probId}"] input[data-match-ans="${kind}"][data-idx="${target}"]`);
      if (next) { next.focus(); next.select(); }
    }

    function toggleProofBlank(probId, idx, field) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.proofRows[idx]) return;
      prob.proofRows[idx][field] = !prob.proofRows[idx][field];
      renderProblem(probId);
    }

    function deleteProblem(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (!isSection(prob) && problems.filter(p => !isSection(p)).length <= 1) {
        showToast('Worksheet must have at least 1 problem');
        return;
      }
      commitChange('all', () => { problems = problems.filter(p => p.id !== probId); });
      showToast(isSection(prob) ? 'Removed section (Undo brings it back)' : 'Removed problem block');
    }

    // Print a specific version regardless of what's on screen, then put the screen back the way it was
    function setAnswerKeyMode(on) {
      showAnswerKey = !!on;
      const toggle = document.getElementById('toggle-answer-key');
      const badge = document.getElementById('answer-key-badge');
      if (toggle) toggle.checked = showAnswerKey;
      if (badge) badge.classList.toggle('hidden', !showAnswerKey);
      applyAnswerKeyUI();
      renderProblems();
    }

    // The Student | Key switch in the toolbar (Aaron 2026-12-19; it replaced the Answer Key checkbox)
    function chooseAnswerKeyView(on) {
      if (!!on === showAnswerKey) return;
      logAction(`answer key toggle → ${on ? 'on' : 'off'}`);
      setAnswerKeyMode(on);
    }

    function applyAnswerKeyUI() {
      [['key-btn-student', false, 'bg-indigo-600'], ['key-btn-key', true, 'bg-rose-600']].forEach(([id, key, onBg]) => {
        const b = document.getElementById(id);
        if (!b) return;
        const on = showAnswerKey === key;
        b.classList.toggle(onBg, on);
        b.classList.toggle('text-white', on);
        b.classList.toggle('text-slate-300', !on);
        b.classList.toggle('hover:text-white', !on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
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
      setWorksheetDirections('');
      readWorksheetFormatParts({});   // a blank worksheet starts with no test details or kept extras
      worksheetTextSize = 'standard';
      applyTextSizeUI();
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

    // "+ Figure" adds a figure to the question (Step 3.1: a question can hold several).
    // The first is a triangle; later ones match the type of the question's last figure, with starting settings.
    function addFigureToProblem(probId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      const last = prob.figures[prob.figures.length - 1];
      commitChange(probId, () => {
        closeFiguresInProblem(prob);   // one open editor per question
        prob.figures.push(makeFigure(last ? last.diagram.shapeType : 'triangle'));
      });
    }

    // A matching item's own "+ Fig" (Step 3.3): one small figure beside the item's text, on either side.
    // A new one copies the settings of the lowest figure already on that side (or either side), so a set of
    // vocabulary pictures stays alike; the first is a plain hexagon with no labels.
    function addFigureToMatchItem(probId, idx, side) {
      const prob = problems.find(p => p.id === probId);
      const pair = prob && prob.matchPairs && prob.matchPairs[idx];
      if (!pair || (side !== 'left' && side !== 'right')) return;
      const key = side + 'Figures';
      if (!Array.isArray(pair[key])) pair[key] = [];
      if (pair[key].length) return;   // one figure per item keeps the rows short
      const owners = figureLists(prob).filter(o => o.pair && o.list.length);
      const sameSide = owners.filter(o => o.side === side);
      const model = (sameSide.length ? sameSide : owners).slice(-1)[0];
      commitChange(probId, () => {
        closeFiguresInProblem(prob);
        const fig = model ? makeFigure(model.list[0].diagram.shapeType, JSON.parse(JSON.stringify(model.list[0].diagram))) : makeFigure('ngon');
        if (!model) Object.assign(fig.diagram, { nSideLabel: '', nShowApothem: false });
        pair[key].push(fig);
      });
    }

    // A part's own "+ Figure" (Step 3.2): adds a figure under that part of a multi-part question
    function addFigureToPart(probId, partIdx) {
      const prob = problems.find(p => p.id === probId);
      const part = prob && prob.multiParts && prob.multiParts[partIdx];
      if (!part) return;
      if (!Array.isArray(part.figures)) part.figures = [];
      const last = part.figures[part.figures.length - 1];
      commitChange(probId, () => {
        closeFiguresInProblem(prob);
        part.figures.push(makeFigure(last ? last.diagram.shapeType : 'triangle'));
      });
    }

    // Each figure's own Remove button (Undo brings it back)
    function removeFigure(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      commitChange(ref.prob.id, () => { ref.list.splice(ref.index, 1); });
      showToast('Figure removed. Press Undo to get it back.');
    }

    function toggleDiagramControls(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      ref.fig.open = !ref.fig.open;
      if (ref.fig.open) preferredOpenFigId = figId;   // the newly opened figure wins over any other open one
      renderProblem(ref.prob.id);
      // Bring the figure into view beside the panel, so its changes can be watched
      if (ref.fig.open) document.getElementById(`svg-host-${figId}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    // Where a palette or / insert should go: the part (Step 3.2) or matching item (Step 3.3) the cursor was last in,
    // or null for the question itself. Returns that entry of figureLists().
    function activeFigureTarget(prob) {
      if (!prob || !lastActiveEditable || lastActiveEditable.getAttribute('data-prob-id') !== prob.id) return null;
      const field = lastActiveEditable.getAttribute('data-field');
      const idx = parseInt(lastActiveEditable.getAttribute('data-sub-idx'), 10);
      const lists = figureLists(prob);
      if (field === 'multiParts' && prob.qType === 'multipart') return lists.find(o => o.partIndex === idx) || null;
      if (field === 'matchPairs' && prob.qType === 'matching') {
        const side = lastActiveEditable.getAttribute('data-sub-key');
        return lists.find(o => o.pair && o.pair === prob.matchPairs[idx] && o.side === side) || null;
      }
      return null;
    }

    // Put a figure of this type in the question (or in the given figure list of one of its parts or matching items):
    // changes the figure being edited there (or the first one), or adds one if there is none.
    // Returns the figure so callers can adjust its settings.
    function placeFigureInProblem(targetProb, shapeType, target) {
      const list = target ? target.list : targetProb.figures;
      let fig = list.find(f => f.open) || list[0];
      problems.forEach(p => closeFiguresInProblem(p));   // keep the worksheet tidy: one open editor
      if (fig) fig.diagram = switchDiagramType(fig.diagram, shapeType);
      else list.push(fig = makeFigure(shapeType));
      fig.open = true;
      return fig;
    }

    function targetWords(target) {
      if (!target) return '';
      return target.partIndex >= 0 ? `, part ${target.label}` : `, ${target.label}`;
    }

    function insertDiagramInProblem(probId, shapeType) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => { placeFigureInProblem(targetProb, shapeType, target); });
      // The ribbon stays on the tab in use (Build 19i; it used to jump to Geometry after a figure)
      const statNames = { boxplot: 'a boxplot', dotplot: 'a dotplot', histogram: 'a histogram', stemleaf: 'a stem-and-leaf plot', distcurve: 'a normal curve', venn: 'a Venn diagram', tree: 'a probability tree' };
      showToast(`Inserted ${statNames[shapeType] || `${shapeType} diagram`} in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertDiagramInActiveProblem(shapeType) {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) {
          targetProb = questionFor(holder.getAttribute('data-prob-id'));
        }
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (!targetProb) return;
      insertDiagramInProblem(targetProb.id, shapeType);
    }

    // Step 6.6: /scatter and the Scatter button: a coordinate plane in the first quadrant with its data box open
    function insertScatterInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const diag = placeFigureInProblem(targetProb, 'coordplane', target).diagram;
        if (!String(diag.cpData || '').trim()) {
          diag.cpData = 'x\ty\n1\t2\n2\t3\n3\t5\n4\t4\n5\t6\n6\t8';
          diag.cpCurves = [];
          diag.cpPoints = [];
          diag.cpXPi = 0;
          diag.cpMin = 0; diag.cpMax = 8; diag.cpStep = 1;
          diag.cpSeparateY = true; diag.cpYMin = 0; diag.cpYMax = 10; diag.cpYStep = 1;
          diag.cpShowNumbers = true;
        }
      });
      showToast(`Inserted a scatterplot in Problem ${questionNumber(targetProb)}${targetWords(target)}: paste your data in its Scatterplot data box`);
    }

    function insertScatterInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertScatterInProblem(targetProb.id);
    }

    // Step 6.4: /tcurve is the Normal / t Curve figure set to a t curve (df 10, right of 2.228)
    function insertTCurveInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const diag = placeFigureInProblem(targetProb, 'distcurve', target).diagram;
        diag.dcDist = 't';
        diag.dcA = '2.228';
      });
      showToast(`Inserted a t curve in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertSimilarityDiagramInProblem(probId, simMode) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const diag = placeFigureInProblem(targetProb, 'simcong', target).diagram;
        diag.simMode = simMode;
        if (simMode === 'shared') {
          diag.simTicks = true;
          diag.simReflexiveTick = true;
        }
      });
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
          targetProb = questionFor(holder.getAttribute('data-prob-id'));
        }
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (!targetProb) return;
      insertSimilarityDiagramInProblem(targetProb.id, simMode);
    }

    // Step 6.7: /regout and /regression: a table in the regression output style
    function insertRegressionTableInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => fillRegressionPreset(placeFigureInProblem(targetProb, 'table', target).diagram));
      showToast(`Inserted regression output in Problem ${questionNumber(targetProb)}${targetWords(target)}: type your own numbers over the examples`);
    }

    // Step 8.2: insert a figure with some settings already chosen (the new circle modes, the X and the rays)
    function insertFigureWithSettings(probId, shapeType, settings, name) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => { Object.assign(placeFigureInProblem(targetProb, shapeType, target).diagram, settings); });
      showToast(`Inserted ${name} in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertFigureWithSettingsInActiveProblem(shapeType, settings, name) {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertFigureWithSettings(targetProb.id, shapeType, settings, name);
    }

    // Step 8.1: /unitcircle and the Unit circle button: 150° with the exact point and a reference triangle
    function insertUnitCircleInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const d = placeFigureInProblem(targetProb, 'circle', target).diagram;
        d.circlePreset = 'unit';
      });
      showToast(`Inserted a unit circle in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertUnitCircleInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertUnitCircleInProblem(targetProb.id);
    }

    // Step 7.5: /parametric and the Parametric button: a circle of radius 2 drawn counterclockwise
    function insertParametricInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const d = placeFigureInProblem(targetProb, 'coordplane', target).diagram;
        if (!(d.cpCurves || []).some(c => compileParametric(c.expr))) {
          Object.assign(d, { cpGridType: 'rect', cpMin: -3, cpMax: 3, cpStep: 1, cpXPi: 0, cpSeparateY: false, cpShowNumbers: true, cpPoints: [], cpCurves: [{ expr: 'x = 2cos(t), y = 2sin(t)', domain: '0 <= t <= 2π', color: '#4f46e5', label: '', arrows: 2 }] });
        }
      });
      showToast(`Inserted a parametric curve in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertParametricInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertParametricInProblem(targetProb.id);
    }

    // Step 7.4: /polar and the Polar graph button: r = 3cos(2θ) on a polar grid, ready to edit
    function insertPolarGraphInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const d = placeFigureInProblem(targetProb, 'coordplane', target).diagram;
        if (d.cpGridType !== 'polar') {
          Object.assign(d, { cpGridType: 'polar', cpPolarRMax: 4, cpPolarRStep: 1, cpPolarSpokes: 6, cpPolarPoints: '', cpShowNumbers: true, cpPoints: [], cpCurves: [{ expr: 'r = 3cos(2θ)', color: '#4f46e5', label: '' }] });
        }
      });
      showToast(`Inserted a polar graph in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertPolarGraphInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertPolarGraphInProblem(targetProb.id);
    }

    // Step 7.3: /slopefield and the Slope field button: dy/dx = x − y on a −3 to 3 grid, ready to edit
    function insertSlopeFieldInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => {
        const d = placeFigureInProblem(targetProb, 'coordplane', target).diagram;
        if (!String(d.cpSlopeField || '').trim()) {
          Object.assign(d, { cpSlopeField: 'x - y', cpSlopeStart: '', cpCurves: [], cpPoints: [], cpXPi: 0, cpMin: -3, cpMax: 3, cpStep: 1, cpSeparateY: false, cpShowNumbers: true });
        }
      });
      showToast(`Inserted a slope field in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertSlopeFieldInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertSlopeFieldInProblem(targetProb.id);
    }

    // Step 7.1: /sign and the Sign chart button (Calculus tab): a number line already in sign chart mode
    function insertSignChartInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => { placeFigureInProblem(targetProb, 'numberline', target).diagram.nlMode = 'sign'; });
      showToast(`Inserted a sign chart in Problem ${questionNumber(targetProb)}${targetWords(target)}`);
    }

    function insertSignChartInActiveProblem() {
      let targetProb = null;
      if (lastActiveEditable) {
        const holder = lastActiveEditable.closest('[data-prob-id]');
        if (holder) targetProb = questionFor(holder.getAttribute('data-prob-id'));
      }
      if (!targetProb) targetProb = questionFor(activeProblemId);
      if (targetProb) insertSignChartInProblem(targetProb.id);
    }
