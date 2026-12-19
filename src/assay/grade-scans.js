    /*
     * GRADE SCANS (roadmap Step 11.3): Assay's first page.
     * The teacher picks the quiz (its .mathforge file, or the worksheet open in the builder) and adds scan files, one
     * per class period. Each page is read by core/scan-reader.js, matched to its form by the sheet code, and graded
     * against that form's key. The teacher checks the sheets that need a look and fixes any misread answer.
     * Nothing leaves this tab: no uploads, and (until Step 11.4's .assay file) nothing is saved.
     */

    // This page shares the builder's core files, which can autosave a worksheet. Assay must never write over the
    // builder's saved worksheet, so these two (declared again here, so these win) do nothing on this page.
    function persistWorksheetToStorage() {}
    function saveWorksheetNow() {}

    let assayQuiz = null;    // { title, testId, forms: [{ letter, list, layout }], teacherGraded }
    let assayScans = [];     // [{ id, name, period, pages, read, failed, reading }]
    let assaySheets = [];    // [{ id, scanId, page, preview, previewScale, map, result, studentId, answers, checked }]
    let assayOpenSheet = null;
    let assayNextId = 1;

    function assayEsc(s) {
      return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // ---------- 1. The quiz ----------
    function assayUseBuilderWorksheet() {
      let parsed = null;
      try { parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { parsed = null; }
      if (!parsed) { showToast('No worksheet is open in the builder on this computer.'); return; }
      assaySetQuiz(parsed, 'the builder');
    }

    function assayOpenQuizFile(evt) {
      const file = evt.target.files && evt.target.files[0];
      evt.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        let parsed = null;
        try { parsed = JSON.parse(e.target.result); } catch (err) { parsed = null; }
        if (!parsed) { showToast('That file isn’t a worksheet file (.mathforge).'); return; }
        assaySetQuiz(parsed, file.name);
      };
      reader.readAsText(file);
    }

    function assaySetQuiz(parsed, source) {
      if (!parsed || !Array.isArray(parsed.problems)) { showToast('That file isn’t a worksheet file (.mathforge).'); return; }
      if (assaySheets.length && !confirm('Switch quizzes? The scans read so far will be cleared.')) return;
      problems = normalizeProblems(parsed.problems);
      worksheetForms = normalizeForms(parsed.forms);
      activeFormLetter = 'A';
      formAProblems = null;
      worksheetTest = normalizeTestInfo(parsed.test);
      const title = (typeof parsed.title === 'string' && parsed.title.trim()) || 'Untitled Worksheet';
      // The test name printed in the sheet code: as the bubble sheet dialog and Print All Forms choose it
      const testId = (worksheetTest && worksheetTest.id) || title.slice(0, 64);
      const letters = worksheetForms.length ? ['A', ...worksheetForms.map(f => f.letter)] : [(worksheetTest && worksheetTest.version) || 'A'];
      const forms = letters.map(letter => {
        const list = worksheetForms.length ? formProblemsFor(letter) : problems;
        return { letter, list, layout: bubbleSheetLayout(list, { id: testId, version: letter }) };
      });
      assayQuiz = { title, testId, source, forms, hasForms: worksheetForms.length > 0, teacherGraded: forms[0].layout.teacherGraded };
      assayScans = [];
      assaySheets = [];
      assayOpenSheet = null;
      assayRenderQuiz();
      assayRenderQueue();
      assayRenderResults();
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
      const hand = assayQuiz.teacherGraded.length
        ? `<p class="text-slate-600 mt-1">Graded by you, not the scan: question${assayQuiz.teacherGraded.length > 1 ? 's' : ''} ${assayEsc(assayQuiz.teacherGraded.join(', '))}. (Hand-graded points come with the .assay file, Step 11.4.)</p>`
        : '';
      box.innerHTML = `<div class="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2">
        <p><b>${assayEsc(assayQuiz.title)}</b> <span class="text-slate-500">from ${assayEsc(assayQuiz.source)}</span></p>
        <p class="text-slate-600 mt-0.5">${formsText} · ${rows} answer${rows === 1 ? '' : 's'} on the bubble sheet · sheet name “${assayEsc(assayQuiz.testId)}”</p>
        ${problemsText}${hand}</div>`;
      add.disabled = !rows;
      hint.textContent = rows ? 'PDF from the copier, or photos (JPEG/PNG).' : '';
    }

    // ---------- 2. The scans ----------
    async function assayAddScanFiles(evt) {
      const files = [...(evt.target.files || [])];
      evt.target.value = '';
      if (!assayQuiz || !files.length) return;
      for (const file of files) {
        const scan = { id: assayNextId++, name: file.name, period: assayGuessPeriod(file.name), pages: 0, read: 0, failed: 0, reading: true };
        assayScans.push(scan);
        assayRenderQueue();
        let pages;
        try { pages = await scanFilePages(file); } catch (e) { pages = [{ page: 1, error: 'This file couldn’t be opened.' }]; }
        scan.pages = pages.length;
        for (const pg of pages) {
          await new Promise(r => setTimeout(r, 0));   // let the page redraw between sheets
          const sheet = { id: assayNextId++, scanId: scan.id, page: pg.page, preview: pg.preview || null, previewScale: pg.previewScale || 1, checked: false };
          if (pg.error) {
            sheet.result = { status: 'unread', error: pg.error };
          } else {
            sheet.result = scanReadSheet(pg.img, assayQuiz.forms);
            sheet.map = sheet.result.page ? sheet.result.page.map : null;
            pg.img = null;   // the full-size page isn't kept (memory); the preview is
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
        assayRenderQueue();
        assayRenderResults();
      }
    }

    // "Period 3.pdf", "P3 scan.pdf", "3rd period.pdf" → "3"
    function assayGuessPeriod(name) {
      const m = /(?:period|per|p)\s*[-_ ]?\s*(\d{1,2})\b/i.exec(name) || /\b(\d{1,2})(?:st|nd|rd|th)\b/i.exec(name);
      return m ? m[1] : '';
    }

    function assaySetPeriod(scanId, value) {
      const scan = assayScans.find(s => s.id === scanId);
      if (!scan) return;
      scan.period = String(value || '').trim().slice(0, 12);
      assayRenderResults();
    }

    function assayRemoveScan(scanId) {
      const scan = assayScans.find(s => s.id === scanId);
      if (!scan || scan.reading) return;
      if (!confirm(`Remove “${scan.name}” and its ${scan.pages} sheet${scan.pages === 1 ? '' : 's'}?`)) return;
      assayScans = assayScans.filter(s => s.id !== scanId);
      assaySheets = assaySheets.filter(s => s.scanId !== scanId);
      if (assayOpenSheet && !assaySheets.some(s => s.id === assayOpenSheet)) assayOpenSheet = null;
      assayRenderQueue();
      assayRenderResults();
    }

    function assayRenderQueue() {
      const box = document.getElementById('assay-queue');
      if (!assayScans.length) { box.innerHTML = ''; return; }
      box.innerHTML = `<table class="w-full text-left text-sm"><thead><tr class="text-xs uppercase tracking-wider text-slate-500">
          <th class="py-1 pr-2">File</th><th class="py-1 pr-2">Class period</th><th class="py-1 pr-2">Sheets</th><th></th></tr></thead><tbody>` +
        assayScans.map(s => `<tr class="border-t border-slate-100">
          <td class="py-1.5 pr-2 font-medium">${assayEsc(s.name)}</td>
          <td class="py-1.5 pr-2"><input type="text" value="${assayEsc(s.period)}" placeholder="e.g. 3" maxlength="12"
              class="w-20 border border-slate-300 rounded-md px-2 py-0.5" onchange="assaySetPeriod(${s.id}, this.value)"></td>
          <td class="py-1.5 pr-2">${s.reading ? `Reading… ${s.read + s.failed}${s.pages ? ' of ' + s.pages : ''}` : `${s.read} read${s.failed ? `, <span class="text-rose-700 font-semibold">${s.failed} not read</span>` : ''}`}</td>
          <td class="py-1.5 text-right">${s.reading ? '' : `<button type="button" onclick="assayRemoveScan(${s.id})" class="text-xs text-slate-500 hover:text-rose-700 cursor-pointer">Remove</button>`}</td>
        </tr>`).join('') + '</tbody></table>';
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

    // Score one sheet: { points, possible, rows: [{ label, kind, value, key, correct, doubt }] }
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
      let points = 0, possible = 0;
      for (const [probId, q] of perQuestion) {
        const worth = problemPoints(byId.get(probId));
        possible += worth;
        points += worth * q.right / q.total;   // a matching question: part credit for each item
      }
      return { points: Math.round(points * 100) / 100, possible, rows: out };
    }

    function assayPeriod(sheet) {
      const scan = assayScans.find(s => s.id === sheet.scanId);
      return scan ? scan.period : '';
    }

    // Why a sheet needs the teacher's eye (empty list = none)
    function assayIssues(sheet, idCounts) {
      const r = sheet.result;
      if (r.status !== 'read') return [r.error];
      if (sheet.checked) return [];
      const out = [];
      if (!/^\d+$/.test(sheet.studentId || '')) out.push('Student ID not read');
      else if (r.idDoubt && sheet.studentId === r.studentId) out.push('Student ID unclear');
      if (idCounts && idCounts.get(sheet.studentId) > 1) out.push('Same ID as another sheet');
      const doubts = sheet.answers.filter(a => a.doubt).length;
      if (doubts) out.push(`${doubts} answer${doubts === 1 ? '' : 's'} unclear`);
      return out;
    }

    function assayIdCounts() {
      const counts = new Map();
      for (const s of assaySheets) if (s.result.status === 'read' && /^\d+$/.test(s.studentId || '')) counts.set(s.studentId, (counts.get(s.studentId) || 0) + 1);
      return counts;
    }

    function assayRenderResults() {
      const section = document.getElementById('assay-results-section');
      if (!assaySheets.length) { section.classList.add('hidden'); return; }
      section.classList.remove('hidden');
      const periods = [...new Set(assaySheets.map(assayPeriod))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const pf = document.getElementById('assay-period-filter');
      const keep = pf.value;
      pf.innerHTML = '<option value="*">all</option>' + periods.map(p => `<option value="${assayEsc(p)}">${p ? assayEsc(p) : '(none)'}</option>`).join('');
      pf.value = [...pf.options].some(o => o.value === keep) ? keep : '*';
      const onlyLook = document.getElementById('assay-filter').value === 'look';
      const idCounts = assayIdCounts();
      const rows = [];
      let shown = 0, look = 0, read = 0, sum = 0, possible = 0;
      for (const s of assaySheets) {
        const issues = assayIssues(s, idCounts);
        if (issues.length) look++;
        const g = assayGrade(s);
        if (g) { read++; sum += g.points; possible = g.possible; }
        if (pf.value !== '*' && assayPeriod(s) !== pf.value) continue;
        if (onlyLook && !issues.length) continue;
        shown++;
        const scan = assayScans.find(x => x.id === s.scanId);
        rows.push(`<tr class="assay-sheet-row border-t border-slate-100 ${assayOpenSheet === s.id ? 'is-open' : ''}" onclick="assayShowSheet(${s.id})"
            title="${assayEsc(scan ? scan.name : '')}, page ${s.page}">
          <td class="px-2 py-1.5">${assayEsc(assayPeriod(s)) || '<span class="text-slate-400">—</span>'}</td>
          <td class="px-2 py-1.5 font-mono">${s.result.status === 'read' ? assayEsc(s.studentId) : '<span class="text-slate-400">—</span>'}</td>
          <td class="px-2 py-1.5">${s.result.form ? assayEsc(s.result.form) : '—'}</td>
          <td class="px-2 py-1.5 font-semibold">${g ? `${g.points} / ${g.possible}` : '—'}</td>
          <td class="px-2 py-1.5 ${issues.length ? 'text-amber-800' : 'text-emerald-700'}">${issues.length ? assayEsc(issues.join('; ')) : '✓'}</td>
        </tr>`);
      }
      document.getElementById('assay-results-body').innerHTML = rows.join('') ||
        `<tr><td colspan="5" class="px-2 py-3 text-slate-500">${onlyLook ? 'No sheets need a look.' : 'No sheets.'}</td></tr>`;
      const avg = read ? Math.round(sum / read * 10) / 10 : 0;
      document.getElementById('assay-results-summary').innerHTML = `<p class="text-slate-700">
        <b>${assaySheets.length}</b> sheet${assaySheets.length === 1 ? '' : 's'} · <b>${read}</b> graded${read ? ` (average ${avg} of ${possible} points)` : ''} ·
        ${look ? `<b class="text-amber-800">${look} need${look === 1 ? 's' : ''} a look</b>` : '<span class="text-emerald-700 font-semibold">none need a look</span>'}${shown !== assaySheets.length ? ` · showing ${shown}` : ''}</p>`;
      if (assayOpenSheet) assayRenderDetail();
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
      const where = `${assayEsc(scan ? scan.name : '')}, page ${s.page}`;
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
      assayRenderResults();
    }

    function assaySetStudentId(sheetId, raw) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      const t = String(raw || '').trim();
      if (!new RegExp('^\\d{' + BUBBLE_ID_DIGITS + '}$').test(t)) { showToast(`A student ID is ${BUBBLE_ID_DIGITS} digits.`); assayRenderDetail(); return; }
      s.studentId = t;
      assayRenderResults();
    }

    function assayMarkChecked(sheetId) {
      const s = assaySheets.find(x => x.id === sheetId);
      if (!s) return;
      s.checked = true;
      // Move on to the next sheet that needs a look
      const idCounts = assayIdCounts();
      const next = assaySheets.find(x => x.id !== s.id && assayIssues(x, idCounts).length);
      if (next) assayOpenSheet = next.id;
      assayRenderResults();
    }

    // ---------- startup ----------
    document.getElementById('assay-build').textContent = APP_BUILD;
    window.addEventListener('beforeunload', e => { if (assaySheets.length) { e.preventDefault(); e.returnValue = ''; } });
