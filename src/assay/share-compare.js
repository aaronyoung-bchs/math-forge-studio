    /*
     * SHARE AND COMPARE (roadmap Step 11.4c, asked by Aaron 2026-12-19): compare results with another teacher.
     *  - Share summary: a .assay-summary file with no student rows: no IDs, no one's score. Per question, per target
     *    and standard, and per period, just how many and what percent. A count of 1 to 4 is written "fewer than 5",
     *    and a period with fewer than 5 students shows no numbers, so no one can be picked out.
     *  - Compare: open a summary (or another .assay file, which is summarized the same way and not kept) beside your
     *    own results. The same quiz compares question by question; different quizzes compare by learning target.
     */

    const ASSAY_SUMMARY_FORMAT = 1;
    const ASSAY_SMALL = 5;      // counts under this (except 0) are hidden
    let assayCompare = null;    // { summary, name } when comparing
    let assayShareLabel = '';   // the name typed for the summary (kept while the view redraws)

    let assaySummaryRaw = false;   // true while summarizing your own results for the comparison (nothing hidden)
    const assaySmall = c => (!assaySummaryRaw && c > 0 && c < ASSAY_SMALL ? '<5' : c);
    const assaySmallText = c => (c === '<5' ? 'fewer than 5' : String(c));

    // The summary of the sheets in `list` (assaySheetAnalysis records), for the quiz now loaded
    function assaySummaryFrom(list, label, raw = false) {
      assaySummaryRaw = raw;
      try { return assaySummaryBuild(list, label); } finally { assaySummaryRaw = false; }
    }

    function assaySummaryBuild(list, label) {
      const formA = assayQuiz.forms[0];
      const nonSection = formA.list.filter(p => !isSection(p));
      const qNum = id => nonSection.findIndex(p => p.id === id) + 1;
      const pcts = list.map(a => a.pct);
      const mean = pcts.length ? pcts.reduce((s, v) => s + v, 0) / pcts.length : null;
      const sd = pcts.length > 1 ? Math.sqrt(pcts.reduce((s, v) => s + (v - mean) ** 2, 0) / (pcts.length - 1)) : null;
      const bins = Array.from({ length: 10 }, (_, i) => assaySmall(pcts.filter(p => Math.min(Math.floor(p / 10), 9) === i).length));
      const ranked = [...list].sort((a, b) => b.pct - a.pct);
      const k = Math.max(1, Math.round(list.length * 0.27));
      const upper = new Set(ranked.slice(0, k)), lower = new Set(ranked.slice(-k));
      const questions = formA.layout.rows.map(row => {
        const p = formA.list.find(x => x.id === row.probId);
        const key = row.probId + (row.kind === 'match' ? ':' + row.item : '');
        const got = list.map(a => ({ a, r: a.rows.get(key) })).filter(x => x.r);
        const right = got.filter(x => x.r.correct).length;
        const counts = {};
        let blank = 0;
        got.forEach(x => {
          if (x.r.apart) return;   // a changed form's own choices: in percent correct only
          const v = x.r.value;
          if (v === null || v === undefined || v === '') { blank++; return; }
          if (row.kind === 'selectall') String(v).split('').forEach(L => { counts[L] = (counts[L] || 0) + 1; });
          else counts[v] = (counts[v] || 0) + 1;
        });
        let D = null;
        if (got.length >= ASSAY_MIN_FOR_DISCRIMINATION) {
          const rate = set => { const g2 = got.filter(x => set.has(x.a)); return g2.length ? g2.filter(x => x.r.correct).length / g2.length : 0; };
          D = Math.round((rate(upper) - rate(lower)) * 100) / 100;
        }
        const keyShown = assayRowKey(row, p).key;
        const choices = row.kind === 'grid'
          ? Object.entries(counts).filter(([v]) => !gridAnswerCorrect(v, p.gridIn || {})).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([v, c]) => [v, assaySmall(c)])
          : row.letters.map(L => [L, assaySmall(counts[L] || 0)]);
        return { key, q: row.q, label: row.label, kind: row.kind, answerKey: keyShown, n: got.length, pct: got.length ? Math.round(right / got.length * 1000) / 10 : null, choices, blank: assaySmall(blank), D, targets: questionTargets(p) };
      });
      const hand = assayQuiz.handCols.filter(c => !c.extra).map(c => {   // a question only on one changed form isn't compared
        const got = list.map(a => a.byQuestion.get(c.probId)).filter(Boolean);
        const worth = got.reduce((s, x) => s + x.worth, 0);
        return { key: c.probId, q: c.n, label: String(c.n), kind: 'hand', worth: c.worth, n: got.length, pct: worth ? Math.round(got.reduce((s, x) => s + x.earned, 0) / worth * 1000) / 10 : null, targets: questionTargets(formA.list.find(p => p.id === c.probId)) };
      });
      const periods = [...new Set(list.map(a => assayPeriod(a.sheet)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const bigPeriods = periods.filter(p => assaySummaryRaw || list.filter(a => assayPeriod(a.sheet) === p).length >= ASSAY_SMALL);
      const tagRows = kind => assayTagGroups(kind).map(g => {
        const byPeriod = {};
        bigPeriods.forEach(p => { const v = assayGroupPct(list.filter(a => assayPeriod(a.sheet) === p), g.ids); byPeriod[p] = v === null ? null : Math.round(v * 10) / 10; });
        const v = assayGroupPct(list, g.ids);
        return { code: g.code, name: g.name, questions: g.ids.map(qNum), pct: v === null ? null : Math.round(v * 10) / 10, byPeriod };
      });
      return {
        app: 'Math Forge Studio Alpha', kind: 'assay-summary', format: ASSAY_SUMMARY_FORMAT, build: APP_BUILD, saved: new Date().toISOString(),
        note: 'A summary of quiz results: no student IDs or scores. Counts of 1 to 4 are written <5.',
        label: String(label || '').slice(0, 60),
        quiz: { title: assayQuiz.title, testId: assayQuiz.testId, checkA: formA.layout.check, questionCount: nonSection.length },
        students: assaySmall(list.length),
        scores: list.length >= ASSAY_SMALL || assaySummaryRaw ? { mean: Math.round(mean * 10) / 10, median: Math.round(assayMedian(pcts) * 10) / 10, sd: sd === null ? null : Math.round(sd * 10) / 10, bins } : null,
        periods: periods.map(p => {
          const v = list.filter(a => assayPeriod(a.sheet) === p).map(a => a.pct);
          return v.length >= ASSAY_SMALL || assaySummaryRaw ? { period: p, n: v.length, mean: Math.round(v.reduce((s, x) => s + x, 0) / v.length * 10) / 10, median: Math.round(assayMedian(v) * 10) / 10 } : { period: p, n: '<5' };
        }),
        questions: list.length >= ASSAY_SMALL || assaySummaryRaw ? [...questions, ...hand].sort((a, b) => a.q - b.q) : [],
        targets: list.length >= ASSAY_SMALL || assaySummaryRaw ? tagRows('target') : [],
        standards: list.length >= ASSAY_SMALL || assaySummaryRaw ? tagRows('standard') : []
      };
    }

    function assayAllAnalyses() {
      return assaySheets.filter(s => s.result.status === 'read').map(assaySheetAnalysis).filter(Boolean);
    }

    // ---------- Share ----------
    function assayShareSummary() {
      const list = assayAllAnalyses();
      if (list.length < ASSAY_SMALL) { showToast(`A summary needs at least ${ASSAY_SMALL} graded sheets, so no one can be picked out.`); return; }
      const input = document.getElementById('assay-share-label');
      if (input) assayShareLabel = input.value;
      const label = String(assayShareLabel || '').trim();
      const sum = assaySummaryFrom(list, label);
      const name = `${assaySlug(assayQuiz.title)}-summary${label ? '-' + assaySlug(label) : ''}.assay-summary`;
      assayDownload(name, JSON.stringify(sum, null, 1), 'application/json');
      showToast(`Saved ${name}: no student IDs or scores in it.`);
    }

    // ---------- Compare ----------
    // Summarize another .assay file without keeping it: load it into this page's state, summarize, put everything back
    function assaySummaryOfAssayFile(data, name) {
      const keep = { problems, worksheetForms, activeFormLetter, formAProblems, worksheetTest, worksheetTargetList, assayQuiz, assayScans, assaySheets };
      try {
        const quiz = assayQuizFrom(data.quiz.worksheet, name);
        if (!quiz) return null;
        assayQuiz = quiz;
        assayScans = (data.batches || []).map(b => ({ id: b.id, period: String(b.period || '?') }));
        assaySheets = data.sheets.map(s => ({ id: s.id, scanId: s.batch, studentId: s.studentId, checked: !!s.checked, hand: s.hand || {}, result: { ...s.result }, answers: Array.isArray(s.answers) ? s.answers : undefined }));
        const list = assayAllAnalyses();
        return list.length ? assaySummaryFrom(list, name.replace(/\.assay$/i, '')) : null;
      } finally {
        ({ problems, worksheetForms, activeFormLetter, formAProblems, worksheetTest, worksheetTargetList, assayQuiz, assayScans, assaySheets } = keep);
      }
    }

    function assayOpenCompareFile(evt) {
      assayReadJSONFile(evt, (data, name) => {
        let summary = null;
        if (data && data.kind === 'assay-summary') summary = data;
        else if (data && data.kind === 'assay' && data.quiz && Array.isArray(data.sheets)) summary = assaySummaryOfAssayFile(data, name);
        else { showToast('Choose a summary file (.assay-summary) or a results file (.assay).'); return; }
        if (!summary) { showToast('That file has no graded sheets to compare.'); return; }
        if (summary.format > ASSAY_SUMMARY_FORMAT) { showToast('That summary was saved by a newer version of the app.'); return; }
        assayCompare = { summary, name };
        assayRenderResults();
        document.getElementById('assay-compare')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    function assayCloseCompare() {
      assayCompare = null;
      assayRenderResults();
    }

    const assayPctText = v => (v === null || v === undefined ? '—' : v + '%');
    function assayDiffCell(a, b) {
      if (a === null || a === undefined || b === null || b === undefined) return '<td class="px-2 py-1 text-slate-400">—</td>';
      const d = Math.round((a - b) * 10) / 10;
      return `<td class="px-2 py-1 font-semibold ${d >= 10 ? 'text-emerald-700' : d <= -10 ? 'text-rose-700' : 'text-slate-600'}">${d > 0 ? '+' : ''}${d}</td>`;
    }

    // The share bar and, when comparing, the comparison (shown at the top of the Analysis view)
    function assayShareCompareHTML(listShown) {
      const bar = `<div class="flex flex-wrap items-center gap-2 mb-4 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2">
          <span class="font-semibold text-indigo-900">Share and compare</span>
          <label class="text-xs text-slate-600">Name on the summary <input id="assay-share-label" type="text" maxlength="60" placeholder="e.g. Young, A2" value="${assayEsc(assayShareLabel)}" oninput="assayShareLabel = this.value" class="ml-1 w-36 border border-slate-300 rounded px-2 py-0.5 text-sm"></label>
          <button type="button" onclick="assayShareSummary()" class="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer" title="Percents and counts only: no student IDs or scores">⬇ Share summary</button>
          <button type="button" onclick="document.getElementById('assay-compare-input').click()" class="px-2.5 py-1 rounded-md border border-indigo-300 bg-white hover:bg-indigo-100 text-indigo-900 text-xs font-semibold cursor-pointer">Compare with…</button>
          <input type="file" id="assay-compare-input" accept=".assay-summary,.assay,.json" class="hidden" onchange="assayOpenCompareFile(event)">
          <span class="text-xs text-slate-500 basis-full">The summary has no student IDs or scores, only percents and counts (1 to 4 is written “fewer than 5”), so it’s safe to send a colleague. Compare opens their summary, or another of your .assay files, beside these results.</span>
        </div>`;
      if (!assayCompare) return bar;
      const theirs = assayCompare.summary;
      const mine = assaySummaryFrom(listShown, 'Yours', true);
      const theirName = theirs.label || assayCompare.name.replace(/\.(assay-summary|assay)$/i, '');
      const same = theirs.quiz && theirs.quiz.testId === mine.quiz.testId && theirs.quiz.checkA === mine.quiz.checkA;
      const pf = assayPeriodFilter();
      const yoursName = 'Yours' + (pf === '*' ? '' : ` (Period ${pf})`);
      const head = `<div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 class="text-sm font-bold text-slate-900">Comparing with ${assayEsc(theirName)}</h3>
          <button type="button" onclick="assayCloseCompare()" class="text-xs text-slate-500 hover:text-rose-700 cursor-pointer">Close comparison</button></div>
        <p class="text-xs text-slate-600 mb-2">${same ? 'The same quiz: compared question by question and by target.' : `A different quiz${theirs.quiz && theirs.quiz.title ? ` (“${assayEsc(theirs.quiz.title)}”)` : ''}${theirs.quiz && theirs.quiz.testId === mine.quiz.testId ? ', or this one after an edit' : ''}: compared by learning target.`} Difference = yours minus theirs.</p>`;
      const sc = s => s.scores ? `${s.scores.mean}% mean · ${s.scores.median}% median` : 'fewer than 5 students';
      const overview = `<div class="overflow-auto border border-slate-200 rounded-lg mb-3"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5"></th><th class="px-2 py-1.5">Students</th><th class="px-2 py-1.5">Scores</th><th class="px-2 py-1.5">Periods</th></tr></thead><tbody>
          <tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${assayEsc(yoursName)}</td><td class="px-2 py-1">${assaySmallText(mine.students)}</td><td class="px-2 py-1">${sc(mine)}</td><td class="px-2 py-1 text-xs">${mine.periods.map(p => `${assayEsc(p.period)}: ${p.n === '<5' ? 'fewer than 5' : p.mean + '%'}`).join(' · ')}</td></tr>
          <tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${assayEsc(theirName)}</td><td class="px-2 py-1">${assaySmallText(theirs.students)}</td><td class="px-2 py-1">${sc(theirs)}</td><td class="px-2 py-1 text-xs">${(theirs.periods || []).map(p => `${assayEsc(p.period)}: ${p.n === '<5' ? 'fewer than 5' : p.mean + '%'}`).join(' · ')}</td></tr>
        </tbody></table></div>`;
      let questions = '';
      if (same && mine.questions.length && (theirs.questions || []).length) {
        const theirQ = new Map(theirs.questions.map(q => [q.key, q]));
        const topWrong = q => {
          if (!q || !q.choices || q.kind === 'hand') return '';
          const w = q.choices.filter(([v]) => q.kind === 'grid' || !String(q.answerKey).replace(/[,\s]/g, '').includes(v)).map(([v, c]) => [v, c, c === '<5' ? 2.5 : c]).sort((a, b) => b[2] - a[2])[0];
          return w && w[2] >= 2 ? `${w[0]} (${w[1]})` : '';
        };
        questions = `<div class="overflow-auto border border-slate-200 rounded-lg mb-3"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
            <th class="px-2 py-1.5">#</th><th class="px-2 py-1.5">Key</th><th class="px-2 py-1.5">Yours</th><th class="px-2 py-1.5">Theirs</th><th class="px-2 py-1.5">Diff.</th><th class="px-2 py-1.5">Your top wrong</th><th class="px-2 py-1.5">Their top wrong</th></tr></thead><tbody>
          ${mine.questions.map(q => { const t = theirQ.get(q.key); return `<tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${assayEsc(q.label)}</td>
            <td class="px-2 py-1 font-mono text-xs">${q.kind === 'hand' ? 'by hand' : assayEsc(q.answerKey)}</td>${assayPctCell(q.pct, q.n)}${assayPctCell(t ? t.pct : null, t ? t.n : 0)}${assayDiffCell(q.pct, t && t.pct)}
            <td class="px-2 py-1 text-xs font-mono">${assayEsc(topWrong(q))}</td><td class="px-2 py-1 text-xs font-mono">${assayEsc(topWrong(t))}</td></tr>`; }).join('')}
          </tbody></table></div>`;
      }
      const tagTable = (title, a, b) => {
        const codes = [...new Set([...a.map(x => x.code), ...b.map(x => x.code)])].sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
        if (!codes.length) return '';
        return `<div class="overflow-auto border border-slate-200 rounded-lg mb-3"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
            <th class="px-2 py-1.5">${title}</th><th class="px-2 py-1.5">Yours</th><th class="px-2 py-1.5">Theirs</th><th class="px-2 py-1.5">Diff.</th></tr></thead><tbody>
          ${codes.map(c => { const x = a.find(r => r.code === c), y = b.find(r => r.code === c); const name = (x && x.name) || (y && y.name) || '';
            return `<tr class="border-t border-slate-100"><td class="px-2 py-1"><b>${assayEsc(c)}</b>${name ? ` <span class="text-xs text-slate-500">${assayEsc(name)}</span>` : ''}</td>
              ${assayPctCell(x ? x.pct : null, x ? 1 : 0)}${assayPctCell(y ? y.pct : null, y ? 1 : 0)}${assayDiffCell(x && x.pct, y && y.pct)}</tr>`; }).join('')}
          </tbody></table></div>`;
      };
      const tags = tagTable('Target', mine.targets, theirs.targets || []) + tagTable('Standard', mine.standards, theirs.standards || []);
      const none = !questions && !tags ? `<p class="text-slate-500 mb-3">${same ? '' : 'Neither quiz has learning targets tagged, so there’s nothing to line up beyond the overall scores. '}${mine.students === '<5' || theirs.students === '<5' ? 'With fewer than 5 students, details aren’t shown.' : ''}</p>` : '';
      return bar + `<div id="assay-compare" class="rounded-lg border-2 border-indigo-200 p-3 mb-5">${head}${overview}${questions}${tags}${none}</div>`;
    }
