    /**
     * ============================================================================
     * TAB-STEPPING INSIDE MATH SLOTS & SLASH COMMAND PALETTE (/)
     * ============================================================================
     */
    const SLASH_COMMANDS = [
      { cmd: '/system', label: 'System of 2 Equations', cat: 'Math', run: () => insertSystem(2) },
      { cmd: '/system3', label: 'System of 3 Equations', cat: 'Math', run: () => insertSystem(3) },
      { cmd: '/tri', label: 'Insert Triangle Figure', cat: 'Shape', run: (id) => insertDiagramInProblem(id, 'triangle') },
      { cmd: '/quad', label: 'Insert Quadrilateral Figure', cat: 'Shape', run: (id) => insertDiagramInProblem(id, 'quadrilateral') },
      { cmd: '/circle', label: 'Insert Circle Figure', cat: 'Shape', run: (id) => insertDiagramInProblem(id, 'circle') },
      { cmd: '/ngon', label: 'Insert Regular n-gon', cat: 'Shape', run: (id) => insertDiagramInProblem(id, 'ngon') },
      { cmd: '/poly', label: 'Insert Irregular Polygon', cat: 'Shape', run: (id) => insertDiagramInProblem(id, 'irregular') },
      { cmd: '/seg', label: 'Segment Addition Diagram', cat: 'Lines', run: (id) => insertDiagramInProblem(id, 'segaddition') },
      { cmd: '/trans', label: 'Parallel Lines & Transversal', cat: 'Lines', run: (id) => insertDiagramInProblem(id, 'transversal') },
      { cmd: '/inscribedquad', label: 'Circle: inscribed quadrilateral', cat: 'Shape', run: (id) => insertFigureWithSettings(id, 'circle', { circlePreset: 'inscribedquad' }, 'an inscribed quadrilateral') },
      { cmd: '/chord', label: 'Circle: chord and perpendicular bisector', cat: 'Shape', run: (id) => insertFigureWithSettings(id, 'circle', { circlePreset: 'chord', cRadius: '5' }, 'a chord and its bisector') },
      { cmd: '/tangents', label: 'Circle: two tangents from a point', cat: 'Shape', run: (id) => insertFigureWithSettings(id, 'circle', { circlePreset: 'twotangents', cRadius: '8' }, 'two tangents') },
      { cmd: '/transform', label: 'Coordinate plane: triangle and its image (A′B′C′)', cat: 'Graph', run: (id) => insertFigureWithSettings(id, 'coordplane', { cpPoints: [{ x: 1, y: 1, label: 'A' }, { x: 4, y: 1, label: 'B' }, { x: 2, y: 4, label: 'C' }], cpConnectPoly: true, cpImage: 'reflect', cpImgLine: 'y=x' }, 'a transformation') },
      { cmd: '/xlines', label: 'Intersecting lines (X), vertical angles', cat: 'Angles', run: (id) => insertFigureWithSettings(id, 'linesrays', { laMode: 'x' }, 'intersecting lines') },
      { cmd: '/rays', label: 'Rays from one point', cat: 'Angles', run: (id) => insertFigureWithSettings(id, 'linesrays', { laMode: 'rays', laGapLabels: ['(2x + 10)°', '95°', '', '', '', '', '', ''] }, 'rays from a point') },
      { cmd: '/angle', label: 'Angle Addition Diagram', cat: 'Angles', run: (id) => insertDiagramInProblem(id, 'angleaddition') },
      { cmd: '/bowtie', label: 'Bowtie / Hourglass Triangles', cat: 'Sim/Cong', run: (id) => insertSimilarityDiagramInProblem(id, 'bowtie') },
      { cmd: '/nested', label: 'Nested / Proportionality Triangles', cat: 'Sim/Cong', run: (id) => insertSimilarityDiagramInProblem(id, 'nested') },
      { cmd: '/shared', label: 'Shared-Side (Reflexive) Triangles', cat: 'Sim/Cong', run: (id) => insertSimilarityDiagramInProblem(id, 'shared') },
      { cmd: '/similar', label: 'Side-by-Side Similar / Congruent', cat: 'Sim/Cong', run: (id) => insertSimilarityDiagramInProblem(id, 'sidebyside') },
      { cmd: '/nl', label: 'Number Line', cat: 'Graph', run: (id) => insertDiagramInProblem(id, 'numberline') },
      { cmd: '/unitcircle', label: 'Unit circle (angle, reference triangle, (x, y))', cat: 'Graph', run: (id) => insertUnitCircleInProblem(id) },
      { cmd: '/parametric', label: 'Parametric curve (x(t), y(t))', cat: 'Graph', run: (id) => insertParametricInProblem(id) },
      { cmd: '/polar', label: 'Polar graph (r = f(θ))', cat: 'Graph', run: (id) => insertPolarGraphInProblem(id) },
      { cmd: '/slopefield', label: 'Slope field (dy/dx)', cat: 'Graph', run: (id) => insertSlopeFieldInProblem(id) },
      { cmd: '/sign', label: 'Sign chart (f′, f″ or a polynomial)', cat: 'Graph', run: (id) => insertSignChartInProblem(id) },
      { cmd: '/coord', label: 'Coordinate Plane', cat: 'Graph', run: (id) => insertDiagramInProblem(id, 'coordplane') },
      { cmd: '/table', label: 'Data Table (up to 6×6)', cat: 'Array', run: (id) => insertDiagramInProblem(id, 'table') },
      { cmd: '/boxplot', label: 'Boxplot (up to 3 on one axis)', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'boxplot') },
      { cmd: '/dotplot', label: 'Dotplot', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'dotplot') },
      { cmd: '/histogram', label: 'Histogram', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'histogram') },
      { cmd: '/stemleaf', label: 'Stem-and-Leaf Plot', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'stemleaf') },
      { cmd: '/normal', label: 'Normal Curve (shaded)', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'distcurve') },
      { cmd: '/tcurve', label: 't Curve (shaded)', cat: 'Stats', run: (id) => insertTCurveInProblem(id) },
      { cmd: '/scatter', label: 'Scatterplot (paste x, y data)', cat: 'Stats', run: (id) => insertScatterInProblem(id) },
      { cmd: '/regout', label: 'Regression output table (typed)', cat: 'Stats', run: (id) => insertRegressionTableInProblem(id) },
      { cmd: '/ncr', label: 'Combinations ₙCᵣ (or type 5C2 then a space)', cat: 'Math', run: () => insertCount('C') },
      { cmd: '/npr', label: 'Permutations ₙPᵣ (or type 5P2 then a space)', cat: 'Math', run: () => insertCount('P') },
      { cmd: '/venn', label: 'Venn Diagram (2 sets)', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'venn') },
      { cmd: '/tree', label: 'Probability Tree', cat: 'Stats', run: (id) => insertDiagramInProblem(id, 'tree') },
      { cmd: '/matrix', label: 'Matrix [ ] (up to 6×6)', cat: 'Array', run: (id) => insertDiagramInProblem(id, 'matrix') },
      { cmd: '/mc', label: 'Format: Multiple Choice', cat: 'Format', run: (id) => changeQuestionType(id, 'mc') },
      { cmd: '/match', label: 'Format: Two-Column Matching', cat: 'Format', run: (id) => changeQuestionType(id, 'matching') },
      { cmd: '/graph', label: 'Format: Side-by-Side Graphing', cat: 'Format', run: (id) => changeQuestionType(id, 'graphing') },
      { cmd: '/multi', label: 'Format: Multi-Part (a, b, c)', cat: 'Format', run: (id) => changeQuestionType(id, 'multipart') },
      { cmd: '/proof', label: 'Format: Two-Column Proof', cat: 'Format', run: (id) => changeQuestionType(id, 'proof') },
      { cmd: '/section', label: 'Section heading + directions (above this question)', cat: 'Format', run: (id) => addSectionBlock(id) },
      { cmd: '/hyptest', label: 'Hypothesis Test (4 parts)', cat: 'Stats', run: (id) => applyMultiPartPreset(id, 'hypothesis') },
      { cmd: '/confint', label: 'Confidence Interval (4 parts)', cat: 'Stats', run: (id) => applyMultiPartPreset(id, 'interval') }
    ];

    let slashState = { open: false, probId: null, query: '', selectedIndex: 0, node: null, startOffset: 0, endOffset: 0 };

    function closeSlashMenu() {
      slashState.open = false;
      const menu = document.getElementById('slash-menu');
      if (menu) menu.classList.add('hidden');
    }

    function renderSlashMenu() {
      const menu = document.getElementById('slash-menu');
      const itemsHost = document.getElementById('slash-menu-items');
      const badge = document.getElementById('slash-filter-badge');
      if (!menu || !itemsHost) return;

      const filtered = SLASH_COMMANDS.filter(c =>
        c.cmd.includes(slashState.query.toLowerCase()) ||
        c.label.toLowerCase().includes(slashState.query.toLowerCase())
      );

      if (filtered.length === 0) {
        closeSlashMenu();
        return;
      }

      if (slashState.selectedIndex >= filtered.length) slashState.selectedIndex = 0;
      if (badge) badge.textContent = '/' + slashState.query;

      itemsHost.innerHTML = filtered.map((item, idx) => `
        <button type="button" onmousedown="event.preventDefault(); executeSlashCommand(${idx})" class="w-full text-left px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer ${idx === slashState.selectedIndex ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-indigo-50'}">
          <div>
            <span class="font-mono font-bold mr-1.5 ${idx === slashState.selectedIndex ? 'text-indigo-200' : 'text-indigo-600'}">${item.cmd}</span>
            <span>${item.label}</span>
          </div>
          <span class="text-[9px] uppercase px-1.5 py-0.5 rounded ${idx === slashState.selectedIndex ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500'}">${item.cat}</span>
        </button>
      `).join('');
    }

    function executeSlashCommand(filteredIdx) {
      const filtered = SLASH_COMMANDS.filter(c =>
        c.cmd.includes(slashState.query.toLowerCase()) ||
        c.label.toLowerCase().includes(slashState.query.toLowerCase())
      );
      const chosen = filtered[filteredIdx];
      if (!chosen) return;

      // Remove the "/..." trigger text from the DOM node
      if (slashState.node && slashState.node.parentElement) {
        const r = document.createRange();
        r.setStart(slashState.node, slashState.startOffset);
        r.setEnd(slashState.node, slashState.endOffset);
        r.deleteContents();
        const rootEditable = slashState.node.parentElement.closest('[data-prob-id]');
        if (rootEditable) syncProblemHTMLFromDOM(rootEditable);
      }

      const targetProbId = slashState.probId || activeProblemId || problems[0]?.id;
      closeSlashMenu();
      if (targetProbId) chosen.run(targetProbId);
    }

    function checkSlashTrigger(editableEl) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return closeSlashMenu();
      const range = sel.getRangeAt(0);
      if (!range.collapsed || range.startContainer.nodeType !== Node.TEXT_NODE) return closeSlashMenu();

      const text = range.startContainer.textContent;
      const caret = range.startOffset;
      const before = text.slice(0, caret);
      const match = before.match(/(?:^|\s)(\/[a-z]*)$/i);

      if (!match) return closeSlashMenu();
      // Section headings and directions are text only: no figures or formats there
      if (editableEl.closest('[data-text-only]')) return closeSlashMenu();

      const probHolder = editableEl.closest('[data-prob-id]');
      slashState = {
        open: true,
        probId: probHolder ? probHolder.getAttribute('data-prob-id') : activeProblemId,
        query: match[1].slice(1),
        selectedIndex: 0,
        node: range.startContainer,
        startOffset: caret - match[1].length,
        endOffset: caret
      };

      const rect = range.getBoundingClientRect();
      const menu = document.getElementById('slash-menu');
      if (menu) {
        menu.style.left = `${Math.min(window.innerWidth - 270, Math.max(12, rect.left))}px`;
        menu.style.top = `${Math.min(window.innerHeight - 250, rect.bottom + 6)}px`;
        menu.classList.remove('hidden');
      }
      renderSlashMenu();
    }

    // Global keyboard handler: Slash menu navigation, Tab-stepping through math slots, and Ctrl+Z Undo
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const activeEl = document.activeElement;
        const activeTag = activeEl?.tagName;
        // While typing in any text box, let the browser's own undo handle Ctrl+Z (it remembers keystrokes; the app's undo only remembers structural changes)
        const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT' || !!activeEl?.isContentEditable;
        if (!isTyping) {
          e.preventDefault();
          undoLastAction();
          return;
        }
      }

      if (slashState.open) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          slashState.selectedIndex++;
          renderSlashMenu();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          slashState.selectedIndex = Math.max(0, slashState.selectedIndex - 1);
          renderSlashMenu();
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          executeSlashCommand(slashState.selectedIndex);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSlashMenu();
          return;
        }
      }

      // Backspace right after an auto-format puts back exactly what was typed (like Word / Google Docs)
      if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey && tryRevertAutoFormat()) {
        e.preventDefault();
        return;
      }

      // Backspace / Delete on math pieces (fractions, roots, limits, |x|, sums, piecewise, AB notation).
      // They are locked units the browser won't delete, so we do it (Aaron's bug report, Build 19k).
      if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.metaKey && !e.altKey && handleMathPieceDelete(e.key === 'Backspace')) {
        e.preventDefault();
        return;
      }

      // Tab / Shift+Tab navigation inside inline math structures (fractions, roots, limits, etc.)
      if (e.key === 'Tab') {
        finishNamedShapeAtCaret();   // "tri XYZ" typed in a fraction box converts on the way out
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        const container = sel.getRangeAt(0).startContainer;
        const el = container.nodeType === 1 ? container : container.parentElement;
        const currentSlot = el ? el.closest('.math-frac-num, .math-frac-den, .math-edit-slot, .geo-letters') : null;
        if (!currentSlot) return;

        const rootEditable = currentSlot.closest('[data-rich-editable="true"]');
        if (!rootEditable) return;

        e.preventDefault();
        const allSlots = Array.from(rootEditable.querySelectorAll('.math-frac-num, .math-frac-den, .math-edit-slot, .geo-letters'));
        const idx = allSlots.indexOf(currentSlot);

        const focusSlotWithSelection = (slotEl) => {
          slotEl.focus();
          const r = document.createRange();
          r.selectNodeContents(slotEl);
          sel.removeAllRanges();
          sel.addRange(r);
        };

        if (!e.shiftKey) {
          if (idx >= 0 && idx < allSlots.length - 1) {
            focusSlotWithSelection(allSlots[idx + 1]);
          } else {
            // Exit the math wrapper right after the outermost math widget
            const wrapper = currentSlot.closest('.math-frac, .math-root, .math-abs, .math-limit, .math-bigop, .math-eval, .math-piecewise, .geo-notation') || currentSlot;
            rootEditable.focus();
            const r = document.createRange();
            r.setStartAfter(wrapper);
            r.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r);
          }
        } else if (idx > 0) {
          focusSlotWithSelection(allSlots[idx - 1]);
        }
      }
    });

    // ---- Deleting math pieces (Build 19k) ----
    const MATH_PIECE_SELECTOR = '.math-frac, .math-root, .math-abs, .math-limit, .math-bigop, .math-eval, .math-piecewise, .geo-notation';
    const MATH_SLOT_SELECTOR = '.math-frac-num, .math-frac-den, .math-edit-slot, .geo-letters';
    const ZWSP_ONLY = /^[\u200b]*$/;

    function isMathPiece(node) {
      return !!(node && node.nodeType === 1 && node.matches(MATH_PIECE_SELECTOR));
    }

    // The node just before (or after) the caret, skipping empty text and the invisible spacer that follows each piece
    function nodeBesideCaret(range, backward, root) {
      let node = range.startContainer, offset = range.startOffset;
      if (node.nodeType === 3) {
        const text = node.data;
        const side = backward ? text.slice(0, offset) : text.slice(offset);
        if (!ZWSP_ONLY.test(side)) return null;  // real letters beside the caret: let the browser delete them
      } else {
        const kids = node.childNodes;
        node = backward ? kids[offset - 1] : kids[offset];
        if (!node) node = range.startContainer; else if (!(node.nodeType === 3 && ZWSP_ONLY.test(node.data))) return node;
      }
      // walk to the neighbor, climbing out of inline wrappers (not out of the box being edited)
      for (;;) {
        let sib = backward ? node.previousSibling : node.nextSibling;
        while (sib && sib.nodeType === 3 && ZWSP_ONLY.test(sib.data)) sib = backward ? sib.previousSibling : sib.nextSibling;
        if (sib) return sib;
        const up = node.parentNode;
        if (!up || up === root || (up.nodeType === 1 && up.matches(MATH_SLOT_SELECTOR))) return null;
        node = up;
      }
    }

    function removeMathPiece(piece) {
      const root = piece.parentNode;
      // First try the browser's own delete on the selected piece, so Ctrl+Z can bring it back
      const box0 = piece.closest('[data-rich-editable="true"]');
      if (box0) {
        box0.focus();
        const sel0 = window.getSelection();
        const r0 = document.createRange();
        r0.setStartBefore(piece);
        const after = piece.nextSibling;
        if (after && after.nodeType === 3 && /^\u200b/.test(after.data)) r0.setEnd(after, 1); else r0.setEndAfter(piece);
        sel0.removeAllRanges();
        sel0.addRange(r0);
        try { document.execCommand('delete', false); } catch (err) { /* fall back below */ }
        if (!piece.isConnected) return true;
      }
      // drop the spacer after it too
      const next = piece.nextSibling;
      if (next && next.nodeType === 3 && /^\u200b/.test(next.data)) next.data = next.data.slice(1);
      const sel = window.getSelection();
      const r = document.createRange();
      r.setStartBefore(piece);
      r.collapse(true);
      piece.remove();
      const box = (root && root.closest) ? root.closest('[data-rich-editable="true"]') : null;
      if (box) box.focus();
      sel.removeAllRanges();
      sel.addRange(r);
      if (box) box.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }

    function caretToSlotEnd(slot) {
      slot.focus();
      const r = document.createRange();
      r.selectNodeContents(slot);
      r.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }

    function caretBeforePiece(piece) {
      const box = piece.closest('[data-rich-editable="true"]');
      if (box) box.focus();
      const r = document.createRange();
      r.setStartBefore(piece);
      r.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }

    function handleMathPieceDelete(backward) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return false;
      const range = sel.getRangeAt(0);
      const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
      const box = startEl ? startEl.closest('[data-rich-editable="true"]') : null;
      if (!box) return false;

      // A selection that covers pieces: delete it ourselves so locked pieces go too
      if (!range.collapsed) {
        const frag = range.cloneContents();
        if (!frag.querySelector || !frag.querySelector(MATH_PIECE_SELECTOR)) return false;
        const inSlot = startEl.closest(MATH_SLOT_SELECTOR);
        if (inSlot && inSlot.contains(range.endContainer)) return false;
        range.deleteContents();
        box.querySelectorAll(MATH_PIECE_SELECTOR).forEach(p => { if (!p.querySelector(MATH_SLOT_SELECTOR) && p.matches('.math-frac, .math-root, .math-abs')) p.remove(); });
        box.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }

      const slot = startEl.closest(MATH_SLOT_SELECTOR);
      const piece = slot ? slot.closest(MATH_PIECE_SELECTOR) : null;
      if (slot && piece && box.contains(piece)) {
        const slots = Array.from(piece.querySelectorAll(MATH_SLOT_SELECTOR));
        const allEmpty = slots.every(sl => ZWSP_ONLY.test(sl.textContent));
        if (allEmpty) return removeMathPiece(piece);
        // At the edge of the box? (only spacers between the caret and that edge)
        const edge = document.createRange();
        edge.selectNodeContents(slot);
        if (backward) edge.setEnd(range.startContainer, range.startOffset); else edge.setStart(range.startContainer, range.startOffset);
        if (!ZWSP_ONLY.test(edge.toString())) return false;  // ordinary deleting inside the box
        const idx = slots.indexOf(slot);
        if (backward) {
          if (idx > 0) caretToSlotEnd(slots[idx - 1]); else caretBeforePiece(piece);
        } else if (idx < slots.length - 1) {
          const nextSlot = slots[idx + 1];
          nextSlot.focus();
          const r = document.createRange(); r.selectNodeContents(nextSlot); r.collapse(true);
          sel.removeAllRanges(); sel.addRange(r);
        }
        return true;  // never let the browser merge boxes
      }

      const beside = nodeBesideCaret(range, backward, box);
      if (isMathPiece(beside)) return removeMathPiece(beside);
      return false;
    }

