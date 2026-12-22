    /*
     * ANALYSIS (roadmap Step 11.4b): what the results say, for one period or all.
     *  - Scores: summary numbers, and the app's own histogram and boxplot figures (a boxplot per period).
     *  - Questions, in Form A order: percent correct, how many chose each answer (or wrote each wrong grid-in),
     *    and whether the top scorers got it right more often than the bottom scorers (discrimination).
     *    Every form is lined up with Form A: shuffled questions by question id, shuffled choices through the
     *    form's choice order, so "B on Form A" is the same answer on every form.
     *  - Learning targets and standards (Step 11.2c tags), each period, and each student by target.
     * Only sheets that were read count. Hand-graded questions count once their points are entered.
     */

    const ASSAY_MIN_FOR_DISCRIMINATION = 10;   // fewer students than this and the top/bottom groups mean little

    // Form A letter for a letter on another form: position i on that form shows Form A choice order[i]
    function assayLetterToA(form, probId, letter) {
      if (!form || form.letter === 'A' || !letter) return letter;
      const f = (typeof worksheetForms !== 'undefined' ? worksheetForms : []).find(x => x.letter === form.letter);
      const order = f && f.choiceOrders ? f.choiceOrders[probId] : null;
      if (!Array.isArray(order)) return letter;
      return String(letter).split('').map(c => {
        const i = c.charCodeAt(0) - 65;
        return order[i] === undefined ? c : String.fromCharCode(65 + order[i]);
      }).sort().join('');
    }

    // A changed form (not linked): its choices can't be lined up through a stored shuffle. They are matched to
    // Form A's by their text; a question whose choices (or grid-in key) differ from Form A's is "apart": it counts in
    // percent correct, but its answers aren't pooled with Form A's in "answers chosen".
    // Returns, per question id: null (same as Form A), { map: [Form A index for each own index] }, or 'apart'.
    const assayChangedFormCache = new Map();
    function assayChangedFormLineup(form) {
      if (!form || form.letter === 'A') return null;
      const f = (typeof worksheetForms !== 'undefined' ? worksheetForms : []).find(x => x.letter === form.letter);
      if (!f || f.linked) return null;
      const cacheKey = assayQuiz.testId + '|' + form.letter;
      if (assayChangedFormCache.has(cacheKey) && assayChangedFormCache.get(cacheKey).quiz === assayQuiz) return assayChangedFormCache.get(cacheKey).out;
      const plain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      const aById = new Map(assayQuiz.forms[0].list.map(p => [p.id, p]));
      const out = new Map();
      for (const p of form.list) {
        const q = aById.get(p.id);
        if (!q || isSection(p)) continue;
        if (p.qType === 'mc' && q.qType === 'mc') {
          const aText = q.mcChoices.map(plain);
          const map = p.mcChoices.map(c => aText.indexOf(plain(c)));
          const ok = map.length === aText.length && map.every(i => i >= 0) && new Set(map).size === map.length;
          out.set(p.id, !ok ? 'apart' : map.every((v, i) => v === i) ? null : { map });
        } else if (p.qType === 'matching' && q.qType === 'matching') {
          const same = p.matchPairs.length === q.matchPairs.length && p.matchPairs.every((x, i) => plain(x.left) === plain(q.matchPairs[i].left) && plain(x.right) === plain(q.matchPairs[i].right));
          out.set(p.id, same ? null : 'apart');
        } else if (p.gridIn || q.gridIn) {
          out.set(p.id, p.gridIn && q.gridIn && String(p.gridIn.answer).trim() === String(q.gridIn.answer).trim() ? null : 'apart');
        }
      }
      assayChangedFormCache.set(cacheKey, { quiz: assayQuiz, out });
      return out;
    }

    // One sheet, lined up with Form A: { pct, byQuestion: Map(probId → { earned, worth }), rows: Map(rowKey → { value, correct }) }
    function assaySheetAnalysis(sheet) {
      const g = assayGrade(sheet);
      const form = assayForm(sheet);
      if (!g || !form) return null;
      const formA = assayQuiz.forms[0];
      const inA = new Set(formA.list.map(p => p.id));
      const byId = new Map(form.list.map(p => [p.id, p]));
      const rows = new Map();
      const perQ = new Map();
      const lineup = assayChangedFormLineup(form);
      form.layout.rows.forEach((row, i) => {
        if (!inA.has(row.probId)) return;   // a question added on a changed form (not on Form A) can't be lined up
        const r = g.rows[i];
        const key = row.probId + (row.kind === 'match' ? ':' + row.item : '');
        const how = lineup ? lineup.get(row.probId) : null;
        let value = row.kind === 'grid' ? r.value : assayLetterToA(form, row.probId, r.value);
        if (how && how.map && value) value = String(value).split('').map(c => { const k = how.map[c.charCodeAt(0) - 65]; return k === undefined ? c : String.fromCharCode(65 + k); }).sort().join('');
        rows.set(key, { value, correct: r.correct, apart: how === 'apart' });
        const q = perQ.get(row.probId) || { right: 0, total: 0 };
        q.total++;
        if (r.correct) q.right++;
        perQ.set(row.probId, q);
      });
      const byQuestion = new Map();
      for (const [probId, q] of perQ) {
        const worth = problemPoints(byId.get(probId));
        byQuestion.set(probId, { earned: worth * q.right / q.total, worth });
      }
      for (const h of assaySheetHand(sheet)) {
        if (h.points === null) continue;   // not graded yet: left out, not counted as zero
        byQuestion.set(h.col, { earned: h.points, worth: h.worth });
      }
      return { sheet, pct: g.possible ? g.points / g.possible * 100 : 0, handLeft: g.handLeft.length, byQuestion, rows };
    }

    function assayMedian(nums) {
      const a = [...nums].sort((x, y) => x - y);
      if (!a.length) return 0;
      const m = Math.floor(a.length / 2);
      return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
    }

    const assayR1 = v => Math.round(v * 10) / 10;

    function assayPctCell(p, n) {
      if (p === null || !n) return '<td class="px-2 py-1 text-slate-400">—</td>';
      const color = p >= 80 ? 'bg-emerald-500' : p >= 60 ? 'bg-amber-400' : 'bg-rose-500';
      return `<td class="px-2 py-1 whitespace-nowrap"><span class="inline-block w-16 h-2 rounded bg-slate-100 align-middle mr-1.5 overflow-hidden"><span class="block h-2 ${color}" style="width:${Math.max(0, Math.min(100, p))}%"></span></span>${assayR1(p)}%</td>`;
    }

    function assayRenderAnalysis() {
      const box = document.getElementById('assay-view-analysis');
      const pf = assayPeriodFilter();
      const list = assaySheets.filter(s => s.result.status === 'read' && (pf === '*' || assayPeriod(s) === pf)).map(assaySheetAnalysis).filter(Boolean);
      if (!list.length) { box.innerHTML = '<p class="text-slate-500">No graded sheets yet.</p>'; return; }
      const handLeft = list.filter(a => a.handLeft).length;
      const copies = assaySheets.filter(s => s.result.status === 'read' && (pf === '*' || assayPeriod(s) === pf)).filter(s => { const f = assayForm(s); return f && f.list.some(p => !assayQuiz.forms[0].list.some(q => q.id === p.id) && !isSection(p)); }).length;
      const notes = [];
      if (handLeft) notes.push(`${handLeft} sheet${handLeft === 1 ? ' still has' : 's still have'} hand grading to do; ${handLeft === 1 ? 'its' : 'their'} score${handLeft === 1 ? ' is' : 's are'} counted without it.`);
      if (copies) notes.push(`${copies} sheet${copies === 1 ? ' is' : 's are'} on a form that is a separate copy, so some of ${copies === 1 ? 'its' : 'their'} questions can’t be lined up with Form A and are left out of the question table.`);
      box.innerHTML = assayShareCompareHTML(list) + (notes.length ? `<div class="rounded-lg bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 mb-3">${notes.map(assayEsc).join('<br>')}</div>` : '')
        + assayScoresHTML(list, pf)
        + assayQuestionsHTML(list)
        + assayCriteriaAnalysisHTML(list)
        + assayTargetsHTML(list)
        + (pf === '*' ? assayPeriodsHTML(list) : '')
        + assayStudentsHTML(list);
    }

    // ---------- Scores ----------
    function assayScoresHTML(list, pf) {
      const pcts = list.map(a => a.pct);
      const mean = pcts.reduce((s, v) => s + v, 0) / pcts.length;
      const sd = pcts.length > 1 ? Math.sqrt(pcts.reduce((s, v) => s + (v - mean) ** 2, 0) / (pcts.length - 1)) : 0;
      // Histogram: bins of 10 from 0; a 100% goes in the 90s bar (the last bar includes 100)
      const hist = getDefaultDiagramState('histogram');
      Object.assign(hist, { hgData: pcts.map(p => Math.min(assayR1(p), 99.9)).join(' '), hgBinWidth: '10', hgBinStart: '0', hgScale: 'freq', hgAxisTitle: 'Percent score' });
      // Boxplots: one per period (up to 3 on one axis), else one for everyone shown
      const periods = [...new Set(list.map(a => assayPeriod(a.sheet)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const box = getDefaultDiagramState('boxplot');
      const byPeriod = pf === '*' && periods.length > 1 && periods.length <= 3;
      box.bpPlots = (byPeriod ? periods : ['*']).map(p => ({
        name: byPeriod ? 'Period ' + p : '', mode: 'data', summary: { min: '', q1: '', med: '', q3: '', max: '' },
        data: list.filter(a => p === '*' || assayPeriod(a.sheet) === p).map(a => assayR1(a.pct)).join(' ')
      }));
      Object.assign(box, { bpOutliers: true, bpAxisMin: '0', bpAxisMax: '100', bpAxisStep: '10', bpAxisTitle: 'Percent score' });
      const stat = (label, v) => `<div class="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5"><div class="text-[11px] uppercase tracking-wider text-slate-500">${label}</div><div class="text-base font-bold">${v}</div></div>`;
      return `<h3 class="text-sm font-bold text-slate-900 mb-2">Scores${pf === '*' ? '' : ' · Period ' + assayEsc(pf)}</h3>
        <div class="flex flex-wrap gap-2 mb-3">${stat('Students', pcts.length)}${stat('Mean', assayR1(mean) + '%')}${stat('Median', assayR1(assayMedian(pcts)) + '%')}${stat('Std. dev.', assayR1(sd))}${stat('Low', assayR1(Math.min(...pcts)) + '%')}${stat('High', assayR1(Math.max(...pcts)) + '%')}</div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
          <div class="border border-slate-200 rounded-lg p-2"><p class="text-xs text-slate-500 mb-1">Histogram (bars of 10 points; 100% is in the last bar)</p><div class="assay-chart">${generateHistogramSVG(hist)}</div></div>
          <div class="border border-slate-200 rounded-lg p-2"><p class="text-xs text-slate-500 mb-1">Boxplot${byPeriod ? ' by period' : periods.length > 3 && pf === '*' ? ' (all periods; pick a period above to see one)' : ''}</p><div class="assay-chart">${generateBoxplotSVG(box)}</div></div>
        </div>`;
    }

    // ---------- Questions ----------
    function assayQuestionsHTML(list) {
      const formA = assayQuiz.forms[0];
      const n = list.length;
      // Top and bottom groups by score: 27% each (the usual size), at least one student
      const ranked = [...list].sort((a, b) => b.pct - a.pct);
      const k = Math.max(1, Math.round(n * 0.27));
      const upper = new Set(ranked.slice(0, k)), lower = new Set(ranked.slice(-k));
      const canD = n >= ASSAY_MIN_FOR_DISCRIMINATION;
      const rowsHTML = formA.layout.rows.map(row => {
        const p = formA.list.find(x => x.id === row.probId);
        const key = row.probId + (row.kind === 'match' ? ':' + row.item : '');
        const keyShown = assayRowKey(row, p).key;
        const got = list.map(a => ({ a, r: a.rows.get(key) })).filter(x => x.r);
        const right = got.filter(x => x.r.correct).length;
        const pct = got.length ? right / got.length * 100 : null;
        let D = null;
        if (canD) {
          const rate = set => { const g2 = got.filter(x => set.has(x.a)); return g2.length ? g2.filter(x => x.r.correct).length / g2.length : 0; };
          D = rate(upper) - rate(lower);
        }
        // What was chosen
        const counts = new Map();
        const apart = got.filter(x => x.r.apart).length;
        const pooled = got.length - apart;
        got.filter(x => !x.r.apart).forEach(x => { const v = x.r.value === null || x.r.value === undefined || x.r.value === '' ? '∅' : String(x.r.value); counts.set(v, (counts.get(v) || 0) + 1); });
        let choices;
        if (row.kind === 'grid') {
          const wrong = [...counts].filter(([v]) => v !== '∅' && !gridAnswerCorrect(v, p.gridIn || {})).sort((x, y) => y[1] - x[1]).slice(0, 3);
          choices = (wrong.length ? 'Wrong: ' + wrong.map(([v, c]) => { const w = gridWrongMatch(p, v); return `<span class="font-mono"${w && w.note ? ` title="${assayEsc(w.note)}"` : ''}>${assayEsc(v)}</span> (${c})${w && w.note ? '<span class="text-amber-700">*</span>' : ''}`; }).join(', ') : '<span class="text-slate-400">no wrong answers</span>');
        } else {
          const letters = row.letters.map(L => {
            const c = row.kind === 'selectall' ? [...counts].filter(([v]) => v.includes(L)).reduce((s, [, c2]) => s + c2, 0) : (counts.get(L) || 0);
            const isKey = String(keyShown).replace(/[,\s]/g, '').includes(L);
            return `<span class="inline-block min-w-[2.6rem] mr-1 px-1 rounded ${isKey ? 'bg-emerald-100 text-emerald-900 font-semibold' : c && pooled && c / pooled >= 0.25 ? 'bg-rose-100 text-rose-900 font-semibold' : ''}">${L}: ${c}</span>`;
          }).join('');
          choices = letters + (row.kind === 'selectall' ? '<span class="text-slate-400"> (each letter marked)</span>' : '');
        }
        const blank = counts.get('∅') || 0;
        // Notes for the teacher
        const notes = [];
        if (pct !== null && pct < 50) notes.push('reteach');
        // Step 11.2d: the teacher's own note on why a wrong answer is tempting, quoted when many chose it
        const letterNote = L => (p && p.qType === 'mc' ? choiceNote(p, L.charCodeAt(0) - 65) : '');
        const withNote = (text, note) => (note ? `${text}: “${note}”` : text);
        if (row.kind === 'mc') {
          const top = [...counts].filter(([v]) => v !== '∅' && v !== String(keyShown)).sort((x, y) => y[1] - x[1])[0];
          if (top && pooled && top[1] / pooled >= 0.25) notes.push(withNote(`many chose ${top[0]}`, letterNote(top[0])));
        } else if (row.kind === 'selectall') {
          const keyLetters = String(keyShown).replace(/[,\s]/g, '');
          row.letters.filter(L => !keyLetters.includes(L)).forEach(L => {
            const c = [...counts].filter(([v]) => v.includes(L)).reduce((s2, [, c2]) => s2 + c2, 0);
            if (pooled && c / pooled >= 0.25) notes.push(withNote(`many marked ${L}`, letterNote(L)));
          });
        } else if (row.kind === 'grid') {
          const top = [...counts].filter(([v]) => v !== '∅' && !gridAnswerCorrect(v, p.gridIn || {})).sort((x, y) => y[1] - x[1])[0];
          if (top && pooled && top[1] / pooled >= 0.25) { const w = gridWrongMatch(p, top[0]); notes.push(withNote(`many wrote ${top[0]}`, w && w.note)); }
        } else {   // matching: no notes yet
          const top = [...counts].filter(([v]) => v !== '∅' && v !== String(keyShown)).sort((x, y) => y[1] - x[1])[0];
          if (top && pooled && top[1] / pooled >= 0.25) notes.push(`many chose ${top[0]}`);
        }
        if (apart) notes.push(`${apart} on a changed form with its own ${row.kind === 'grid' ? 'answer' : 'choices'}: counted in Correct, not in the answers`);
        // (when nearly everyone got it right, the groups can't differ, so no warning)
        if (D !== null && D < 0.1 && pct !== null && pct < 90) notes.push('top scorers did no better: check the question and key');
        return [row.q, `<tr class="border-t border-slate-100 align-top">
          <td class="px-2 py-1 font-semibold">${assayEsc(row.label)}</td>
          <td class="px-2 py-1 font-mono">${assayEsc(keyShown)}</td>
          ${assayPctCell(pct, got.length)}
          <td class="px-2 py-1 text-xs">${choices}${blank ? ` <span class="text-slate-500">blank: ${blank}</span>` : ''}</td>
          <td class="px-2 py-1">${D === null ? '<span class="text-slate-400">—</span>' : assayR1(D * 100) / 100}</td>
          <td class="px-2 py-1 text-xs text-amber-800">${assayEsc(notes.join('; '))}</td>
        </tr>`];
      });
      const handHTML = assayQuiz.handCols.map(c => {
        const got = list.map(a => a.byQuestion.get(c.probId)).filter(Boolean);
        const pct = got.length ? got.reduce((s, x) => s + x.earned, 0) / got.reduce((s, x) => s + x.worth, 0) * 100 : null;
        return [c.sort, `<tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${assayEsc(c.label)}</td><td class="px-2 py-1 text-slate-500 text-xs">by hand${c.extra ? `<div class="text-[11px]">only on Form ${assayEsc(c.form)}</div>` : ''}</td>
          ${assayPctCell(pct, got.length)}<td class="px-2 py-1 text-xs text-slate-500">average ${got.length ? assayR1(got.reduce((s, x) => s + x.earned, 0) / got.length) : '—'} of ${c.worth} points (${got.length} graded)</td><td class="px-2 py-1"></td>
          <td class="px-2 py-1 text-xs text-amber-800">${pct !== null && pct < 50 ? 'reteach' : ''}</td></tr>`];
      });
      // bubble rows and hand-graded rows together, in question order (a sort that keeps matching items in order)
      const allRows = [...rowsHTML, ...handHTML].map((r, i) => [r[0], i, r[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(r => r[2]).join('');
      return `<h3 class="text-sm font-bold text-slate-900 mb-1">Questions <span class="font-normal text-slate-500">(numbered as on Form A; every form lined up with it)</span></h3>
        <p class="text-xs text-slate-500 mb-2">Green = the key. Red = a wrong answer chosen by a quarter of the class or more. <b>Discrimination</b> = how much more often the top 27% got it right than the bottom 27% (−1 to 1; under 0.1 is a warning sign)${canD ? '' : `, shown with ${ASSAY_MIN_FOR_DISCRIMINATION} or more students`}.</p>
        <div class="overflow-auto border border-slate-200 rounded-lg mb-5"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">#</th><th class="px-2 py-1.5">Key</th><th class="px-2 py-1.5">Correct</th><th class="px-2 py-1.5">Answers chosen</th><th class="px-2 py-1.5">Discrim.</th><th class="px-2 py-1.5">Notes</th>
        </tr></thead><tbody>${allRows}</tbody></table></div>`;
    }

    // ---------- Targets and standards ----------
    // Form A questions grouped by tag: [{ code, name, ids: [probId] }]
    function assayTagGroups(kind) {
      const groups = new Map();
      for (const p of assayQuiz.forms[0].list) {
        if (isSection(p)) continue;
        const codes = kind === 'standard' ? questionStandards(p) : questionTargets(p);
        for (const c of codes) {
          if (!groups.has(c)) groups.set(c, { code: c, name: kind === 'target' ? (targetInfo(c)?.name || '') : '', ids: [] });
          groups.get(c).ids.push(p.id);
        }
      }
      return [...groups.values()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    }

    // Percent of the points earned on a group's questions (for one sheet, or summed over many)
    function assayGroupPct(analyses, ids) {
      let earned = 0, worth = 0;
      for (const a of analyses) for (const id of ids) { const q = a.byQuestion.get(id); if (q) { earned += q.earned; worth += q.worth; } }
      return worth ? earned / worth * 100 : null;
    }

    function assayTargetsHTML(list) {
      const targets = assayTagGroups('target'), standards = assayTagGroups('standard');
      if (!targets.length && !standards.length) {
        return `<h3 class="text-sm font-bold text-slate-900 mb-1">Learning targets and standards</h3>
          <p class="text-slate-500 mb-5">No questions are tagged. Tag them in the builder (⋯ → Tag Questions) to see results by target here.</p>`;
      }
      const periods = [...new Set(list.map(a => assayPeriod(a.sheet)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const showPeriods = periods.length > 1 && periods.length <= 8;
      const table = (title, groups) => !groups.length ? '' : `<div class="overflow-auto border border-slate-200 rounded-lg mb-3"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">${title}</th><th class="px-2 py-1.5">Questions</th><th class="px-2 py-1.5">${showPeriods ? 'All' : 'Earned'}</th>${showPeriods ? periods.map(p => `<th class="px-2 py-1.5">Per. ${assayEsc(p)}</th>`).join('') : ''}
        </tr></thead><tbody>${groups.map(gr => {
          const nums = gr.ids.map(id => { const i = assayQuiz.forms[0].list.filter(p => !isSection(p)).findIndex(p => p.id === id); return i + 1; }).join(', ');
          return `<tr class="border-t border-slate-100"><td class="px-2 py-1"><b>${assayEsc(gr.code)}</b>${gr.name ? ` <span class="text-slate-500 text-xs">${assayEsc(gr.name)}</span>` : ''}</td>
            <td class="px-2 py-1 text-xs text-slate-600">${nums}</td>${assayPctCell(assayGroupPct(list, gr.ids), list.length)}
            ${showPeriods ? periods.map(p => { const sub = list.filter(a => assayPeriod(a.sheet) === p); return assayPctCell(assayGroupPct(sub, gr.ids), sub.length); }).join('') : ''}</tr>`;
        }).join('')}</tbody></table></div>`;
      return `<h3 class="text-sm font-bold text-slate-900 mb-1">Learning targets and standards</h3>
        <p class="text-xs text-slate-500 mb-2">Percent of the points earned on each target’s questions${showPeriods ? ', for everyone shown and for each period' : ''}.</p>
        ${table('Target', targets)}${table('Standard', standards)}<div class="mb-5"></div>`;
    }

    // ---------- Periods ----------
    function assayPeriodsHTML(list) {
      const periods = [...new Set(list.map(a => assayPeriod(a.sheet)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (periods.length < 2) return '';
      return `<h3 class="text-sm font-bold text-slate-900 mb-2">Periods</h3>
        <div class="overflow-auto border border-slate-200 rounded-lg mb-5"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">Period</th><th class="px-2 py-1.5">Students</th><th class="px-2 py-1.5">Mean</th><th class="px-2 py-1.5">Median</th><th class="px-2 py-1.5">Low</th><th class="px-2 py-1.5">High</th>
        </tr></thead><tbody>${periods.map(p => {
          const v = list.filter(a => assayPeriod(a.sheet) === p).map(a => a.pct);
          return `<tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${assayEsc(p)}</td><td class="px-2 py-1">${v.length}</td>
            ${assayPctCell(v.reduce((s, x) => s + x, 0) / v.length, v.length)}<td class="px-2 py-1">${assayR1(assayMedian(v))}%</td><td class="px-2 py-1">${assayR1(Math.min(...v))}%</td><td class="px-2 py-1">${assayR1(Math.max(...v))}%</td></tr>`;
        }).join('')}</tbody></table></div>`;
    }

    // ---------- Students by target ----------
    function assayStudentsHTML(list) {
      const targets = assayTagGroups('target').slice(0, 12);
      const rows = [...list].sort((a, b) => assayPeriod(a.sheet).localeCompare(assayPeriod(b.sheet), undefined, { numeric: true }) || String(a.sheet.studentId).localeCompare(String(b.sheet.studentId)));
      return `<h3 class="text-sm font-bold text-slate-900 mb-1">Students${targets.length ? ' by target' : ''}</h3>
        <p class="text-xs text-slate-500 mb-2">${targets.length ? 'Percent of the points each student earned on each target’s questions. ' : ''}Students are shown by the last ${BUBBLE_ID_DIGITS} digits of their ID.</p>
        <div class="overflow-auto max-h-[60vh] border border-slate-200 rounded-lg"><table class="w-full text-left text-sm"><thead class="bg-slate-50 sticky top-0"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">ID</th><th class="px-2 py-1.5">Period</th><th class="px-2 py-1.5">Score</th>${targets.map(t => `<th class="px-2 py-1.5" title="${assayEsc(t.name)}">${assayEsc(t.code)}</th>`).join('')}
        </tr></thead><tbody>${rows.map(a => `<tr class="border-t border-slate-100"><td class="px-2 py-1 font-mono">${assayEsc(a.sheet.studentId)}</td><td class="px-2 py-1">${assayEsc(assayPeriod(a.sheet))}</td>
          ${assayPctCell(a.pct, 1)}${targets.map(t => assayPctCell(assayGroupPct([a], t.ids), 1)).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
