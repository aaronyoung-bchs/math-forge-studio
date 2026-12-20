    /**
     * ============================================================================
     * DETERMINISTIC SMART SHORTCUT ENGINE (REGEX — ZERO AI)
     * ============================================================================
     */
    let lastAutoFormat = null;

    /*
     * STATISTICS & VECTOR MARKS (Step 4.1). A bar or hat is stored as the letter plus a Unicode combining mark, so the
     * same text works in question boxes and figure labels (figure labels draw the marks themselves: drawLabelMarks).
     * Hats only go on letters that use them (p̂, ŷ, b̂, î, ĵ, k̂, n̂, r̂, û), so "what " and "that " stay words. A number may come first (2î, 3x̄).
     */
    const BAR = '\u0304', HAT = '\u0302', VEC = '\u20D7';
    const withMark = (letters, mark) => Array.from(letters).map(ch => (ch + mark).normalize('NFC')).join('');
    const SUPERSCRIPT_CHARS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', i: 'ⁱ', k: 'ᵏ', m: 'ᵐ', '+': '⁺', '-': '⁻', '(': '⁽', ')': '⁾' };
    const toSuperscript = (s) => (Array.from(s).every(ch => SUPERSCRIPT_CHARS[ch]) ? Array.from(s).map(ch => SUPERSCRIPT_CHARS[ch]).join('') : null);

    // Plain-text replacements, used in question boxes and figure labels. Each regex ends at the caret.
    const PLAIN_SHORTCUTS = [
      { regex: /(?<![A-Za-z])([A-Za-z])bar\s$/, rep: (m) => withMark(m[1], BAR) + ' ', label: (m) => `${m[1]}bar → ${withMark(m[1], BAR)}` },
      { regex: /(?<![A-Za-z])([pybijknruPYBIJKNRU])hat\s$/, rep: (m) => withMark(m[1], HAT) + ' ', label: (m) => `${m[1]}hat → ${withMark(m[1], HAT)}` },
      { regex: /\bchisq\s$/, rep: () => 'χ² ', label: () => 'chisq → χ²' },
      { regex: /\bmu\s$/, rep: () => 'μ ', label: () => 'mu → μ' },
      { regex: /\bsigma\s$/, rep: () => 'σ ', label: () => 'sigma → σ' },
      { regex: /\bSigma\s$/, rep: () => 'Σ ', label: () => 'Sigma → Σ' },
      { regex: /\brho\s$/, rep: () => 'ρ ', label: () => 'rho → ρ' },
      { regex: /\blambda\s$/, rep: () => 'λ ', label: () => 'lambda → λ' },
      { regex: /\bdelta\s$/, rep: () => 'δ ', label: () => 'delta → δ' },
      { regex: /\bDelta\s$/, rep: () => 'Δ ', label: () => 'Delta → Δ' },
      { regex: /\bcdot\s$/i, rep: () => '· ', label: () => 'cdot → ·' },
      { regex: /\bapprox\s$/i, rep: () => '≈ ', label: () => 'approx → ≈' },
      { regex: /\bcong\s$/i, rep: () => '≅ ', label: () => 'cong → ≅' },
      { regex: /~=\s$/, rep: () => '≅ ', label: () => '~= → ≅' },
      { regex: /\bsim\s$/i, rep: () => '∼ ', label: () => 'sim → ∼' },
      { regex: /(^|[^~=<>!])~\s$/, rep: (m) => m[1] + '∼ ', label: () => '~ → ∼ (similar)' },   // feedback 2026-12-18; ~= stays ≅
      { regex: /\bperp\s$/i, rep: () => '⊥ ', label: () => 'perp → ⊥' },
      { regex: /\bpara\s$/i, rep: () => '∥ ', label: () => 'para → ∥' },
      { regex: /\/\/\s$/, rep: () => '∥ ', label: () => '// → ∥' },
      { regex: /\bdeg\s$/i, rep: () => '° ', label: () => 'deg → °' },
      { regex: /\bpi\s$/i, rep: () => 'π ', label: () => 'pi → π' },
      { regex: /\btheta\s$/i, rep: () => 'θ ', label: () => 'theta → θ' },
      { regex: /\balpha\s$/i, rep: () => 'α ', label: () => 'alpha → α' },
      { regex: /\bbeta\s$/i, rep: () => 'β ', label: () => 'beta → β' },
      { regex: /\binf\s$/i, rep: () => '∞ ', label: () => 'inf → ∞' },
      { regex: /\bint\s$/i, rep: () => '∫ ', label: () => 'int → ∫' },
      { regex: /\+-(\s)$/, rep: () => '± ', label: () => '+- → ±' },
      { regex: /<=\s$/, rep: () => '≤ ', label: () => '<= → ≤' },
      { regex: />=\s$/, rep: () => '≥ ', label: () => '>= → ≥' },
      { regex: /!=\s$/, rep: () => '≠ ', label: () => '!= → ≠' },
      { regex: /->\s$/, rep: () => '→ ', label: () => '-> → →' }
    ];

    // Figure label boxes get the same plain shortcuts, plus vec(v) and f^(n), written with Unicode marks.
    // This runs before each box's own oninput handler (capture phase), so the figure redraws with the new text.
    const LABEL_ONLY_SHORTCUTS = [
      { regex: /\bvec\(([A-Za-z]{1,3})\)$/, rep: (m) => withMark(m[1], VEC), label: (m) => `vec(${m[1]}) → ${withMark(m[1], VEC)}` },
      { regex: /([A-Za-z])\^\(([0-9nikm+-]{1,3})\)$/, rep: (m) => (toSuperscript(`(${m[2]})`) ? m[1] + toSuperscript(`(${m[2]})`) : null), label: (m) => `${m[1]}^(${m[2]}) → nth derivative` },
      { regex: /\b([Aa]ngle|[Tt]ri)\s?((?:[A-Z](?:['′]{1,2})?){1,3})\s$/, rep: (m) => `${m[1].toLowerCase() === 'angle' ? '∠' : '△'}${m[2].replace(/'/g, '′')} `, label: (m) => `${m[1]} ${m[2]}` }
    ];

    // Step 8.5: sqrt(…), cbrt(…), abs(…) and log_b(…) end at the ")" that matches their own "(", so sqrt((x+1)/2)
    // waits for its last ")" and sqrt(sqrt(x)) formats the inner root first. Before, the first ")" ended the outer one.
    function balancedCallAtEnd(before, headRe) {
      if (!before.endsWith(')')) return null;
      let depth = 0;
      for (let i = before.length - 1; i >= 0; i--) {
        const ch = before[i];
        if (ch === ')') depth++;
        else if (ch === '(' && --depth === 0) {
          const head = before.slice(0, i).match(headRe);
          const arg = before.slice(i + 1, -1);
          return head && arg.trim() ? { head, arg, len: before.length - i + head[0].length } : null;
        }
      }
      return null;
    }

    function applyLabelShortcuts(inp) {
      if (!document.getElementById('toggle-autoreplace')?.checked) return;
      const caret = inp.selectionStart;
      if (caret == null || caret !== inp.selectionEnd) return;
      const before = inp.value.slice(0, caret);
      for (const rule of [...LABEL_ONLY_SHORTCUTS, ...PLAIN_SHORTCUTS]) {
        const m = before.match(rule.regex);
        if (!m) continue;
        const rep = rule.rep(m);
        if (rep == null) return;
        const start = caret - m[0].length;
        inp.value = inp.value.slice(0, start) + rep + inp.value.slice(caret);
        inp.setSelectionRange(start + rep.length, start + rep.length);
        showToast(`Auto-formatted: ${rule.label(m)}`);
        return;
      }
    }

    // Text boxes in a figure's settings panel are labels, except the equation box of a graph (it has its own syntax)
    document.addEventListener('input', (e) => {
      const inp = e.target;
      if (!inp || inp.tagName !== 'INPUT' || inp.type !== 'text' || !inp.closest('[data-fig-controls]')) return;
      if (/'expr'/.test(inp.getAttribute('oninput') || '')) return;
      if (e.inputType && !e.inputType.startsWith('insert')) return;
      applyLabelShortcuts(inp);
    }, true);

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

    // tri / angle + a name of 1–3 capital letters, each with an optional prime, then the key that ends it
    const NAMED_SHAPE_NAME = "((?:[A-Z](?:['′]{1,2})?){1,3})";
    const NAMED_SHAPE_END = new RegExp(`\\b([Aa]ngle|[Tt]ri)\\s?${NAMED_SHAPE_NAME}([\\s.,;:!?)\\]])$`);
    const NAMED_SHAPE_AT_END = new RegExp(`\\b([Aa]ngle|[Tt]ri)\\s?${NAMED_SHAPE_NAME}$`);
    function namedShapeText(m) {
      return (m[1].toLowerCase() === 'angle' ? '∠' : '△') + m[2].replace(/'/g, '′');
    }

    // Tab out of a fraction or exponent box right after "tri XYZ": convert it there, with no space (feedback 2026-12-18)
    function finishNamedShapeAtCaret() {
      if (!document.getElementById('toggle-autoreplace')?.checked) return false;
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount || !sel.getRangeAt(0).collapsed) return false;
      const range = sel.getRangeAt(0);
      const node = range.startContainer;
      if (node.nodeType !== Node.TEXT_NODE) return false;
      const before = node.textContent.slice(0, range.startOffset);
      const m = before.match(NAMED_SHAPE_AT_END);
      if (!m) return false;
      const named = namedShapeText(m);
      const start = range.startOffset - m[0].length;
      node.textContent = node.textContent.slice(0, start) + named + node.textContent.slice(range.startOffset);
      const r = document.createRange();
      r.setStart(node, start + named.length);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
      const root = node.parentElement && node.parentElement.closest('[data-prob-id]');
      if (root) syncProblemHTMLFromDOM(root);
      showToast(`Auto-formatted: ${named}`);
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

      // Chrome drops a plain space left at the end of the text when the next letter is typed ("x̄ = 12" became "x̄= 12"),
      // so a shortcut's trailing space is written as a non-breaking space, which Chrome keeps
      const keepSpace = (str, nbsp) => (str.endsWith(' ') ? str.slice(0, -1) + nbsp : str);

      const replaceTextWithHTML = (matchLength, htmlString, toastMsg) => {
        htmlString = keepSpace(htmlString, '&nbsp;');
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
        replacement = keepSpace(replacement, '\u00A0');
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

      // 1b. Vectors and nth derivatives: vec(v) → v⃗, f^(n) → f⁽ⁿ⁾
      const vecMatch = before.match(/\bvec\(([A-Za-z]{1,3})\)$/);
      if (vecMatch) {
        replaceTextWithHTML(vecMatch[0].length, createGeoHTML('vec', vecMatch[1]), `Formatted vector ${vecMatch[1]}`);
        return;
      }
      const nthDerivMatch = before.match(/([A-Za-z])\^\(([A-Za-z0-9+-]{1,3})\)$/);
      if (nthDerivMatch) {
        replaceTextWithHTML(nthDerivMatch[0].length, `${escapeXML(nthDerivMatch[1])}<sup class="math-edit-slot" contenteditable="true">(${escapeXML(nthDerivMatch[2])})</sup>&#8203;`, `Formatted ${nthDerivMatch[1]}^(${nthDerivMatch[2]})`);
        return;
      }

      // 2. Roots: sqrt(x), cbrt(x), 3rd root(x), 4th root(x), nth root(n, x)
      const nthMatch = before.match(/(?:nth\s*root)\(([^,]+),\s*([^)]+)\)$/i);
      if (nthMatch) {
        replaceTextWithHTML(nthMatch[0].length, createRootHTML(nthMatch[1].trim(), nthMatch[2].trim()), 'Formatted nth root');
        return;
      }
      const ordRootMatch = balancedCallAtEnd(before, /(\d+)(?:st|nd|rd|th)\s*root$/i);
      if (ordRootMatch) {
        replaceTextWithHTML(ordRootMatch.len, createRootHTML(ordRootMatch.head[1], ordRootMatch.arg.trim()), `Formatted ${ordRootMatch.head[1]}th root`);
        return;
      }
      const cbrtMatch = balancedCallAtEnd(before, /cbrt$/i);
      if (cbrtMatch) {
        replaceTextWithHTML(cbrtMatch.len, createRootHTML('3', cbrtMatch.arg.trim()), 'Formatted cube root');
        return;
      }
      const sqrtMatch = balancedCallAtEnd(before, /sqrt$/i);
      if (sqrtMatch) {
        replaceTextWithHTML(sqrtMatch.len, createRootHTML('', sqrtMatch.arg.trim()), 'Formatted square root');
        return;
      }

      // 3. Absolute Value & Logs: abs(x), log_2(x)
      const absMatch = balancedCallAtEnd(before, /abs$/i);
      if (absMatch) {
        replaceTextWithHTML(absMatch.len, createAbsHTML(absMatch.arg.trim()), 'Formatted absolute value');
        return;
      }
      const logMatch = balancedCallAtEnd(before, /log_([A-Za-z0-9]+)$/i);
      if (logMatch) {
        replaceTextWithHTML(logMatch.len, createLogHTML(logMatch.head[1], logMatch.arg), `Formatted log base ${logMatch.head[1]}`);
        return;
      }

      // 3b. Combinations and permutations (triggered by space): 5C2, 10P3, nCr, nPr, nCk → ₅C₂ and so on
      const countMatch = before.match(/(^|[^A-Za-z0-9_])([0-9]{1,3}|n)([CP])([0-9]{1,3}|r|k)\s$/);
      if (countMatch) {
        const len = countMatch[0].length - countMatch[1].length;
        replaceTextWithHTML(len, createCountHTML(countMatch[3], countMatch[2], countMatch[4]) + ' ', countMatch[3] === 'C' ? 'Formatted combinations' : 'Formatted permutations');
        return;
      }

      // 4. Calculus Limits, Integrals, Summations, Derivatives (triggered by space)
      const limMatch = before.match(/\blim\s+([A-Za-z])->([^\s]+)\s$/i);
      if (limMatch) {
        let target = limMatch[2].replace(/inf/i, '∞');
        // One-sided limits: lim x->2+ and lim x->2- put a small + or − after the number
        const side = target.length > 1 && /[+-]$/.test(target) ? target.slice(-1) : '';
        if (side) target = target.slice(0, -1) + (side === '+' ? '⁺' : '⁻');
        replaceTextWithHTML(limMatch[0].length, createLimitHTML(limMatch[1], target) + ' ', side ? `Formatted ${side === '+' ? 'right' : 'left'}-hand limit` : 'Formatted stacked limit');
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
      // Skip ordinary words and unit rates written with a slash (and/or, his/her, km/hr, w/o) but not algebra or
      // segment names: yv/4, YZ/14 and AB/BC are fractions (feedback 2026-12-18). A side counts as a word when it has
      // three lowercase letters in a row or is a common two-letter word or unit.
      const SLASH_WORDS = /^(?:or|of|in|is|on|to|at|an|as|by|it|he|we|us|no|so|up|my|me|do|go|if|be|am|km|hr|mi|cm|mm|ft|kg|lb|oz|yd|ml|gal|qt|pt|mph|sec|min|w|o)$/i;
      const wordy = (side) => /[a-z]{3,}/.test(side) || SLASH_WORDS.test(side);
      const looksLikeWords = simpleFracMatch && (wordy(simpleFracMatch[1]) || wordy(simpleFracMatch[2]));
      // Feedback 2026-12-18: (1/2) typed whole, then a space, stacks inside its parentheses: 44000(1/2) → 44000(½)
      const wrappedFracMatch = before.match(/(?:^|[^A-Za-z0-9.+\-/])\(([A-Za-z0-9.+-]+)\/([A-Za-z0-9.+-]+)\)\s$/);
      if (wrappedFracMatch && !wordy(wrappedFracMatch[1]) && !wordy(wrappedFracMatch[2])) {
        const fullPart = `(${wrappedFracMatch[1]}/${wrappedFracMatch[2]}) `;
        replaceTextWithHTML(fullPart.length, '(' + createFractionHTML(wrappedFracMatch[1], wrappedFracMatch[2]) + ') ', 'Formatted stacked fraction');
        return;
      }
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

      // 7. Piecewise and system-of-equations triggers
      if (/\bpiecewise\s$/i.test(before)) {
        replaceTextWithHTML(10, createPiecewiseHTML() + ' ', 'Inserted piecewise template');
        return;
      }
      // "system" alone is an everyday word ("solve the system"), so the typed trigger needs the count: system2, system3
      const systemMatch = before.match(/\bsystem([23])\s$/i);
      if (systemMatch) {
        const three = systemMatch[1] === '3';
        replaceTextWithHTML(systemMatch[0].length, createSystemHTML(three ? ['x + y + z = 6', '2x − y + z = 3', 'x + 2y − z = 2'] : ['2x + y = 7', 'x − y = 2']) + ' ', `Inserted system of ${three ? 3 : 2} equations`);
        return;
      }

      // 8a. "angle" and "tri" are everyday words, so only convert them when a capital-letter name follows: angle ABC → ∠ABC, tri DEF → △DEF.
      // Feedback 2026-12-18: names may carry primes (tri A'B'C' → △A′B′C′), and a period, comma, colon or closing bracket
      // after the name converts it too (the mark stays). Inside a fraction or exponent box no space is left behind.
      const namedMatch = before.match(NAMED_SHAPE_END);
      if (namedMatch) {
        const named = namedShapeText(namedMatch);
        const ender = namedMatch[3];
        const inSlot = !!(node.parentElement && node.parentElement.closest('.math-frac-num, .math-frac-den, .math-edit-slot'));
        const tail = /\s/.test(ender) ? (inSlot ? '' : ' ') : ender;
        replaceTextWithPlain(namedMatch[0].length, named + tail, `Auto-formatted: ${named}`);
        return;
      }

      // 8b. Word, Greek, statistics and operator replacements triggered by a trailing space (shared with figure labels)
      for (const rule of PLAIN_SHORTCUTS) {
        const m = before.match(rule.regex);
        if (m) {
          replaceTextWithPlain(m[0].length, rule.rep(m), `Auto-formatted: ${rule.label(m)}`);
          return;
        }
      }
    }

