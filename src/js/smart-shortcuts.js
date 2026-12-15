    /**
     * ============================================================================
     * DETERMINISTIC SMART SHORTCUT ENGINE (REGEX — ZERO AI)
     * ============================================================================
     */
    let lastAutoFormat = null;

    function recordAutoFormat(editableEl, nodes, original) {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !nodes.length) return;
      const r = sel.getRangeAt(0);
      lastAutoFormat = { editableEl, nodes, original, caretNode: r.startContainer, caretOffset: r.startOffset };
    }

    function tryRevertAutoFormat() {
      const info = lastAutoFormat;
      lastAutoFormat = null;
      if (!info) return false;
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return false;
      const r = sel.getRangeAt(0);
      if (!r.collapsed || r.startContainer !== info.caretNode || r.startOffset !== info.caretOffset) return false;
      if (!info.nodes.every(n => n.parentNode)) return false;

      const textNode = document.createTextNode(info.original);
      info.nodes[0].parentNode.insertBefore(textNode, info.nodes[0]);
      info.nodes.forEach(n => n.parentNode && n.parentNode.removeChild(n));

      const caret = document.createRange();
      caret.setStart(textNode, info.original.length);
      caret.collapse(true);
      sel.removeAllRanges();
      sel.addRange(caret);
      syncProblemHTMLFromDOM(info.editableEl);
      showToast('Auto-format undone');
      return true;
    }

    function handleSmartAutoFormat(editableEl, evt) {
      lastAutoFormat = null; // any new input ends the chance to Backspace-revert the previous format
      syncProblemHTMLFromDOM(editableEl);
      checkSlashTrigger(editableEl);

      const autoEnabled = document.getElementById('toggle-autoreplace')?.checked;
      if (!autoEnabled) return;

      // Only format while typing/inserting; never on deletes, undo or redo (otherwise undoing a format would immediately re-apply it)
      const inputType = evt && evt.inputType;
      if (inputType && !inputType.startsWith('insert')) return;

      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      if (!range.collapsed) return;

      const node = range.startContainer;
      if (node.nodeType !== Node.TEXT_NODE) return;

      const text = node.textContent;
      const caret = range.startOffset;
      const before = text.slice(0, caret);

      const replaceTextWithHTML = (matchLength, htmlString, toastMsg) => {
        const start = caret - matchLength;
        const original = text.slice(start, caret);
        const r = document.createRange();
        r.setStart(node, start);
        r.setEnd(node, caret);
        r.deleteContents();

        const temp = document.createElement('div');
        temp.innerHTML = htmlString;
        const frag = document.createDocumentFragment();
        let lastNode = null;
        while (temp.firstChild) {
          lastNode = frag.appendChild(temp.firstChild);
        }
        const insertedNodes = Array.from(frag.childNodes);
        r.insertNode(frag);

        if (lastNode) {
          const newRange = document.createRange();
          newRange.setStartAfter(lastNode);
          newRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(newRange);
        }
        syncProblemHTMLFromDOM(editableEl);
        recordAutoFormat(editableEl, insertedNodes, original);
        if (toastMsg) showToast(toastMsg);
      };

      const replaceTextWithPlain = (matchLength, replacement, toastMsg) => {
        const start = caret - matchLength;
        const original = text.slice(start, caret);
        const r = document.createRange();
        r.setStart(node, start);
        r.setEnd(node, caret);
        r.deleteContents();
        const tNode = document.createTextNode(replacement);
        r.insertNode(tNode);

        const newRange = document.createRange();
        newRange.setStart(tNode, replacement.length);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
        syncProblemHTMLFromDOM(editableEl);
        recordAutoFormat(editableEl, [tNode], original);
        if (toastMsg) showToast(toastMsg);
      };

      // 1. Overbar Geometry Shortcuts: seg(AB), ray(AB), line(AB), arc(AB)
      const geoMatch = before.match(/(seg|ray|line|arc)\(([A-Za-z]{1,4})\)$/);
      if (geoMatch) {
        const kindMap = { seg: 'segment', ray: 'ray', line: 'line', arc: 'arc' };
        replaceTextWithHTML(geoMatch[0].length, createGeoHTML(kindMap[geoMatch[1]], geoMatch[2]), `Formatted ${geoMatch[1]}(${geoMatch[2]})`);
        return;
      }

      // 2. Roots: sqrt(x), cbrt(x), 3rd root(x), 4th root(x), nth root(n, x)
      const nthMatch = before.match(/(?:nth\s*root)\(([^,]+),\s*([^)]+)\)$/i);
      if (nthMatch) {
        replaceTextWithHTML(nthMatch[0].length, createRootHTML(nthMatch[1].trim(), nthMatch[2].trim()), 'Formatted nth root');
        return;
      }
      const ordRootMatch = before.match(/(\d+)(?:st|nd|rd|th)\s*root\(([^)]+)\)$/i);
      if (ordRootMatch) {
        replaceTextWithHTML(ordRootMatch[0].length, createRootHTML(ordRootMatch[1], ordRootMatch[2].trim()), `Formatted ${ordRootMatch[1]}th root`);
        return;
      }
      const cbrtMatch = before.match(/cbrt\(([^)]+)\)$/i);
      if (cbrtMatch) {
        replaceTextWithHTML(cbrtMatch[0].length, createRootHTML('3', cbrtMatch[1].trim()), 'Formatted cube root');
        return;
      }
      const sqrtMatch = before.match(/sqrt\(([^)]+)\)$/i);
      if (sqrtMatch) {
        replaceTextWithHTML(sqrtMatch[0].length, createRootHTML('', sqrtMatch[1].trim()), 'Formatted square root');
        return;
      }

      // 3. Absolute Value & Logs: abs(x), log_2(x)
      const absMatch = before.match(/abs\(([^)]+)\)$/i);
      if (absMatch) {
        replaceTextWithHTML(absMatch[0].length, createAbsHTML(absMatch[1].trim()), 'Formatted absolute value');
        return;
      }
      const logMatch = before.match(/log_([A-Za-z0-9]+)\(([^)]+)\)$/i);
      if (logMatch) {
        replaceTextWithHTML(logMatch[0].length, createLogHTML(logMatch[1], logMatch[2]), `Formatted log base ${logMatch[1]}`);
        return;
      }

      // 4. Calculus Limits, Integrals, Summations, Derivatives (triggered by space)
      const limMatch = before.match(/\blim\s+([A-Za-z])->([^\s]+)\s$/i);
      if (limMatch) {
        const target = limMatch[2].replace(/inf/i, '∞');
        replaceTextWithHTML(limMatch[0].length, createLimitHTML(limMatch[1], target) + ' ', 'Formatted stacked limit');
        return;
      }

      const intBoundMatch = before.match(/\bint_([^\s^]+)\^([^\s]+)\s$/i);
      if (intBoundMatch) {
        const lo = intBoundMatch[1].replace(/inf/i, '∞');
        const hi = intBoundMatch[2].replace(/inf/i, '∞');
        replaceTextWithHTML(intBoundMatch[0].length, createBigOpHTML('∫', lo, hi) + ' ', 'Formatted definite integral');
        return;
      }

      const sumBoundMatch = before.match(/\bsum_([^\s^]+)\^([^\s]+)\s$/i);
      if (sumBoundMatch) {
        const lo = sumBoundMatch[1].replace(/inf/i, '∞');
        const hi = sumBoundMatch[2].replace(/inf/i, '∞');
        replaceTextWithHTML(sumBoundMatch[0].length, createBigOpHTML('∑', lo, hi) + ' ', 'Formatted summation series');
        return;
      }

      const d2Match = before.match(/\bd2([a-zA-Z])\/d([a-zA-Z])2\s$/);
      if (d2Match) {
        replaceTextWithHTML(d2Match[0].length, createFractionHTML(`d²${d2Match[1]}`, `d${d2Match[2]}²`) + ' ', 'Formatted 2nd derivative');
        return;
      }

      const d1Match = before.match(/\bd([a-zA-Z]?)\/d([a-zA-Z])\s$/);
      if (d1Match) {
        replaceTextWithHTML(d1Match[0].length, createFractionHTML(`d${d1Match[1]}`, `d${d1Match[2]}`) + ' ', 'Formatted derivative');
        return;
      }

      // 5. Inline Fractions triggered by space: 3/4 or (x+2)/x
      const parenFracMatch = before.match(/\(([^()]+)\)\/([^\s()]+)\s$/);
      if (parenFracMatch) {
        replaceTextWithHTML(parenFracMatch[0].length, createFractionHTML(parenFracMatch[1], parenFracMatch[2]) + ' ', 'Formatted stacked fraction');
        return;
      }
      const simpleFracMatch = before.match(/(?:^|[\s=+(])([A-Za-z0-9.+-]+)\/([A-Za-z0-9.+-]+)\s$/);
      // Skip ordinary words written with a slash (and/or, km/hr, his/her): two or more letters in a row isn't algebra
      const looksLikeWords = simpleFracMatch && (/[A-Za-z]{2,}/.test(simpleFracMatch[1]) || /[A-Za-z]{2,}/.test(simpleFracMatch[2]));
      if (simpleFracMatch && !looksLikeWords) {
        const fullPart = `${simpleFracMatch[1]}/${simpleFracMatch[2]} `;
        replaceTextWithHTML(fullPart.length, createFractionHTML(simpleFracMatch[1], simpleFracMatch[2]) + ' ', 'Formatted stacked fraction');
        return;
      }

      // 6. Exponents & Subscripts triggered by space: x^2, a_n
      const supMatch = before.match(/([A-Za-z0-9)\]])\^([A-Za-z0-9+-]+)\s$/);
      if (supMatch) {
        const expr = `${supMatch[1]}^${supMatch[2]} `;
        replaceTextWithHTML(expr.length, `${escapeXML(supMatch[1])}<sup class="math-edit-slot" contenteditable="true">${escapeXML(supMatch[2])}</sup>&#8203; `, 'Formatted exponent');
        return;
      }
      const subMatch = before.match(/([A-Za-z])\s?_([A-Za-z0-9+-]+)\s$/);
      if (subMatch) {
        const expr = before.match(/[A-Za-z]\s?_[A-Za-z0-9+-]+\s$/)[0];
        replaceTextWithHTML(expr.length, `${escapeXML(subMatch[1])}<sub class="math-edit-slot" contenteditable="true">${escapeXML(subMatch[2])}</sub>&#8203; `, 'Formatted subscript');
        return;
      }

      // 7. Piecewise trigger
      if (/\bpiecewise\s$/i.test(before)) {
        replaceTextWithHTML(10, createPiecewiseHTML() + ' ', 'Inserted piecewise template');
        return;
      }

      // 8a. "angle" and "tri" are everyday words, so only convert them when a capital-letter name follows: angle ABC → ∠ABC, tri DEF → △DEF
      const namedMatch = before.match(/\b([Aa]ngle|[Tt]ri)\s?([A-Z]{1,3})\s$/);
      if (namedMatch) {
        const sym = namedMatch[1].toLowerCase() === 'angle' ? '∠' : '△';
        replaceTextWithPlain(namedMatch[0].length, `${sym}${namedMatch[2]} `, `Auto-formatted: ${sym}${namedMatch[2]}`);
        return;
      }

      // 8b. Word & Operator Replacements triggered by trailing space
      const wordRules = [
        { regex: /\bcong\s$/i, rep: '≅ ', label: 'cong → ≅' },
        { regex: /~=\s$/, rep: '≅ ', label: '~= → ≅' },
        { regex: /\bsim\s$/i, rep: '∼ ', label: 'sim → ∼' },
        { regex: /\bperp\s$/i, rep: '⊥ ', label: 'perp → ⊥' },
        { regex: /\bpara\s$/i, rep: '∥ ', label: 'para → ∥' },
        { regex: /\/\/\s$/, rep: '∥ ', label: '// → ∥' },
        { regex: /\bdeg\s$/i, rep: '° ', label: 'deg → °' },
        { regex: /\bpi\s$/i, rep: 'π ', label: 'pi → π' },
        { regex: /\btheta\s$/i, rep: 'θ ', label: 'theta → θ' },
        { regex: /\balpha\s$/i, rep: 'α ', label: 'alpha → α' },
        { regex: /\bbeta\s$/i, rep: 'β ', label: 'beta → β' },
        { regex: /\binf\s$/i, rep: '∞ ', label: 'inf → ∞' },
        { regex: /\bint\s$/i, rep: '∫ ', label: 'int → ∫' },
        { regex: /\+-(\s)$/, rep: '± ', label: '+- → ±' },
        { regex: /<=\s$/, rep: '≤ ', label: '<= → ≤' },
        { regex: />=\s$/, rep: '≥ ', label: '>= → ≥' },
        { regex: /!=\s$/, rep: '≠ ', label: '!= → ≠' },
        { regex: /->\s$/, rep: '→ ', label: '-> → →' }
      ];

      for (const rule of wordRules) {
        const m = before.match(rule.regex);
        if (m) {
          replaceTextWithPlain(m[0].length, rule.rep, `Auto-formatted: ${rule.label}`);
          return;
        }
      }
    }

