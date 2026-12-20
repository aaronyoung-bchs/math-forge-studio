    /**
     * ============================================================================
     * TOOLBAR INSERTION HELPERS (WORKS FOR BOTH EDITABLES & DIAGRAM INPUTS)
     * ============================================================================
     */
    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      const container = range.commonAncestorContainer;
      const el = container.nodeType === 1 ? container : container.parentElement;
      const editable = el ? el.closest('[contenteditable="true"]') : null;
      if (editable) {
        lastActiveEditable = editable;
        savedSelectionRange = range.cloneRange();
      }
    });

    document.addEventListener('focusin', (e) => {
      const probCard = e.target?.closest('[data-card-prob-id]');
      if (probCard) {
        const newActiveId = probCard.getAttribute('data-card-prob-id');
        if (newActiveId && newActiveId !== activeProblemId) {
          activeProblemId = newActiveId;
          document.querySelectorAll('[data-card-prob-id]').forEach(card => {
            const isMatch = card.getAttribute('data-card-prob-id') === activeProblemId;
            card.classList.toggle('ring-1', isMatch);
            card.classList.toggle('ring-indigo-300', isMatch);
          });
        }
      }
      if (e.target && e.target.matches('input[data-diag-input="true"]')) {
        lastFocusedDiagramInput = e.target;
      } else if (e.target && e.target.getAttribute('contenteditable') === 'true') {
        lastFocusedDiagramInput = null;
        lastActiveEditable = e.target;
      }
    });

    function getTargetEditable() {
      if (lastActiveEditable && document.body.contains(lastActiveEditable)) {
        return lastActiveEditable;
      }
      const first = document.querySelector('[data-rich-editable="true"]');
      if (first) {
        first.focus();
        lastActiveEditable = first;
      }
      return first;
    }

    function insertHTMLAtCursor(htmlString) {
      const target = getTargetEditable();
      if (!target) return;
      target.focus();

      const sel = window.getSelection();
      if (savedSelectionRange && target.contains(savedSelectionRange.commonAncestorContainer)) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRange);
      } else {
        const range = document.createRange();
        range.selectNodeContents(target);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }

      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = htmlString;
      const frag = document.createDocumentFragment();
      let lastNode = null;
      while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
      }
      range.insertNode(frag);

      if (lastNode) {
        const newRange = document.createRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
        savedSelectionRange = newRange.cloneRange();
      }

      const rootProbEditable = target.closest('[data-prob-id]');
      if (rootProbEditable) syncProblemHTMLFromDOM(rootProbEditable);
    }

    function insertTextAtCursor(textStr) {
      if (lastFocusedDiagramInput && document.body.contains(lastFocusedDiagramInput)) {
        const inp = lastFocusedDiagramInput;
        const start = inp.selectionStart ?? inp.value.length;
        const end = inp.selectionEnd ?? inp.value.length;
        inp.value = inp.value.slice(0, start) + textStr + inp.value.slice(end);
        inp.focus();
        inp.setSelectionRange(start + textStr.length, start + textStr.length);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      insertHTMLAtCursor(escapeXML(textStr));
    }

    function insertGeoNotation(type, letters) {
      insertHTMLAtCursor(createGeoHTML(type, letters));
    }

    function insertFraction(num, den) {
      insertHTMLAtCursor(createFractionHTML(num, den));
    }

    function insertScript(tag, placeholder) {
      insertHTMLAtCursor(`<${tag} class="math-edit-slot" contenteditable="true">${escapeXML(placeholder)}</${tag}>&#8203;`);
    }

    function insertAbs(inner) {
      insertHTMLAtCursor(createAbsHTML(inner));
    }

    function insertRoot(idx, rad) {
      insertHTMLAtCursor(createRootHTML(idx, rad));
    }

    function insertLog(base, arg) {
      insertHTMLAtCursor(createLogHTML(base, arg));
    }

    function insertCount(kind, n = 'n', r = 'r') {
      if (lastFocusedDiagramInput && document.body.contains(lastFocusedDiagramInput)) {
        // A figure's text box can't hold slots: use subscript characters (₅C₂, ₙCᵣ)
        const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', n: 'ₙ', r: 'ᵣ', k: 'ₖ' };
        const sub = s => String(s).split('').map(c => SUB[c] || c).join('');
        insertTextAtCursor(sub(n) + (kind === 'P' ? 'P' : 'C') + sub(r));
        return;
      }
      insertHTMLAtCursor(createCountHTML(kind, n, r));
    }

    function insertPiecewise() {
      insertHTMLAtCursor(createPiecewiseHTML());
    }

    function insertSystem(count = 2) {
      insertHTMLAtCursor(createSystemHTML(count === 3 ? ['x + y + z = 6', '2x − y + z = 3', 'x + 2y − z = 2'] : ['2x + y = 7', 'x − y = 2']));
    }

    function insertLimit(v, t) {
      insertHTMLAtCursor(createLimitHTML(v, t));
    }

    function insertBigOp(sym, lo, hi) {
      insertHTMLAtCursor(createBigOpHTML(sym, lo, hi));
    }

    function insertEvalBar(lo, hi) {
      insertHTMLAtCursor(createEvalBarHTML(lo, hi));
    }

    // Vector arrow over letters (v⃗). In a figure label box it's written as letters with a combining arrow.
    function insertVectorArrow(letters = 'v') {
      if (lastFocusedDiagramInput && document.body.contains(lastFocusedDiagramInput)) {
        insertTextAtCursor(Array.from(letters).map(ch => ch + '\u20D7').join(''));
        return;
      }
      insertGeoNotation('vec', letters);
    }

    // nth derivative f⁽ⁿ⁾: an editable superscript in question boxes, superscript characters in a label box
    function insertNthDerivative(fn = 'f', n = 'n') {
      if (lastFocusedDiagramInput && document.body.contains(lastFocusedDiagramInput)) {
        insertTextAtCursor(fn + '⁽' + (n === 'n' ? 'ⁿ' : n) + '⁾');
        return;
      }
      insertHTMLAtCursor(`${escapeXML(fn)}<sup class="math-edit-slot" contenteditable="true">(${escapeXML(n)})</sup>&#8203;`);
    }

    function insertVector(x, y) {
      insertHTMLAtCursor(createVectorHTML(x, y));
    }

