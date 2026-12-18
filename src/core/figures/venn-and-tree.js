    // ===== Venn and tree diagrams (Step 6.5) =====
    // Both follow the table's rule for blanks: a blank shows nothing on the student copy and its value in red in the key.

    const VT_FONT = 'font-family="STIX Two Text, Georgia, serif"';
    const VT_SHADE = 'fill="#64748b" fill-opacity="0.3"';

    // ---------- Venn diagram (2 sets in a sample-space box) ----------
    const VENN_REGIONS = ['onlyA', 'both', 'onlyB', 'neither'];
    // Shading choices → the regions they cover
    const VENN_SHADES = {
      none: [], A: ['onlyA', 'both'], B: ['both', 'onlyB'], and: ['both'], or: ['onlyA', 'both', 'onlyB'],
      onlyA: ['onlyA'], onlyB: ['onlyB'], notA: ['onlyB', 'neither'], notB: ['onlyA', 'neither'], neither: ['neither'],
      xor: ['onlyA', 'onlyB'], notBoth: ['onlyA', 'onlyB', 'neither']
    };
    function vennShadeOptions(a, b) {
      return [['none', 'None'], ['A', a], ['B', b], ['and', `${a} ∩ ${b}`], ['or', `${a} ∪ ${b}`], ['onlyA', `${a} only`], ['onlyB', `${b} only`],
        ['notA', `${a}′ (not ${a})`], ['notB', `${b}′ (not ${b})`], ['neither', `Neither: (${a} ∪ ${b})′`], ['xor', 'Exactly one'], ['notBoth', `Not both: (${a} ∩ ${b})′`]];
    }

    function generateVennSVG(d) {
      const W = 330, H = 212;
      const bx = 12, by = 12, bw = W - 24, bh = H - 24;
      const cy = 112, r = 64, c1 = 124, c2 = 206;
      const mx = (c1 + c2) / 2, hh = Math.sqrt(r * r - ((c2 - c1) / 2) ** 2);
      const T = `${mx},${(cy - hh).toFixed(2)}`, Bt = `${mx},${(cy + hh).toFixed(2)}`;
      const box = d.vnShowBox !== false;
      // Region outlines (SVG arcs; sweep 1 = clockwise on screen)
      const paths = {
        both: `M${T} A${r},${r} 0 0 1 ${Bt} A${r},${r} 0 0 1 ${T} Z`,
        onlyA: `M${T} A${r},${r} 0 1 0 ${Bt} A${r},${r} 0 0 1 ${T} Z`,
        onlyB: `M${T} A${r},${r} 0 1 1 ${Bt} A${r},${r} 0 0 0 ${T} Z`,
        neither: `M${bx},${by} H${bx + bw} V${by + bh} H${bx} Z M${T} A${r},${r} 0 1 0 ${Bt} A${r},${r} 0 1 0 ${T} Z`
      };
      let svg = '';
      const shade = VENN_SHADES[d.vnShade] || [];
      shade.forEach(reg => {
        if (reg === 'neither' && !box) return;
        svg += `<path d="${paths[reg]}" ${VT_SHADE} fill-rule="evenodd" stroke="none"/>`;
      });
      if (box) svg += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#0f172a" stroke-width="1.5"/>`;
      svg += `<circle cx="${c1}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="1.7"/>`;
      svg += `<circle cx="${c2}" cy="${cy}" r="${r}" fill="none" stroke="#0f172a" stroke-width="1.7"/>`;
      // Set names sit outside the circles, up and to the outer side
      const nameA = String(d.vnNameA ?? 'A'), nameB = String(d.vnNameB ?? 'B');
      const ny = cy - r * 0.78 - 4;
      svg += `<text x="${(c1 - r * 0.66).toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="end" ${VT_FONT} font-style="italic" font-size="15" fill="#0f172a">${escapeXML(nameA)}</text>`;
      svg += `<text x="${(c2 + r * 0.66).toFixed(1)}" y="${ny.toFixed(1)}" ${VT_FONT} font-style="italic" font-size="15" fill="#0f172a">${escapeXML(nameB)}</text>`;
      const uni = String(d.vnUniverse ?? 'S').trim();
      if (box && uni) svg += `<text x="${bx + 8}" y="${by + 18}" ${VT_FONT} font-style="italic" font-size="14" fill="#0f172a">${escapeXML(uni)}</text>`;
      // Region values
      const blanks = new Set(Array.isArray(d.vnBlanks) ? d.vnBlanks : []);
      const spots = { onlyA: [c1 - r * 0.42, cy], both: [mx, cy], onlyB: [c2 + r * 0.42, cy], neither: [bx + bw - 12, by + bh - 10, 'end'] };
      VENN_REGIONS.forEach(reg => {
        if (reg === 'neither' && !box) return;
        const val = String((d.vnValues && d.vnValues[reg]) ?? '').trim();
        if (!val) return;
        const isBlank = blanks.has(reg);
        if (isBlank && !showAnswerKey) return;
        const [x, y, anchor] = spots[reg];
        const fs = reg === 'both' && estimateTextWidth(val, 14) > 40 ? 11.5 : 14;
        svg += `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${anchor || 'middle'}" ${VT_FONT} font-size="${fs}" fill="${isBlank ? '#be123c' : '#0f172a'}">${escapeXML(val)}</text>`;
      });
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${svg}
        </svg>
      `;
    }

    // A number from "0.3", "30%", "3/10" or "1 1/2" (NaN if it isn't one); fractions are kept exact for products
    function parseProbValue(raw) {
      const s = String(raw ?? '').trim().replace(/−/g, '-');
      if (!s) return null;
      let m;
      if ((m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/))) return { num: +m[1], den: +m[2] };
      if ((m = s.match(/^(-?\d*\.?\d+)\s*%$/))) return { value: +m[1] / 100 };
      if (/^-?\d*\.?\d+$/.test(s)) return { value: +s };
      return null;
    }
    const probValue = (p) => (p ? (p.den ? p.num / p.den : p.value) : NaN);
    const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

    function vennSummaryLine(d) {
      const vals = VENN_REGIONS.map(r => parseProbValue(d.vnValues && d.vnValues[r]));
      if (vals.some(v => !v)) return '';
      const total = vals.reduce((s, v) => s + probValue(v), 0);
      const all = Number(total.toFixed(6));
      const looksLikeProb = vals.every(v => probValue(v) <= 1);
      return `All four regions add to <b>${statFmt(all)}</b>${looksLikeProb && Math.abs(all - 1) > 1e-6 ? ' <span class="text-amber-700">(probabilities should add to 1)</span>' : ''}`;
    }

    // ---------- Probability tree (2 or 3 stages, 2 or 3 branches each) ----------
    // Branches are keyed by their path from the start: '0', '1', '0.1', '1.0.2' …
    const TREE_LETTERS = ['A', 'B', 'C'];
    const SUBSCRIPTS = ['₁', '₂', '₃'];
    const TREE_DEFAULT_PROBS = { '0': '0.6', '1': '0.4', '0.0': '0.3', '0.1': '0.7', '1.0': '0.5', '1.1': '0.5' };

    function treeShape(d) {
      const stages = d.trStages === 3 || d.trStages === '3' ? 3 : 2;
      const k = [1, 2, 3].map(i => (String(d[`trBranches${i}`]) === '3' ? 3 : 2)).slice(0, stages);
      const leaves = k.reduce((p, n) => p * n, 1);
      return { stages, k, leaves };
    }
    function treeDefaultName(stage, idx, k) {
      const L = TREE_LETTERS[stage];
      return k === 2 ? (idx === 0 ? L : `${L}′`) : `${L}${SUBSCRIPTS[idx]}`;
    }
    function treeBranch(d, path) {
      const parts = path.split('.').map(Number);
      const stage = parts.length - 1, idx = parts[stage];
      const { k } = treeShape(d);
      const saved = (d.trEdges && d.trEdges[path]) || {};
      return {
        name: saved.name ?? treeDefaultName(stage, idx, k[stage]),
        // The sample probabilities fit only a 2-branch tree; a tree with a 3-way split starts blank
        prob: saved.prob ?? (k.slice(0, stage + 1).every(n => n === 2) ? (TREE_DEFAULT_PROBS[path] || '') : ''),
        blank: !!saved.blank
      };
    }
    // Every branch path, stage by stage, in top-to-bottom order
    function treePaths(d) {
      const { k } = treeShape(d);
      const out = [];
      let level = [''];
      k.forEach(n => {
        const next = [];
        level.forEach(p => { for (let i = 0; i < n; i++) next.push(p === '' ? String(i) : `${p}.${i}`); });
        out.push(next);
        level = next;
      });
      return out;   // out[stage] = paths in that stage
    }

    // The product along a leaf's path, exact when every factor is a fraction or a whole number
    function treeLeafProduct(d, leafPath) {
      const parts = leafPath.split('.');
      const factors = parts.map((_, i) => parseProbValue(treeBranch(d, parts.slice(0, i + 1).join('.')).prob));
      if (factors.some(f => !f)) return '';
      if (factors.every(f => f.den || Number.isInteger(f.value))) {
        let num = 1, den = 1;
        factors.forEach(f => { num *= f.den ? f.num : f.value; den *= f.den || 1; });
        const g = gcd(num, den) || 1;
        return den / g === 1 ? String(num / g) : `${num / g}/${den / g}`;
      }
      return statFmt(Number(factors.reduce((p, f) => p * probValue(f), 1).toFixed(4)));
    }

    function generateTreeSVG(d) {
      const { stages, leaves } = treeShape(d);
      if (leaves > 18) {
        return `<svg viewBox="0 0 300 70" width="300" height="70" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none"><rect width="300" height="70" fill="#ffffff"/><text x="150" y="38" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="#94a3b8" class="no-print">(too many branches: up to 18 outcomes fit on a page)</text></svg>`;
      }
      // Text and spacing shrink as the tree gets taller, so even 18 outcomes stay under about 380 px
      const fs = leaves <= 8 ? 13 : leaves <= 12 ? 12 : 11;
      const pfs = fs - 1.5;
      const rowH = leaves <= 4 ? 34 : leaves <= 8 ? 27 : leaves <= 12 ? 23 : 20;
      const P = treePaths(d);
      const nameW = P.map(level => Math.max(...level.map(p => estimateTextWidth(treeBranch(d, p).name, fs)), 6));
      const lineLen = stages === 3 ? 74 : 92;
      const top = 14;
      // x where each stage's branches start and end
      const xStart = [], xEnd = [];
      let x = 14;
      for (let s = 0; s < stages; s++) { xStart.push(x); xEnd.push(x + lineLen); x = x + lineLen + nameW[s] + 14; }
      // Leaves get evenly spaced rows; every other node sits at the middle of its children
      const y = {};
      P[stages - 1].forEach((p, i) => { y[p] = top + 8 + i * rowH; });
      for (let s = stages - 2; s >= 0; s--) {
        P[s].forEach(p => {
          const kids = P[s + 1].filter(c => c.slice(0, c.lastIndexOf('.')) === p);
          y[p] = (y[kids[0]] + y[kids[kids.length - 1]]) / 2;
        });
      }
      const rootY = (y[P[0][0]] + y[P[0][P[0].length - 1]]) / 2;
      const outcomes = d.trOutcomes !== false;
      const products = d.trProducts === 'always' || (d.trProducts === 'key' && showAnswerKey);
      let svg = '';
      for (let s = 0; s < stages; s++) {
        P[s].forEach(p => {
          const parent = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : null;
          const x1 = xStart[s], y1 = parent === null ? rootY : y[parent];
          const x2 = xEnd[s], y2 = y[p];
          const b = treeBranch(d, p);
          svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#0f172a" stroke-width="1.4"/>`;
          svg += `<text x="${(x2 + 5).toFixed(1)}" y="${(y2 + fs * 0.35).toFixed(1)}" ${VT_FONT} font-style="italic" font-size="${fs}" fill="#0f172a">${escapeXML(b.name)}</text>`;
          // Probability beside the middle of the branch: above a rising or flat branch, below a falling one
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
          let nx = dy / len, ny = -dx / len;                 // the perpendicular that points up
          if (dy > 0.5) { nx = -nx; ny = -ny; }              // falling branch: label below
          const off = 8 + pfs * 0.3;
          // In a 3-way split the branches start close together, so their labels sit further out
          const t = treeShape(d).k[s] === 3 ? 0.64 : 0.5;
          const lx = x1 + dx * t + nx * off, ly = y1 + dy * t + ny * off + pfs * 0.35;
          const prob = String(b.prob || '').trim();
          if (b.blank && !showAnswerKey) {
            // A short line to write on, so students see a value belongs there
            svg += `<line x1="${(lx - 14).toFixed(1)}" y1="${(ly + 1).toFixed(1)}" x2="${(lx + 14).toFixed(1)}" y2="${(ly + 1).toFixed(1)}" stroke="#475569" stroke-width="1"/>`;
          } else if (prob) {
            svg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" ${VT_FONT} font-size="${pfs}" fill="${b.blank ? '#be123c' : '#0f172a'}">${escapeXML(prob)}</text>`;
          }
        });
      }
      // Outcome column: the names along each path, and (if asked) the product of its probabilities
      let right = xEnd[stages - 1] + nameW[stages - 1] + 8;
      if (outcomes || products) {
        const ox = right + 14;
        let widest = 0;
        P[stages - 1].forEach(p => {
          const parts = p.split('.');
          const names = parts.map((_, i) => treeBranch(d, parts.slice(0, i + 1).join('.')).name);
          let t = outcomes ? names.join(', ') : '';
          const prod = products ? treeLeafProduct(d, p) : '';
          const yy = (y[p] + fs * 0.35).toFixed(1);
          svg += `<text x="${ox}" y="${yy}" ${VT_FONT} font-size="${pfs}" fill="#334155">${escapeXML(t)}${prod ? `<tspan dx="${t ? 9 : 0}" fill="${d.trProducts === 'key' ? '#be123c' : '#0f172a'}">${escapeXML(prod)}</tspan>` : ''}</text>`;
          widest = Math.max(widest, estimateTextWidth(t, pfs) + (prod ? estimateTextWidth(prod, pfs) + 14 : 0));
        });
        right = ox + widest;
      }
      svg += `<circle cx="${xStart[0]}" cy="${rootY.toFixed(1)}" r="2.4" fill="#0f172a"/>`;
      const W = Math.ceil(right + 14);
      const H = Math.ceil(top + 8 + (leaves - 1) * rowH + 18);
      return `
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto select-none">
          <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
          ${svg}
        </svg>
      `;
    }

    // Teacher-only check: branches leaving the same point should add to 1
    function treeSummaryLine(d) {
      const { leaves } = treeShape(d);
      if (leaves > 18) return '<span class="text-rose-600">Too many branches: use fewer so there are 18 outcomes or fewer.</span>';
      const P = treePaths(d);
      const groups = {};
      P.flat().forEach(p => { const parent = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : ''; (groups[parent] = groups[parent] || []).push(p); });
      const off = [];
      Object.entries(groups).forEach(([parent, kids]) => {
        const vals = kids.map(p => parseProbValue(treeBranch(d, p).prob));
        if (vals.some(v => !v)) return;
        const sum = Number(vals.reduce((s, v) => s + probValue(v), 0).toFixed(6));
        if (Math.abs(sum - 1) > 1e-6) {
          const from = parent === '' ? 'the start' : parent.split('.').map((_, i, a) => treeBranch(d, a.slice(0, i + 1).join('.')).name).join(', ');
          off.push(`from ${escapeXML(from)} they add to ${statFmt(sum)}`);
        }
      });
      const base = `${leaves} outcomes`;
      return off.length ? `${base} · <span class="text-amber-700">Branches should add to 1: ${off.join('; ')}</span>` : `${base} · every set of branches adds to 1`;
    }
