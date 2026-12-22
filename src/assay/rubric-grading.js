    /*
     * RUBRIC GRADING (roadmap Step 11.6, part 2): hand-graded questions that have rubric criteria (made in the
     * builder: ⋯ → Rubrics) are graded with a checkbox per criterion, one question at a time.
     *  - One point per criterion, earned or not. Criteria are independent: nothing is checked or unchecked for you.
     *  - The .assay file keeps the checked criterion ids for each sheet (sheet.crit[Form A question id]); the
     *    question's points (sheet.hand) are the count, so scores, the CSV and the analysis read them as before.
     *  - A sheet is graded on a question once it has a list, even an empty one (0 points). Enter marks it graded.
     *  - Analysis: percent of students earning each criterion, and the class C / P / M split.
     */

    let assayHandQ = null;   // the rubric question shown in Hand grading (Form A question id), or null = the points grid

    // Form A criteria of a hand-graded column
    // (a column only on a changed form reads its criteria from that form)
    function assayColCriteria(col) {
      if (!assayQuiz) return [];
      for (const f of assayQuiz.forms) { const p = f.list.find(x => x.id === col); if (p) return rubricCriteria(p); }
      return [];
    }
    function assayColQuestion(col) {
      for (const f of assayQuiz.forms) { const p = f.list.find(x => x.id === col); if (p) return p; }
      return null;
    }

    // The hand-graded columns that have rubric criteria
    function assayRubricCols() {
      return assayQuiz ? assayQuiz.handCols.filter(c => assayColCriteria(c.probId).length) : [];
    }

    // A sheet's own criteria for a column, lined up with Form A's: [criterion or null] by Form A position.
    // A linked form keeps Form A's criterion ids; a separate copy is matched by id, else by position.
    function assaySheetCriteria(sheet, col) {
      const form = assayForm(sheet);
      const aCrit = assayColCriteria(col);
      if (!form) return aCrit.map(() => null);
      const own = form.hand.find(h => h.probId === col);
      const p = own && form.list.find(x => x.id === own.probId);
      const mine = p ? rubricCriteria(p) : [];
      return aCrit.map((c, i) => mine.find(m => m.id === c.id) || mine[i] || null);
    }

    // Checked criterion ids of a sheet on a column, or null if it isn't graded yet
    function assayCheckedIds(sheet, col) {
      const list = sheet.crit && sheet.crit[col];
      return Array.isArray(list) ? list : null;
    }

    // Points from the checked criteria (only ids that are still criteria of this sheet's question count)
    function assaySyncCritPoints(sheet, col) {
      const ids = assayCheckedIds(sheet, col);
      if (!sheet.hand) sheet.hand = {};
      if (ids === null) { delete sheet.hand[col]; return; }
      const live = new Set(assaySheetCriteria(sheet, col).filter(Boolean).map(c => c.id));
      sheet.hand[col] = ids.filter(id => live.has(id)).length;
    }

    // After opening a file: keep each rubric question's points in step with its checked criteria
    function assaySyncAllCritPoints() {
      for (const s of assaySheets) for (const c of assayRubricCols()) if (assayCheckedIds(s, c.probId) !== null) assaySyncCritPoints(s, c.probId);
    }

    // Change a sheet's checked criteria on a column. how: 'toggle' (with critId), 'graded' (mark graded as is), 'clear'
    function assaySetCrit(sheetId, col, how, critId) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      if (!s.crit) s.crit = {};
      const ids = assayCheckedIds(s, col);
      if (how === 'clear') {
        if (ids === null) return;
        delete s.crit[col];
      } else if (how === 'graded') {
        if (ids !== null) return;
        s.crit[col] = [];
      } else {
        const next = ids ? ids.slice() : [];
        const at = next.indexOf(critId);
        if (at >= 0) next.splice(at, 1); else next.push(critId);
        s.crit[col] = next;
      }
      assaySyncCritPoints(s, col);
      assayChanged();
    }

    // Redraw, keeping the keyboard on the same row
    function assayRedrawKeepRow(rowIndex) {
      assayRenderResults();
      if (rowIndex === null || rowIndex < 0) return;
      const rows = document.querySelectorAll('.assay-crit-row');
      const r = rows[Math.min(rowIndex, rows.length - 1)];
      if (r) r.focus();
    }

    function assayCritRowIndex(el) {
      const row = el && el.closest ? el.closest('.assay-crit-row') : null;
      return row ? [...document.querySelectorAll('.assay-crit-row')].indexOf(row) : -1;
    }

    function assayCritClick(sheetId, col, critId, el) {
      const i = assayCritRowIndex(el);
      assaySetCrit(sheetId, col, 'toggle', critId);
      assayRedrawKeepRow(i);
    }

    // Keys on a student's row: 1–9 toggle a criterion, Enter or ↓ = graded, next student; ↑ = back; Delete = not graded yet
    function assayCritKey(e, row) {
      const sheetId = Number(row.dataset.sheet), col = row.dataset.col;
      const i = assayCritRowIndex(row);
      if (/^[1-9]$/.test(e.key)) {
        const c = assaySheetCriteria(assaySheets.find(x => x.id === sheetId), col)[Number(e.key) - 1];
        e.preventDefault();
        if (!c) return;
        assaySetCrit(sheetId, col, 'toggle', c.id);
        assayRedrawKeepRow(i);
      } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (e.key === 'Enter') assaySetCrit(sheetId, col, 'graded');
        assayRedrawKeepRow(i + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        assayRedrawKeepRow(Math.max(0, i - 1));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        assaySetCrit(sheetId, col, 'clear');
        assayRedrawKeepRow(i);
      }
    }

    function assaySetHandQ(col) {
      assayHandQ = col || null;
      assayRenderResults();
      const first = document.querySelector('.assay-crit-row');
      if (first) first.focus();
    }

    // The question picker above Hand grading (shown only when some hand-graded question has a rubric)
    function assayHandPickerHTML() {
      const rub = assayRubricCols();
      if (!rub.length) return '';
      const plain = assayQuiz.handCols.length > rub.length;
      const btn = (col, label, on) => `<button type="button" onclick="assaySetHandQ(${col ? `'${assayEsc(col)}'` : 'null'})"
        class="px-2.5 py-1 rounded-md text-sm font-semibold cursor-pointer ${on ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}" ${on ? 'aria-current="true"' : ''}>${label}</button>`;
      return `<div class="flex flex-wrap items-center gap-1.5 mb-3"><span class="text-xs uppercase tracking-wider text-slate-500 mr-1">Grade</span>
        ${btn(null, plain ? 'Points grid' : 'All questions', !assayHandQ)}
        ${rub.map(c => btn(c.probId, `${assayEsc(c.name)} rubric`, assayHandQ === c.probId)).join('')}</div>`;
    }

    // Tag chip
    function assayTagChip(tag) {
      return `<span class="inline-block w-5 text-center text-[11px] font-bold rounded ${tag ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}" title="${tag ? RUBRIC_TAG_NAMES[tag] : 'No tag'}">${tag || '–'}</span>`;
    }

    // The criteria of the question being graded: key, tag, text, look-for, and the earn / don't-earn examples
    function assayCriteriaPanelHTML(col) {
      const p = assayColQuestion(col);
      const list = rubricCriteria(p);
      return `<div class="rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-2 mb-3 text-sm">${list.map((c, i) => {
        const part = criterionPartLabel(c);
        const look = criterionLookFor(p, c);
        const ex = (label, xs, cls) => xs && xs.length ? `<div class="text-xs ${cls} ml-8">${label}: ${xs.map(assayEsc).join(' · ')}</div>` : '';
        return `<div class="py-0.5"><div class="flex items-baseline gap-2">
            <kbd class="inline-block w-5 text-center text-[11px] font-mono rounded border border-slate-300 bg-white">${i < 9 ? i + 1 : ''}</kbd>
            ${assayTagChip(c.tag)}${part ? `<span class="text-slate-500">(${part})</span>` : ''}
            <span class="flex-1">${assayEsc(criterionText(c))}${c.target ? ` <span class="text-[11px] text-emerald-700">LT ${assayEsc(c.target)}</span>` : ''}</span>
            ${look ? `<span class="font-mono text-xs text-emerald-800 max-w-[40%] truncate" title="${assayEsc(look)}">${assayEsc(look)}</span>` : ''}
          </div>${ex('Earns', c.earns, 'text-emerald-800')}${ex('Doesn’t earn', c.misses, 'text-rose-800')}</div>`;
      }).join('')}</div>`;
    }

    // One rubric question, every student (in scan order): a checkbox per criterion
    function assayRenderHandRubric(box, col) {
      const pf = assayPeriodFilter();
      const c = assayQuiz.handCols.find(h => h.probId === col);
      const aCrit = assayColCriteria(col);
      // only the students whose form has this question (a question can be missing from a changed form, or only on one)
      const sheets = assaySheets.filter(s => s.result.status === 'read' && (pf === '*' || assayPeriod(s) === pf) && assaySheetHand(s).some(h => h.col === col));
      const head = aCrit.map((cr, i) => `<th class="px-1.5 py-1.5 text-center" title="${assayEsc(criterionText(cr))}">${i < 9 ? i + 1 : '·'}<div class="font-normal normal-case">${assayTagChip(cr.tag)}</div></th>`).join('');
      let left = 0;
      const body = sheets.map(s => {
        const mine = assaySheetCriteria(s, col);
        const ids = assayCheckedIds(s, col);
        if (ids === null) left++;
        const h = assaySheetHand(s).find(x => x.col === col);
        const cells = mine.map((cr, i) => !cr ? '<td class="px-1.5 py-1 text-center text-slate-300">—</td>'
          : `<td class="px-1.5 py-1 text-center"><input type="checkbox" tabindex="-1" ${ids && ids.includes(cr.id) ? 'checked' : ''}
              aria-label="Criterion ${i + 1}, student ${assayEsc(s.studentId)}" class="w-4 h-4 cursor-pointer accent-indigo-600"
              onclick="event.stopPropagation(); assayCritClick(${s.id}, '${assayEsc(col)}', '${assayEsc(cr.id)}', this)"></td>`).join('');
        return `<tr class="assay-crit-row border-t border-slate-100 ${ids === null ? 'bg-amber-50/60' : ''} focus:outline-none focus:bg-indigo-50" tabindex="0"
            data-sheet="${s.id}" data-col="${assayEsc(col)}" onkeydown="assayCritKey(event, this)">
          <td class="px-2 py-1">${assayEsc(assayPeriod(s))}</td>
          <td class="px-2 py-1 font-mono">${assayEsc(s.studentId)}</td>
          <td class="px-2 py-1">${assayEsc(s.result.form)}${h && !c.extra && h.n !== c.n ? `<div class="text-[10px] text-slate-400">Q${h.n}</div>` : ''}</td>
          ${cells}
          <td class="px-2 py-1 font-semibold">${ids === null ? '<span class="text-xs font-normal text-amber-800">not yet</span>' : `${h ? h.points : 0} / ${aCrit.length}`}</td>
        </tr>`;
      }).join('');
      box.innerHTML = assayHandPickerHTML() + assayCriteriaPanelHTML(col)
        + `<p class="text-slate-600 mb-2">${assayEsc(c.name)}: click a student’s row (or Tab to it), then press <b>1–${Math.min(9, aCrit.length)}</b> to check the criteria they earned and <b>Enter</b> to mark them graded and go to the next student. <b>↑ ↓</b> move without grading; <b>Delete</b> sets a row back to not graded. ${left ? `<b class="text-amber-800">${left} not graded yet.</b>` : '<span class="text-emerald-700 font-semibold">All graded.</span>'}</p>
        <div class="overflow-auto max-h-[65vh] border border-slate-200 rounded-lg">
        <table class="w-full text-left text-sm"><thead class="bg-slate-50 sticky top-0"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">Period</th><th class="px-2 py-1.5">ID</th><th class="px-2 py-1.5">Form</th>${head}<th class="px-2 py-1.5">Points</th>
        </tr></thead><tbody>${body || `<tr><td colspan="${aCrit.length + 4}" class="px-2 py-3 text-slate-500">No sheets read yet.</td></tr>`}</tbody></table></div>`;
    }

    // In the one-sheet view: checkboxes for a rubric question
    function assayDetailCritHTML(s, h) {
      const mine = assaySheetCriteria(s, h.col);
      const ids = assayCheckedIds(s, h.col);
      return `<div class="w-full rounded-md border border-slate-200 px-2 py-1"><div class="flex items-center gap-2"><b>Q${h.n}</b>
          <span class="${ids === null ? 'text-amber-800' : 'text-slate-600'}">${ids === null ? 'not graded yet' : `${h.points} of ${h.worth}`}</span>
          ${ids === null ? `<button type="button" onclick="assaySetCrit(${s.id}, '${assayEsc(h.col)}', 'graded'); assayRenderResults()" class="text-xs underline text-slate-600 cursor-pointer">mark graded</button>` : ''}</div>
        ${mine.map((cr, i) => !cr ? '' : `<label class="flex items-baseline gap-2 py-0.5 cursor-pointer"><input type="checkbox" ${ids && ids.includes(cr.id) ? 'checked' : ''} class="accent-indigo-600"
            onchange="assaySetCrit(${s.id}, '${assayEsc(h.col)}', 'toggle', '${assayEsc(cr.id)}'); assayRenderResults()">${assayTagChip(cr.tag)}<span>${assayEsc(criterionText(cr))}</span></label>`).join('')}</div>`;
    }

    // ---------- Analysis: criteria ----------
    function assayCriteriaAnalysisHTML(list) {
      const rub = assayRubricCols();
      if (!rub.length) return '';
      const tagEarned = { C: 0, P: 0, M: 0, '': 0 }, tagWorth = { C: 0, P: 0, M: 0, '': 0 };
      const rows = rub.map(c => {
        const p = assayColQuestion(c.probId);
        const graded = list.filter(a => assayCheckedIds(a.sheet, c.probId) !== null);
        return rubricCriteria(p).map((cr, i) => {
          let got = 0, n = 0;
          for (const a of graded) {
            const own = assaySheetCriteria(a.sheet, c.probId)[i];
            if (!own) continue;
            n++;
            if (assayCheckedIds(a.sheet, c.probId).includes(own.id)) got++;
          }
          tagEarned[cr.tag || ''] += got;
          tagWorth[cr.tag || ''] += n;
          const pct = n ? got / n * 100 : null;
          return `<tr class="border-t border-slate-100"><td class="px-2 py-1 font-semibold">${i === 0 ? assayEsc(c.label) : ''}</td><td class="px-2 py-1">${assayTagChip(cr.tag)}</td>
            <td class="px-2 py-1">${criterionPartLabel(cr) ? `<span class="text-slate-500">(${criterionPartLabel(cr)})</span> ` : ''}${assayEsc(criterionText(cr))}${cr.target ? ` <span class="text-[11px] text-emerald-700">LT ${assayEsc(cr.target)}</span>` : ''}</td>
            ${assayPctCell(pct, n)}<td class="px-2 py-1 text-xs text-slate-500">${got} of ${n}</td></tr>`;
        }).join('');
      }).join('');
      const split = ['C', 'P', 'M', ''].filter(t => tagWorth[t]).map(t => `<div class="rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5"><div class="text-[11px] uppercase tracking-wider text-slate-500">${t ? RUBRIC_TAG_NAMES[t] : 'No tag'}</div>
        <div class="text-base font-bold">${assayR1(tagEarned[t] / tagWorth[t] * 100)}%</div><div class="text-[11px] text-slate-500">${tagEarned[t]} of ${tagWorth[t]} points</div></div>`).join('');
      return `<h3 class="text-sm font-bold text-slate-900 mb-1">Rubric criteria <span class="font-normal text-slate-500">(questions graded with a rubric)</span></h3>
        <p class="text-xs text-slate-500 mb-2">Percent of the graded students who earned each criterion. The split below is for the class: each student has only a few points of each kind, so read it for the group, not one student.</p>
        ${split ? `<div class="flex flex-wrap gap-2 mb-2">${split}</div>` : ''}
        <div class="overflow-auto border border-slate-200 rounded-lg mb-5"><table class="w-full text-left text-sm"><thead class="bg-slate-50"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">#</th><th class="px-2 py-1.5">Tag</th><th class="px-2 py-1.5">Criterion</th><th class="px-2 py-1.5">Earned</th><th class="px-2 py-1.5">Students</th>
        </tr></thead><tbody>${rows}</tbody></table></div>`;
    }

    // Checked criteria from a file: { question id: [criterion id] }, junk dropped
    function assayCleanCrit(raw) {
      const out = {};
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      for (const [col, ids] of Object.entries(raw)) if (Array.isArray(ids)) out[col] = [...new Set(ids.filter(id => typeof id === 'string'))];
      return out;
    }
