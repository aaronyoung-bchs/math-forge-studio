    /*
     * GRID-IN ANSWERS (roadmap Step 11.2)
     * An open-response question can take a grid-in answer, read from the bubble sheet: the student writes up to 5
     * characters (digits, a decimal point, a fraction bar), plus a minus sign in its own first box, and fills the
     * bubble under each one. So, as on the digital SAT, a positive answer has 5 characters and a negative one 6. The question holds  gridIn: { answer: '2/3', also: ['-2/3'], tolerance: 0.01 }  (also and
     * tolerance are optional).
     *
     * How a student's answer is graded (printed on the sheet in short form, and used by the reader in Step 11.3):
     *   - any form of the same value is right: 1/2, .5, 0.5 and 2/4 are all one half;
     *   - the SAT rule for long decimals (Aaron, 2026-12-19): when the value's exact decimal doesn't fit in the 5 boxes
     *     (2/3, or 1/32 = .03125), a decimal that fills every box, cut off or rounded at its last place, is right too:
     *     .6666, .6667, 0.666 and 0.667 for 2/3, and -.6666 or -.6667 for -2/3. Shorter ones (.66, .67) are wrong.
     *     A leading zero is optional (0.125 = .125), but it takes a box;
     *   - with a tolerance, anything within it is right;
     *   - "Also accept" values are right too, for a question with more than one answer (x = 2 or x = -3).
     * Mixed numbers (1 1/2) can't be gridded, so students write 3/2 or 1.5.
     */
    const GRID_IN_COLUMNS = 5;   // character boxes, not counting the minus sign's own box
    const GRID_IN_MAX_TEXT = 16;   // longest value a teacher may type as the key

    function gcdInt(a, b) {
      a = Math.abs(a); b = Math.abs(b);
      while (b) [a, b] = [b, a % b];
      return a || 1;
    }

    // '-3/4', '.5', '12', '-0.25' → { num, den, places } in lowest terms (places = decimal places typed, or null).
    // Anything else → null. A typed '−' (the math minus sign) counts as '-'.
    function parseGridValue(text) {
      const s = String(text ?? '').trim().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '');
      if (!s || s.length > GRID_IN_MAX_TEXT) return null;
      let m = /^(-?)(\d+)\/(\d+)$/.exec(s);
      if (m) {
        const n = Number(m[2]), d = Number(m[3]);
        if (!d) return null;
        const g = gcdInt(n, d);
        return { num: (m[1] ? -1 : 1) * (n / g) || 0, den: d / g, places: null };
      }
      m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
      if (!m || (!m[2] && !m[3])) return null;
      const places = m[3] !== undefined ? m[3].length : null;
      const digits = (m[2] || '0') + (m[3] || '');
      const den0 = 10 ** (m[3] ? m[3].length : 0);
      const n0 = Number(digits);
      if (!Number.isSafeInteger(n0)) return null;
      const g = gcdInt(n0, den0);
      return { num: (m[1] ? -1 : 1) * (n0 / g) || 0, den: den0 / g, places };
    }

    // Does this value have an exact decimal (its denominator has no prime factors but 2 and 5)?
    function gridValueTerminates(v) {
      let d = v.den;
      while (d % 2 === 0) d /= 2;
      while (d % 5 === 0) d /= 5;
      return d === 1;
    }

    // A value as a number with a fixed count of places, cut off (truncate) or rounded half away from zero
    function gridValueAt(v, places, round) {
      const scale = 10 ** places;
      const x = Math.abs(v.num) * scale / v.den;
      const k = round ? Math.round(x + 1e-9) : Math.floor(x + 1e-9);
      return Math.sign(v.num) * k / scale;
    }

    // The value's exact decimal as a student would grid it (.125, -2.5), or null if it never ends
    function gridExactDecimal(v) {
      if (!gridValueTerminates(v)) return null;
      const str = String(Math.abs(v.num) / v.den);
      if (/e/.test(str)) return null;
      return (v.num < 0 ? '-' : '') + str.replace(/^0\./, '.');
    }

    // Does a decimal answer for this value have to be cut off or rounded (its exact decimal won't fit in the boxes)?
    function gridNeedsFill(v) {
      const exact = gridExactDecimal(v);
      return !exact || exact.replace(/^-/, '').length > GRID_IN_COLUMNS;
    }

    // The decimal that fills every box, cut off or rounded (2/3 → .6666 or .6667), or null if there's no room for one
    function gridFillForm(v, round) {
      const sign = v.num < 0 ? '-' : '';
      const whole = Math.floor(Math.abs(v.num) / v.den);
      const places = GRID_IN_COLUMNS - (whole ? String(whole).length : 0) - 1;
      if (places < 1) return null;
      return sign + Math.abs(gridValueAt(v, places, round)).toFixed(places).replace(/^0\./, '.');
    }

    // Is a student's gridded text right for this question's gridIn?
    function gridAnswerCorrect(studentText, gridIn) {
      const s = parseGridValue(studentText);
      if (!s || !gridIn) return false;
      const typed = String(studentText).trim().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '');
      const targets = [gridIn.answer, ...(Array.isArray(gridIn.also) ? gridIn.also : [])].map(parseGridValue).filter(Boolean);
      const sv = s.num / s.den;
      const tol = typeof gridIn.tolerance === 'number' && gridIn.tolerance > 0 ? gridIn.tolerance : 0;
      for (const t of targets) {
        if (s.num * t.den === t.num * s.den) return true;
        const tv = t.num / t.den;
        if (tol && Math.abs(sv - tv) <= tol + 1e-12) return true;
        if (s.places !== null && s.places >= 1 && typed.replace(/^-/, '').length === GRID_IN_COLUMNS && gridNeedsFill(t)) {
          if (Math.abs(sv - gridValueAt(t, s.places, false)) < 1e-9 || Math.abs(sv - gridValueAt(t, s.places, true)) < 1e-9) return true;
        }
      }
      return false;
    }

    // The shortest way a student could grid this value, or null if it takes more than 5 boxes
    function gridInShortestForm(v) {
      const forms = [];
      const sign = v.num < 0 ? '-' : '';
      const n = Math.abs(v.num);
      forms.push(v.den === 1 ? sign + n : sign + n + '/' + v.den);
      const exact = gridExactDecimal(v);
      if (exact) forms.push(exact);
      if (gridNeedsFill(v)) forms.push(gridFillForm(v, true) || '');
      const fits = forms.filter(f => f && f.replace(/^-/, '').length <= GRID_IN_COLUMNS).sort((a, b) => a.length - b.length);
      return fits.length ? fits[0] : null;
    }

    // Clean a question's gridIn as read from a file or typed: returns the cleaned object, or null to remove it
    function normalizeGridIn(g) {
      if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
      const out = {};
      for (const k of Object.keys(g)) if (!['answer', 'also', 'tolerance'].includes(k)) out[k] = g[k];   // newer details, kept
      out.answer = typeof g.answer === 'string' || typeof g.answer === 'number' ? String(g.answer).trim().slice(0, GRID_IN_MAX_TEXT) : '';
      if (Array.isArray(g.also)) {
        const also = g.also.filter(a => typeof a === 'string' || typeof a === 'number').map(a => String(a).trim().slice(0, GRID_IN_MAX_TEXT)).filter(Boolean).slice(0, 8);
        if (also.length) out.also = also;
      }
      if (g.tolerance !== undefined) {
        const t = Number(g.tolerance);
        if (Number.isFinite(t) && t > 0 && t <= 1000) out.tolerance = t;
      }
      return out;
    }

    // Problems with a question's grid-in key, for the Answer Key Check: [] when it's fine
    function gridInKeyProblems(gridIn) {
      const issues = [];
      const v = parseGridValue(gridIn && gridIn.answer);
      if (!gridIn || !String(gridIn.answer || '').trim()) issues.push('No answer entered');
      else if (!v) issues.push('"' + gridIn.answer + '" isn\'t a number, decimal or fraction');
      else if (!gridInShortestForm(v) && !(gridIn.tolerance > 0)) issues.push('Takes more than 5 boxes to grid; set a tolerance or change the question');
      for (const a of (gridIn && gridIn.also) || []) if (!parseGridValue(a)) issues.push('Also accept: "' + a + '" isn\'t a number');
      return issues;
    }

    // "Grid-in answer: 2/3 · also -2/3 · within ±0.01", for the answer key and reports
    function gridInKeyText(gridIn) {
      if (!gridIn) return '';
      const parts = ['Grid-in answer: ' + (String(gridIn.answer || '').trim() || '(none yet)')];
      if (Array.isArray(gridIn.also) && gridIn.also.length) parts.push('also ' + gridIn.also.join(', '));
      if (gridIn.tolerance > 0) parts.push('within ±' + gridIn.tolerance);
      return parts.join(' · ');
    }
