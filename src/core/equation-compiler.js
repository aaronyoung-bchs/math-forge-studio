    /**
     * Universal deterministic equation & relation compiler.
     * Supports:
     *  - Explicit functions: f(x) = x + 2, y = sqrt(x - 3), y <= 2x - 1
     *  - Vertical/Horizontal/Implicit relations: x = 3, x = y^2 - 1, 2(x-2)^2 + (y-1)^2 = 4, x^2/4 - y^2/9 = 1
     *  - Inequalities: <, <=, >, >= (with dashed boundary for strict < / > and shaded region)
     */
    /*
     * Domain limits for an equation (Step 5.2). Accepts
     *   1 <= x < 4    -2 < x <= 1    x >= 0    x < 3    (≤ ≥ work too)
     *   [1, 4)   (-2, 1]   [0, inf)   (-∞, 3]          interval notation
     * Bounds can be numbers or simple expressions (-3, 1/2, pi/2, 2π).
     * Returns { lo, loIncl, hi, hiIncl } (missing sides are ±Infinity), { empty: true } for a blank box,
     * or null when it can't be read.
     */
    // A constant like "1", "-3/2", "pi/2" or "2π" as a number (NaN when it isn't one). Used by the midline box.
    function evalConstant(raw) {
      const t = String(raw || '').trim().replace(/−/g, '-').replace(/\s+/g, '');
      if (!t || /x|y/i.test(t.replace(/exp/gi, ''))) return NaN;
      const rel = compileMathRelation('y = ' + t);
      if (!rel || rel.mode !== 'explicitY') return NaN;
      try { const v = rel.fnY(0); return Number.isFinite(v) ? v : NaN; } catch (e) { return NaN; }
    }

    function parseDomain(raw) {
      let s = String(raw || '').trim();
      if (!s) return { empty: true };
      s = s.replace(/−/g, '-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/∞/g, 'inf').replace(/\s+/g, '');
      // Step 7.5: a t (parametric) or θ range reads the same way as an x domain
      s = s.replace(/theta|θ/gi, 'x').replace(/(^|[^a-z])t(?![a-z])/gi, '$1x');
      const val = (t) => {
        if (/^\+?inf(inity)?$/i.test(t)) return Infinity;
        if (/^-inf(inity)?$/i.test(t)) return -Infinity;
        const rel = compileMathRelation('y = ' + t);
        if (!rel || rel.mode !== 'explicitY' || /x/i.test(t.replace(/exp/gi, ''))) return NaN;
        try { return rel.fnY(0); } catch (e) { return NaN; }
      };
      const done = (lo, loIncl, hi, hiIncl) => {
        if (Number.isNaN(lo) || Number.isNaN(hi) || !(lo < hi)) return null;
        return { lo, loIncl: loIncl && Number.isFinite(lo), hi, hiIncl: hiIncl && Number.isFinite(hi) };
      };
      // Interval notation
      let m = s.match(/^([\[(])([^,]+),([^,]+)([\])])$/);
      if (m) return done(val(m[2]), m[1] === '[', val(m[3]), m[4] === ']');
      // a <op> x <op> b
      m = s.match(/^(.+?)(<=|<)x(<=|<)(.+)$/i);
      if (m) return done(val(m[1]), m[2] === '<=', val(m[4]), m[3] === '<=');
      // b >op x >op a  (written backwards)
      m = s.match(/^(.+?)(>=|>)x(>=|>)(.+)$/i);
      if (m) return done(val(m[4]), m[3] === '>=', val(m[1]), m[2] === '>=');
      // one side only
      m = s.match(/^x(<=|<|>=|>)(.+)$/i);
      if (m) {
        const v = val(m[2]);
        return m[1][0] === '<' ? done(-Infinity, false, v, m[1] === '<=') : done(v, m[1] === '>=', Infinity, false);
      }
      return null;
    }

    /*
     * Step 7.5: parametric curves. "x = 2cos(t), y = 2sin(t)", "x(t) = …; y(t) = …" or "(2cos t, 2sin t)".
     * Returns { fx, fy } (functions of t), or null when it isn't a parametric pair.
     */
    function compileParametric(rawInput) {
      let s = String(rawInput || '').trim();
      if (!s || !/(^|[^a-z])t(?![a-z])/i.test(s)) return null;
      // Split at the comma or semicolon that isn't inside parentheses
      const splitTop = (str) => {
        let depth = 0;
        for (let i = 0; i < str.length; i++) {
          const ch = str[i];
          if (ch === '(') depth++;
          else if (ch === ')') depth--;
          else if ((ch === ',' || ch === ';') && depth === 0) return [str.slice(0, i), str.slice(i + 1)];
        }
        return null;
      };
      let parts = splitTop(s);
      if (!parts && /^\(.*\)$/.test(s)) parts = splitTop(s.slice(1, -1));
      if (!parts) return null;
      let [a, b] = parts.map(p => p.trim());
      const ma = a.match(/^x\s*(\(\s*t\s*\))?\s*=\s*(.+)$/i), mb = b.match(/^y\s*(\(\s*t\s*\))?\s*=\s*(.+)$/i);
      if (ma && mb) { a = ma[2]; b = mb[2]; } else if (ma || mb || /=/.test(a + b)) return null;
      const one = (expr) => {
        if (/[xy]/i.test(expr.replace(/exp/gi, ''))) return null;
        const rel = compileMathRelation('y = ' + expr.replace(/(^|[^a-z])t(?![a-z])/gi, '$1x'));
        if (!rel || rel.mode !== 'explicitY') return null;
        return (t) => { try { return rel.fnY(t); } catch (e) { return NaN; } };
      };
      const fx = one(a), fy = one(b);
      return fx && fy ? { fx, fy } : null;
    }

    function compileMathRelation(rawInput) {
      if (!rawInput || typeof rawInput !== 'string') return null;
      let str = rawInput.trim();
      if (!str) return null;

      // Normalize unicode symbols
      str = str
        .replace(/−/g, '-')
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/≤/g, '<=')
        .replace(/≥/g, '>=')
        .replace(/π/g, 'pi')
        .replace(/√/g, 'sqrt');
      // Step 7.5: a bare one-term argument gets its parentheses: sin x → sin(x), 2cos t → 2cos(t), sqrt 2 → sqrt(2).
      // Anything longer (sin x^2, sin 2x + 1 is fine, sin x y) is left alone so it isn't guessed.
      str = str.replace(/(sqrt|sin|cos|tan|abs|log|exp|ln)\s*((?:\d+\.?\d*|\.\d+)?\s*(?:pi)?\s*[xyt]?)(?![a-z(\d.^])/gi,
        (m, f, arg) => (arg.trim() ? `${f}(${arg.trim()})` : m));

      // Detect comparison operator (=, <=, >=, <, >)
      let op = '=';
      let lhsRaw = '';
      let rhsRaw = '';
      const opMatch = str.match(/(<=|>=|<|>|=)/);
      if (opMatch) {
        op = opMatch[1];
        const splitIdx = opMatch.index;
        lhsRaw = str.slice(0, splitIdx).trim();
        rhsRaw = str.slice(splitIdx + op.length).trim();
      } else {
        // Bare expression like "x^2 - 3" treated as "y = x^2 - 3"
        lhsRaw = 'y';
        rhsRaw = str;
      }

      if (!lhsRaw || !rhsRaw) return null;

      // Treat f(x) or g(x) or h(x) on LHS as y
      if (/^[a-zA-Z]\s*\(\s*x\s*\)$/.test(lhsRaw)) {
        lhsRaw = 'y';
      }

      // Token-by-token translation to JavaScript. Only whitelisted tokens are ever emitted, so nothing else can run.
      // Handles implicit multiplication (2x, 3(x-1), 2πx, xy), leading negatives (-x^2), |x| bars,
      // log = base 10, ln = natural log.
      const FUNCS = { sqrt: 'Math.sqrt', sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', abs: 'Math.abs', log: 'Math.log10', exp: 'Math.exp', ln: 'Math.log' };
      const NAMES = ['sqrt', 'sin', 'cos', 'tan', 'abs', 'log', 'exp', 'ln', 'pi'];
      const toJS = (expr) => {
        const s = expr.replace(/\s+/g, '');
        const out = [];
        let prev = null; // 'val' | 'op' | 'open' | 'func' | 'pow'
        let absDepth = 0;
        const multiplyIfNeeded = () => { if (prev === 'val') out.push('*'); };
        let i = 0;
        while (i < s.length) {
          const ch = s[i];
          if (/[0-9.]/.test(ch)) {
            const num = (s.slice(i).match(/^\d*\.?\d+|^\d+\.?/) || [])[0];
            if (!num) return null;
            multiplyIfNeeded(); out.push(num); prev = 'val'; i += num.length; continue;
          }
          if (/[a-zA-Z]/.test(ch)) {
            const rest = s.slice(i).toLowerCase();
            const name = NAMES.find(n => rest.startsWith(n));
            if (name) {
              multiplyIfNeeded();
              if (name === 'pi') { out.push('Math.PI'); prev = 'val'; }
              else { out.push(FUNCS[name]); prev = 'func'; }
              i += name.length; continue;
            }
            const c = rest[0];
            if (c === 'x' || c === 'y') { multiplyIfNeeded(); out.push(c); prev = 'val'; i++; continue; }
            if (c === 'e') { multiplyIfNeeded(); out.push('Math.E'); prev = 'val'; i++; continue; }
            return null;
          }
          if (ch === '(') { if (prev !== 'func') multiplyIfNeeded(); out.push('('); prev = 'open'; i++; continue; }
          if (ch === ')') { out.push(')'); prev = 'val'; i++; continue; }
          if (ch === '|') {
            if (absDepth > 0 && prev === 'val') { out.push(')'); absDepth--; prev = 'val'; }
            else { multiplyIfNeeded(); out.push('Math.abs('); absDepth++; prev = 'open'; }
            i++; continue;
          }
          if (ch === '^') { out.push('**'); prev = 'pow'; i++; continue; }
          if (ch === '*' || ch === '/' || ch === '+') { out.push(ch); prev = 'op'; i++; continue; }
          if (ch === '-') {
            // Binary minus after a value; right after ^ JS allows a plain unary minus (2^-x);
            // anywhere else a leading minus becomes -1* so that -x^2 means -(x^2)
            if (prev === 'val' || prev === 'pow') out.push('-');
            else out.push('-1*');
            prev = 'op'; i++; continue;
          }
          return null;
        }
        if (absDepth !== 0 || out.length === 0) return null;
        return out.join(' ');
      };

      const lhs = toJS(lhsRaw);
      const rhs = toJS(rhsRaw);
      if (lhs === null || rhs === null) return null;

      // Fast-path explicit y = f(x) (when LHS is just "y" and RHS does not contain "y")
      const hasYOnRHS = /\by\b/i.test(rhs);
      if (/^y$/i.test(lhs.trim()) && !hasYOnRHS) {
        try {
          const fnY = new Function('x', `"use strict"; return (${rhs.replace(/X/g, 'x')});`);
          return { mode: 'explicitY', op, fnY };
        } catch (e) {
          return null;
        }
      }

      // General 2D Implicit Relation: F(x, y) = LHS - RHS = 0 (or <, <=, >, >=)
      try {
        const cleanL = lhs.replace(/X/g, 'x').replace(/Y/g, 'y');
        const cleanR = rhs.replace(/X/g, 'x').replace(/Y/g, 'y');
        const fnXY = new Function('x', 'y', `"use strict"; return (${cleanL}) - (${cleanR});`);
        // Quick sanity check
        fnXY(0, 0);
        return { mode: 'implicit', op, fnXY };
      } catch (e) {
        return null;
      }
    }

