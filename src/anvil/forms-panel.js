    /*
     * MULTIPLE FORMS: THE SCREEN PARTS (roadmap Step 11.2b; the model is core/forms.js)
     * The Forms button opens a side panel that makes Forms B, C... The tabs at the bottom of the toolbar switch forms;
     * whatever form is on screen is what prints, presents and goes on the bubble sheet. On a form other than A the
     * tab bar offers Shuffle questions, Shuffle choices, Section order too, Unlink (linked forms) and Delete.
     * A linked form shows a banner and can't be edited: its questions are rebuilt from Form A.
     */
    let formsPanelKind = 'linked';

    function formsLetterRange(letters) {
      if (!letters.length) return '';
      return letters.length === 1 ? letters[0] : `${letters[0]}–${letters[letters.length - 1]}`;
    }

    function openFormsPanel() {
      closeFigureDropdowns();
      renderFormsPanel();
      document.getElementById('forms-panel')?.classList.remove('hidden');
    }

    function closeFormsPanel() {
      document.getElementById('forms-panel')?.classList.add('hidden');
    }

    function renderFormsPanel() {
      const body = document.getElementById('forms-panel-body');
      if (!body) return;
      const have = 1 + worksheetForms.length;
      if (have >= FORM_LETTERS.length) {
        body.innerHTML = `<p>This worksheet already has all ${FORM_LETTERS.length} forms (A–H), the most a bubble sheet can tell apart.</p>
          <p class="text-slate-600">To remove one, open its tab and click <b>Delete form</b>.</p>`;
        return;
      }
      const options = [];
      for (let n = have + 1; n <= FORM_LETTERS.length; n++) options.push(`<option value="${n}"${n === Math.min(have + 2, FORM_LETTERS.length) && !worksheetForms.length ? ' selected' : ''}>${n} forms (A–${FORM_LETTERS[n - 1]})</option>`);
      const linked = formsPanelKind === 'linked';
      const check = (id, label, on, hint) => `<label class="flex items-start gap-2 cursor-pointer"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} class="mt-0.5 accent-indigo-600 w-4 h-4"><span>${label}${hint ? `<span class="block text-xs text-slate-500">${hint}</span>` : ''}</span></label>`;
      body.innerHTML = `
        <p class="text-slate-600">Each new form starts as a copy of Form A${worksheetForms.length ? `. This worksheet has Forms ${formsLetterRange(['A', ...worksheetForms.map(f => f.letter)])} now` : ''}.</p>
        <div>
          <label for="forms-count" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">How many forms in all?</label>
          <select id="forms-count" class="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">${options.join('')}</select>
        </div>
        <div class="space-y-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-500">What kind?</div>
          <label class="flex items-start gap-2 cursor-pointer rounded-lg border ${linked ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'} p-2.5">
            <input type="radio" name="forms-kind" value="linked" ${linked ? 'checked' : ''} onchange="setFormsPanelKind('linked')" class="mt-0.5 accent-indigo-600">
            <span><b>Shuffled versions</b> 🔗<span class="block text-xs text-slate-600">The same questions in a different order. They follow Form A: edit only Form A and every form updates, keeping its shuffle.</span></span>
          </label>
          <label class="flex items-start gap-2 cursor-pointer rounded-lg border ${!linked ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'} p-2.5">
            <input type="radio" name="forms-kind" value="copy" ${!linked ? 'checked' : ''} onchange="setFormsPanelKind('copy')" class="mt-0.5 accent-indigo-600">
            <span><b>Forms I'll change</b><span class="block text-xs text-slate-600">Copies you edit on their own, for new numbers or new questions. Each copied question still knows which Form A question it came from.</span></span>
          </label>
        </div>
        <div class="space-y-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Shuffle</div>
          ${check('forms-shuffle-questions', 'Question order', linked, 'Questions move only within their section.')}
          ${check('forms-shuffle-sections', 'Section order too', false, 'Questions before the first section stay first.')}
          ${check('forms-shuffle-choices', 'Answer choices', linked, 'Multiple choice and matching. The answer key moves with them, and choices like "All of the above" stay last.')}
          <p class="text-xs text-slate-500">You can shuffle again later on each form's tab.</p>
        </div>
        <button type="button" onclick="makeForms()" class="w-full px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer">Make forms</button>
        <p class="text-xs text-slate-500">Title, directions, columns and text size are shared by every form. Undo takes the new forms away.</p>`;
    }

    function setFormsPanelKind(kind) {
      formsPanelKind = kind === 'copy' ? 'copy' : 'linked';
      renderFormsPanel();
    }

    function makeForms() {
      const total = Number(document.getElementById('forms-count')?.value) || 2;
      const sq = !!document.getElementById('forms-shuffle-questions')?.checked;
      const ss = !!document.getElementById('forms-shuffle-sections')?.checked;
      const sc = !!document.getElementById('forms-shuffle-choices')?.checked;
      const used = new Set(['A', ...worksheetForms.map(f => f.letter)]);
      const letters = FORM_LETTERS.filter(L => !used.has(L)).slice(0, Math.max(0, total - used.size));
      if (!letters.length) return;
      pushUndoState();
      const aList = formAList();
      for (const letter of letters) {
        let form;
        if (formsPanelKind === 'linked') {
          form = { letter, linked: true, shuffleQuestions: sq, shuffleSections: ss, shuffleChoices: sc, order: shuffledQuestionOrder(aList, sq, ss), choiceOrders: {} };
          buildLinkedForm(aList, form);   // fixes its choice orders now, so the form stays the same each time it opens
        } else {
          const byId = new Map(aList.map(p => [p.id, p]));
          const list = shuffledQuestionOrder(aList, sq, ss).map(id => copyQuestionForForm(byId.get(id), true));
          if (sc) list.forEach(p => { if (hasShuffleChoices(p)) applyChoiceOrder(p, randomChoiceOrder(p)); });
          form = { letter, linked: false, shuffleSections: ss, problems: list };
        }
        worksheetForms.push(form);
      }
      worksheetForms.sort((a, b) => a.letter.localeCompare(b.letter));
      closeFormsPanel();
      switchForm(letters[0]);
      logAction(`made forms ${letters.join('')} (${formsPanelKind})`);
      showToast(`Made Form${letters.length === 1 ? '' : 's'} ${formsLetterRange(letters)}. Switch forms with the tabs under the toolbar.`);
    }

    // Switch tabs. Not a change to undo: the forms and their questions stay as they are.
    function switchForm(letter) {
      if (letter !== 'A' && !formByLetter(letter)) return;
      showFormQuestions(letter);
      activeProblemId = (problems.find(p => !isSection(p)) || problems[0] || {}).id || activeProblemId;
      renderProblems();
      window.scrollTo({ top: 0 });
    }

    // A change to the forms themselves (shuffle, unlink, delete): undoable, then the form on screen is rebuilt
    function commitFormChange(change) {
      pushUndoState();
      if (change() === false) { undoStack.pop(); return false; }
      renderProblems();
      persistWorksheetToStorage();
      return true;
    }

    function shuffleFormQuestions() {
      const f = formByLetter(activeFormLetter);
      if (!f) return;
      const sections = problems.some(isSection);
      commitFormChange(() => {
        if (f.linked) {
          f.shuffleQuestions = true;
          f.order = shuffledQuestionOrder(formAList(), true, f.shuffleSections);
          problems = buildLinkedForm(formAList(), f);
        } else {
          const byId = new Map(problems.map(p => [p.id, p]));
          problems = shuffledQuestionOrder(problems, true, f.shuffleSections).map(id => byId.get(id));
        }
      });
      showToast(sections ? `Form ${f.letter}: questions shuffled within their sections${f.shuffleSections ? ', and the sections too' : ''}` : `Form ${f.letter}: questions shuffled`);
    }

    function shuffleFormChoices() {
      const f = formByLetter(activeFormLetter);
      if (!f) return;
      if (!problems.some(hasShuffleChoices)) { showToast('No multiple choice or matching questions to shuffle'); return; }
      commitFormChange(() => {
        if (f.linked) {
          f.shuffleChoices = true;
          f.choiceOrders = {};
          problems = buildLinkedForm(formAList(), f);
        } else {
          problems.forEach(p => { if (hasShuffleChoices(p)) applyChoiceOrder(p, randomChoiceOrder(p)); });
        }
      });
      showToast(`Form ${f.letter}: answer choices shuffled. The answer key moved with them.`);
    }

    function setFormSectionShuffle(on) {
      const f = formByLetter(activeFormLetter);
      if (!f) return;
      commitFormChange(() => {
        f.shuffleSections = !!on;
        // A linked form that keeps Form A's section order goes back to it now
        if (f.linked) problems = buildLinkedForm(formAList(), f);
      });
      showToast(on ? 'Shuffle questions will shuffle the sections too' : `Sections in Form A's order${formByLetter(activeFormLetter)?.linked ? '' : ' next time you shuffle'}`);
    }

    function unlinkForm() {
      const f = formByLetter(activeFormLetter);
      if (!f || !f.linked) return;
      if (!confirm(`Unlink Form ${f.letter} from Form A?\n\nIt becomes its own copy that you can edit (for new numbers). Changes on Form A will no longer reach it, and it can't be linked again.`)) return;
      commitFormChange(() => {
        f.linked = false;
        f.problems = problems;
        delete f.order;
        delete f.choiceOrders;
        delete f.shuffleQuestions;
        delete f.shuffleChoices;
      });
      showToast(`Form ${f.letter} is unlinked: edit it on its own`);
    }

    function deleteForm() {
      const f = formByLetter(activeFormLetter);
      if (!f) return;
      if (!confirm(`Delete Form ${f.letter}?\n\nUndo brings it back. Bubble sheets already printed for Form ${f.letter} won't match this worksheet anymore.`)) return;
      commitFormChange(() => {
        showFormQuestions('A');
        worksheetForms = worksheetForms.filter(x => x !== f);
        activeProblemId = (problems.find(p => !isSection(p)) || {}).id || activeProblemId;
      });
      showToast(`Deleted Form ${f.letter}`);
    }

    // A linked form's questions can't be typed in, clicked or dragged
    function applyFormLock() {
      const list = document.getElementById('problems-list');
      if (!list) return;
      const locked = activeFormIsLinked();
      list.classList.toggle('form-locked', locked);
      if (!locked) return;
      list.querySelectorAll('[contenteditable="true"]').forEach(el => el.setAttribute('contenteditable', 'false'));
      list.querySelectorAll('input, select, textarea, button').forEach(el => { el.disabled = true; el.tabIndex = -1; });
    }

    function refreshFormsUI() {
      const bar = document.getElementById('forms-bar');
      const inner = document.getElementById('forms-bar-inner');
      const banner = document.getElementById('form-banner');
      const badge = document.getElementById('form-letter-badge');
      const printGroup = document.getElementById('print-all-forms-group');
      const has = worksheetForms.length > 0;
      bar?.classList.toggle('hidden', !has);
      printGroup?.classList.toggle('hidden', !has);
      if (badge) { badge.classList.toggle('hidden', !has); badge.textContent = has ? `Form ${activeFormLetter}` : ''; }
      const f = activeFormLetter === 'A' ? null : formByLetter(activeFormLetter);
      if (banner) {
        banner.classList.toggle('hidden', !(f && f.linked));
        if (f && f.linked) {
          banner.innerHTML = `<b>This form follows Form A: edit there.</b> It keeps its own shuffle, and any change on Form A shows up here.
            <button type="button" onclick="switchForm('A')" class="ml-1 underline font-semibold cursor-pointer">Go to Form A</button>`;
        }
      }
      if (inner && has) {
        const tab = L => {
          const form = formByLetter(L);
          const on = L === activeFormLetter;
          const title = L === 'A' ? 'Form A: the original. Edits here reach every linked form.' : form.linked ? `Form ${L} follows Form A (shuffled version)` : `Form ${L}: its own copy, edited on its own`;
          return `<button type="button" onclick="switchForm('${L}')" title="${escapeXML(title)}" class="px-2.5 py-1 rounded-md font-bold border cursor-pointer ${on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'}">${L}${form && form.linked ? ' 🔗' : ''}</button>`;
        };
        const btn = (onclick, label, title, extra) => `<button type="button" onclick="${onclick}" title="${escapeXML(title)}" class="px-2.5 py-1 rounded-md font-semibold border cursor-pointer ${extra || 'bg-white text-slate-700 border-slate-300 hover:bg-indigo-50'}">${label}</button>`;
        let actions = '';
        if (f) {
          actions = `<span class="w-px h-5 bg-slate-300 mx-1"></span>
            ${btn('shuffleFormQuestions()', '🔀 Shuffle questions', 'Mix up the questions on this form, within each section')}
            ${btn('shuffleFormChoices()', '🔀 Shuffle choices', 'Mix up the answer choices on this form. The answer key moves with them.')}
            ${problems.some(isSection) ? `<label class="flex items-center gap-1 text-slate-600 cursor-pointer" title="Shuffle questions also shuffles the sections' order"><input type="checkbox" ${f.shuffleSections ? 'checked' : ''} onchange="setFormSectionShuffle(this.checked)" class="accent-indigo-600"> Section order too</label>` : ''}
            ${f.linked ? btn('unlinkForm()', 'Unlink', 'Make this form its own copy, to change its questions. Can\'t be undone by linking again.') : ''}
            ${btn('deleteForm()', 'Delete form', 'Delete this form (Undo brings it back)', 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50')}`;
        }
        inner.innerHTML = `<span class="font-bold text-slate-500 uppercase tracking-wider text-[10px] mr-0.5">Forms</span>
          ${['A', ...worksheetForms.map(x => x.letter)].map(tab).join('')}
          ${worksheetForms.length < FORM_LETTERS.length - 1 ? btn('openFormsPanel()', '+', 'Add more forms', 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50') : ''}
          ${btn('openFormsTable()', '⊞ Compare forms', 'Every form side by side: which Form A question each one stands for, with its key and points')}
          ${actions}`;
      }
      applyFormLock();
    }

    // Print every form's student copy, answer key or bubble sheet in one go, then put the screen back
    function printAllForms(kind) {
      const letters = ['A', ...worksheetForms.map(f => f.letter)];
      if (letters.length < 2) return;
      if (kind === 'bubble') { printAllBubbleSheets(letters); return; }
      const back = activeFormLetter;
      const previousKey = showAnswerKey;
      const holder = document.getElementById('all-forms-print');
      const paper = document.getElementById('worksheet-paper');
      if (!holder || !paper) return;
      holder.innerHTML = '';
      for (const L of letters) {
        showFormQuestions(L);
        setAnswerKeyMode(kind === 'key');   // redraws this form
        const copy = paper.cloneNode(true);
        copy.classList.add('form-print-copy');
        holder.appendChild(copy);
      }
      showFormQuestions(back);
      setAnswerKeyMode(previousKey);
      document.body.classList.add('printing-all-forms');
      let restored = false;
      const restore = () => {
        if (restored) return;
        restored = true;
        document.body.classList.remove('printing-all-forms');
        holder.innerHTML = '';
      };
      window.addEventListener('afterprint', restore, { once: true });
      logAction(`print all forms: ${kind}`);
      window.print();
    }

    function printAllBubbleSheets(letters) {
      const id = (worksheetTest && worksheetTest.id) || worksheetTitleText().slice(0, 64);
      const pages = [];
      for (const L of letters) {
        const layout = bubbleSheetLayout(formProblemsFor(L), { ...(worksheetTest || {}), id, version: L });
        if (!layout.rows.length) { showToast(`Form ${L} has nothing for a bubble sheet`); return; }
        if (!layout.fits) { showToast(`Form ${L}'s answers don't fit on one bubble sheet`); return; }
        pages.push(bubbleSheetSVG(layout, worksheetTitleText()));
      }
      persistWorksheetToStorage();   // linked forms may have placed new questions while their sheets were drawn
      printBubblePages(pages);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const panel = document.getElementById('forms-panel');
      if (panel && !panel.classList.contains('hidden')) closeFormsPanel();
    });
