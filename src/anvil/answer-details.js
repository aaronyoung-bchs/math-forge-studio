    /*
     * ⋯ → ANSWER DETAILS (roadmap Step 11.2d; the model is core/answer-notes.js)
     * One table, a section per Form A multiple-choice or grid-in question: a note on each wrong choice, or expected
     * wrong grid-in answers with their reasons. Optional at every level. Notes go on the key print only when
     * "Wrong-answer notes on the key" is on, and on the wrong-answer key sheet. Never on a student copy.
     */
    const KEY_NOTES_KEY = 'math_forge_key_notes';
    let answerNotesChanged = false;

    function keyNotesOn() {
      try { return localStorage.getItem(KEY_NOTES_KEY) === '1'; } catch (e) { return false; }
    }

    function setKeyNotesOn(on) {
      try { localStorage.setItem(KEY_NOTES_KEY, on ? '1' : '0'); } catch (e) { /* kept for this visit only */ }
      updateKeyNotesMenu();
      renderProblems();
      if (on && !showAnswerKey) showToast('Wrong-answer notes will show on the answer key (switch to Key to see them)');
      else showToast(on ? 'Wrong-answer notes are on the key' : 'Wrong-answer notes are off the key');
    }

    function updateKeyNotesMenu() {
      const box = document.getElementById('key-notes-check');
      if (box) box.textContent = keyNotesOn() ? '☑' : '☐';
      const inModal = document.getElementById('answer-notes-key-switch');
      if (inModal) inModal.checked = keyNotesOn();
    }

    function openAnswerDetails(focusProbId) {
      answerNotesChanged = false;
      renderAnswerDetails();
      document.getElementById('answer-notes-modal')?.classList.remove('hidden');
      const sel = focusProbId ? `#answer-notes-modal [data-note-prob="${focusProbId}"]` : '#answer-notes-modal [data-note-prob]';
      const first = document.querySelector(sel);
      if (first) { first.scrollIntoView({ block: 'center' }); first.focus(); }
    }

    function closeAnswerDetails() {
      document.getElementById('answer-notes-modal')?.classList.add('hidden');
      if (answerNotesChanged) {
        // A linked form on screen is a copy of Form A: build it again so it shows the new notes
        const f = activeFormLetter !== 'A' ? formByLetter(activeFormLetter) : null;
        if (f && f.linked) problems = buildLinkedForm(formAList(), f);
        renderProblems();
      }
      answerNotesChanged = false;
    }

    function choiceLabelHTML(prob, i) {
      const key = isKeyChoice(prob, i);
      return `<span class="inline-flex w-5 h-5 rounded-full items-center justify-center text-[11px] font-bold shrink-0 ${key ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 border border-slate-300'}">${seqLetter(i)}</span>`;
    }

    function answerNotesQuestionHTML(p, num) {
      const head = `<div class="flex items-baseline gap-2"><span class="font-bold text-indigo-700">${num}</span><span class="text-slate-700">${escapeXML(plainPreview(p.questionHTML))}</span></div>`;
      if (p.qType === 'mc') {
        const rows = p.mcChoices.map((c, i) => {
          if (isKeyChoice(p, i)) {
            return `<div class="flex items-center gap-2 py-0.5">${choiceLabelHTML(p, i)}<span class="w-40 truncate text-slate-600" title="${escapeXML(plainPreview(c))}">${escapeXML(plainPreview(c))}</span><span class="text-xs text-emerald-700 font-semibold">correct answer</span></div>`;
          }
          return `<div class="flex items-center gap-2 py-0.5">${choiceLabelHTML(p, i)}<span class="w-40 truncate text-slate-600" title="${escapeXML(plainPreview(c))}">${escapeXML(plainPreview(c))}</span>
            <input data-note-prob="${p.id}" data-note-choice="${i}" value="${escapeXML(choiceNote(p, i))}" maxlength="${ANSWER_NOTE_MAX}" onchange="setChoiceNote('${p.id}', ${i}, this.value)" placeholder="Why would someone pick ${seqLetter(i)}?" class="flex-1 border border-slate-300 rounded-md px-2 py-1 text-[13px]"></div>`;
        }).join('');
        return `<div class="border-t border-slate-100 py-2">${head}<div class="ml-5 mt-1">${rows}</div></div>`;
      }
      const list = Array.isArray(p.gridInWrong) ? p.gridInWrong : [];
      const rows = list.map((w, i) => `<div class="flex items-start gap-2 py-0.5">
          <input data-note-prob="${p.id}" data-grid-wrong="${i}" data-grid-part="answer" value="${escapeXML(w.answer)}" maxlength="${GRID_IN_MAX_TEXT}" onchange="setGridWrong('${p.id}', ${i}, 'answer', this.value)" placeholder="-3" class="w-24 border border-slate-300 rounded-md px-2 py-1 font-mono text-[13px]">
          <div class="flex-1"><input data-grid-prob="${p.id}" data-grid-wrong="${i}" data-grid-part="note" value="${escapeXML(w.note)}" maxlength="${ANSWER_NOTE_MAX}" onchange="setGridWrong('${p.id}', ${i}, 'note', this.value)" placeholder="Why would someone get this?" class="w-full border border-slate-300 rounded-md px-2 py-1 text-[13px]">
          <div id="grid-wrong-warn-${p.id}-${i}" class="text-[11px] text-amber-700">${escapeXML(gridWrongWarning(p, w.answer))}</div></div>
          <button type="button" onclick="removeGridWrong('${p.id}', ${i})" class="text-slate-400 hover:text-rose-600 font-bold px-1 cursor-pointer" title="Remove">×</button>
        </div>`).join('');
      return `<div class="border-t border-slate-100 py-2">${head}
        <div class="ml-5 mt-1"><div class="text-xs text-slate-500 mb-1">Grid-in, key <span class="font-mono text-emerald-700 font-semibold">${escapeXML(p.gridIn.answer || '—')}</span>. Expected wrong answers:</div>
        ${rows}
        ${list.length < GRID_WRONG_MAX ? `<button type="button" ${list.length ? '' : `data-note-prob="${p.id}"`} onclick="addGridWrong('${p.id}')" class="text-xs text-indigo-700 hover:underline font-semibold cursor-pointer mt-0.5">+ Add a wrong answer</button>` : ''}</div></div>`;
    }

    // A wrong answer that the key would mark right, or that can't be gridded, is worth a word
    function gridWrongWarning(p, answer) {
      if (!answer) return '';
      if (!parseGridValue(answer)) return 'Not a number a student could grid.';
      if (gridAnswerCorrect(answer, p.gridIn)) return 'The key marks this right, so it never counts as wrong.';
      return '';
    }

    function renderAnswerDetails() {
      const body = document.getElementById('answer-notes-modal-body');
      if (!body) return;
      let num = 0;
      const parts = [];
      formAList().forEach(p => {
        if (isSection(p)) return;
        num++;
        if (takesAnswerNotes(p)) parts.push(answerNotesQuestionHTML(p, num));
      });
      const separate = worksheetForms.filter(f => !f.linked).map(f => f.letter);
      body.innerHTML = `
        <p class="text-xs text-slate-500">Optional: write why a student would choose each wrong answer, for as many questions as you like. Blank means nothing changes. Wrong answers only (the Answer / Solution box covers the right one). Notes never print on a student copy.${worksheetForms.length ? ' They are written for Form A, and every linked form keeps each note with its choice.' : ''}${separate.length ? ` Form${separate.length > 1 ? 's' : ''} ${separate.join(', ')} ${separate.length > 1 ? 'are separate copies, so they don\u2019t' : 'is a separate copy, so it doesn\u2019t'} get these notes.` : ''}</p>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" id="answer-notes-key-switch" ${keyNotesOn() ? 'checked' : ''} onchange="setKeyNotesOn(this.checked)"> Show the notes on the answer key (Key view and Print Answer Key)</label>
        ${parts.length ? parts.join('') : '<p class="text-slate-500 py-3">No multiple-choice or grid-in questions yet. Answer details are for those.</p>'}`;
    }

    function setChoiceNote(probId, idx, text) {
      const q = formAList().find(p => p.id === probId);
      if (!q) return;
      const note = cleanAnswerNote(text);
      if (note === choiceNote(q, idx)) return;
      pushUndoState();
      const notes = Array.isArray(q.mcChoiceNotes) ? q.mcChoiceNotes.slice() : [];
      while (notes.length < q.mcChoices.length) notes.push('');
      notes[idx] = note;
      q.mcChoiceNotes = notes;
      normalizeAnswerNotes(q);
      persistWorksheetToStorage();
      answerNotesChanged = true;
    }

    function setGridWrong(probId, idx, part, text) {
      const q = formAList().find(p => p.id === probId);
      if (!q || !Array.isArray(q.gridInWrong) || !q.gridInWrong[idx]) return;
      const val = part === 'answer' ? String(text).trim().slice(0, GRID_IN_MAX_TEXT) : cleanAnswerNote(text);
      if (val === q.gridInWrong[idx][part]) return;
      pushUndoState();
      q.gridInWrong[idx][part] = val;
      persistWorksheetToStorage();
      answerNotesChanged = true;
      const warn = document.getElementById(`grid-wrong-warn-${probId}-${idx}`);
      if (warn) warn.textContent = gridWrongWarning(q, q.gridInWrong[idx].answer);
    }

    function addGridWrong(probId) {
      const q = formAList().find(p => p.id === probId);
      if (!q) return;
      if (!Array.isArray(q.gridInWrong)) q.gridInWrong = [];
      if (q.gridInWrong.length >= GRID_WRONG_MAX) return;
      q.gridInWrong.push({ answer: '', note: '' });   // saved once something is typed in it
      renderAnswerDetails();
      document.querySelector(`#answer-notes-modal input[data-note-prob="${probId}"][data-grid-wrong="${q.gridInWrong.length - 1}"]`)?.focus();
    }

    function removeGridWrong(probId, idx) {
      const q = formAList().find(p => p.id === probId);
      if (!q || !Array.isArray(q.gridInWrong)) return;
      pushUndoState();
      q.gridInWrong.splice(idx, 1);
      normalizeAnswerNotes(q);
      persistWorksheetToStorage();
      answerNotesChanged = true;
      renderAnswerDetails();
    }

    // The notes as they show on the answer key, under the question (Key view and Print Answer Key, when on)
    function keyNotesHTML(prob) {
      if (!showAnswerKey || !keyNotesOn()) return '';
      const notes = keyWrongNotes(prob);
      if (!notes.length) return '';
      return `<div class="key-wrong-notes mt-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[13px] text-amber-950">
        <div class="text-[11px] font-bold uppercase tracking-wider text-amber-800 mb-0.5">Why students choose wrong answers</div>
        ${notes.map(n => `<div><span class="font-semibold ${prob.qType === 'mc' ? '' : 'font-mono'}">${escapeXML(n.label)}:</span> ${escapeXML(n.note)}</div>`).join('')}
      </div>`;
    }

    // ---------- The wrong-answer key sheet: for a PLC, beside an item report ----------
    function wrongAnswerKeyHTML() {
      const title = document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet';
      const form = worksheetForms.length ? ` · Form ${activeFormLetter}` : '';
      let num = 0;
      const rows = [];
      problems.forEach(p => {
        if (isSection(p)) return;
        num++;
        if (!takesAnswerNotes(p)) return;
        let keyText, wrong;
        if (p.qType === 'mc') {
          keyText = p.mcChoices.map((_, i) => i).filter(i => isKeyChoice(p, i)).map(seqLetter).join(', ');
          wrong = p.mcChoices.map((c, i) => isKeyChoice(p, i) ? '' : `<div class="wk-line"><b>${seqLetter(i)}</b> <span class="wk-choice math-doc">${c || ''}</span><div class="wk-note">${escapeXML(choiceNote(p, i)) || '<span class="wk-blank"></span>'}</div></div>`).join('');
        } else {
          keyText = p.gridIn.answer || '—';
          const list = (p.gridInWrong || []).filter(w => w.answer);
          wrong = list.length
            ? list.map(w => `<div class="wk-line"><b class="font-mono">${escapeXML(w.answer)}</b><div class="wk-note">${escapeXML(w.note) || '<span class="wk-blank"></span>'}</div></div>`).join('')
            : '<div class="wk-line"><div class="wk-note"><span class="wk-blank"></span></div></div><div class="wk-line"><div class="wk-note"><span class="wk-blank"></span></div></div>';
        }
        rows.push(`<tr><td class="wk-num">${num}</td><td class="wk-q"><div class="math-doc">${p.questionHTML || ''}</div></td><td class="wk-key">${escapeXML(keyText)}</td><td>${wrong}</td></tr>`);
      });
      return `<div class="wk-sheet">
        <h1>${escapeXML(title)}${escapeXML(form)}: wrong-answer key</h1>
        <p class="wk-sub">Why students choose each wrong answer. Blank lines are for notes in your PLC. For teachers only.</p>
        <table><thead><tr><th>#</th><th>Question</th><th>Key</th><th>Wrong answers and why</th></tr></thead><tbody>${rows.join('')}</tbody></table>
      </div>`;
    }

    function printWrongAnswerKey() {
      const any = problems.some(p => takesAnswerNotes(p));
      if (!any) { showToast('No multiple-choice or grid-in questions to list'); return; }
      const holder = document.getElementById('wrong-key-print');
      if (!holder) return;
      holder.innerHTML = wrongAnswerKeyHTML();
      document.body.classList.add('printing-wrong-key');
      const done = () => { document.body.classList.remove('printing-wrong-key'); holder.innerHTML = ''; };
      window.addEventListener('afterprint', done, { once: true });
      window.print();
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('answer-notes-modal');
      if (modal && !modal.classList.contains('hidden')) closeAnswerDetails();
    });
    updateKeyNotesMenu();
