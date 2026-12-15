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
      };
    }

    function newFigureId() {
      return 'fig-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function makeFigure(shapeType, existingDiagram) {
      return { id: newFigureId(), open: true, diagram: switchDiagramType(existingDiagram, shapeType) };
    }

    // Look up a figure by its id: { prob, fig, index }, or null
    function findFigure(figId) {
      for (const prob of problems) {
        const figs = prob.figures || [];
        for (let i = 0; i < figs.length; i++) {
          if (figs[i].id === figId) return { prob, fig: figs[i], index: i };
        }
      }
      return null;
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
      return list.map(p => {
        const out = { ...p, figures: (p.figures || []).map(f => ({ ...f, diagram: compactDiagram(f.diagram) })) };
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
        prob.figures = prob.figures.filter(f => f && typeof f === 'object').map(f => {
          let id = f.id;
          if (!id || seen.has(id)) id = newFigureId();
          seen.add(id);
          return { id, open: f.open !== false, diagram: expandDiagram(f.diagram) };
        });
        if (prob.graphDiagram) prob.graphDiagram = expandDiagram(prob.graphDiagram);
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
