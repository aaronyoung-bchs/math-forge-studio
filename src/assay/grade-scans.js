    /*
     * GRADE SCANS (roadmap Steps 11.3 and 11.4a): Assay's first page.
     * The teacher picks the quiz (its .mathforge file, or the worksheet open in the builder), then adds scan files,
     * naming the class period for each batch. A later batch for the same period (absent students) adds on to it.
     * Each page is read by core/scan-reader.js, matched to its form by the sheet code, and graded against that form's
     * key. The teacher checks the sheets that need a look, enters points for hand-graded questions, and reads the
     * results table (CSV export for entering grades by hand).
     * Everything can be saved to one .assay file per quiz (Step 11.4a): the quiz, every batch, each sheet's reading,
     * the teacher's fixes and hand-graded points, and a small picture of each scan. It is student data: it stays on
     * this device (downloaded, never uploaded), and it is never put in the .mathforge file.
     */

    // This page shares the builder's core files, which can autosave a worksheet. Assay must never write over the
    // builder's saved worksheet, so these two (declared again here, so these win) do nothing on this page.
    function persistWorksheetToStorage() {}
    function saveWorksheetNow() {}

    const ASSAY_FORMAT = 2;   // 2 (Build 2026-12-21b): sheets keep checked rubric criteria (crit)
    let assayQuiz = null;    // { title, testId, source, worksheet, forms: [{ letter, list, layout, hand }], hasForms, teacherGraded, handCols }
    let assayScans = [];     // batches: [{ id, name, period, added, pages, read, failed, reading }]
    let assaySheets = [];    // [{ id, scanId, page, preview, previewScale, corners, map, result, studentId, answers, checked, hand }]
    let assayOpenSheet = null;
    let assayNextId = 1;
    let assayView = 'check';          // 'check' | 'hand' | 'results' | 'analysis'
    let assaySort = { key: 'period', dir: 1 };
    let assayDirty = false;           // changes not yet saved to a .assay file
    let assayFileName = '';

    function assayEsc(s) {
      return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function assayChanged() {
      assayDirty = true;
      assayRenderSaveBar();
    }

    function assaySlug(title) {
      return String(title || 'quiz').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'quiz';
    }

    // ---------- 1. The quiz ----------
    function assayUseBuilderWorksheet() {
      let parsed = null;
      try { parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { parsed = null; }
      if (!parsed) { showToast('No worksheet is open in the builder on this computer.'); return; }
      assaySetQuiz(parsed, 'the builder');
    }

    function assayReadJSONFile(evt, then) {
      const file = evt.target.files && evt.target.files[0];
      evt.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        let parsed = null;
        try { parsed = JSON.parse(e.target.result); } catch (err) { parsed = null; }
        then(parsed, file.name);
      };
      reader.readAsText(file);
    }

    function assayOpenQuizFile(evt) {
      assayReadJSONFile(evt, (parsed, name) => {
        if (!parsed || parsed.kind === 'assay') { showToast(parsed ? 'That’s a results file: use “Open a .assay file”.' : 'That file isn’t a worksheet file (.mathforge).'); return; }
        assaySetQuiz(parsed, name);
      });
    }

    // The questions graded by hand on one form: [{ n, probId, worth }] in printed order
    function assayHandQuestions(list, teacherGraded) {
      const wanted = new Set(teacherGraded);
      const out = [];
      let n = 0;
      for (const p of list) {
        if (isSection(p)) continue;
        n++;
        if (wanted.has(n)) out.push({ n, probId: p.id, worth: problemPoints(p) });
      }
      return out;
    }

    // Build the quiz from a worksheet (as saved). Returns null if it isn't one.
    function assayQuizFrom(parsed, source) {
      if (!parsed || !Array.isArray(parsed.problems)) return null;
      problems = normalizeProblems(parsed.problems);
      worksheetForms = normalizeForms(parsed.forms);
      activeFormLetter = 'A';
      formAProblems = null;
      worksheetTest = normalizeTestInfo(parsed.test);
      worksheetTargetList = normalizeTargetList(parsed.targetList);   // tags for the analysis (Step 11.4b)
      const title = (typeof parsed.title === 'string' && parsed.title.trim()) || 'Untitled Worksheet';
      // The test name printed in the sheet code: as the bubble sheet dialog and Print All Forms choose it
      const testId = (worksheetTest && worksheetTest.id) || title.slice(0, 64);
      const letters = worksheetForms.length ? ['A', ...worksheetForms.map(f => f.letter)] : [(worksheetTest && worksheetTest.version) || 'A'];
      const forms = letters.map(letter => {
        const list = worksheetForms.length ? formProblemsFor(letter) : problems;
        const layout = bubbleSheetLayout(list, { id: testId, version: letter });
        return { letter, list, layout, hand: assayHandQuestions(list, layout.teacherGraded) };
      });
      // What the .assay file keeps of the quiz: the worksheet itself, so the file opens on its own. The forms are
      // kept as built here, with their question and choice order, so a shuffled form reads the same way next time.
      // Hand-graded columns: Form A's questions, then any hand-graded question that is only on a changed form
      // (added there and not matched to Form A), as its own column. Matching is by question id only.
      const aIds = new Set(forms[0].list.map(p => p.id));
      const handCols = forms[0].hand.map(h => ({ ...h, name: 'Q' + h.n, label: String(h.n), sort: h.n }));
      forms.slice(1).forEach(f => f.hand.forEach(h => {
        if (aIds.has(h.probId) || handCols.some(c => c.probId === h.probId)) return;
        handCols.push({ ...h, form: f.letter, extra: true, name: `Form ${f.letter} Q${h.n}`, label: `${f.letter}·${h.n}`, sort: 1000 + handCols.length });
      }));
      const worksheet = { title, problems: parsed.problems, forms: JSON.parse(JSON.stringify(worksheetForms)), test: parsed.test || null, targetList: parsed.targetList || null };
      return { title, testId, source, worksheet, forms, hasForms: worksheetForms.length > 0, teacherGraded: forms[0].layout.teacherGraded, handCols };
    }

    function assaySetQuiz(parsed, source) {
      const quiz = assayQuizFrom(parsed, source);
      if (!quiz) { showToast('That file isn’t a worksheet file (.mathforge).'); return; }
      if (assaySheets.length) {
        // Same quiz with a fixed key (every sheet's form prints the same sheet code): keep the sheets, grade again
        const same = assaySheets.every(s => !s.result.form || quiz.forms.some(f => f.letter === s.result.form && s.result.code && f.layout.check === s.result.code.check));
        if (same) {
          assayQuiz = quiz;
          assayChanged();
          assayRenderAll();
          showToast('Answer key updated: every sheet was graded again.');
          return;
        }
        if (!confirm('This is a different quiz (or its questions changed). Switch quizzes? The sheets read so far will be cleared.')) return;
      }
      assayQuiz = quiz;
      assayScans = [];
      assaySheets = [];
      assayOpenSheet = null;
      assayFileName = '';
      assayDirty = false;
      assayRenderAll();
    }

    function assayRenderQuiz() {
      const box = document.getElementById('assay-quiz-summary');
      const add = document.getElementById('assay-add-scans');
      const hint = document.getElementById('assay-scan-hint');
      if (!assayQuiz) { box.innerHTML = ''; add.disabled = true; hint.textContent = 'Choose the quiz first.'; return; }
      const f = assayQuiz.forms[0];
      const rows = f.layout.rows.length;
      const formsText = assayQuiz.hasForms ? `Forms ${assayQuiz.forms.map(x => x.letter).join(', ')}` : 'One form';
      const problemsText = !rows
        ? '<p class="text-rose-700 font-semibold mt-1">Nothing on this worksheet is read from a bubble sheet (multiple choice, matching and grid-in questions are).</p>'
        : '';
      const hand = assayQuiz.handCols.length
        ? `<p class="text-slate-600 mt-1">Graded by you, not the scan: question${assayQuiz.handCols.length > 1 ? 's' : ''} ${assayEsc(assayQuiz.handCols.map(h => h.extra ? h.name : h.n).join(', '))}. Enter those points under <b>Hand grading</b>.</p>`
        : '';
      box.innerHTML = `<div class="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2">
        <p><b>${assayEsc(assayQuiz.title)}</b> <span class="text-slate-500">from ${assayEsc(assayQuiz.source)}</span></p>
        <p class="text-slate-600 mt-0.5">${formsText} · ${rows} answer${rows === 1 ? '' : 's'} on the bubble sheet · sheet name “${assayEsc(assayQuiz.testId)}”</p>
        ${problemsText}${hand}</div>`;
      assayUpdateAddButton();
      hint.textContent = rows ? 'PDF from the copier, or photos (JPEG/PNG).' : '';
    }

    // ---------- 2. The scans ----------
    function assayPeriodInput() {
      return String(document.getElementById('assay-period-input').value || '').trim().slice(0, 12);
    }

    function assayUpdateAddButton() {
      const add = document.getElementById('assay-add-scans');
      const note = document.getElementById('assay-period-note');
      const rows = assayQuiz ? assayQuiz.forms[0].layout.rows.length : 0;
      const period = assayPeriodInput();
      add.disabled = !assayQuiz || !rows || !period;
      const known = period && assayScans.some(s => s.period === period);
      const count = known ? assaySheets.filter(s => assayPeriod(s) === period).length : 0;
      note.innerHTML = !assayQuiz ? '' : !period
        ? 'Type the class period first.'
        : known ? `<span class="text-indigo-700 font-semibold">Adds on to Period ${assayEsc(period)} (${count} sheet${count === 1 ? '' : 's'} so far).</span>`
        : `A new batch for Period ${assayEsc(period)}.`;
      const list = document.getElementById('assay-period-list');
      list.innerHTML = assayPeriods().map(p => `<option value="${assayEsc(p)}"></option>`).join('');
    }

    function assayPeriods() {
      return [...new Set(assayScans.map(s => s.period))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    }

    function assayChooseScans() {
      if (!assayPeriodInput()) { showToast('Type the class period first.'); document.getElementById('assay-period-input').focus(); return; }
      document.getElementById('assay-scan-input').click();
    }

    async function assayAddScanFiles(evt) {
      const files = [...(evt.target.files || [])];
      evt.target.value = '';
      const period = assayPeriodInput();
      if (!assayQuiz || !files.length || !period) return;
      const addingOn = assayScans.some(s => s.period === period);
      for (const file of files) {
        const scan = { id: assayNextId++, name: file.name, period, added: new Date().toISOString(), pages: 0, read: 0, failed: 0, reading: true };
        assayScans.push(scan);
        assayRenderQueue();
        let pages;
        try { pages = await scanFilePages(file); } catch (e) { pages = [{ page: 1, error: 'This file couldn’t be opened.' }]; }
        scan.pages = pages.length;
        for (const pg of pages) {
          await new Promise(r => setTimeout(r, 0));   // let the page redraw between sheets
          const sheet = { id: assayNextId++, scanId: scan.id, page: pg.page, preview: pg.preview || null, previewScale: pg.previewScale || 1, checked: false, hand: {} };
          if (pg.error) {
            sheet.result = { status: 'unread', error: pg.error };
          } else {
            sheet.result = scanReadSheet(pg.img, assayQuiz.forms);
            sheet.corners = sheet.result.page && sheet.result.page.corners ? sheet.result.page.corners : null;
            sheet.map = sheet.result.page ? sheet.result.page.map : null;
            delete sheet.result.page;   // the map is rebuilt from the corners; the full-size page isn't kept (memory)
            pg.img = null;
          }
          if (sheet.result.status === 'read') {
            sheet.studentId = sheet.result.studentId;
            sheet.answers = sheet.result.answers.map(a => ({ ...a }));
            scan.read++;
          } else scan.failed++;
          assaySheets.push(sheet);
          assayRenderQueue();
        }
        scan.reading = false;
        assayChanged();
        assayRenderQueue();
        assayRenderResults();
      }
      assayUpdateAddButton();
      showToast(addingOn ? `Added on to Period ${period}.` : `Read Period ${period}.`);
    }

    function assaySetPeriod(scanId, value) {
      const scan = assayScans.find(s => s.id === scanId);
      if (!scan) return;
      const p = String(value || '').trim().slice(0, 12);
      if (!p) { showToast('Every batch needs a class period.'); assayRenderQueue(); return; }
      scan.period = p;
      assayChanged();
      assayRenderQueue();
      assayRenderResults();
    }

    function assayRemoveScan(scanId) {
      const scan = assayScans.find(s => s.id === scanId);
      if (!scan || scan.reading) return;
      if (!confirm(`Remove “${scan.name}” (Period ${scan.period}) and its ${scan.pages} sheet${scan.pages === 1 ? '' : 's'}? Fixes and hand-graded points on those sheets go too.`)) return;
      assayScans = assayScans.filter(s => s.id !== scanId);
      assaySheets = assaySheets.filter(s => s.scanId !== scanId);
      if (assayOpenSheet && !assaySheets.some(s => s.id === assayOpenSheet)) assayOpenSheet = null;
      assayChanged();
      assayRenderQueue();
      assayRenderResults();
    }

    function assayRenderQueue() {
      const box = document.getElementById('assay-queue');
      assayUpdateAddButton();
      if (!assayScans.length) { box.innerHTML = ''; return; }
      const sorted = [...assayScans].sort((a, b) => a.period.localeCompare(b.period, undefined, { numeric: true }) || a.id - b.id);
      let last = null;
      box.innerHTML = `<table class="w-full text-left text-sm"><thead><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="py-1 pr-2">Class period</th><th class="py-1 pr-2">File</th><th class="py-1 pr-2">Sheets</th><th></th></tr></thead><tbody>` +
        sorted.map(s => {
          const first = s.period !== last;
          last = s.period;
          return `<tr class="${first ? 'border-t border-slate-200' : ''}">
          <td class="py-1.5 pr-2"><input type="text" value="${assayEsc(s.period)}" maxlength="12" aria-label="Class period for ${assayEsc(s.name)}"
              class="w-20 border border-slate-300 rounded-md px-2 py-0.5 ${first ? '' : 'text-slate-400'}" onchange="assaySetPeriod(${s.id}, this.value)"></td>
          <td class="py-1.5 pr-2 font-medium">${assayEsc(s.name)}${first ? '' : ' <span class="text-xs text-indigo-700 font-semibold">added on</span>'}</td>
          <td class="py-1.5 pr-2">${s.reading ? `Reading… ${s.read + s.failed}${s.pages ? ' of ' + s.pages : ''}` : `${s.read} read${s.failed ? `, <span class="text-rose-700 font-semibold">${s.failed} not read</span>` : ''}`}</td>
          <td class="py-1.5 text-right">${s.reading ? '' : `<button type="button" onclick="assayRemoveScan(${s.id})" class="text-xs text-slate-500 hover:text-rose-700 cursor-pointer">Remove</button>`}</td>
        </tr>`;
        }).join('') + '</tbody></table>';
    }

    // ---------- 3. Grading ----------
    function assayForm(sheet) {
      return assayQuiz && sheet.result && sheet.result.form ? assayQuiz.forms.find(f => f.letter === sheet.result.form) : null;
    }

    // The key for one bubble row: { key (as shown), right(value) }
    function assayRowKey(row, p) {
      if (row.kind === 'mc') {
        const k = String.fromCharCode(65 + (p.mcCorrect || 0));
        return { key: k, right: v => v === k };
      }
      if (row.kind === 'selectall') {
        const k = (p.mcCorrectList || []).map(i => String.fromCharCode(65 + i)).join('');
        return { key: k ? k.split('').join(', ') : '—', right: v => !!k && v === k };
      }
      if (row.kind === 'match') {
        const k = String((p.matchPairs[row.item] || {}).answerLetter || '').trim().toUpperCase();
        return { key: k || '—', right: v => !!k && v === k };
      }
      const g = p.gridIn || {};
      return { key: String(g.answer || '').trim() || '—', right: v => !!v && gridAnswerCorrect(v, g) };
    }

    // The hand-graded questions of a sheet, lined up with the Form A columns:
    // [{ col (Form A question id), n (number on this form), worth, points (or null) }]
    function assaySheetHand(sheet) {
      const form = assayForm(sheet);
      if (!form || !assayQuiz) return [];
      return assayQuiz.handCols.map(c => {
        const own = form.hand.find(h => h.probId === c.probId);   // by question only: never by position
        if (!own) return null;
        const v = sheet.hand ? sheet.hand[c.probId] : undefined;
        return { col: c.probId, n: own.n, worth: own.worth, points: typeof v === 'number' ? v : null };
      }).filter(Boolean);
    }

    // Score one sheet: { points, possible, handLeft, rows: [{ label, kind, value, key, correct, doubt }] }
    function assayGrade(sheet) {
      const form = assayForm(sheet);
      if (!form || !sheet.answers) return null;
      const byId = new Map(form.list.map(p => [p.id, p]));
      const out = [];
      const perQuestion = new Map();   // probId → { right, total }
      form.layout.rows.forEach((row, i) => {
        const a = sheet.answers[i];
        const p = byId.get(row.probId);
        const k = assayRowKey(row, p);
        const correct = k.right(a.value);
        out.push({ label: row.label, kind: row.kind, letters: row.letters, value: a.value, key: k.key, correct, doubt: a.doubt });
        const q = perQuestion.get(row.probId) || { right: 0, total: 0 };
        q.total++;
        if (correct) q.right++;
        perQuestion.set(row.probId, q);
      });
      let points = 0, possible = 0, handLeft = [];
      for (const [probId, q] of perQuestion) {
        const worth = problemPoints(byId.get(probId));
        possible += worth;
        points += worth * q.right / q.total;   // a matching question: part credit for each item
      }
      for (const h of assaySheetHand(sheet)) {
        possible += h.worth;
        if (h.points === null) handLeft.push(h.n); else points += h.points;
      }
      return { points: Math.round(points * 100) / 100, possible, handLeft, rows: out };
    }

    function assayPeriod(sheet) {
      const scan = assayScans.find(s => s.id === sheet.scanId);
      return scan ? scan.period : '';
    }

    // Why a sheet needs the teacher's eye (empty list = none). Hand grading still to do is counted separately.
    function assayIssues(sheet, idCounts) {
      const r = sheet.result;
      if (r.status !== 'read') return [r.error];
      if (sheet.checked) return [];
      const out = [];
      if (!/^\d+$/.test(sheet.studentId || '')) out.push('Student ID not read');
      else if (r.idDoubt && sheet.studentId === r.studentId) out.push('Student ID unclear');
      if (idCounts && idCounts.get(assayIdKey(sheet)) > 1) out.push('Same ID as another sheet in this period');
      const doubts = sheet.answers.filter(a => a.doubt).length;
      if (doubts) out.push(`${doubts} answer${doubts === 1 ? '' : 's'} unclear`);
      return out;
    }

    // Two sheets clash when they share an ID in one period (an absent student's batch re-scanning someone, say)
    function assayIdKey(sheet) {
      return assayPeriod(sheet) + '|' + sheet.studentId;
    }

    function assayIdCounts() {
      const counts = new Map();
      for (const s of assaySheets) if (s.result.status === 'read' && /^\d+$/.test(s.studentId || '')) counts.set(assayIdKey(s), (counts.get(assayIdKey(s)) || 0) + 1);
      return counts;
    }

    function assaySetView(view) {
      assayView = view;
      assayRenderResults();
    }

    function assayRenderAll() {
      assayRenderQuiz();
      assayRenderQueue();
      assayRenderResults();
      assayRenderSaveBar();
    }

    function assayRenderResults() {
      const section = document.getElementById('assay-results-section');
      if (!assaySheets.length) { section.classList.add('hidden'); return; }
      section.classList.remove('hidden');
      if (assayView === 'hand' && !(assayQuiz && assayQuiz.handCols.length)) assayView = 'check';
      const periods = [...new Set(assaySheets.map(assayPeriod))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const pf = document.getElementById('assay-period-filter');
      const keep = pf.value;
      pf.innerHTML = '<option value="*">all</option>' + periods.map(p => `<option value="${assayEsc(p)}">${assayEsc(p)}</option>`).join('');
      pf.value = [...pf.options].some(o => o.value === keep) ? keep : '*';
      const idCounts = assayIdCounts();
      let look = 0, read = 0, sum = 0, handLeft = 0;
      for (const s of assaySheets) {
        if (assayIssues(s, idCounts).length) look++;
        const g = assayGrade(s);
        if (g) { read++; sum += g.possible ? g.points / g.possible : 0; if (g.handLeft.length) handLeft++; }
      }
      const avg = read ? Math.round(sum / read * 1000) / 10 : 0;
      document.getElementById('assay-results-summary').innerHTML = `<p class="text-slate-700">
        <b>${assaySheets.length}</b> sheet${assaySheets.length === 1 ? '' : 's'} · <b>${read}</b> graded${read ? ` (average ${avg}%)` : ''} ·
        ${look ? `<b class="text-amber-800">${look} need${look === 1 ? 's' : ''} a look</b>` : '<span class="text-emerald-700 font-semibold">none need a look</span>'}
        ${assayQuiz && assayQuiz.handCols.length ? ` · ${handLeft ? `<b class="text-amber-800">${handLeft} still to hand-grade</b>` : '<span class="text-emerald-700 font-semibold">hand grading done</span>'}` : ''}</p>`;
      // view tabs
      const tabs = [['check', 'Check sheets'], ...(assayQuiz && assayQuiz.handCols.length ? [['hand', 'Hand grading']] : []), ['results', 'Results'], ['analysis', 'Analysis']];
      document.getElementById('assay-view-tabs').innerHTML = tabs.map(([k, label]) =>
        `<button type="button" onclick="assaySetView('${k}')" class="px-3 py-1 rounded-md font-semibold cursor-pointer ${assayView === k ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}" ${assayView === k ? 'aria-current="true"' : ''}>${label}</button>`).join('');
      document.getElementById('assay-look-filter').classList.toggle('hidden', assayView !== 'check');
      document.getElementById('assay-csv-btn').classList.toggle('hidden', assayView !== 'results');
      document.getElementById('assay-view-check').classList.toggle('hidden', assayView !== 'check');
      document.getElementById('assay-view-hand').classList.toggle('hidden', assayView !== 'hand');
      document.getElementById('assay-view-results').classList.toggle('hidden', assayView !== 'results');
      document.getElementById('assay-view-analysis').classList.toggle('hidden', assayView !== 'analysis');
      if (assayView === 'check') assayRenderCheck(idCounts);
      else if (assayView === 'hand') assayRenderHand();
      else if (assayView === 'analysis') assayRenderAnalysis();
      else assayRenderTable();
    }

    function assayPeriodFilter() {
      return document.getElementById('assay-period-filter').value || '*';
    }

    function assayRenderCheck(idCounts) {
      const onlyLook = document.getElementById('assay-filter').value === 'look';
      const pf = assayPeriodFilter();
      const rows = [];
      for (const s of assaySheets) {
        const issues = assayIssues(s, idCounts);
        if (pf !== '*' && assayPeriod(s) !== pf) continue;
        if (onlyLook && !issues.length) continue;
        const g = assayGrade(s);
        const scan = assayScans.find(x => x.id === s.scanId);
        rows.push(`<tr class="assay-sheet-row border-t border-slate-100 ${assayOpenSheet === s.id ? 'is-open' : ''}" onclick="assayShowSheet(${s.id})"
            title="${assayEsc(scan ? scan.name : '')}, page ${s.page}">
          <td class="px-2 py-1.5">${assayEsc(assayPeriod(s))}</td>
          <td class="px-2 py-1.5 font-mono">${s.result.status === 'read' ? assayEsc(s.studentId) : '<span class="text-slate-400">—</span>'}</td>
          <td class="px-2 py-1.5">${s.result.form ? assayEsc(s.result.form) : '—'}</td>
          <td class="px-2 py-1.5 font-semibold">${g ? `${g.points} / ${g.possible}${g.handLeft.length ? ' <span class="text-xs font-normal text-amber-800">+ hand</span>' : ''}` : '—'}</td>
          <td class="px-2 py-1.5 ${issues.length ? 'text-amber-800' : 'text-emerald-700'}">${issues.length ? assayEsc(issues.join('; ')) : '✓'}</td>
        </tr>`);
      }
      document.getElementById('assay-results-body').innerHTML = rows.join('') ||
        `<tr><td colspan="5" class="px-2 py-3 text-slate-500">${onlyLook ? 'No sheets need a look.' : 'No sheets.'}</td></tr>`;
      if (assayOpenSheet) assayRenderDetail();
    }

    // ---------- Hand grading: one row per sheet, in scan order (the order of the paper stack) ----------
    function assayRenderHand() {
      const box = document.getElementById('assay-view-hand');
      if (assayHandQ && assayRubricCols().some(c => c.probId === assayHandQ)) { assayRenderHandRubric(box, assayHandQ); return; }
      assayHandQ = null;
      const pf = assayPeriodFilter();
      const cols = assayQuiz.handCols;
      const rubricCols = new Set(assayRubricCols().map(c => c.probId));
      const sheets = assaySheets.filter(s => s.result.status === 'read' && (pf === '*' || assayPeriod(s) === pf));
      const head = cols.map(c => `<th class="px-2 py-1.5 text-center">${assayEsc(c.name)}<div class="font-normal normal-case tracking-normal">of ${c.worth}</div></th>`).join('');
      const body = sheets.map(s => {
        const hand = assaySheetHand(s);
        const g = assayGrade(s);
        const cells = cols.map((c, k) => {
          const h = hand.find(x => x.col === c.probId);
          if (!h) return '<td class="px-2 py-1 text-center text-slate-400">—</td>';
          if (rubricCols.has(c.probId)) return `<td class="px-2 py-1 text-center"><button type="button" onclick="assaySetHandQ('${assayEsc(c.probId)}')" title="Grade ${assayEsc(c.name)} with its rubric"
              class="text-xs px-2 py-0.5 rounded border cursor-pointer ${h.points === null ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-300 text-slate-700'}">${h.points === null ? 'rubric' : h.points}</button></td>`;
          return `<td class="px-2 py-1 text-center"><input type="number" min="0" max="${h.worth}" step="0.5" value="${h.points ?? ''}"
              data-hand-col="${k}" aria-label="Points for question ${h.n}, student ${assayEsc(s.studentId)}"
              class="assay-hand-input w-16 border ${h.points === null ? 'border-amber-300 bg-amber-50' : 'border-slate-300'} rounded px-1.5 py-0.5 text-center"
              onchange="assaySetHand(${s.id}, '${assayEsc(c.probId)}', this.value, ${h.worth})" onkeydown="assayHandKey(event, this)">${s.result.form !== 'A' && !c.extra && h.n !== c.n ? `<div class="text-[10px] text-slate-400">Q${h.n} on Form ${assayEsc(s.result.form)}</div>` : ''}</td>`;
        }).join('');
        return `<tr class="border-t border-slate-100">
          <td class="px-2 py-1">${assayEsc(assayPeriod(s))}</td>
          <td class="px-2 py-1 font-mono">${assayEsc(s.studentId)}</td>
          <td class="px-2 py-1">${assayEsc(s.result.form)}</td>
          ${cells}
          <td class="px-2 py-1 font-semibold">${g ? `${g.points} / ${g.possible}` : '—'}</td>
        </tr>`;
      }).join('');
      box.innerHTML = assayHandPickerHTML() + `<p class="text-slate-600 mb-2">Sheets are listed in the order they were scanned, so you can work down your stack of tests. Type the points and press <b>Enter</b> to go to the next student.${rubricCols.size ? ' Questions with a rubric are graded on their own page: pick one above.' : ''}</p>
        <div class="overflow-auto max-h-[75vh] border border-slate-200 rounded-lg">
        <table class="w-full text-left text-sm"><thead class="bg-slate-50 sticky top-0"><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">Period</th><th class="px-2 py-1.5">ID</th><th class="px-2 py-1.5">Form</th>${head}<th class="px-2 py-1.5">Score</th>
        </tr></thead><tbody>${body || `<tr><td colspan="${cols.length + 4}" class="px-2 py-3 text-slate-500">No sheets read yet.</td></tr>`}</tbody></table></div>`;
    }

    function assaySetHand(sheetId, col, raw, worth) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      if (!s.hand) s.hand = {};
      const t = String(raw).trim();
      if (t === '') delete s.hand[col];
      else {
        const v = Number(t);
        if (!isFinite(v) || v < 0 || v > worth) { showToast(`Points go from 0 to ${worth}.`); assayRenderResults(); return; }
        s.hand[col] = Math.round(v * 100) / 100;
      }
      assayChanged();
      // redraw, keeping the cursor where the teacher is typing
      const active = document.activeElement;
      const at = active && active.classList.contains('assay-hand-input') ? [...document.querySelectorAll('.assay-hand-input')].indexOf(active) : -1;
      assayRenderResults();
      if (at >= 0) { const again = document.querySelectorAll('.assay-hand-input')[at]; if (again) again.focus(); }
    }

    // Enter (or the down arrow) moves to the same question for the next student; up arrow goes back
    function assayHandKey(e, input) {
      if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const col = input.dataset.handCol;
      const all = [...document.querySelectorAll(`.assay-hand-input[data-hand-col="${col}"]`)];
      const i = all.indexOf(input);
      const next = all[e.key === 'ArrowUp' ? i - 1 : i + 1];
      input.dispatchEvent(new Event('change'));
      // the change redraws the table: find the input again by position
      setTimeout(() => {
        const again = [...document.querySelectorAll(`.assay-hand-input[data-hand-col="${col}"]`)][e.key === 'ArrowUp' ? i - 1 : i + 1];
        if (again) { again.focus(); again.select(); } else if (next) next.focus();
      }, 0);
    }

    // ---------- Results table and CSV ----------
    function assayResultRows() {
      const pf = assayPeriodFilter();
      const idCounts = assayIdCounts();
      return assaySheets.filter(s => pf === '*' || assayPeriod(s) === pf).map(s => {
        const g = assayGrade(s);
        const issues = assayIssues(s, idCounts);
        const pct = g && g.possible ? Math.round(g.points / g.possible * 1000) / 10 : null;
        const status = s.result.status !== 'read' ? 'Not read'
          : g.handLeft.length ? `Hand-grade Q${g.handLeft.join(', Q')}`
          : issues.length ? 'Needs a look' : 'Done';
        return { sheet: s, id: s.result.status === 'read' ? s.studentId : '', period: assayPeriod(s), form: s.result.form || '', points: g ? g.points : null, possible: g ? g.possible : null, percent: pct, status };
      });
    }

    function assaySortBy(key) {
      assaySort = assaySort.key === key ? { key, dir: -assaySort.dir } : { key, dir: key === 'points' || key === 'percent' ? -1 : 1 };
      assayRenderResults();
    }

    function assayRenderTable() {
      const rows = assayResultRows();
      const { key, dir } = assaySort;
      const val = r => r[key];
      rows.sort((a, b) => {
        const x = val(a), y = val(b);
        if (x === null || x === '') return 1;
        if (y === null || y === '') return -1;
        const c = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
        return c * dir || String(a.period).localeCompare(String(b.period), undefined, { numeric: true }) || String(a.id).localeCompare(String(b.id));
      });
      const th = (k, label) => `<th class="px-2 py-1.5"><button type="button" onclick="assaySortBy('${k}')" class="uppercase tracking-wider cursor-pointer hover:text-slate-900">${label}${key === k ? (dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
      document.getElementById('assay-view-results').innerHTML = `<div class="overflow-auto max-h-[75vh] border border-slate-200 rounded-lg">
        <table class="w-full text-left text-sm"><thead class="bg-slate-50 sticky top-0"><tr class="text-xs text-slate-500">
          ${th('id', 'Student ID')}${th('period', 'Period')}${th('form', 'Form')}${th('points', 'Score')}${th('percent', 'Percent')}${th('status', 'Status')}
        </tr></thead><tbody>${rows.map(r => `<tr class="border-t border-slate-100">
          <td class="px-2 py-1.5 font-mono">${r.id ? assayEsc(r.id) : '<span class="text-slate-400">—</span>'}</td>
          <td class="px-2 py-1.5">${assayEsc(r.period)}</td>
          <td class="px-2 py-1.5">${assayEsc(r.form) || '—'}</td>
          <td class="px-2 py-1.5 font-semibold">${r.points === null ? '—' : `${r.points} / ${r.possible}`}</td>
          <td class="px-2 py-1.5">${r.percent === null ? '—' : r.percent + '%'}</td>
          <td class="px-2 py-1.5 ${r.status === 'Done' ? 'text-emerald-700' : 'text-amber-800'}">${assayEsc(r.status)}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="px-2 py-3 text-slate-500">No sheets.</td></tr>'}</tbody></table></div>
        <p class="text-xs text-slate-500 mt-2">Click a column name to sort. The CSV has the rows shown (this period, or all), sorted by period and ID, ready to copy into your gradebook by hand.</p>`;
    }

    function assayCSVCell(v) {
      const t = String(v ?? '');
      return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    }

    function assayExportCSV() {
      const rows = assayResultRows().filter(r => r.points !== null);
      if (!rows.length) { showToast('No graded sheets to export.'); return; }
      const unfinished = rows.filter(r => r.status !== 'Done').length;
      const unread = assayResultRows().length - rows.length;
      if (unfinished || unread) {
        const parts = [];
        if (unfinished) parts.push(`${unfinished} sheet${unfinished === 1 ? '' : 's'} still need${unfinished === 1 ? 's' : ''} a look or hand grading`);
        if (unread) parts.push(`${unread} sheet${unread === 1 ? ' wasn’t' : 's weren’t'} read and won’t be in the file`);
        if (!confirm(parts.join(', and ') + '. Export anyway?')) return;
      }
      rows.sort((a, b) => String(a.period).localeCompare(String(b.period), undefined, { numeric: true }) || String(a.id).localeCompare(String(b.id)));
      const lines = [['Student ID', 'Period', 'Form', 'Score', 'Points possible', 'Percent'].join(',')]
        .concat(rows.map(r => [r.id, r.period, r.form, r.points, r.possible, r.percent].map(assayCSVCell).join(',')));
      const pf = assayPeriodFilter();
      const name = `${assaySlug(assayQuiz.title)}-results${pf === '*' ? '' : '-period-' + assaySlug(pf)}.csv`;
      assayDownload(name, '\ufeff' + lines.join('\r\n') + '\r\n', 'text/csv');
      showToast(`Saved ${name}`);
    }

    function assayDownload(name, text, type) {
      const blob = new Blob([text], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function assayShowSheet(id) {
      assayOpenSheet = id;
      document.querySelectorAll('.assay-sheet-row').forEach(tr => tr.classList.remove('is-open'));
      assayRenderResults();
    }

    // The detail pane: the scan with what was read drawn on it, and each answer, which the teacher can change
    function assayRenderDetail() {
      const box = document.getElementById('assay-detail');
      const s = assaySheets.find(x => x.id === assayOpenSheet);
      if (!s) { box.innerHTML = 'Click a sheet to see how it was read.'; return; }
      const scan = assayScans.find(x => x.id === s.scanId);
      const where = `Period ${assayEsc(assayPeriod(s))} · ${assayEsc(scan ? scan.name : '')}, page ${s.page}`;
      const img = s.preview ? `<canvas id="assay-preview" class="border border-slate-200 rounded"></canvas>` : '';
      if (s.result.status !== 'read') {
        box.innerHTML = `<p class="text-xs text-slate-500 mb-1">${where}</p>
          <p class="text-rose-700 font-semibold mb-2">${assayEsc(s.result.error)}</p>${img}`;
        assayDrawPreview(s, null);
        return;
      }
      const g = assayGrade(s);
      const idCounts = assayIdCounts();
      const issues = assayIssues(s, idCounts);
      const rowHTML = g.rows.map((r, i) => {
        const val = r.value ?? '';
        const mark = r.correct ? '<span class="text-emerald-700 font-bold">✓</span>' : '<span class="text-rose-700 font-bold">✗</span>';
        return `<tr class="border-t border-slate-100 ${r.doubt && !s.checked ? 'bg-amber-50' : ''}">
          <td class="px-1.5 py-1 font-semibold">${assayEsc(r.label)}</td>
          <td class="px-1.5 py-1"><input type="text" value="${assayEsc(val)}" maxlength="${r.kind === 'grid' ? 6 : 8}" spellcheck="false"
              class="w-20 border border-slate-300 rounded px-1.5 py-0.5 font-mono" onchange="assaySetAnswer(${s.id}, ${i}, this.value)"
              aria-label="Answer read for ${assayEsc(r.label)}"></td>
          <td class="px-1.5 py-1 font-mono text-slate-600">${assayEsc(r.key)}</td>
          <td class="px-1.5 py-1">${mark}</td>
          <td class="px-1.5 py-1 text-xs text-amber-800">${r.doubt && !s.checked ? assayEsc(r.doubt) : r.value === null ? '<span class="text-slate-400">blank</span>' : ''}</td>
        </tr>`;
      }).join('');
      const hand = assaySheetHand(s);
      const handHTML = hand.length ? `<div class="mt-2 flex flex-wrap items-center gap-3 text-sm"><span class="text-xs uppercase tracking-wider text-slate-500">Graded by you</span>` +
        hand.map(h => assayColCriteria(h.col).length ? assayDetailCritHTML(s, h) : `<label>Q${h.n} <input type="number" min="0" max="${h.worth}" step="0.5" value="${h.points ?? ''}"
          class="w-16 border ${h.points === null ? 'border-amber-300 bg-amber-50' : 'border-slate-300'} rounded px-1.5 py-0.5 text-center"
          onchange="assaySetHand(${s.id}, '${assayEsc(h.col)}', this.value, ${h.worth})"> <span class="text-slate-500">of ${h.worth}</span></label>`).join('') + '</div>' : '';
      box.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <p class="text-xs text-slate-500">${where} · Form ${assayEsc(s.result.form)}</p>
          ${issues.length ? `<button type="button" onclick="assayMarkChecked(${s.id})" class="text-xs px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer">Checked: looks right</button>` : '<span class="text-xs text-emerald-700 font-semibold">✓ Nothing to check</span>'}
        </div>
        <div class="flex flex-wrap items-center gap-3 mb-2">
          <label class="text-sm">Student ID <input type="text" value="${assayEsc(s.studentId)}" maxlength="${BUBBLE_ID_DIGITS}" inputmode="numeric"
            class="w-20 border border-slate-300 rounded px-1.5 py-0.5 font-mono" onchange="assaySetStudentId(${s.id}, this.value)"></label>
          <span class="text-base font-bold">${g.points} / ${g.possible}</span>
          ${issues.length ? `<span class="text-xs text-amber-800">${assayEsc(issues.join('; '))}</span>` : ''}
        </div>
        ${handHTML}
        ${img}
        <table class="w-full text-left text-sm mt-2"><thead><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="px-1.5">#</th><th class="px-1.5">Read</th><th class="px-1.5">Key</th><th></th><th></th></tr></thead><tbody>${rowHTML}</tbody></table>
        <p class="text-xs text-slate-500 mt-2">Type over a wrong reading: a letter (select-all: every letter, like ACD), or the grid-in as written (−2/3, .6667). Clear the box for a blank.</p>`;
      assayDrawPreview(s, g);
    }

    // Draw the scan, with a ring on each mark that was read (green = right, red = wrong, amber = unclear)
    function assayDrawPreview(s, g) {
      const canvas = document.getElementById('assay-preview');
      if (!canvas || !s.preview) return;
      const im = new Image();
      im.onload = () => {
        canvas.width = im.width;
        canvas.height = im.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(im, 0, 0);
        if (!s.map && s.corners) s.map = scanHomography(SCAN_PAGE_CORNERS, s.corners);
        if (!s.map || !g) return;
        const form = assayForm(s);
        const k = s.previewScale;
        const ring = (x, y, r, color) => {
          const [px, py] = s.map(x, y);
          const [ex] = s.map(x + r, y);
          ctx.beginPath();
          ctx.arc(px * k, py * k, Math.max(3, Math.abs(ex - px) * k), 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
        };
        const G = BUBBLE_GEOM;
        // Student ID
        form.layout.idColumns.forEach((col, c) => {
          const d = (s.studentId || '')[c];
          const b = col.bubbles.find(x => String(x.digit) === d);
          if (b) ring(b.x, b.y, G.r + 2, '#4f46e5');
        });
        form.layout.rows.forEach((row, i) => {
          const r = g.rows[i];
          const color = r.doubt && !s.checked ? '#d97706' : r.correct ? '#059669' : '#dc2626';
          if (row.kind === 'grid') {
            const text = String(r.value || '').replace('-', '');
            const neg = String(r.value || '').startsWith('-');
            if (neg) ring(row.columns[0].bubbles[0].x, row.columns[0].bubbles[0].y, G.gridR + 2, color);
            // where the characters sit isn't kept after a teacher's fix, so ring the block's boxes instead
            if (text) {
              const c0 = row.columns[1], c1 = row.columns[row.columns.length - 1];
              const [ax, ay] = s.map(c0.x - 8, row.top - 2), [bx, by] = s.map(c1.x + 8, row.top + 16);
              ctx.strokeStyle = color; ctx.lineWidth = 2;
              ctx.strokeRect(ax * k, ay * k, (bx - ax) * k, (by - ay) * k);
            }
            if (r.doubt && !s.checked && !text) {
              const [ax, ay] = s.map(row.columns[0].x - 8, row.top - 2), [bx, by] = s.map(row.columns[row.columns.length - 1].x + 8, row.top + 205);
              ctx.strokeStyle = color; ctx.lineWidth = 2;
              ctx.strokeRect(ax * k, ay * k, (bx - ax) * k, (by - ay) * k);
            }
            return;
          }
          const chosen = String(r.value || '').split('');
          for (const b of row.bubbles) if (chosen.includes(b.letter)) ring(b.x, b.y, G.r + 2, color);
          if (!chosen.length && r.doubt && !s.checked) ring(row.bubbles[0].x - G.r - 10, row.y, 6, color);
        });
      };
      im.src = s.preview;
    }

    function assayCleanAnswer(kind, letters, raw) {
      const t = String(raw || '').trim().toUpperCase().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '');
      if (!t) return { value: null };
      if (kind === 'grid') {
        if (!/^-?[0-9./]{1,5}$/.test(t)) return { error: 'A grid-in has up to 5 characters (0–9 . /), and may start with a minus sign.' };
        return { value: t };
      }
      const chosen = [...new Set(t.replace(/[^A-Z]/g, '').split(''))].sort();
      if (!chosen.length || chosen.some(c => !letters.includes(c))) return { error: `Use the letters ${letters[0]}–${letters[letters.length - 1]}.` };
      if (kind !== 'selectall' && chosen.length > 1) return { error: 'Only one letter for this question.' };
      return { value: chosen.join('') };
    }

    function assaySetAnswer(sheetId, i, raw) {
      const s = assaySheets.find(x => x.id === sheetId);
      const form = s && assayForm(s);
      if (!form) return;
      const row = form.layout.rows[i];
      const c = assayCleanAnswer(row.kind, row.letters, raw);
      if (c.error) { showToast(c.error); assayRenderDetail(); return; }
      s.answers[i] = { ...s.answers[i], value: c.value, doubt: null, fixed: true };
      assayChanged();
      assayRenderResults();
    }

    function assaySetStudentId(sheetId, raw) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      const t = String(raw || '').trim();
      if (!new RegExp('^\\d{' + BUBBLE_ID_DIGITS + '}$').test(t)) { showToast(`A student ID is ${BUBBLE_ID_DIGITS} digits.`); assayRenderDetail(); return; }
      s.studentId = t;
      assayChanged();
      assayRenderResults();
    }

    function assayMarkChecked(sheetId) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      s.checked = true;
      assayChanged();
      // Move on to the next sheet that needs a look
      const idCounts = assayIdCounts();
      const next = assaySheets.find(x => x.id !== s.id && assayIssues(x, idCounts).length);
      if (next) assayOpenSheet = next.id;
      assayRenderResults();
    }

    // ---------- 4. The .assay file ----------
    function assayRenderSaveBar() {
      const bar = document.getElementById('assay-save-bar');
      if (!bar) return;
      bar.classList.toggle('hidden', !assayQuiz);
      if (!assayQuiz) return;
      const state = document.getElementById('assay-save-state');
      state.innerHTML = !assaySheets.length ? 'Nothing to save yet.'
        : assayDirty ? '<span class="text-amber-800 font-semibold">Changes not saved yet.</span>'
        : `<span class="text-emerald-700 font-semibold">✓ Saved${assayFileName ? ' to ' + assayEsc(assayFileName) : ''}.</span>`;
      document.getElementById('assay-save-btn').disabled = !assaySheets.length;
    }

    function assaySaveFile() {
      if (!assayQuiz || !assaySheets.length) return;
      if (assayScans.some(s => s.reading)) { showToast('Wait for the scans to finish reading.'); return; }
      const payload = {
        app: 'Math Forge Studio Alpha', kind: 'assay', format: ASSAY_FORMAT, build: APP_BUILD, saved: new Date().toISOString(),
        note: 'Student results. Keep this file on your own device; do not upload or share it.',
        quiz: { source: assayQuiz.source, testId: assayQuiz.testId, checks: assayQuiz.forms.map(f => ({ form: f.letter, check: f.layout.check })), worksheet: assayQuiz.worksheet },
        batches: assayScans.map(s => ({ id: s.id, name: s.name, period: s.period, added: s.added, pages: s.pages, read: s.read, failed: s.failed })),
        sheets: assaySheets.map(s => ({
          id: s.id, batch: s.scanId, page: s.page, studentId: s.studentId ?? null, checked: !!s.checked, hand: s.hand || {}, crit: s.crit || {},
          result: { status: s.result.status, error: s.result.error || null, form: s.result.form || null, code: s.result.code || null, studentId: s.result.studentId ?? null, idDoubt: s.result.idDoubt || null },
          answers: s.answers || null, corners: s.corners || null, previewScale: s.previewScale, preview: s.preview || null
        }))
      };
      const name = assayFileName || `${assaySlug(assayQuiz.title)}.assay`;
      assayDownload(name, JSON.stringify(payload), 'application/json');
      assayFileName = name;
      assayDirty = false;
      assayRenderSaveBar();
      showToast(`Saved ${name} (in your Downloads folder)`);
    }

    function assayOpenAssayFile(evt) {
      assayReadJSONFile(evt, (data, name) => {
        if (!data || data.kind !== 'assay' || !data.quiz || !Array.isArray(data.sheets)) { showToast('That file isn’t a results file (.assay).'); return; }
        if (data.format > ASSAY_FORMAT) { showToast('That .assay file was saved by a newer version of the app.'); return; }
        if (assayDirty && assaySheets.length && !confirm('Open this file? Changes here that aren’t saved will be lost.')) return;
        const quiz = assayQuizFrom(data.quiz.worksheet, data.quiz.source || name);
        if (!quiz) { showToast('The quiz in that .assay file couldn’t be read.'); return; }
        // Each form must print the same sheet code it had when the file was saved
        const changed = (data.quiz.checks || []).filter(c => { const f = quiz.forms.find(x => x.letter === c.form); return !f || f.layout.check !== c.check; }).map(c => c.form);
        if (changed.length) showToast(`Careful: Form${changed.length > 1 ? 's' : ''} ${changed.join(', ')} of the quiz in this file no longer match${changed.length > 1 ? '' : 'es'} the saved sheets. Check the grades.`);
        assayQuiz = quiz;
        assayScans = (data.batches || []).map(b => ({ id: b.id, name: String(b.name || ''), period: String(b.period || '?'), added: b.added || null, pages: b.pages || 0, read: b.read || 0, failed: b.failed || 0, reading: false }));
        assaySheets = data.sheets.map(s => ({
          id: s.id, scanId: s.batch, page: s.page, studentId: s.studentId ?? undefined, checked: !!s.checked,
          hand: s.hand && typeof s.hand === 'object' ? s.hand : {},
          crit: assayCleanCrit(s.crit),
          result: { ...s.result, answers: s.answers || undefined },
          answers: Array.isArray(s.answers) ? s.answers : undefined,
          corners: s.corners || null, map: null, previewScale: s.previewScale || 1, preview: s.preview || null
        }));
        assayNextId = Math.max(0, ...assayScans.map(s => s.id), ...assaySheets.map(s => s.id)) + 1;
        assaySyncAllCritPoints();
        assayHandQ = null;
        assayOpenSheet = null;
        assayFileName = name;
        assayDirty = false;
        assayRenderAll();
        showToast(`Opened ${name}: ${assaySheets.length} sheet${assaySheets.length === 1 ? '' : 's'}.`);
      });
    }

    // ---------- startup ----------
    document.getElementById('assay-build').textContent = APP_BUILD;
    window.addEventListener('beforeunload', e => { if (assayDirty && assaySheets.length) { e.preventDefault(); e.returnValue = ''; } });
