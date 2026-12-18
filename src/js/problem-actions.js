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
        } else if (kind === 'matching' && prob.matchPairs.length > 2) {
          prob.matchPairs.splice(idx, 1);
        } else if (kind === 'multipart' && prob.multiParts.length > 1) {
          prob.multiParts.splice(idx, 1);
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
      switchPaletteTab('geometry');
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
      switchPaletteTab('geometry');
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
      switchPaletteTab('geometry');
    }

    // Each figure's own Remove button (Undo brings it back)
    function removeFigure(figId) {
      const ref = findFigure(figId);
      if (!ref) return;
      commitChange(ref.prob.id, () => { ref.list.splice(ref.index, 1); });
      showToast('Figure removed. Press Undo to get it back.');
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
      // Statistics figures keep the Statistics tab open (it used to jump back to Geometry)
      const statNames = { boxplot: 'a boxplot', dotplot: 'a dotplot', histogram: 'a histogram', stemleaf: 'a stem-and-leaf plot', distcurve: 'a normal curve', venn: 'a Venn diagram', tree: 'a probability tree' };
      if (!statNames[shapeType]) switchPaletteTab('geometry');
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
      switchPaletteTab('geometry');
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

    // Step 6.7: /regout and /regression: a table in the regression output style
    function insertRegressionTableInProblem(probId) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => fillRegressionPreset(placeFigureInProblem(targetProb, 'table', target).diagram));
      showToast(`Inserted regression output in Problem ${questionNumber(targetProb)}${targetWords(target)}: type your own numbers over the examples`);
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

    // Step 8.2: insert a figure with some settings already chosen (the new circle modes, the X and the rays)
    function insertFigureWithSettings(probId, shapeType, settings, name) {
      const targetProb = questionFor(probId);
      if (!targetProb) return;
      const target = activeFigureTarget(targetProb);
      commitChange('all', () => { Object.assign(placeFigureInProblem(targetProb, shapeType, target).diagram, settings); });
      switchPaletteTab('geometry');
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

