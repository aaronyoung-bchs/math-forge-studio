    /**
     * ============================================================================
     * QUESTIONS AND THEIR FIGURES (roadmap Step 2.2, audit D1 and D2)
     * ============================================================================
     * Each question keeps a list of figures: prob.figures = [{ id, open, diagram }].
     * A figure's id (not the question's) is what the figure editor, drawing, dragging
     * and PNG copy use, so one question can later hold several figures.
     * In memory a figure's diagram has every setting filled in. Saves, files and undo
     * snapshots keep only the settings that differ from the defaults (D2), and loading
     * fills the rest back in. Worksheets saved before Build 2026-12-15j (one `diagram`
     * per question) are upgraded when they load.
     */

    // D1: the one place a new question is made
    function createProblem(id) {
      return {
        id,
        qType: 'open',
        workspaceSize: 'medium',
        questionHTML: '',
        answerHTML: '',
        figures: [],
        images: [],
        mcLayout: '2x2',
        mcCorrect: 0,
        mcSelectAll: false,     // Step 4.2: "Select all that apply" (square boxes, several correct answers)
        mcCorrectList: [],      // the correct choices when mcSelectAll is on
        mcChoices: ['', '', '', ''],
        matchStyle: 'blank',
        matchPairs: [
          { left: '', right: '', answerLetter: 'A' },
          { left: '', right: '', answerLetter: 'B' },
          { left: '', right: '', answerLetter: 'C' }
        ],
        graphKind: 'coordplane',
        multiParts: [
          { prompt: '', answer: '' },
          { prompt: '', answer: '' }
        ],
        mpSpace: 'compact',   // Step 4.4: student space under each part: compact (1 line), medium, large (work box)
        proofGiven: '',
        proofProve: '',
        proofRows: [
          { statement: '', reason: '', hideStatement: false, hideReason: true },
          { statement: '', reason: '', hideStatement: true, hideReason: false }
        ]
      };
    }

    function newFigureId() {
      return 'fig-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function makeFigure(shapeType, existingDiagram) {
      return { id: newFigureId(), open: true, diagram: switchDiagramType(existingDiagram, shapeType) };
    }

    // Every figure list in a question: the question's own, one per multi-part part (Step 3.2),
    // and one per side of each matching row (Step 3.3: pair.leftFigures / pair.rightFigures).
    // label says where the list is ('' for the question, '(b)', 'item 2', 'choice C'); partIndex is -1 unless it's a part.
    function figureLists(prob) {
      const lists = [{ list: prob.figures || [], label: '', part: null, partIndex: -1 }];
      (prob.multiParts || []).forEach((part, i) => {
        if (!Array.isArray(part.figures)) part.figures = [];
        lists.push({ list: part.figures, label: `(${String.fromCharCode(97 + i)})`, part, partIndex: i });
      });
      (prob.matchPairs || []).forEach((pair, i) => {
        ['left', 'right'].forEach(side => {
          const key = side + 'Figures';
          if (!Array.isArray(pair[key])) pair[key] = [];
          lists.push({ list: pair[key], label: side === 'left' ? `item ${i + 1}` : `choice ${String.fromCharCode(65 + i)}`, part: null, partIndex: -1, pair, side });
        });
      });
      return lists;
    }

    // Look up a figure by its id: { prob, fig, index, list, label, part, partIndex, pair, side }, or null
    function findFigure(figId) {
      for (const prob of problems) {
        for (const owner of figureLists(prob)) {
          const i = owner.list.findIndex(f => f.id === figId);
          if (i !== -1) return { ...owner, prob, fig: owner.list[i], index: i };
        }
      }
      return null;
    }

    // Close every figure editor in one question (its own figures and its parts')
    function closeFiguresInProblem(prob) {
      figureLists(prob).forEach(o => o.list.forEach(f => { f.open = false; }));
    }

    // Used by figure-editor boxes that write straight into a setting
    function figState(figId) {
      const ref = findFigure(figId);
      return ref ? ref.fig.diagram : {};
    }

    // D2: keep only what differs from the defaults
    function compactDiagram(d) {
      if (!d || typeof d !== 'object') return d;
      const base = getDefaultDiagramState(d.shapeType || 'triangle');
      const out = { shapeType: d.shapeType || 'triangle' };
      for (const k of Object.keys(d)) {
        if (k === 'shapeType') continue;
        if (JSON.stringify(d[k]) !== JSON.stringify(base[k])) out[k] = d[k];
      }
      return out;
    }

    function expandDiagram(d) {
      return switchDiagramType(d && typeof d === 'object' ? d : null, (d && d.shapeType) || 'triangle');
    }

    function compactProblems(list) {
      const compactFigs = figs => (figs || []).map(f => ({ ...f, diagram: compactDiagram(f.diagram) }));
      return list.map(p => {
        const out = { ...p, figures: compactFigs(p.figures) };
        if (Array.isArray(p.multiParts)) {
          out.multiParts = p.multiParts.map(part => {
            const { figures, ...rest } = part || {};
            return figures && figures.length ? { ...rest, figures: compactFigs(figures) } : rest;
          });
        }
        if (Array.isArray(p.matchPairs)) {
          out.matchPairs = p.matchPairs.map(pair => {
            const { leftFigures, rightFigures, ...rest } = pair || {};
            if (leftFigures && leftFigures.length) rest.leftFigures = compactFigs(leftFigures);
            if (rightFigures && rightFigures.length) rest.rightFigures = compactFigs(rightFigures);
            return rest;
          });
        }
        if (p.graphDiagram) out.graphDiagram = compactDiagram(p.graphDiagram);
        return out;
      });
    }

    // Upgrade older saves and fill in every setting. Safe to run on worksheets that are already current.
    function normalizeProblems(list) {
      return (list || []).filter(p => p && typeof p === 'object').map((p, i) => {
        const prob = { ...createProblem(p.id || ('prob-' + Date.now() + '-' + i)), ...p };
        // Decide from the saved question itself, before the defaults above filled in an empty list
        if (!Array.isArray(p.figures)) {
          prob.figures = (p.hasDiagram && p.diagram)
            ? [{ id: newFigureId(), open: p.diagramOpen !== false, diagram: p.diagram }]
            : [];
        }
        delete prob.hasDiagram;
        delete prob.diagram;
        delete prob.diagramOpen;
        const seen = new Set();
        const cleanFigs = figs => (Array.isArray(figs) ? figs : []).filter(f => f && typeof f === 'object').map(f => {
          let id = f.id;
          if (!id || seen.has(id)) id = newFigureId();
          seen.add(id);
          return { id, open: f.open !== false, diagram: expandDiagram(f.diagram) };
        });
        prob.figures = cleanFigs(prob.figures);
        if (Array.isArray(prob.multiParts)) {
          prob.multiParts = prob.multiParts.map(part => ({ prompt: '', answer: '', ...(part || {}), figures: cleanFigs(part && part.figures) }));
        }
        if (Array.isArray(prob.matchPairs)) {
          prob.matchPairs = prob.matchPairs.map(pair => ({
            left: '', right: '', answerLetter: '', ...(pair || {}),
            leftFigures: cleanFigs(pair && pair.leftFigures),
            rightFigures: cleanFigs(pair && pair.rightFigures)
          }));
        }
        if (prob.graphDiagram) prob.graphDiagram = expandDiagram(prob.graphDiagram);
        // Step 3.4: keep only images the app made (compressed picture data), each with its own id
        prob.images = (Array.isArray(prob.images) ? prob.images : [])
          .filter(im => im && isSafeImageSrc(im.src))
          .map(im => ({ id: im.id && !seen.has(im.id) ? im.id : newImageId(), src: im.src, size: IMAGE_SIZES[im.size] ? im.size : 'm' }));
        prob.images.forEach(im => seen.add(im.id));
        // Multiple choice: keep the answer key pointing at choices that exist
        const choiceCount = Array.isArray(prob.mcChoices) ? prob.mcChoices.length : 0;
        const okIndex = n => Number.isInteger(n) && n >= 0 && n < choiceCount;
        if (!okIndex(prob.mcCorrect)) prob.mcCorrect = 0;
        prob.mcSelectAll = prob.mcSelectAll === true;
        prob.mcCorrectList = [...new Set((Array.isArray(prob.mcCorrectList) ? prob.mcCorrectList : []).filter(okIndex))].sort((a, b) => a - b);
        return prob;
      });
    }

    // A worksheet as saved: what localStorage, .mathforge files and undo snapshots hold
    function worksheetSnapshot(extra) {
      return {
        ...(extra || {}),
        title: document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet',
        columns: worksheetColumns,
        problems: compactProblems(problems)
      };
    }

    // Audit D3: one way to finish a change. Takes the undo snapshot, makes the change,
    // then redraws (one question, or 'all') and saves. Return false from change() to cancel.
    function commitChange(redraw, change, options) {
      const undo = !options || options.undo !== false;
      if (undo) pushUndoState();
      const result = change();
      if (result === false) {
        if (undo) undoStack.pop();
        return false;
      }
      if (redraw === 'all') renderProblems();
      else if (redraw) renderProblem(redraw);
      persistWorksheetToStorage();
      return result;
    }
